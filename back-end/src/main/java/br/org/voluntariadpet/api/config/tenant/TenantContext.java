package br.org.voluntariadpet.api.config.tenant;

public final class TenantContext {

    public static final String DEFAULT_TENANT = "ong1";

    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void setTenantId(String id) {
        if (id == null || id.isBlank()) {
            CURRENT.remove();
            return;
        }
        CURRENT.set(id.trim().toLowerCase());
    }

    public static String getTenantId() {
        String id = CURRENT.get();
        return (id == null || id.isBlank()) ? DEFAULT_TENANT : id;
    }

    public static void clear() {
        CURRENT.remove();
    }
}
