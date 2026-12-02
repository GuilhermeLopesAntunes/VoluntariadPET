package br.org.voluntariadpet.api.config.tenant;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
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

        String defaultDb = validateIdentifier(defaultTenant.database(), "database padrão");

        Map<String, String> defaultTableDdls;
        try {
            TenantContext.setTenantId(defaultTenantId);
            defaultTableDdls = readDefaultSchemaAndEnsureDatabases(defaultDb, secondaryTenants);
        } catch (SQLException ex) {
            log.error("Erro ao inspecionar schema do tenant padrão '{}': {}", defaultTenantId, ex.getMessage(), ex);
            return;
        } finally {
            TenantContext.clear();
        }

        if (defaultTableDdls.isEmpty()) {
            log.warn("Nenhuma tabela encontrada no banco padrão '{}' para replicar nos tenants secundários.", defaultDb);
            return;
        }

        for (TenantProperties.TenantDefinition tenant : secondaryTenants) {
            try {
                TenantContext.setTenantId(tenant.id());
                syncTenantTables(tenant, defaultTableDdls);
            } catch (Exception ex) {
                log.error("Falha ao sincronizar schema do tenant '{}' (database '{}'): {}",
                        tenant.id(), tenant.database(), ex.getMessage());
            } finally {
                TenantContext.clear();
            }
        }
    }

    private Map<String, String> readDefaultSchemaAndEnsureDatabases(
            String defaultDb,
            List<TenantProperties.TenantDefinition> secondaryTenants
    ) throws SQLException {
        Map<String, String> ddls = new LinkedHashMap<>();

        try (Connection conn = dataSource.getConnection(); Statement st = conn.createStatement()) {
            for (TenantProperties.TenantDefinition tenant : secondaryTenants) {
                String tenantDb = validateIdentifier(tenant.database(), "database do tenant " + tenant.id());
                try {
                    st.execute("CREATE DATABASE IF NOT EXISTS `" + tenantDb
                            + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
                } catch (SQLException ex) {
                    log.warn("Não foi possível executar CREATE DATABASE para '{}' ({}): {}",
                            tenant.id(), tenantDb, ex.getMessage());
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
        }

        return ddls;
    }

    private void syncTenantTables(
            TenantProperties.TenantDefinition tenant,
            Map<String, String> defaultTableDdls
    ) throws SQLException {
        String tenantDb = validateIdentifier(tenant.database(), "database do tenant " + tenant.id());

        try (Connection conn = dataSource.getConnection(); Statement st = conn.createStatement()) {
            Set<String> existingTables = new LinkedHashSet<>();
            try (ResultSet rs = st.executeQuery(
                    "SHOW FULL TABLES FROM `" + tenantDb + "` WHERE Table_type = 'BASE TABLE'")) {
                while (rs.next()) {
                    existingTables.add(rs.getString(1).toLowerCase());
                }
            }

            List<Map.Entry<String, String>> missing = defaultTableDdls.entrySet().stream()
                    .filter(e -> !existingTables.contains(e.getKey().toLowerCase()))
                    .toList();

            if (missing.isEmpty()) {
                log.info("Tenant '{}' (database '{}') já possui todas as {} tabelas sincronizadas.",
                        tenant.id(), tenantDb, defaultTableDdls.size());
                return;
            }

            st.execute("SET FOREIGN_KEY_CHECKS=0");
            try {
                for (Map.Entry<String, String> entry : missing) {
                    st.execute(entry.getValue());
                }
            } finally {
                st.execute("SET FOREIGN_KEY_CHECKS=1");
            }

            log.info("Tenant '{}' (database '{}') sincronizado: {} tabela(s) criada(s).",
                    tenant.id(), tenantDb, missing.size());
        }
    }

    private static String validateIdentifier(String identifier, String label) {
        if (identifier == null || !SAFE_IDENTIFIER.matcher(identifier.trim()).matches()) {
            throw new IllegalArgumentException("Identificador SQL inválido para " + label + ": " + identifier);
        }
        return identifier.trim();
    }
}
