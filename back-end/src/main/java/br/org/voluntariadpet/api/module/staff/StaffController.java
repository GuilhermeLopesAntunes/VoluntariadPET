package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.config.DataSeeder;
import br.org.voluntariadpet.api.module.staff.StaffDtos.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffSvc;
    private final ObjectProvider<DataSeeder> dataSeederProvider;
    private final boolean demoEnabled;

    public StaffController(
            StaffService staffSvc,
            ObjectProvider<DataSeeder> dataSeederProvider,
            @Value("${app.demo.enabled:false}") boolean demoEnabled
    ) {
        this.staffSvc = staffSvc;
        this.dataSeederProvider = dataSeederProvider;
        this.demoEnabled = demoEnabled;
    }

    @PostMapping("/reset-demo")
    public Map<String, String> resetDemoDatabase() {
        DataSeeder seeder = dataSeederProvider.getIfAvailable();
        if (!demoEnabled || seeder == null) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Restauração de dados de demonstração está desabilitada neste ambiente."
            );
        }
        seeder.resetAndReseedAll();
        return Map.of("status", "RESET_COMPLETE", "message", "Dados iniciais de demonstracao restaurados no MySQL.");
    }

    @PostMapping("/login")
    public LoginResponse authenticateVoluntario(
            @RequestBody LoginRequest payload,
            HttpServletRequest request
    ) {
        String clientIp = extractClientIp(request);
        return staffSvc.login(payload, clientIp);
    }

    @PostMapping("/access-requests")
    public AccessRequestResponse registrarSolicitacao(@RequestBody AccessRequestInput payload) {
        return staffSvc.createAccessRequest(payload);
    }

    @GetMapping("/access-requests")
    public List<AccessRequestResponse> listarSolicitacoesAcesso() {
        return staffSvc.listAccessRequests();
    }

    @PatchMapping("/access-requests/{requestId}/approve")
    public AccessRequestResponse aprovarSolicitacaoAcesso(
            @PathVariable String requestId,
            HttpServletRequest request
    ) {
        String reviewerId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.approveAccessRequest(requestId, reviewerId);
    }

    @PatchMapping("/access-requests/{requestId}/reject")
    public AccessRequestResponse recusarSolicitacaoAcesso(
            @PathVariable String requestId,
            HttpServletRequest request
    ) {
        String reviewerId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.rejectAccessRequest(requestId, reviewerId);
    }

    @GetMapping("/me")
    public StaffProfileResponse obterMeuPerfil(HttpServletRequest request) {
        String currentStaffId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.getProfileById(currentStaffId);
    }

    @PutMapping("/me")
    public StaffProfileResponse atualizarMeuPerfil(
            @RequestBody UpdateProfileRequest payload,
            HttpServletRequest request
    ) {
        String currentStaffId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.updateProfile(currentStaffId, currentStaffId, payload);
    }

    @GetMapping("/profile")
    public StaffProfileResponse obterPerfilAtivo(HttpServletRequest request) {
        String currentStaffId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.getProfileById(currentStaffId);
    }

    @PutMapping("/profile/{id}")
    public StaffProfileResponse atualizarPerfilVoluntario(
            @PathVariable String id,
            @RequestBody UpdateProfileRequest payload,
            HttpServletRequest request
    ) {
        String currentStaffId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.updateProfile(id, currentStaffId, payload);
    }

    @GetMapping("/branding")
    public BrandingConfigDto obterPersonalizacaoOng() {
        return staffSvc.getBrandingConfig();
    }

    @PutMapping("/branding")
    public BrandingConfigDto atualizarPersonalizacaoOng(@RequestBody BrandingConfigDto payload) {
        return staffSvc.updateBrandingConfig(payload);
    }

    @GetMapping("/members")
    public List<StaffMemberItemResponse> listarMembrosEquipe() {
        return staffSvc.listStaffMembers();
    }

    @PutMapping("/members/{memberId}")
    public StaffMemberItemResponse atualizarMembroEquipe(
            @PathVariable String memberId,
            @RequestBody UpdateMemberRequest payload
    ) {
        return staffSvc.updateStaffMember(memberId, payload);
    }

    @DeleteMapping("/members/{memberId}")
    public Map<String, String> removerMembroEquipe(
            @PathVariable String memberId,
            HttpServletRequest request
    ) {
        String currentStaffId = (String) request.getAttribute("authenticatedStaffId");
        return staffSvc.deleteStaffMember(memberId, currentStaffId);
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int commaIdx = forwarded.indexOf(',');
            return (commaIdx > 0 ? forwarded.substring(0, commaIdx) : forwarded).trim();
        }
        return request.getRemoteAddr();
    }
}
