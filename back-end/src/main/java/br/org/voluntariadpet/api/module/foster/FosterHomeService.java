package br.org.voluntariadpet.api.module.foster;

import br.org.voluntariadpet.api.domain.entity.FosterAllocation;
import br.org.voluntariadpet.api.domain.entity.FosterHome;
import br.org.voluntariadpet.api.domain.entity.FosterTag;
import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
import br.org.voluntariadpet.api.module.animal.RescuedAnimalService;
import br.org.voluntariadpet.api.module.foster.FosterDtos.*;
import br.org.voluntariadpet.api.repository.FosterAllocationRepository;
import br.org.voluntariadpet.api.repository.FosterHomeRepository;
import br.org.voluntariadpet.api.repository.RescuedAnimalRepository;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FosterHomeService {

    private final FosterHomeRepository homeRepo;
    private final FosterAllocationRepository allocRepo;
    private final RescuedAnimalRepository animalRepo;
    private final RescuedAnimalService animalSvc;

    public FosterHomeService(
            FosterHomeRepository homeRepo,
            FosterAllocationRepository allocRepo,
            RescuedAnimalRepository animalRepo,
            RescuedAnimalService animalSvc
    ) {
        this.homeRepo = homeRepo;
        this.allocRepo = allocRepo;
        this.animalRepo = animalRepo;
        this.animalSvc = animalSvc;
    }

    @Transactional(readOnly = true)
    public List<FosterHomeResponse> listFosterHomes() {
        return homeRepo.findAll().stream().map(this::toHomeResponse).toList();
    }

    @Transactional
    public FosterHomeResponse createFosterHome(CreateFosterHomeRequest req) {
        if (req == null || req.neighborhood() == null || req.neighborhood().isBlank()) {
            throw new IllegalArgumentException("Informe o bairro do lar temporario.");
        }
        String resolvedName = (req.name() != null && !req.name().isBlank())
                ? req.name().trim()
                : "Lar de " + (req.volunteerName() != null ? req.volunteerName().trim() : "Voluntario");

        List<FosterTag> tags = new ArrayList<>();
        if (req.tags() != null) {
            for (TagDto t : req.tags()) {
                if (t != null && t.label() != null && !t.label().isBlank()) {
                    tags.add(new FosterTag(t.label().trim(), t.special()));
                }
            }
        }
        boolean special = tags.stream().anyMatch(FosterTag::isSpecial);
        int cap = Math.max(1, req.capacity());
        int occ = Math.max(0, Math.min(cap, req.occupied()));

        FosterHome home = FosterHome.builder()
                .id(null)
                .name(resolvedName)
                .volunteerName(req.volunteerName())
                .neighborhood(req.neighborhood().trim())
                .capacity(cap)
                .occupied(occ)
                .isSpecial(special)
                .phoneDisplay(req.phoneDisplay())
                .whatsappNumber(req.whatsappNumber())
                .notes(req.notes())
                .tags(tags)
                .build();

        return toHomeResponse(homeRepo.save(home));
    }

    @Transactional
    public FosterHomeResponse updateFosterHome(String homeId, CreateFosterHomeRequest req) {
        FosterHome home = homeRepo.findById(homeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lar temporário não encontrado: " + homeId));

        if (req.name() != null && !req.name().isBlank()) {
            home.setName(req.name().trim());
        }
        if (req.volunteerName() != null) {
            home.setVolunteerName(req.volunteerName().trim());
        }
        if (req.neighborhood() != null && !req.neighborhood().isBlank()) {
            home.setNeighborhood(req.neighborhood().trim());
        }
        if (req.capacity() > 0) {
            int activeCount = home.getAllocations() == null ? 0 : (int) home.getAllocations().stream().filter(FosterAllocation::isActive).count();
            int cap = Math.max(activeCount, Math.max(1, req.capacity()));
            home.setCapacity(cap);
            int occ = req.occupied() >= activeCount ? Math.min(cap, req.occupied()) : activeCount;
            home.setOccupied(occ);
        }
        if (req.phoneDisplay() != null && !req.phoneDisplay().isBlank()) {
            home.setPhoneDisplay(req.phoneDisplay().trim());
        }
        if (req.whatsappNumber() != null && !req.whatsappNumber().isBlank()) {
            home.setWhatsappNumber(req.whatsappNumber().trim());
        }
        if (req.notes() != null) {
            home.setNotes(req.notes().trim());
        }
        if (req.tags() != null) {
            List<FosterTag> tags = new ArrayList<>();
            for (TagDto t : req.tags()) {
                if (t != null && t.label() != null && !t.label().isBlank()) {
                    tags.add(new FosterTag(t.label().trim(), t.special()));
                }
            }
            home.setTags(tags);
            home.setSpecial(tags.stream().anyMatch(FosterTag::isSpecial));
        }

        return toHomeResponse(homeRepo.save(home));
    }

    @Transactional
    public Map<String, String> deleteFosterHome(String homeId) {
        FosterHome home = homeRepo.findById(homeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lar temporário não encontrado: " + homeId));

        boolean hasActive = home.getAllocations() != null
                && home.getAllocations().stream().anyMatch(FosterAllocation::isActive);
        if (hasActive) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Remova os animais alocados antes de excluir este Lar Temporário."
            );
        }

        homeRepo.delete(home);
        return Map.of("deletedId", homeId, "status", "DELETED");
    }

    @Transactional
    public FosterHomeResponse allocateAnimal(String homeId, AllocateAnimalRequest req) {
        FosterHome home = homeRepo.findById(homeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lar temporário não encontrado: " + homeId));

        if (home.getOccupied() >= home.getCapacity()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este Lar Temporário já atingiu sua capacidade máxima de vagas (" + home.getCapacity() + ")."
            );
        }

        RescuedAnimal pet;
        if (req.newAnimal() != null && req.newAnimal().name() != null && !req.newAnimal().name().isBlank()) {
            pet = animalSvc.saveEntityFromRequest(req.newAnimal());
        } else if (req.animalId() != null && !req.animalId().isBlank()) {
            pet = animalRepo.findById(req.animalId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pet não encontrado: " + req.animalId()));
        } else {
            throw new IllegalArgumentException("Selecione ou cadastre um animal para alocar.");
        }

        if (pet.getStatus() == AnimalStatus.ADOTADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este animal já foi adotado e não pode ser alocado em Lar Temporário."
            );
        }

        if (allocRepo.findByAnimalIdAndIsActiveTrue(pet.getId()).isPresent()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este animal já possui uma alocação ativa em outro Lar Temporário."
            );
        }

        FosterAllocation alloc = FosterAllocation.builder()
                .fosterHome(home)
                .animal(pet)
                .suppliesProvided(req.supplies() == null ? "" : req.supplies().trim())
                .isActive(true)
                .build();

        home.getAllocations().add(alloc);
        home.setOccupied(home.getOccupied() + 1);

        return toHomeResponse(homeRepo.save(home));
    }

    @Transactional
    public FosterHomeResponse removeAllocation(String homeId, String allocationId) {
        FosterHome home = homeRepo.findById(homeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lar temporário não encontrado: " + homeId));

        home.getAllocations().stream()
                .filter(a -> a.getId().equals(allocationId) && a.isActive())
                .findFirst()
                .ifPresent(a -> {
                    a.setActive(false);
                    a.setReleasedAt(LocalDateTime.now());
                    allocRepo.save(a);
                    home.setOccupied(Math.max(0, home.getOccupied() - 1));
                });

        return toHomeResponse(homeRepo.save(home));
    }

    private FosterHomeResponse toHomeResponse(FosterHome h) {
        List<TagDto> tagDtos = h.getTags() == null ? List.of() : h.getTags().stream()
                .map(t -> new TagDto(t.getLabel(), t.isSpecial()))
                .toList();

        List<AllocatedAnimalDto> activeAllocs = h.getAllocations() == null ? List.of() : h.getAllocations().stream()
                .filter(FosterAllocation::isActive)
                .map(a -> {
                    RescuedAnimal p = a.getAnimal();
                    return new AllocatedAnimalDto(
                            a.getId(),
                            p != null ? p.getId() : "",
                            p != null ? p.getPhotoUrl() : null,
                            p != null ? p.getName() : "",
                            p != null ? RescuedAnimalService.formatSpecies(p.getSpecies()) : "Cachorro",
                            p != null ? RescuedAnimalService.formatSex(p.getSex()) : "Fêmea",
                            p != null ? RescuedAnimalService.formatSize(p.getSize()) : "Porte médio",
                            p != null ? p.getStory() : "",
                            p != null ? p.getHealthChecklist() : List.of(),
                            a.getSuppliesProvided()
                    );
                })
                .toList();

        return new FosterHomeResponse(
                h.getId(),
                h.getName(),
                h.getVolunteerName(),
                h.getNeighborhood(),
                h.getOccupied(),
                h.getCapacity(),
                h.getFreeSlots(),
                h.isSpecial(),
                tagDtos,
                h.getPhoneDisplay(),
                h.getWhatsappNumber(),
                h.getNotes(),
                activeAllocs
        );
    }
}
