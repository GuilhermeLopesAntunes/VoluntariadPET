package br.org.voluntariadpet.api.module.postadoption;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.domain.entity.AdoptionJourneyPhase;
import br.org.voluntariadpet.api.domain.entity.AdoptionRecord;
import br.org.voluntariadpet.api.domain.entity.PetCheckIn;
import br.org.voluntariadpet.api.domain.entity.PreReturnSosAlert;
import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.enums.AnimalSize;
import br.org.voluntariadpet.api.domain.enums.AnimalSpecies;
import br.org.voluntariadpet.api.domain.enums.SosAlertStatus;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.CreatePetCheckInRequest;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.CreateSosAlertRequest;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.JourneyPhaseResponse;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.PetCheckInResponse;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionDtos.SosAlertResponse;
import br.org.voluntariadpet.api.repository.AdoptionJourneyPhaseRepository;
import br.org.voluntariadpet.api.repository.AdoptionRecordRepository;
import br.org.voluntariadpet.api.repository.PetCheckInRepository;
import br.org.voluntariadpet.api.repository.PreReturnSosAlertRepository;
import br.org.voluntariadpet.api.repository.RescuedAnimalRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PostAdoptionService {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("'Hoje,' HH:mm");

    private final AdoptionJourneyPhaseRepository adoptionJourneyPhaseRepository;
    private final PetCheckInRepository petCheckInRepository;
    private final PreReturnSosAlertRepository preReturnSosAlertRepository;
    private final RescuedAnimalRepository rescuedAnimalRepository;
    private final AdoptionRecordRepository adoptionRecordRepository;
    private final StaffMemberRepository staffMemberRepository;
    private final MediaStorageService mediaStorageService;

    @Transactional(readOnly = true)
    public List<JourneyPhaseResponse> listJourneyPhases() {
        return adoptionJourneyPhaseRepository.findAll()
                .stream()
                .map(this::toJourneyPhaseResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PetCheckInResponse> listRecentCheckIns() {
        return petCheckInRepository.findAllByOrderBySentAtDesc()
                .stream()
                .map(this::toPetCheckInResponse)
                .toList();
    }

    @Transactional
    public PetCheckInResponse createPetCheckIn(CreatePetCheckInRequest req) {
        if (req == null || req.petName() == null || req.petName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome do pet adotado.");
        }
        if (req.tutorName() == null || req.tutorName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome do tutor para o Pet Check-in.");
        }

        MediaValidationUtil.validateImageOrDataUrl(req.photo(), "foto do check-in");
        String storedPhotoUrl = mediaStorageService.storeImageIfDataUrl(req.photo(), "checkins");

        RescuedAnimal animal = null;
        AdoptionRecord adoptionRecord = null;

        if (req.animalId() != null && !req.animalId().isBlank()) {
            animal = rescuedAnimalRepository.findById(req.animalId().trim()).orElse(null);
            if (animal != null) {
                adoptionRecord = adoptionRecordRepository.findByAnimalId(animal.getId()).orElse(null);
            }
        }

        LocalDateTime now = LocalDateTime.now();
        int adoptionDay = req.adoptionDay() > 0 ? req.adoptionDay() : 15;
        String statusBadge = (req.statusBadge() != null && !req.statusBadge().isBlank())
                ? req.statusBadge().trim()
                : (req.isAttention() ? "Pede orientação" : "Tudo ótimo");

        List<String> highlights = req.highlights() != null
                ? new ArrayList<>(req.highlights())
                : new ArrayList<>();

        PetCheckIn checkIn = PetCheckIn.builder()
                .adoptionRecord(adoptionRecord)
                .animal(animal)
                .petName(req.petName().trim())
                .tutorName(req.tutorName().trim())
                .adoptionDay(adoptionDay)
                .statusBadge(statusBadge)
                .isAttentionRequired(req.isAttention())
                .highlights(highlights)
                .photoUrl(storedPhotoUrl)
                .note(req.note() != null ? req.note().trim() : "")
                .sentAt(now)
                .sentAtLabel("Agora mesmo")
                .build();

        PetCheckIn saved = petCheckInRepository.save(checkIn);
        return toPetCheckInResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SosAlertResponse> listActiveSosAlerts() {
        return preReturnSosAlertRepository.findByStatusOrderByReportedAtDesc(SosAlertStatus.PENDENTE)
                .stream()
                .map(this::toSosAlertResponse)
                .toList();
    }

    @Transactional
    public SosAlertResponse createSosAlert(CreateSosAlertRequest req) {
        if (req == null || req.petName() == null || req.petName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome do pet adotado.");
        }
        if (req.tutorName() == null || req.tutorName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome do tutor.");
        }

        RescuedAnimal animal = null;
        AdoptionRecord adoptionRecord = null;

        if (req.animalId() != null && !req.animalId().isBlank()) {
            animal = rescuedAnimalRepository.findById(req.animalId().trim()).orElse(null);
            if (animal != null) {
                adoptionRecord = adoptionRecordRepository.findByAnimalId(animal.getId()).orElse(null);
            }
        }

        String phoneDisplay = req.phoneDisplay() != null ? req.phoneDisplay().trim() : "";
        String whatsappNumber = formatWhatsappNumberWith55(phoneDisplay);
        int adoptionDay = req.adoptionDay() > 0 ? req.adoptionDay() : 3;

        String petInfo = animal != null
                ? formatAnimalPetInfo(animal)
                : "Adotado recentemente · SOS Pré-Devolução";

        PreReturnSosAlert alert = PreReturnSosAlert.builder()
                .adoptionRecord(adoptionRecord)
                .animal(animal)
                .petName(req.petName().trim())
                .petInfo(petInfo)
                .adoptionDay(adoptionDay)
                .tutorName(req.tutorName().trim())
                .phoneDisplay(phoneDisplay)
                .whatsappNumber(whatsappNumber)
                .crisisCategory(req.crisisCategory() != null ? req.crisisCategory().trim() : "Adaptação pós-adoção")
                .reason(req.reason() != null ? req.reason().trim() : "")
                .triedAutomatedGuidance(req.triedAutomatedGuidance())
                .status(SosAlertStatus.PENDENTE)
                .reportedAt(LocalDateTime.now())
                .reportedAtLabel("Agora mesmo")
                .build();

        PreReturnSosAlert saved = preReturnSosAlertRepository.save(alert);
        return toSosAlertResponse(saved);
    }

    @Transactional
    public SosAlertResponse resolveSosAlert(String alertId, String resolvedByStaffId) {
        PreReturnSosAlert alert = preReturnSosAlertRepository.findById(alertId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Alerta SOS não encontrado: " + alertId
                ));

        // Idempotente: se já foi resolvido, retorna sem duplicar PetCheckIn
        if (alert.getStatus() == SosAlertStatus.ACOLHIDO_RESOLVIDO) {
            return toSosAlertResponse(alert);
        }

        LocalDateTime now = LocalDateTime.now();
        alert.setStatus(SosAlertStatus.ACOLHIDO_RESOLVIDO);
        alert.setResolvedAt(now);
        if (resolvedByStaffId != null && !resolvedByStaffId.isBlank()) {
            staffMemberRepository.findById(resolvedByStaffId).ifPresent(alert::setResolvedByStaff);
        }
        PreReturnSosAlert savedAlert = preReturnSosAlertRepository.save(alert);

        PetCheckIn historicalCheckIn = PetCheckIn.builder()
                .adoptionRecord(alert.getAdoptionRecord())
                .animal(alert.getAnimal())
                .petName(alert.getPetName())
                .tutorName(alert.getTutorName())
                .adoptionDay(alert.getAdoptionDay())
                .statusBadge("Acolhido pela equipe")
                .isAttentionRequired(false)
                .highlights(new ArrayList<>(List.of("Suporte pós-adoção concluído")))
                .note("Caso SOS acolhido e resolvido pela equipe (" + alert.getReason() + ")")
                .sentAt(now)
                .sentAtLabel("Acolhido agora mesmo")
                .build();

        petCheckInRepository.save(historicalCheckIn);

        return toSosAlertResponse(savedAlert);
    }

    @Transactional
    public void deletePetCheckIn(String checkInId) {
        PetCheckIn checkIn = petCheckInRepository.findById(checkInId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Check-in não encontrado: " + checkInId));
        String previousPhotoUrl = checkIn.getPhotoUrl();
        petCheckInRepository.delete(checkIn);
        mediaStorageService.deleteImageIfManaged(previousPhotoUrl);
    }

    @Transactional
    public void deleteSosAlert(String alertId) {
        if (!preReturnSosAlertRepository.existsById(alertId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Alerta SOS não encontrado: " + alertId);
        }
        preReturnSosAlertRepository.deleteById(alertId);
    }

    public static String formatWhatsappNumberWith55(String rawPhone) {
        String digits = (rawPhone == null ? "" : rawPhone).replaceAll("\\D", "");
        if (digits.isEmpty()) {
            return "";
        }
        if (digits.length() <= 11) {
            return "55" + digits;
        }
        return digits;
    }

    private String formatAnimalPetInfo(RescuedAnimal animal) {
        String speciesLabel = animal.getSpecies() == AnimalSpecies.GATO ? "Gato" : "Cachorro";
        AnimalSize size = animal.getSize();
        String sizeLabel = size == null ? "Porte médio" : switch (size) {
            case PORTE_PEQUENO -> "Porte pequeno";
            case PORTE_MEDIO -> "Porte médio";
            case PORTE_GRANDE -> "Porte grande";
        };
        return speciesLabel + " · " + sizeLabel;
    }

    private JourneyPhaseResponse toJourneyPhaseResponse(AdoptionJourneyPhase phase) {
        return new JourneyPhaseResponse(
                phase.getId(),
                phase.getRangeBadge(),
                phase.getTitle(),
                phase.getSubtitle(),
                phase.getGoldenRule(),
                phase.getChecklistTasks() != null
                        ? new ArrayList<>(phase.getChecklistTasks())
                        : List.of()
        );
    }

    private PetCheckInResponse toPetCheckInResponse(PetCheckIn checkIn) {
        String sentAtLabel = (checkIn.getSentAtLabel() != null && !checkIn.getSentAtLabel().isBlank())
                ? checkIn.getSentAtLabel()
                : (checkIn.getSentAt() != null ? checkIn.getSentAt().format(TIME_FORMATTER) : "Hoje");

        return new PetCheckInResponse(
                checkIn.getId(),
                checkIn.getPetName(),
                checkIn.getTutorName(),
                checkIn.getAdoptionDay(),
                checkIn.getStatusBadge() != null ? checkIn.getStatusBadge() : "Tudo ótimo",
                checkIn.isAttentionRequired(),
                checkIn.getHighlights() != null ? new ArrayList<>(checkIn.getHighlights()) : List.of(),
                checkIn.getPhotoUrl(),
                checkIn.getNote(),
                sentAtLabel
        );
    }

    private SosAlertResponse toSosAlertResponse(PreReturnSosAlert alert) {
        String reportedAtLabel = (alert.getReportedAtLabel() != null && !alert.getReportedAtLabel().isBlank())
                ? alert.getReportedAtLabel()
                : (alert.getReportedAt() != null ? alert.getReportedAt().format(TIME_FORMATTER) : "Agora mesmo");

        return new SosAlertResponse(
                alert.getId(),
                alert.getPetName(),
                alert.getPetInfo() != null ? alert.getPetInfo() : "Adotado recentemente · SOS Pré-Devolução",
                alert.getAdoptionDay(),
                alert.getTutorName(),
                alert.getPhoneDisplay(),
                alert.getWhatsappNumber(),
                alert.getReason(),
                reportedAtLabel,
                alert.getStatus() != null ? alert.getStatus().name() : SosAlertStatus.PENDENTE.name()
        );
    }
}
