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
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class StaffAuthFilter extends OncePerRequestFilter {

    private final StaffTokenService tokenService;
    private final StaffMemberRepository staffMemberRepository;

    public StaffAuthFilter(StaffTokenService tokenService, StaffMemberRepository staffMemberRepository) {
        this.tokenService = tokenService;
        this.staffMemberRepository = staffMemberRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String method = request.getMethod();
        String path = request.getRequestURI();

        if ("OPTIONS".equalsIgnoreCase(method) || !path.startsWith("/api/") || isPublicRoute(method, path)) {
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

    private void writeJsonError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
    }

    private boolean isPublicRoute(String method, String path) {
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

    private boolean isAdminOnlyRoute(String method, String path) {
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
        return false;
    }
}
