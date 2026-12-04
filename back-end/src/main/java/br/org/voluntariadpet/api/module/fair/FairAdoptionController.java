package br.org.voluntariadpet.api.module.fair;

import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AddPenAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptedPetResponse;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.CreateFairPenRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.FairPenResponse;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/fair")
@RequiredArgsConstructor
public class FairAdoptionController {

    private final FairAdoptionService fairAdoptionService;

    @GetMapping("/pens")
    public ResponseEntity<List<FairPenResponse>> listFairPens() {
        return ResponseEntity.ok(fairAdoptionService.listFairPens());
    }

    @GetMapping("/pens/by-number/{number}")
    public ResponseEntity<FairPenResponse> getFairPenByNumber(@PathVariable String number) {
        return ResponseEntity.ok(fairAdoptionService.getFairPenByNumber(number));
    }

    @PostMapping("/pens")
    public ResponseEntity<FairPenResponse> createFairPen(@RequestBody CreateFairPenRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fairAdoptionService.createFairPen(req));
    }

    @PutMapping("/pens/{penId}")
    public ResponseEntity<FairPenResponse> updateFairPen(
            @PathVariable String penId,
            @RequestBody CreateFairPenRequest req
    ) {
        return ResponseEntity.ok(fairAdoptionService.updateFairPen(penId, req));
    }

    @DeleteMapping("/pens/{penId}")
    public ResponseEntity<Map<String, String>> deleteFairPen(@PathVariable String penId) {
        fairAdoptionService.deleteFairPen(penId);
        return ResponseEntity.ok(Map.of("deletedId", penId, "status", "DELETED"));
    }

    @PutMapping("/pens/{penId}/animals/{penAnimalId}")
    public ResponseEntity<FairPenResponse> updatePenAnimalDifferentiation(
            @PathVariable String penId,
            @PathVariable String penAnimalId,
            @RequestBody AddPenAnimalRequest req
    ) {
        return ResponseEntity.ok(fairAdoptionService.updatePenAnimalDifferentiation(penId, penAnimalId, req));
    }

    @PostMapping("/pens/{penId}/animals")
    public ResponseEntity<FairPenResponse> addAnimalToPen(
            @PathVariable String penId,
            @RequestBody AddPenAnimalRequest req
    ) {
        return ResponseEntity.ok(fairAdoptionService.addAnimalToPen(penId, req));
    }

    @DeleteMapping("/pens/{penId}/animals/{penAnimalId}")
    public ResponseEntity<FairPenResponse> removeAnimalFromPen(
            @PathVariable String penId,
            @PathVariable String penAnimalId
    ) {
        return ResponseEntity.ok(fairAdoptionService.removeAnimalFromPen(penId, penAnimalId));
    }

    @GetMapping("/adoptions")
    public ResponseEntity<List<AdoptedPetResponse>> listAdoptedPets(HttpServletRequest request) {
        boolean isAdmin = "ADMIN".equals(request.getAttribute("authenticatedStaffRole"));
        return ResponseEntity.ok(fairAdoptionService.listAdoptedPets(isAdmin));
    }

    @PostMapping("/adoptions")
    public ResponseEntity<AdoptedPetResponse> confirmAdoption(@RequestBody AdoptAnimalRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fairAdoptionService.confirmAdoption(req));
    }
}
