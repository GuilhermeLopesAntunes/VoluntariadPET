package br.org.voluntariadpet.api.config.tenant;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PostConstruct;
import java.net.URI;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class TenantProperties {

    private static final Logger log = LoggerFactory.getLogger(TenantProperties.class);

    public record TenantDefinition(String id, String database, List<String> hosts) {
    }

    private final String tenantsJson;
    private final String defaultTenantId;
    private final String baseDatasourceUrl;
    private final ObjectMapper objectMapper;

    private List<TenantDefinition> tenants = List.of();
    private Map<String, TenantDefinition> tenantsById = Map.of();
    private Map<String, String> hostToTenantId = Map.of();

    @Autowired
    public TenantProperties(
            @Value("${app.tenants.json:}") String tenantsJson,
            @Value("${app.tenants.default-id:ong1}") String defaultTenantId,
            @Value("${spring.datasource.url}") String baseDatasourceUrl,
            ObjectMapper objectMapper
    ) {
        this.tenantsJson = tenantsJson != null ? tenantsJson.trim() : "";
        this.defaultTenantId = (defaultTenantId == null || defaultTenantId.isBlank())
                ? TenantContext.DEFAULT_TENANT
                : defaultTenantId.trim().toLowerCase(Locale.ROOT);
        this.baseDatasourceUrl = baseDatasourceUrl != null ? baseDatasourceUrl.trim() : "";
        this.objectMapper = objectMapper;
    }

    @PostConstruct
    public void init() {
        List<TenantDefinition> parsed;
        if (tenantsJson.isBlank()) {
            String defaultDb = extractDatabaseName(baseDatasourceUrl);
            parsed = List.of(
                    new TenantDefinition(defaultTenantId, defaultDb, List.of("localhost", "127.0.0.1")),
                    new TenantDefinition("ong2", "voluntariadpet_ong2", List.of("ong2.localhost"))
            );
            log.info("APP_TENANTS_JSON vazio — inicializados 2 tenants padrão: {} ({}) e ong2 (voluntariadpet_ong2)",
                    defaultTenantId, defaultDb);
        } else {
            try {
                List<TenantDefinition> raw = objectMapper.readValue(
                        tenantsJson,
                        new TypeReference<List<TenantDefinition>>() {
                        }
                );
                if (raw == null || raw.isEmpty()) {
                    throw new IllegalStateException("APP_TENANTS_JSON não pode ser uma lista vazia.");
                }
                parsed = new ArrayList<>();
                for (TenantDefinition def : raw) {
                    if (def == null || def.id() == null || def.id().isBlank()
                            || def.database() == null || def.database().isBlank()) {
                        throw new IllegalStateException("Cada tenant em APP_TENANTS_JSON deve conter 'id' e 'database' válidos.");
                    }
                    String normalizedId = def.id().trim().toLowerCase(Locale.ROOT);
                    List<String> normalizedHosts = def.hosts() == null
                            ? List.of()
                            : def.hosts().stream()
                                    .filter(h -> h != null && !h.isBlank())
                                    .map(h -> normalizeHost(h))
                                    .filter(h -> !h.isBlank())
                                    .toList();
                    parsed.add(new TenantDefinition(normalizedId, def.database().trim(), normalizedHosts));
                }
                log.info("Carregados {} tenant(s) a partir de APP_TENANTS_JSON.", parsed.size());
            } catch (IllegalStateException ex) {
                throw ex;
            } catch (Exception ex) {
                throw new IllegalStateException("Falha ao fazer parse de app.tenants.json (APP_TENANTS_JSON): " + ex.getMessage(), ex);
            }
        }

        Map<String, TenantDefinition> byId = new LinkedHashMap<>();
        Map<String, String> byHost = new LinkedHashMap<>();
        for (TenantDefinition def : parsed) {
            byId.put(def.id(), def);
            if (def.hosts() != null) {
                for (String host : def.hosts()) {
                    String norm = normalizeHost(host);
                    if (!norm.isBlank()) {
                        byHost.putIfAbsent(norm, def.id());
                    }
                }
            }
        }

        if (!byId.containsKey(defaultTenantId)) {
            throw new IllegalStateException(
                    "Tenant padrão '" + defaultTenantId + "' não encontrado em APP_TENANTS_JSON."
            );
        }

        this.tenants = Collections.unmodifiableList(parsed);
        this.tenantsById = Collections.unmodifiableMap(byId);
        this.hostToTenantId = Collections.unmodifiableMap(byHost);
    }

    public List<TenantDefinition> getTenants() {
        return tenants;
    }

    public String getDefaultTenantId() {
        return defaultTenantId;
    }

    public TenantDefinition getTenant(String id) {
        if (id == null || id.isBlank()) {
            return tenantsById.get(defaultTenantId);
        }
        return tenantsById.get(id.trim().toLowerCase(Locale.ROOT));
    }

    public boolean isKnownTenant(String id) {
        if (id == null || id.isBlank()) {
            return false;
        }
        return tenantsById.containsKey(id.trim().toLowerCase(Locale.ROOT));
    }

    public String resolveTenantId(String hostHeader, String originHeader, String tenantHeader) {
        if (tenantHeader != null && !tenantHeader.isBlank()) {
            String candidate = tenantHeader.trim().toLowerCase(Locale.ROOT);
            if (isKnownTenant(candidate)) {
                return candidate;
            }
        }

        String originHost = extractHostnameFromOrigin(originHeader);
        if (!originHost.isBlank()) {
            String matched = hostToTenantId.get(originHost);
            if (matched != null) {
                return matched;
            }
        }

        String requestHost = normalizeHost(hostHeader);
        if (!requestHost.isBlank()) {
            String matched = hostToTenantId.get(requestHost);
            if (matched != null) {
                return matched;
            }
        }

        return defaultTenantId;
    }

    static String extractDatabaseName(String jdbcUrl) {
        if (jdbcUrl == null || jdbcUrl.isBlank()) {
            return "voluntariadpet_db";
        }
        int queryIdx = jdbcUrl.indexOf('?');
        String withoutQuery = queryIdx >= 0 ? jdbcUrl.substring(0, queryIdx) : jdbcUrl;
        int lastSlash = withoutQuery.lastIndexOf('/');
        if (lastSlash < 0 || lastSlash == withoutQuery.length() - 1) {
            return "voluntariadpet_db";
        }
        return withoutQuery.substring(lastSlash + 1).trim();
    }

    private static String extractHostnameFromOrigin(String originHeader) {
        if (originHeader == null || originHeader.isBlank()) {
            return "";
        }
        try {
            URI uri = URI.create(originHeader.trim());
            if (uri.getHost() != null && !uri.getHost().isBlank()) {
                return uri.getHost().trim().toLowerCase(Locale.ROOT);
            }
        } catch (Exception ignored) {
        }
        return normalizeHost(originHeader);
    }

    private static String normalizeHost(String rawHost) {
        if (rawHost == null || rawHost.isBlank()) {
            return "";
        }
        String value = rawHost.trim().toLowerCase(Locale.ROOT);
        int schemeIdx = value.indexOf("://");
        if (schemeIdx >= 0) {
            value = value.substring(schemeIdx + 3);
        }
        int slashIdx = value.indexOf('/');
        if (slashIdx >= 0) {
            value = value.substring(0, slashIdx);
        }
        int colonIdx = value.indexOf(':');
        if (colonIdx >= 0) {
            value = value.substring(0, colonIdx);
        }
        return value.trim();
    }
}
