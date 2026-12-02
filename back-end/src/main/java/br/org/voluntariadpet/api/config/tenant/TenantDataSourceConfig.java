package br.org.voluntariadpet.api.config.tenant;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.datasource.lookup.AbstractRoutingDataSource;

@Configuration
public class TenantDataSourceConfig {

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
            hikari.setMaximumPoolSize(4);
            hikari.setMinimumIdle(1);
            // Permite criar o pool mesmo se o database do tenant secundário ainda for criado pelo TenantSchemaInitializer
            hikari.setInitializationFailTimeout(-1);

            HikariDataSource ds = new HikariDataSource(hikari);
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
