package br.org.voluntariadpet.api.module.animal;

import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.enums.AnimalSex;
import br.org.voluntariadpet.api.domain.enums.AnimalSize;
import br.org.voluntariadpet.api.domain.enums.AnimalSpecies;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
import br.org.voluntariadpet.api.module.animal.AnimalDtos.AnimalResponse;
import br.org.voluntariadpet.api.module.animal.AnimalDtos.CreateAnimalRequest;
import br.org.voluntariadpet.api.repository.RescuedAnimalRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RescuedAnimalService {

    private final RescuedAnimalRepository animalRepo;

    public RescuedAnimalService(RescuedAnimalRepository animalRepo) {
        this.animalRepo = animalRepo;
    }

    @Transactional(readOnly = true)
    public List<AnimalResponse> listAllAnimals() {
        return animalRepo.findByStatusNotOrderByCreatedAtDesc(AnimalStatus.ADOTADO)
                .stream()
                .map(RescuedAnimalService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnimalResponse> listAvailableAnimals() {
        return animalRepo.findByStatusNotOrderByCreatedAtDesc(AnimalStatus.ADOTADO)
                .stream()
                .map(RescuedAnimalService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public AnimalResponse getById(String id) {
        return animalRepo.findById(id)
                .map(RescuedAnimalService::toDto)
                .orElseThrow(() -> new IllegalArgumentException("Pet nao localizado: " + id));
    }

    @Transactional
    public AnimalResponse createAnimal(CreateAnimalRequest req) {
        RescuedAnimal saved = saveEntityFromRequest(req);
        return toDto(saved);
    }

    @Transactional
    public RescuedAnimal saveEntityFromRequest(CreateAnimalRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new IllegalArgumentException("Informe o nome do animal resgatado.");
        }
        RescuedAnimal pet = RescuedAnimal.builder()
                .id(req.id())
                .name(req.name().trim())
                .species(parseSpecies(req.species()))
                .sex(parseSex(req.sex()))
                .size(parseSize(req.size()))
                .weight(req.weight() == null ? "" : req.weight().trim())
                .photoUrl(req.photo())
                .story(req.story() == null ? "" : req.story().trim())
                .healthChecklist(req.healthChecklist() == null ? List.of() : req.healthChecklist())
                .status(AnimalStatus.ACOLHIDO_LT)
                .build();
        return animalRepo.save(pet);
    }

    public static AnimalSpecies parseSpecies(String raw) {
        if (raw != null && raw.toLowerCase().contains("gat")) {
            return AnimalSpecies.GATO;
        }
        return AnimalSpecies.CACHORRO;
    }

    public static AnimalSex parseSex(String raw) {
        if (raw != null && raw.toLowerCase().contains("mach")) {
            return AnimalSex.MACHO;
        }
        return AnimalSex.FEMEA;
    }

    public static AnimalSize parseSize(String raw) {
        if (raw == null) return AnimalSize.PORTE_MEDIO;
        String lower = raw.toLowerCase();
        if (lower.contains("pequen")) return AnimalSize.PORTE_PEQUENO;
        if (lower.contains("grand")) return AnimalSize.PORTE_GRANDE;
        return AnimalSize.PORTE_MEDIO;
    }

    public static String formatSpecies(AnimalSpecies sp) {
        return sp == AnimalSpecies.GATO ? "Gato" : "Cachorro";
    }

    public static String formatSex(AnimalSex sx) {
        return sx == AnimalSex.MACHO ? "Macho" : "Fêmea";
    }

    public static String formatSize(AnimalSize sz) {
        if (sz == AnimalSize.PORTE_PEQUENO) return "Porte pequeno";
        if (sz == AnimalSize.PORTE_GRANDE) return "Porte grande";
        return "Porte médio";
    }

    public static AnimalResponse toDto(RescuedAnimal a) {
        return new AnimalResponse(
                a.getId(),
                a.getName(),
                formatSpecies(a.getSpecies()),
                formatSex(a.getSex()),
                formatSize(a.getSize()),
                a.getWeight(),
                a.getPhotoUrl(),
                a.getStory(),
                a.getHealthChecklist(),
                a.getStatus() != null ? a.getStatus().name() : AnimalStatus.ACOLHIDO_LT.name()
        );
    }
}
