package br.org.voluntariadpet.api.config;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Resolve o endereço IP do cliente de forma resiliente a spoofing de cabeçalhos
 * quando a API roda atrás de um proxy reverso confiável (ex.: Render / Caddy).
 *
 * Proxies padrão anexam o IP real do peer TCP ao final (direita) de X-Forwarded-For;
 * usar o primeiro elemento (esquerda) permite que o atacante forje valores arbitrários.
 */
public final class ClientIpResolver {

    private static final int MAX_IP_LENGTH = 64;

    private ClientIpResolver() {
    }

    public static String extractClientIp(HttpServletRequest request) {
        if (request == null) {
            return "unknown";
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        String resolved = extractRightmostForwardedIp(forwarded);
        if (resolved == null || resolved.isBlank()) {
            resolved = request.getRemoteAddr();
        }
        if (resolved == null || resolved.isBlank()) {
            return "unknown";
        }
        String clean = resolved.trim();
        return clean.length() > MAX_IP_LENGTH ? clean.substring(0, MAX_IP_LENGTH) : clean;
    }

    public static String extractRightmostForwardedIp(String forwardedHeader) {
        if (forwardedHeader == null || forwardedHeader.isBlank()) {
            return null;
        }
        String[] parts = forwardedHeader.split(",");
        for (int i = parts.length - 1; i >= 0; i--) {
            String candidate = parts[i].trim();
            if (!candidate.isBlank()) {
                return candidate.length() > MAX_IP_LENGTH
                        ? candidate.substring(0, MAX_IP_LENGTH)
                        : candidate;
            }
        }
        return null;
    }
}
