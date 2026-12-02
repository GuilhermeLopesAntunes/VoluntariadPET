package br.org.voluntariadpet.api.config.tenant;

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
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class TenantFilter extends OncePerRequestFilter {

    private final TenantProperties tenantProps;

    public TenantFilter(TenantProperties tenantProps) {
        this.tenantProps = tenantProps;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String tenantId = tenantProps.resolveTenantId(
                request.getHeader("Host"),
                request.getHeader("Origin"),
                request.getHeader("X-Tenant-Id")
        );
        TenantContext.setTenantId(tenantId);
        request.setAttribute("tenantId", tenantId);
        try {
            filterChain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
