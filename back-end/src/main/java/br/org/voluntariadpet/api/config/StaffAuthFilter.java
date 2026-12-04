package br.org.voluntariadpet.api.config;

import br.org.voluntariadpet.api.config.tenant.TenantContext;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.StaffRole;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriUtils;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class StaffAuthFilter extends OncePerRequestFilter {

    private static final long PUBLIC_WINDOW_SECONDS = 15L * 60L;

    private final StaffTokenService tokenService;
    private final StaffMemberRepository staffMemberRepository;
    private final LoginRateLimiter rateLimiter;

    public StaffAuthFilter(
            StaffTokenService tokenService,
            StaffMemberRepository staffMemberRepository,
            LoginRateLimiter rateLimiter
    ) {
        this.tokenService = tokenService;
        this.staffMemberRepository = staffMemberRepository;
        this.rateLimiter = rateLimiter;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String method = request.getMethod();
        String path = normalizeAndValidatePath(request.getRequestURI(), request.getContextPath());
        if (path == null) {
            writeJsonError(response, HttpServletResponse.SC_BAD_REQUEST, "Requisição com URI inválida.");
            return;
        }

        if ("OPTIONS".equalsIgnoreCase(method) || !path.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        if (isPublicRoute(method, path)) {
            try {
                enforcePublicRateLimitIfNeeded(method, path, request);
            } catch (ResponseStatusException ex) {
                writeJsonError(response, ex.getStatusCode().value(),
                        ex.getReason() != null ? ex.getReason() : "Muitas requisições. Tente novamente em instantes.");
                return;
            }
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        String token = (authHeader != null && authHeader.startsWith("Bearer "))
                ? authHeader.substring(7).trim()
                : null;

        StaffTokenService.TokenClaims claims = tokenService.validateAndExtractClaims(token);
        if (claims == null) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED, "Acesso restrito à equipe. Faça login novamente.");
            return;
        }

        if (!TenantContext.getTenantId().equals(claims.tenantId())) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED, "Token não pertence a esta organização. Faça login novamente.");
            return;
        }

        StaffMember member = staffMemberRepository.findById(claims.staffId()).orElse(null);
        if (member == null || !member.isActive() || member.getTokenVersion() != claims.tokenVersion()) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED, "Sessão expirada ou revogada. Faça login novamente.");
            return;
        }

        StaffRole role = member.getSystemRole() != null ? member.getSystemRole() : StaffRole.VOLUNTEER;
        if (isAdminOnlyRoute(method, path) && role != StaffRole.ADMIN) {
            writeJsonError(response, HttpServletResponse.SC_FORBIDDEN, "Permissão restrita a administradores da ONG.");
            return;
        }

        request.setAttribute("authenticatedStaffId", member.getId());
        request.setAttribute("authenticatedStaffRole", role.name());
        filterChain.doFilter(request, response);
    }

    private void enforcePublicRateLimitIfNeeded(String method, String path, HttpServletRequest request) {
        if (!"POST".equalsIgnoreCase(method)) {
            return;
        }
        String tenantId = TenantContext.getTenantId();
        String clientIp = ClientIpResolver.extractClientIp(request);

        if (path.equals("/api/staff/access-requests")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|access-req|" + clientIp,
                    5,
                    PUBLIC_WINDOW_SECONDS,
                    "Limite de solicitações de acesso atingido."
            );
        } else if (path.equals("/api/fair/adoptions")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|adoptions|" + clientIp,
                    10,
                    PUBLIC_WINDOW_SECONDS,
                    "Muitos registros de adoção enviados em sequência."
            );
        } else if (path.matches("^/api/finance/quotas/[^/]+/sponsor$")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|sponsor|" + clientIp,
                    15,
                    PUBLIC_WINDOW_SECONDS,
                    "Muitas contribuições enviadas em sequência."
            );
        } else if (path.equals("/api/foster-homes")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|foster|" + clientIp,
                    10,
                    PUBLIC_WINDOW_SECONDS,
                    "Muitos cadastros de lar temporário enviados em sequência."
            );
        } else if (path.equals("/api/post-adoption/check-ins")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|checkins|" + clientIp,
                    15,
                    PUBLIC_WINDOW_SECONDS,
                    "Muitos check-ins enviados em sequência."
            );
        } else if (path.equals("/api/post-adoption/sos-alerts")) {
            rateLimiter.checkAndConsumePublicAction(
                    "pub|" + tenantId + "|sos|" + clientIp,
                    10,
                    PUBLIC_WINDOW_SECONDS,
                    "Muitos alertas SOS enviados em sequência."
            );
        }
    }

    private void writeJsonError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        String safeMessage = message == null ? "" : message.replace("\\", "\\\\").replace("\"", "\\\"");
        response.getWriter().write("{\"error\":\"" + safeMessage + "\"}");
    }

    /**
     * Bloqueia tentativas de bypass de roteamento via matrix parameters (;), barras duplicadas (//),
     * path traversal (..) ou percent-encoding malicioso (%2f, %2e, %3b, %5c, %00) e decodifica
     * segmentos legítimos (como %61 -> 'a') antes da avaliação de rotas públicas/ADMIN.
     */
    public static String normalizeAndValidatePath(String rawUri, String contextPath) {
        if (rawUri == null || rawUri.isBlank()) {
            return null;
        }
        String lowerRaw = rawUri.toLowerCase(Locale.ROOT);
        if (lowerRaw.contains(";")
                || lowerRaw.contains("\\")
                || lowerRaw.contains("//")
                || lowerRaw.contains("..")
                || lowerRaw.contains("\0")
                || lowerRaw.contains("%3b")
                || lowerRaw.contains("%2f")
                || lowerRaw.contains("%5c")
                || lowerRaw.contains("%2e")
                || lowerRaw.contains("%00")) {
            return null;
        }

        String decoded;
        try {
            decoded = UriUtils.decode(rawUri, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            return null;
        }

        if (decoded.contains(";")
                || decoded.contains("\\")
                || decoded.contains("//")
                || decoded.contains("..")
                || decoded.contains("\0")) {
            return null;
        }

        String path = decoded;
        if (contextPath != null && !contextPath.isBlank() && path.startsWith(contextPath)) {
            path = path.substring(contextPath.length());
        }
        if (path.length() > 1 && path.endsWith("/")) {
            path = path.substring(0, path.length() - 1);
        }
        return path;
    }

    public static boolean isPublicRoute(String method, String path) {
        if ("GET".equalsIgnoreCase(method)) {
            if (path.equals("/api/health")) return true;
            if (path.equals("/api/staff/branding")) return true;
            if (path.equals("/api/animals") || path.startsWith("/api/animals/")) return true;
            if (path.equals("/api/fair/pens") || path.startsWith("/api/fair/pens/")) return true;
            if (path.equals("/api/post-adoption/journey-phases")) return true;
            if (path.equals("/api/finance/pix-info")) return true;
            if (path.equals("/api/finance/quotas")) return true;
            if (path.equals("/api/finance/transparency/reports") || path.startsWith("/api/finance/transparency/reports/")) return true;
            return false;
        }

        if ("POST".equalsIgnoreCase(method)) {
            if (path.equals("/api/staff/login")) return true;
            if (path.equals("/api/staff/access-requests")) return true;
            if (path.equals("/api/foster-homes")) return true;
            if (path.equals("/api/fair/adoptions")) return true;
            if (path.equals("/api/post-adoption/check-ins")) return true;
            if (path.equals("/api/post-adoption/sos-alerts")) return true;
            if (path.matches("^/api/finance/quotas/[^/]+/sponsor$")) return true;
            if (path.equals("/api/finance/telegram-bot/webhook")) return true;
            return false;
        }

        return false;
    }

    public static boolean isAdminOnlyRoute(String method, String path) {
        boolean isWriteMethod = "POST".equalsIgnoreCase(method)
                || "PUT".equalsIgnoreCase(method)
                || "PATCH".equalsIgnoreCase(method)
                || "DELETE".equalsIgnoreCase(method);

        if (path.equals("/api/staff/members") || path.startsWith("/api/staff/members/")) {
            return true;
        }
        if (path.equals("/api/staff/access-requests") || path.startsWith("/api/staff/access-requests/")) {
            return !"POST".equalsIgnoreCase(method);
        }
        if (path.equals("/api/staff/branding") && "PUT".equalsIgnoreCase(method)) {
            return true;
        }
        if (path.equals("/api/staff/reset-demo") && "POST".equalsIgnoreCase(method)) {
            return true;
        }
        if (path.equals("/api/finance/telegram-bot") || path.startsWith("/api/finance/telegram-bot/")) {
            return !(path.equals("/api/finance/telegram-bot/webhook") && "POST".equalsIgnoreCase(method));
        }

        // Gestão financeira (cotas, meses contábeis, receitas e despesas): restrita a ADMIN
        if ((path.equals("/api/finance/quotas") || path.startsWith("/api/finance/quotas/")) && isWriteMethod) {
            return !(path.matches("^/api/finance/quotas/[^/]+/sponsor$") && "POST".equalsIgnoreCase(method));
        }
        if (path.startsWith("/api/finance/transparency/") && isWriteMethod) {
            return true;
        }

        // Operações destrutivas e alteração estrutural de cadastros: restritas a ADMIN
        if (path.startsWith("/api/animals/") && "DELETE".equalsIgnoreCase(method)) {
            return true;
        }
        if (path.matches("^/api/fair/pens/[^/]+$") && "DELETE".equalsIgnoreCase(method)) {
            return true;
        }
        if (path.matches("^/api/foster-homes/[^/]+$")
                && ("PUT".equalsIgnoreCase(method) || "DELETE".equalsIgnoreCase(method))) {
            return true;
        }
        if (path.startsWith("/api/post-adoption/check-ins/") && "DELETE".equalsIgnoreCase(method)) {
            return true;
        }
        if (path.startsWith("/api/post-adoption/sos-alerts/") && "DELETE".equalsIgnoreCase(method)) {
            return true;
        }

        return false;
    }
}
