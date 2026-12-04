package br.org.voluntariadpet.api.config.tenant;

import java.util.Locale;

public final class TenantContext {

    public static final String DEFAULT_TENANT = "ong1";

    private static volatile String activeDefaultTenant = DEFAULT_TENANT;
    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void setDefaultTenantId(String id) {
        if (id == null || id.isBlank()) {
            activeDefaultTenant = DEFAULT_TENANT;
            return;
        }
        activeDefaultTenant = id.trim().toLowerCase(Locale.ROOT);
    }

    public static String getDefaultTenantId() {
        return activeDefaultTenant;
    }

    public static void setTenantId(String id) {
        if (id == null || id.isBlank()) {
            CURRENT.remove();
            return;
        }
        CURRENT.set(id.trim().toLowerCase(Locale.ROOT));
    }

    public static String getTenantId() {
        String id = CURRENT.get();
        return (id == null || id.isBlank()) ? activeDefaultTenant : id;
    }

    public static void clear() {
        CURRENT.remove();
    }
}
