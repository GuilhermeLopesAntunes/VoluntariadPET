package br.org.voluntariadpet.api.config.tenant;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(1)
public class TenantSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TenantSchemaInitializer.class);
    private static final Pattern SAFE_IDENTIFIER = Pattern.compile("^[a-zA-Z0-9_]+$");

    private record ColumnSpec(
            String columnName,
            String columnType,
            boolean nullable,
            String columnDefault,
            String extra
    ) {
    }

    private record DefaultSchemaSnapshot(
            Map<String, String> tableDdls,
            Map<String, List<ColumnSpec>> tableColumns
    ) {
    }

    private final TenantProperties tenantProps;
    private final DataSource dataSource;

    public TenantSchemaInitializer(TenantProperties tenantProps, DataSource dataSource) {
        this.tenantProps = tenantProps;
        this.dataSource = dataSource;
    }

    @Override
    public void run(ApplicationArguments args) {
        String defaultTenantId = tenantProps.getDefaultTenantId();
        TenantProperties.TenantDefinition defaultTenant = tenantProps.getTenant(defaultTenantId);
        if (defaultTenant == null) {
            return;
        }

        List<TenantProperties.TenantDefinition> secondaryTenants = tenantProps.getTenants().stream()
                .filter(t -> !t.id().equals(defaultTenantId))
                .toList();

        if (secondaryTenants.isEmpty()) {
            return;
        }

        String defaultDb;
        try {
            defaultDb = validateIdentifier(defaultTenant.database(), "database padrão");
        } catch (IllegalArgumentException ex) {
            log.error("{}", ex.getMessage());
            return;
        }

        DefaultSchemaSnapshot snapshot;
        try {
            TenantContext.setTenantId(defaultTenantId);
            snapshot = readDefaultSchemaAndEnsureDatabases(defaultDb, secondaryTenants);
        } catch (Exception ex) {
            log.error("Erro ao inspecionar schema do tenant padrão '{}': {}", defaultTenantId, ex.getMessage(), ex);
            return;
        } finally {
            TenantContext.clear();
        }

        if (snapshot.tableDdls().isEmpty()) {
            log.warn("Nenhuma tabela encontrada no banco padrão '{}' para replicar nos tenants secundários.", defaultDb);
            return;
        }

        for (TenantProperties.TenantDefinition tenant : secondaryTenants) {
            try {
                TenantContext.setTenantId(tenant.id());
                syncTenantSchema(tenant, snapshot);
            } catch (Exception ex) {
                log.error("Falha ao sincronizar schema do tenant '{}' (database '{}'): {}",
                        tenant.id(), tenant.database(), ex.getMessage());
            } finally {
                TenantContext.clear();
            }
        }
    }

    private DefaultSchemaSnapshot readDefaultSchemaAndEnsureDatabases(
            String defaultDb,
            List<TenantProperties.TenantDefinition> secondaryTenants
    ) throws SQLException {
        Map<String, String> ddls = new LinkedHashMap<>();
        Map<String, List<ColumnSpec>> columnsByTable = new LinkedHashMap<>();

        try (Connection conn = dataSource.getConnection(); Statement st = conn.createStatement()) {
            for (TenantProperties.TenantDefinition tenant : secondaryTenants) {
                try {
                    String tenantDb = validateIdentifier(tenant.database(), "database do tenant " + tenant.id());
                    st.execute("CREATE DATABASE IF NOT EXISTS `" + tenantDb
                            + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                } catch (Exception ex) {
                    log.warn("Não foi possível executar CREATE DATABASE para '{}' ({}): {}",
                            tenant.id(), tenant.database(), ex.getMessage());
                }
            }

            List<String> tables = new ArrayList<>();
            try (ResultSet rs = st.executeQuery(
                    "SHOW FULL TABLES FROM `" + defaultDb + "` WHERE Table_type = 'BASE TABLE'")) {
                while (rs.next()) {
                    tables.add(rs.getString(1));
                }
            }

            for (String table : tables) {
                String safeTable = validateIdentifier(table, "tabela");
                try (ResultSet rs = st.executeQuery("SHOW CREATE TABLE `" + defaultDb + "`.`" + safeTable + "`")) {
                    if (rs.next()) {
                        ddls.put(safeTable, rs.getString(2));
                    }
                }
            }

            columnsByTable.putAll(readColumnsByTable(conn, defaultDb));
        }

        return new DefaultSchemaSnapshot(ddls, columnsByTable);
    }

    private Map<String, List<ColumnSpec>> readColumnsByTable(Connection conn, String databaseName) throws SQLException {
        Map<String, List<ColumnSpec>> result = new LinkedHashMap<>();
        String sql = "SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA "
                + "FROM information_schema.COLUMNS "
                + "WHERE TABLE_SCHEMA = ? "
                + "ORDER BY TABLE_NAME, ORDINAL_POSITION";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, databaseName);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String table = rs.getString("TABLE_NAME").toLowerCase(Locale.ROOT);
                    ColumnSpec spec = new ColumnSpec(
                            rs.getString("COLUMN_NAME"),
                            rs.getString("COLUMN_TYPE"),
                            "YES".equalsIgnoreCase(rs.getString("IS_NULLABLE")),
                            rs.getString("COLUMN_DEFAULT"),
                            rs.getString("EXTRA")
                    );
                    result.computeIfAbsent(table, k -> new ArrayList<>()).add(spec);
                }
            }
        }
        return result;
    }

    private void syncTenantSchema(
            TenantProperties.TenantDefinition tenant,
            DefaultSchemaSnapshot snapshot
    ) throws SQLException {
        String tenantDb = validateIdentifier(tenant.database(), "database do tenant " + tenant.id());

        try (Connection conn = dataSource.getConnection(); Statement st = conn.createStatement()) {
            Set<String> existingTables = new LinkedHashSet<>();
            try (ResultSet rs = st.executeQuery(
                    "SHOW FULL TABLES FROM `" + tenantDb + "` WHERE Table_type = 'BASE TABLE'")) {
                while (rs.next()) {
                    existingTables.add(rs.getString(1).toLowerCase(Locale.ROOT));
                }
            }

            // 1. Cria tabelas ausentes
            List<Map.Entry<String, String>> missingTables = snapshot.tableDdls().entrySet().stream()
                    .filter(e -> !existingTables.contains(e.getKey().toLowerCase(Locale.ROOT)))
                    .toList();

            int createdTables = 0;
            if (!missingTables.isEmpty()) {
                st.execute("SET FOREIGN_KEY_CHECKS=0");
                try {
                    for (Map.Entry<String, String> entry : missingTables) {
                        st.execute(entry.getValue());
                        createdTables++;
                    }
                } finally {
                    st.execute("SET FOREIGN_KEY_CHECKS=1");
                }
            }

            // 2. Evita schema drift: sincroniza colunas novas adicionadas no banco padrão em tabelas já existentes
            Map<String, List<ColumnSpec>> tenantColsByTable = readColumnsByTable(conn, tenantDb);
            int addedColumns = 0;

            for (Map.Entry<String, List<ColumnSpec>> entry : snapshot.tableColumns().entrySet()) {
                String tableKey = entry.getKey();
                if (!existingTables.contains(tableKey)) {
                    continue; // tabela recém-criada acima já possui todas as colunas
                }
                List<ColumnSpec> targetCols = tenantColsByTable.getOrDefault(tableKey, List.of());
                Set<String> targetColNames = new LinkedHashSet<>();
                for (ColumnSpec col : targetCols) {
                    targetColNames.add(col.columnName().toLowerCase(Locale.ROOT));
                }

                for (ColumnSpec sourceCol : entry.getValue()) {
                    if (targetColNames.contains(sourceCol.columnName().toLowerCase(Locale.ROOT))) {
                        continue;
                    }
                    String safeTable = validateIdentifier(tableKey, "tabela");
                    String safeCol = validateIdentifier(sourceCol.columnName(), "coluna");
                    String alterSql = buildAddColumnSql(safeTable, safeCol, sourceCol);
                    try {
                        st.execute(alterSql);
                        addedColumns++;
                        log.info("Tenant '{}' ({}): adicionada coluna ausente `{}`.`{}` ({})",
                                tenant.id(), tenantDb, safeTable, safeCol, sourceCol.columnType());
                    } catch (SQLException ex) {
                        log.warn("Tenant '{}' ({}): falha ao adicionar coluna `{}`.`{}`: {}",
                                tenant.id(), tenantDb, safeTable, safeCol, ex.getMessage());
                    }
                }
            }

            if (createdTables == 0 && addedColumns == 0) {
                log.info("Tenant '{}' (database '{}') já está 100% sincronizado ({} tabelas).",
                        tenant.id(), tenantDb, snapshot.tableDdls().size());
            } else {
                log.info("Tenant '{}' (database '{}') sincronizado: {} tabela(s) criada(s), {} coluna(s) adicionada(s).",
                        tenant.id(), tenantDb, createdTables, addedColumns);
            }
        }
    }

    private static String buildAddColumnSql(String table, String column, ColumnSpec spec) {
        StringBuilder sb = new StringBuilder();
        sb.append("ALTER TABLE `").append(table).append("` ADD COLUMN `").append(column).append("` ")
                .append(spec.columnType());

        // Para colunas @Version em tabelas com dados legados, garante DEFAULT 0 seguro
        if ("version".equalsIgnoreCase(column) && spec.columnType().toLowerCase(Locale.ROOT).contains("bigint")) {
            sb.append(" NOT NULL DEFAULT 0");
            return sb.toString();
        }

        if (spec.columnDefault() != null) {
            String defVal = spec.columnDefault();
            if ("CURRENT_TIMESTAMP".equalsIgnoreCase(defVal)) {
                sb.append(spec.nullable() ? " NULL" : " NOT NULL").append(" DEFAULT CURRENT_TIMESTAMP");
            } else {
                String escaped = defVal.replace("'", "''");
                sb.append(spec.nullable() ? " NULL" : " NOT NULL").append(" DEFAULT '").append(escaped).append("'");
            }
        } else {
            // Se a coluna não tem DEFAULT no banco origem, adiciona como NULL para não falhar em tabelas já populadas
            sb.append(" NULL");
        }
        return sb.toString();
    }

    private static String validateIdentifier(String identifier, String label) {
        if (identifier == null || !SAFE_IDENTIFIER.matcher(identifier.trim()).matches()) {
            throw new IllegalArgumentException("Identificador SQL inválido para " + label + ": " + identifier);
        }
        return identifier.trim();
    }
}
