package br.org.voluntariadpet.api.module.animal;

import br.org.voluntariadpet.api.module.animal.AnimalDtos.AnimalResponse;
import br.org.voluntariadpet.api.module.animal.AnimalDtos.CreateAnimalRequest;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/animals")
public class RescuedAnimalController {

    private final RescuedAnimalService petSvc;

    public RescuedAnimalController(RescuedAnimalService petSvc) {
        this.petSvc = petSvc;
    }

    @GetMapping
    public List<AnimalResponse> listarTodosPets() {
        return petSvc.listAllAnimals();
    }

    @GetMapping("/available")
    public List<AnimalResponse> listarPetsDisponiveis() {
        return petSvc.listAvailableAnimals();
    }

    @GetMapping("/{id}")
    public AnimalResponse buscarPetPorId(@PathVariable String id) {
        return petSvc.getById(id);
    }

    @PostMapping
    public AnimalResponse cadastrarNovoPet(@RequestBody CreateAnimalRequest payload) {
        return petSvc.createAnimal(payload);
    }
}
