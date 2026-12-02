package br.org.voluntariadpet.api.module.postadoption;

import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.CreatePetCheckInRequest;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.CreateSosAlertRequest;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.JourneyPhaseResponse;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.PetCheckInResponse;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.SosAlertResponse;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/post-adoption")
@RequiredArgsConstructor
public class PostAdoptionController {

    private final PostAdoptionService postAdoptionService;

    @GetMapping("/journey-phases")
    public ResponseEntity<List<JourneyPhaseResponse>> listJourneyPhases() {
        return ResponseEntity.ok(postAdoptionService.listJourneyPhases());
    }

    @GetMapping("/check-ins")
    public ResponseEntity<List<PetCheckInResponse>> listRecentCheckIns() {
        return ResponseEntity.ok(postAdoptionService.listRecentCheckIns());
    }

    @PostMapping("/check-ins")
    public ResponseEntity<PetCheckInResponse> createPetCheckIn(@RequestBody CreatePetCheckInRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postAdoptionService.createPetCheckIn(req));
    }

    @GetMapping("/sos-alerts")
    public ResponseEntity<List<SosAlertResponse>> listActiveSosAlerts() {
        return ResponseEntity.ok(postAdoptionService.listActiveSosAlerts());
    }

    @PostMapping("/sos-alerts")
    public ResponseEntity<SosAlertResponse> createSosAlert(@RequestBody CreateSosAlertRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(postAdoptionService.createSosAlert(req));
    }

    @PatchMapping("/sos-alerts/{alertId}/resolve")
    public ResponseEntity<SosAlertResponse> resolveSosAlert(
            @PathVariable String alertId,
            HttpServletRequest request
    ) {
        String staffId = (String) request.getAttribute("authenticatedStaffId");
        return ResponseEntity.ok(postAdoptionService.resolveSosAlert(alertId, staffId));
    }

    @DeleteMapping("/check-ins/{checkInId}")
    public ResponseEntity<Map<String, String>> deletePetCheckIn(@PathVariable String checkInId) {
        postAdoptionService.deletePetCheckIn(checkInId);
        return ResponseEntity.ok(Map.of("deletedId", checkInId, "status", "DELETED"));
    }

    @DeleteMapping("/sos-alerts/{alertId}")
    public ResponseEntity<Map<String, String>> deleteSosAlert(@PathVariable String alertId) {
        postAdoptionService.deleteSosAlert(alertId);
        return ResponseEntity.ok(Map.of("deletedId", alertId, "status", "DELETED"));
    }
}
