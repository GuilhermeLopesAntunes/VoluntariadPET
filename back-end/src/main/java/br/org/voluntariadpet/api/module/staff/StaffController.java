package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.config.DataSeeder;
import br.org.voluntariadpet.api.module.staff.StaffDtos.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/staff")
public class StaffController {

    private final StaffService staffSvc;
    private final DataSeeder dataSeeder;

    public StaffController(StaffService staffSvc, DataSeeder dataSeeder) {
        this.staffSvc = staffSvc;
        this.dataSeeder = dataSeeder;
    }

    @PostMapping("/reset-demo")
    public Map<String, String> resetDemoDatabase() {
        dataSeeder.resetAndReseedAll();
        return Map.of("status", "RESET_COMPLETE", "message", "Dados iniciais de demonstracao restaurados no MySQL.");
    }

    @PostMapping("/login")
    public LoginResponse authenticateVoluntario(@RequestBody LoginRequest payload) {
        return staffSvc.login(payload);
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
    public AccessRequestResponse aprovarSolicitacaoAcesso(@PathVariable String requestId) {
        return staffSvc.approveAccessRequest(requestId);
    }

    @PatchMapping("/access-requests/{requestId}/reject")
    public AccessRequestResponse recusarSolicitacaoAcesso(@PathVariable String requestId) {
        return staffSvc.rejectAccessRequest(requestId);
    }

    @GetMapping("/profile")
    public StaffProfileResponse obterPerfilAtivo() {
        return staffSvc.getPrimaryProfile();
    }

    @PutMapping("/profile/{id}")
    public StaffProfileResponse atualizarPerfilVoluntario(
            @PathVariable String id,
            @RequestBody UpdateProfileRequest payload
    ) {
        return staffSvc.updateProfile(id, payload);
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
}
