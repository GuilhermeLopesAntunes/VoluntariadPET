package br.org.voluntariadpet.api.module.foster;

import br.org.voluntariadpet.api.module.foster.FosterDtos.*;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/foster-homes")
public class FosterHomeController {

    private final FosterHomeService fosterSvc;

    public FosterHomeController(FosterHomeService fosterSvc) {
        this.fosterSvc = fosterSvc;
    }

    @GetMapping
    public List<FosterHomeResponse> listarLaresTemporarios() {
        return fosterSvc.listFosterHomes();
    }

    @PostMapping
    public FosterHomeResponse registrarLarTemporario(@RequestBody CreateFosterHomeRequest payload) {
        return fosterSvc.createFosterHome(payload);
    }

    @PutMapping("/{homeId}")
    public FosterHomeResponse atualizarLarTemporario(
            @PathVariable String homeId,
            @RequestBody CreateFosterHomeRequest payload
    ) {
        return fosterSvc.updateFosterHome(homeId, payload);
    }

    @DeleteMapping("/{homeId}")
    public Map<String, String> excluirLarTemporario(@PathVariable String homeId) {
        return fosterSvc.deleteFosterHome(homeId);
    }

    @PostMapping("/{homeId}/allocations")
    public FosterHomeResponse alocarAnimalNoLar(
            @PathVariable String homeId,
            @RequestBody AllocateAnimalRequest payload
    ) {
        return fosterSvc.allocateAnimal(homeId, payload);
    }

    @DeleteMapping("/{homeId}/allocations/{allocationId}")
    public FosterHomeResponse liberarVagaDoLar(
            @PathVariable String homeId,
            @PathVariable String allocationId
    ) {
        return fosterSvc.removeAllocation(homeId, allocationId);
    }
}
