package br.org.voluntariadpet.api.config.tenant;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import jakarta.annotation.PreDestroy;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;

@Configuration
public class TenantDataSourceConfig {

    private static final Logger log = LoggerFactory.getLogger(TenantDataSourceConfig.class);

    private final List<HikariDataSource> managedPools = new CopyOnWriteArrayList<>();

    @Bean
    @Primary
    public DataSource dataSource(
            TenantProperties tenantProps,
            @Value("${spring.datasource.url}") String baseUrl,
            @Value("${spring.datasource.username}") String username,
            @Value("${spring.datasource.password}") String password
    ) {
        Map<Object, Object> targetDataSources = new LinkedHashMap<>();
        DataSource defaultDataSource = null;

        for (TenantProperties.TenantDefinition tenant : tenantProps.getTenants()) {
            String tenantUrl = replaceDatabaseInJdbcUrl(baseUrl, tenant.database());

            HikariConfig hikari = new HikariConfig();
            hikari.setJdbcUrl(tenantUrl);
            hikari.setUsername(username);
            hikari.setPassword(password);
            hikari.setDriverClassName("com.mysql.cj.jdbc.Driver");
            hikari.setPoolName("hikari-" + tenant.id());
            // Otimizado para Aiven MySQL Free + Render Free (512 MB RAM) com múltiplos tenants
            hikari.setMaximumPoolSize(3);
            hikari.setMinimumIdle(1);
            hikari.setMaxLifetime(600_000L);
            hikari.setKeepaliveTime(120_000L);
            hikari.setIdleTimeout(300_000L);
            hikari.setConnectionTimeout(15_000L);
            // Permite criar o pool mesmo se o database do tenant secundário ainda for criado pelo TenantSchemaInitializer
            hikari.setInitializationFailTimeout(-1);

            HikariDataSource ds = new HikariDataSource(hikari);
            managedPools.add(ds);
            targetDataSources.put(tenant.id(), ds);

            if (tenant.id().equals(tenantProps.getDefaultTenantId())) {
                defaultDataSource = ds;
            }
        }

        if (defaultDataSource == null && !targetDataSources.isEmpty()) {
            defaultDataSource = (DataSource) targetDataSources.values().iterator().next();
        }

        AbstractRoutingDataSource routingDataSource = new AbstractRoutingDataSource() {
            @Override
            protected Object determineCurrentLookupKey() {
                return TenantContext.getTenantId();
            }
        };
        routingDataSource.setTargetDataSources(targetDataSources);
        routingDataSource.setDefaultTargetDataSource(defaultDataSource);
        routingDataSource.afterPropertiesSet();
        return routingDataSource;
    }

    @PreDestroy
    public void closeAllPools() {
        for (HikariDataSource ds : managedPools) {
            try {
                if (!ds.isClosed()) {
                    ds.close();
                }
            } catch (Exception ex) {
                log.warn("Erro ao encerrar pool Hikari '{}': {}", ds.getPoolName(), ex.getMessage());
            }
        }
        managedPools.clear();
    }

    public static String replaceDatabaseInJdbcUrl(String jdbcUrl, String newDbName) {
        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            throw new IllegalArgumentException("JDBC URL não pode ser vazia.");
        }
        if (newDbName == null || newDbName.isBlank()) {
            throw new IllegalArgumentException("Nome do banco de dados do tenant não pode ser vazio.");
        }
        String cleanDb = newDbName.trim();
        int queryIdx = jdbcUrl.indexOf('?');
        String prefix = queryIdx >= 0 ? jdbcUrl.substring(0, queryIdx) : jdbcUrl;
        String query = queryIdx >= 0 ? jdbcUrl.substring(queryIdx) : "";

        int lastSlash = prefix.lastIndexOf('/');
        if (lastSlash < 0) {
            throw new IllegalArgumentException("JDBC URL inválida (sem separador de database): " + jdbcUrl);
        }

        return prefix.substring(0, lastSlash + 1) + cleanDb + query;
    }
}
