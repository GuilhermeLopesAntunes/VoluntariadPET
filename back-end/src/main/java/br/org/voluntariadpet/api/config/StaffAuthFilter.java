package br.org.voluntariadpet.api.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class StaffAuthFilter extends OncePerRequestFilter {

    private final StaffTokenService tokenService;

    public StaffAuthFilter(StaffTokenService tokenService) {
        this.tokenService = tokenService;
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

        String staffId = tokenService.validateAndExtractStaffId(token);
        if (staffId == null) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"error\":\"Acesso restrito à equipe. Faça login novamente.\"}");
            return;
        }

        request.setAttribute("authenticatedStaffId", staffId);
        filterChain.doFilter(request, response);
    }

    private boolean isPublicRoute(String method, String path) {
        if (path.equals("/api/health")) return true;
        if (path.equals("/api/staff/login") && "POST".equalsIgnoreCase(method)) return true;
        if (path.equals("/api/staff/access-requests") && "POST".equalsIgnoreCase(method)) return true;
        if (path.equals("/api/staff/branding") && "GET".equalsIgnoreCase(method)) return true;
        if (path.equals("/api/staff/profile") && "GET".equalsIgnoreCase(method)) return true;

        if ("GET".equalsIgnoreCase(method)) {
            if (path.startsWith("/api/animals")) return true;
            if (path.startsWith("/api/foster-homes")) return true;
            if (path.startsWith("/api/fair/")) return true;
            if (path.startsWith("/api/post-adoption/")) return true;
            if (path.equals("/api/finance/pix-info")) return true;
            if (path.equals("/api/finance/quotas")) return true;
            if (path.startsWith("/api/finance/transparency/reports")) return true;
            return false;
        }

        if ("POST".equalsIgnoreCase(method)) {
            if (path.equals("/api/foster-homes")) return true;
            if (path.equals("/api/fair/adoptions")) return true;
            if (path.equals("/api/post-adoption/check-ins")) return true;
            if (path.equals("/api/post-adoption/sos-alerts")) return true;
            if (path.matches("^/api/finance/quotas/[^/]+/sponsor$")) return true;
            if (path.equals("/api/finance/telegram-bot/webhook")) return true;
        }

        return false;
    }
}
