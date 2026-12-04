package br.org.voluntariadpet.api.module.animal;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.enums.AnimalSex;
import br.org.voluntariadpet.api.domain.enums.AnimalSize;
import br.org.voluntariadpet.api.domain.enums.AnimalSpecies;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
import br.org.voluntariadpet.api.module.animal.AnimalDtos.AnimalResponse;
import br.org.voluntariadpet.api.module.animal.AnimalDtos.CreateAnimalRequest;
import br.org.voluntariadpet.api.repository.AdoptionRecordRepository;
import br.org.voluntariadpet.api.repository.FairPenAnimalRepository;
import br.org.voluntariadpet.api.repository.FosterAllocationRepository;
import br.org.voluntariadpet.api.repository.FosterHomeRepository;
import br.org.voluntariadpet.api.repository.PetCheckInRepository;
import br.org.voluntariadpet.api.repository.PreReturnSosAlertRepository;
import br.org.voluntariadpet.api.repository.RescuedAnimalRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RescuedAnimalService {

    private final RescuedAnimalRepository animalRepo;
    private final FairPenAnimalRepository penAnimalRepo;
    private final FosterAllocationRepository allocRepo;
    private final FosterHomeRepository homeRepo;
    private final AdoptionRecordRepository adoptionRepo;
    private final PetCheckInRepository checkInRepo;
    private final PreReturnSosAlertRepository sosRepo;
    private final MediaStorageService mediaStorageService;

    public RescuedAnimalService(
            RescuedAnimalRepository animalRepo,
            FairPenAnimalRepository penAnimalRepo,
            FosterAllocationRepository allocRepo,
            FosterHomeRepository homeRepo,
            AdoptionRecordRepository adoptionRepo,
            PetCheckInRepository checkInRepo,
            PreReturnSosAlertRepository sosRepo,
            MediaStorageService mediaStorageService
    ) {
        this.animalRepo = animalRepo;
        this.penAnimalRepo = penAnimalRepo;
        this.allocRepo = allocRepo;
        this.homeRepo = homeRepo;
        this.adoptionRepo = adoptionRepo;
        this.checkInRepo = checkInRepo;
        this.sosRepo = sosRepo;
        this.mediaStorageService = mediaStorageService;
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet não localizado: " + id));
    }

    @Transactional
    public AnimalResponse createAnimal(CreateAnimalRequest req) {
        RescuedAnimal saved = saveEntityFromRequest(req);
        return toDto(saved);
    }

    @Transactional
    public AnimalResponse updateAnimal(String id, CreateAnimalRequest req) {
        RescuedAnimal pet = animalRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet não localizado: " + id));
        if (req.photo() != null && !req.photo().isBlank()) {
            MediaValidationUtil.validateImageOrDataUrl(req.photo(), "foto do animal");
        }
        if (req.name() != null && !req.name().isBlank()) {
            pet.setName(req.name().trim());
        }
        if (req.species() != null) {
            pet.setSpecies(parseSpecies(req.species()));
        }
        if (req.sex() != null) {
            pet.setSex(parseSex(req.sex()));
        }
        if (req.size() != null) {
            pet.setSize(parseSize(req.size()));
        }
        if (req.weight() != null) {
            pet.setWeight(req.weight().trim());
        }
        if (req.photo() != null) {
            String previousPhotoUrl = pet.getPhotoUrl();
            String nextPhotoUrl = mediaStorageService.storeImageIfDataUrl(req.photo(), "animals");
            pet.setPhotoUrl(nextPhotoUrl);
            mediaStorageService.deleteImageIfReplaced(previousPhotoUrl, nextPhotoUrl);
        }
        if (req.story() != null) {
            pet.setStory(req.story().trim());
        }
        if (req.healthChecklist() != null) {
            pet.setHealthChecklist(new ArrayList<>(req.healthChecklist()));
        }
        return toDto(animalRepo.save(pet));
    }

    @Transactional
    public Map<String, String> deleteAnimal(String id) {
        RescuedAnimal pet = animalRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet não localizado: " + id));

        if (adoptionRepo.findByAnimalId(id).isPresent() || pet.getStatus() == AnimalStatus.ADOTADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Animais já adotados possuem termo legal assinado e não podem ser excluídos."
            );
        }

        penAnimalRepo.findByAnimalId(id).ifPresent(pa -> {
            if (pa.getFairPen() != null && pa.getFairPen().getAnimals() != null) {
                pa.getFairPen().getAnimals().removeIf(item -> item.getId().equals(pa.getId()));
            }
            penAnimalRepo.delete(pa);
            penAnimalRepo.flush();
        });

        for (var alloc : allocRepo.findByAnimalId(id)) {
            if (alloc.getFosterHome() != null) {
                var home = alloc.getFosterHome();
                if (home.getAllocations() != null) {
                    home.getAllocations().removeIf(item -> item.getId().equals(alloc.getId()));
                }
                if (alloc.isActive()) {
                    home.setOccupied(Math.max(0, home.getOccupied() - 1));
                }
                homeRepo.save(home);
            }
            allocRepo.delete(alloc);
        }
        allocRepo.flush();

        for (var ci : checkInRepo.findByAnimalId(id)) {
            ci.setAnimal(null);
            ci.setAdoptionRecord(null);
            checkInRepo.save(ci);
        }

        for (var sos : sosRepo.findByAnimalId(id)) {
            sos.setAnimal(null);
            sos.setAdoptionRecord(null);
            sosRepo.save(sos);
        }

        String previousPhotoUrl = pet.getPhotoUrl();
        animalRepo.delete(pet);
        animalRepo.flush();
        mediaStorageService.deleteImageIfManaged(previousPhotoUrl);
        return Map.of("deletedId", id, "status", "DELETED");
    }

    @Transactional
    public RescuedAnimal saveEntityFromRequest(CreateAnimalRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new IllegalArgumentException("Informe o nome do animal resgatado.");
        }
        if (req.photo() != null && !req.photo().isBlank()) {
            MediaValidationUtil.validateImageOrDataUrl(req.photo(), "foto do animal");
        }
        String storedPhotoUrl = mediaStorageService.storeImageIfDataUrl(req.photo(), "animals");
        RescuedAnimal pet = RescuedAnimal.builder()
                .id(null)
                .name(req.name().trim())
                .species(parseSpecies(req.species()))
                .sex(parseSex(req.sex()))
                .size(parseSize(req.size()))
                .weight(req.weight() == null ? "" : req.weight().trim())
                .photoUrl(storedPhotoUrl)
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
