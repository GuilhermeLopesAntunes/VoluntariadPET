package br.org.voluntariadpet.api.module.fair;

import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AddPenAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptedPetResponse;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.CreateFairPenRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.FairPenResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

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
    public ResponseEntity<List<AdoptedPetResponse>> listAdoptedPets() {
        return ResponseEntity.ok(fairAdoptionService.listAdoptedPets());
    }

    @PostMapping("/adoptions")
    public ResponseEntity<AdoptedPetResponse> confirmAdoption(@RequestBody AdoptAnimalRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(fairAdoptionService.confirmAdoption(req));
    }
}
