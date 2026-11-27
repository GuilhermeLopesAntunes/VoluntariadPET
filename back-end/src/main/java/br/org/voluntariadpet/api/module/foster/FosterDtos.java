package br.org.voluntariadpet.api.module.foster;

import br.org.voluntariadpet.api.module.animal.AnimalDtos.CreateAnimalRequest;
import java.util.List;

public final class FosterDtos {

    private FosterDtos() {
    }

    public record TagDto(String label, boolean special) {
    }

    public record CreateFosterHomeRequest(
            String id,
            String name,
            String volunteerName,
            String neighborhood,
            int capacity,
            int occupied,
            String phoneDisplay,
            String whatsappNumber,
            String notes,
            List<TagDto> tags
    ) {
    }

    public record AllocateAnimalRequest(
            String animalId,
            CreateAnimalRequest newAnimal,
            String supplies
    ) {
    }

    public record AllocatedAnimalDto(
            String id,
            String animalId,
            String photo,
            String name,
            String species,
            String sex,
            String size,
            String story,
            List<String> healthChecklist,
            String supplies
    ) {
    }

    public record FosterHomeResponse(
            String id,
            String name,
            String volunteerName,
            String neighborhood,
            int occupied,
            int capacity,
            int freeSlots,
            boolean isSpecial,
            List<TagDto> tags,
            String phoneDisplay,
            String whatsappNumber,
            String notes,
            List<AllocatedAnimalDto> allocatedAnimals
    ) {
    }
}
