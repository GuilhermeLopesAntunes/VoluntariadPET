package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.config.DataSeeder;
import br.org.voluntariadpet.api.domain.entity.StaffAccessRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.*;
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
    public StaffAccessRequest registrarSolicitacao(@RequestBody AccessRequestInput payload) {
        return staffSvc.createAccessRequest(payload);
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
}
