package br.org.voluntariadpet.api.module.animal;

import java.util.List;

public final class AnimalDtos {

    private AnimalDtos() {
    }

    public record CreateAnimalRequest(
            String id,
            String name,
            String species,
            String sex,
            String size,
            String weight,
            String photo,
            String story,
            List<String> healthChecklist
    ) {
    }

    public record AnimalResponse(
            String id,
            String name,
            String species,
            String sex,
            String size,
            String weight,
            String photo,
            String story,
            List<String> healthChecklist,
            String status
    ) {
    }
}
