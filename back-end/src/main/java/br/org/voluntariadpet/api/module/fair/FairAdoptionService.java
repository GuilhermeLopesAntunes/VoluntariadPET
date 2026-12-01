package br.org.voluntariadpet.api.module.fair;

import br.org.voluntariadpet.api.domain.entity.AdoptionRecord;
import br.org.voluntariadpet.api.domain.entity.AdoptionTerm;
import br.org.voluntariadpet.api.domain.entity.FairPen;
import br.org.voluntariadpet.api.domain.entity.FairPenAnimal;
import br.org.voluntariadpet.api.domain.entity.FosterAllocation;
import br.org.voluntariadpet.api.domain.entity.FosterHome;
import br.org.voluntariadpet.api.domain.entity.HomeComfortAssessment;
import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.AnimalSex;
import br.org.voluntariadpet.api.domain.enums.AnimalSize;
import br.org.voluntariadpet.api.domain.enums.AnimalSpecies;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AddPenAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptAnimalRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptedPetResponse;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.AdoptionTermDto;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.ComfortAnswersDto;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.CreateFairPenRequest;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.FairPenAnimalDto;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.FairPenResponse;
import br.org.voluntariadpet.api.module.fair.FairAdoptionDtos.PenAnimalInput;
import br.org.voluntariadpet.api.repository.AdoptionRecordRepository;
import br.org.voluntariadpet.api.repository.AdoptionTermRepository;
import br.org.voluntariadpet.api.repository.FairPenAnimalRepository;
import br.org.voluntariadpet.api.repository.FairPenRepository;
import br.org.voluntariadpet.api.repository.FosterAllocationRepository;
import br.org.voluntariadpet.api.repository.FosterHomeRepository;
import br.org.voluntariadpet.api.repository.RescuedAnimalRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class FairAdoptionService {

    private static final DateTimeFormatter SIGNED_AT_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm");
    private static final DateTimeFormatter ADOPTED_TIME_FORMATTER = DateTimeFormatter.ofPattern("'Hoje às' HH:mm");

    private final FairPenRepository fairPenRepository;
    private final FairPenAnimalRepository fairPenAnimalRepository;
    private final RescuedAnimalRepository rescuedAnimalRepository;
    private final FosterAllocationRepository fosterAllocationRepository;
    private final FosterHomeRepository fosterHomeRepository;
    private final AdoptionRecordRepository adoptionRecordRepository;
    private final AdoptionTermRepository adoptionTermRepository;
    private final StaffMemberRepository staffMemberRepository;

    @Transactional(readOnly = true)
    public List<FairPenResponse> listFairPens() {
        return fairPenRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(pen -> pen.getNumber() != null ? pen.getNumber() : ""))
                .map(this::toFairPenResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public FairPenResponse getFairPenByNumber(String number) {
        if (number == null || number.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o número do cercadinho ou baia.");
        }

        String raw = number.trim();
        Optional<FairPen> directMatch = fairPenRepository.findByNumber(raw);
        if (directMatch.isPresent()) {
            return toFairPenResponse(directMatch.get());
        }

        // Suporte a busca flexível ("1" ou "01")
        String normalizedInput = stripLeadingZeros(raw);
        String paddedTwoDigits = raw.length() == 1 && raw.chars().allMatch(Character::isDigit)
                ? "0" + raw
                : raw;

        Optional<FairPen> paddedMatch = fairPenRepository.findByNumber(paddedTwoDigits);
        if (paddedMatch.isPresent()) {
            return toFairPenResponse(paddedMatch.get());
        }

        FairPen matchedPen = fairPenRepository.findAll()
                .stream()
                .filter(pen -> pen.getNumber() != null && stripLeadingZeros(pen.getNumber().trim()).equalsIgnoreCase(normalizedInput))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho / baia não encontrado para o número: " + number
                ));

        return toFairPenResponse(matchedPen);
    }

    @Transactional
    public FairPenResponse createFairPen(CreateFairPenRequest req) {
        if (req == null || req.number() == null || req.number().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o número do cercadinho ou baia.");
        }

        String cleanNumber = req.number().trim();
        String cleanName = req.name() != null ? req.name().trim() : "";

        FairPen pen = FairPen.builder()
                .number(cleanNumber)
                .name(cleanName)
                .qrCodeUrl("/?baia=" + cleanNumber)
                .createdAt(LocalDateTime.now())
                .animals(new ArrayList<>())
                .build();

        pen = fairPenRepository.save(pen);

        if (req.animals() != null) {
            for (PenAnimalInput input : req.animals()) {
                if (input == null || input.animalId() == null || input.animalId().isBlank()) {
                    continue;
                }
                RescuedAnimal animal = rescuedAnimalRepository.findById(input.animalId().trim())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Animal não encontrado: " + input.animalId()
                        ));

                removeAnimalFromAnyFairPenInternal(animal.getId());

                animal.setStatus(AnimalStatus.NA_FEIRA);
                rescuedAnimalRepository.save(animal);

                FairPenAnimal penAnimal = FairPenAnimal.builder()
                        .fairPen(pen)
                        .animal(animal)
                        .differentiation(input.differentiation() != null ? input.differentiation().trim() : "")
                        .addedAt(LocalDateTime.now())
                        .build();

                pen.getAnimals().add(penAnimal);
            }
        }

        FairPen saved = fairPenRepository.save(pen);
        return toFairPenResponse(saved);
    }

    @Transactional
    public FairPenResponse addAnimalToPen(String penId, AddPenAnimalRequest req) {
        FairPen pen = fairPenRepository.findById(penId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho não encontrado: " + penId
                ));

        if (req == null || req.animalId() == null || req.animalId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecione um animal da base.");
        }

        RescuedAnimal animal = rescuedAnimalRepository.findById(req.animalId().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Animal não encontrado: " + req.animalId()
                ));

        removeAnimalFromAnyFairPenInternal(animal.getId());

        animal.setStatus(AnimalStatus.NA_FEIRA);
        rescuedAnimalRepository.save(animal);

        FairPen refreshedPen = fairPenRepository.findById(penId).orElse(pen);
        FairPenAnimal penAnimal = FairPenAnimal.builder()
                .fairPen(refreshedPen)
                .animal(animal)
                .differentiation(req.differentiation() != null ? req.differentiation().trim() : "")
                .addedAt(LocalDateTime.now())
                .build();

        refreshedPen.getAnimals().add(penAnimal);
        FairPen saved = fairPenRepository.save(refreshedPen);
        return toFairPenResponse(saved);
    }

    @Transactional
    public FairPenResponse removeAnimalFromPen(String penId, String penAnimalId) {
        FairPen pen = fairPenRepository.findById(penId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho não encontrado: " + penId
                ));

        if (pen.getAnimals() != null) {
            pen.getAnimals().removeIf(item ->
                    penAnimalId.equals(item.getId()) ||
                    (item.getAnimal() != null && penAnimalId.equals(item.getAnimal().getId()))
            );
        }

        FairPen saved = fairPenRepository.save(pen);
        return toFairPenResponse(saved);
    }

    @Transactional
    public FairPenResponse updateFairPen(String penId, CreateFairPenRequest req) {
        FairPen pen = fairPenRepository.findById(penId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho não encontrado: " + penId
                ));

        if (req.number() != null && !req.number().isBlank()) {
            String cleanNumber = req.number().trim();
            pen.setNumber(cleanNumber);
            pen.setQrCodeUrl("/?baia=" + cleanNumber);
        }
        if (req.name() != null) {
            pen.setName(req.name().trim());
        }

        FairPen saved = fairPenRepository.save(pen);
        return toFairPenResponse(saved);
    }

    @Transactional
    public void deleteFairPen(String penId) {
        FairPen pen = fairPenRepository.findById(penId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho não encontrado: " + penId
                ));
        for (AdoptionRecord rec : adoptionRecordRepository.findByOriginPenId(penId)) {
            rec.setOriginPen(null);
            adoptionRecordRepository.save(rec);
        }
        fairPenRepository.delete(pen);
    }

    @Transactional
    public FairPenResponse updatePenAnimalDifferentiation(String penId, String penAnimalId, AddPenAnimalRequest req) {
        FairPen pen = fairPenRepository.findById(penId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cercadinho não encontrado: " + penId
                ));
        if (pen.getAnimals() != null) {
            for (FairPenAnimal pa : pen.getAnimals()) {
                if (penAnimalId.equals(pa.getId()) || (pa.getAnimal() != null && penAnimalId.equals(pa.getAnimal().getId()))) {
                    if (req.differentiation() != null) {
                        pa.setDifferentiation(req.differentiation().trim());
                    }
                }
            }
        }
        FairPen saved = fairPenRepository.save(pen);
        return toFairPenResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AdoptedPetResponse> listAdoptedPets() {
        return adoptionRecordRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(
                        (AdoptionRecord rec) -> rec.getAdoptedAt() != null ? rec.getAdoptedAt() : LocalDateTime.MIN
                ).reversed())
                .map(this::toAdoptedPetResponse)
                .toList();
    }

    @Transactional
    public AdoptedPetResponse confirmAdoption(AdoptAnimalRequest req) {
        if (req == null || req.animalId() == null || req.animalId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o animal a ser adotado.");
        }

        RescuedAnimal animal = rescuedAnimalRepository.findById(req.animalId().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Animal não encontrado: " + req.animalId()
                ));

        LocalDateTime now = LocalDateTime.now();

        // 1. Captura cercadinho de origem e diferenciação antes de remover da feira
        FairPen originPen = null;
        String capturedDifferentiation = req.differentiation();

        if (req.penId() != null && !req.penId().isBlank()) {
            originPen = fairPenRepository.findById(req.penId().trim()).orElse(null);
        }

        Optional<FairPenAnimal> existingPenAnimalOpt = fairPenAnimalRepository.findByAnimalId(animal.getId());
        if (existingPenAnimalOpt.isPresent()) {
            FairPenAnimal existingPenAnimal = existingPenAnimalOpt.get();
            if (originPen == null) {
                originPen = existingPenAnimal.getFairPen();
            }
            if ((capturedDifferentiation == null || capturedDifferentiation.isBlank())
                    && existingPenAnimal.getDifferentiation() != null) {
                capturedDifferentiation = existingPenAnimal.getDifferentiation();
            }
        }

        // Marca RescuedAnimal como ADOTADO
        animal.markAsAdopted();
        rescuedAnimalRepository.save(animal);

        // 2. Remove o animal de qualquer FairPen onde estava exposto
        removeAnimalFromAnyFairPenInternal(animal.getId());

        // 3. Verifica se o animal possuía FosterAllocation ativa, libera a vaga e decrementa occupied do FosterHome
        Optional<FosterAllocation> activeAllocationOpt =
                fosterAllocationRepository.findByAnimalIdAndIsActiveTrue(animal.getId());
        if (activeAllocationOpt.isPresent()) {
            FosterAllocation allocation = activeAllocationOpt.get();
            allocation.setActive(false);
            allocation.setReleasedAt(now);
            fosterAllocationRepository.save(allocation);

            FosterHome fosterHome = allocation.getFosterHome();
            if (fosterHome != null) {
                fosterHome.setOccupied(Math.max(0, fosterHome.getOccupied() - 1));
                fosterHomeRepository.save(fosterHome);
            }
        }

        // 4. Gera o protocolo TERMO-2026-XXXX
        String protocol = generateNextProtocol();

        // 5. Se req.verificationHash() vier preenchido do front-end, usa-o (ou calcula SHA-256 real em Java)
        String adopterName = req.adopterName() != null && !req.adopterName().isBlank()
                ? req.adopterName().trim()
                : "Adotante VoluntariadPET";
        String adopterCpf = req.adopterCpf() != null ? req.adopterCpf().trim() : "";
        String adopterPhone = req.adopterPhone() != null ? req.adopterPhone().trim() : "";
        String adopterAddress = req.adopterAddress() != null ? req.adopterAddress().trim() : "";

        String verificationHash = (req.verificationHash() != null && !req.verificationHash().isBlank())
                ? req.verificationHash().trim()
                : computeSha256Hex(protocol + "|" + animal.getId() + "|" + adopterName + "|" + adopterCpf + "|" + now);

        String resolvedOriginLabel;
        if (req.originLocationLabel() != null && !req.originLocationLabel().isBlank()) {
            resolvedOriginLabel = req.originLocationLabel().trim();
        } else if (originPen != null) {
            resolvedOriginLabel = formatPenLabel(originPen);
        } else {
            resolvedOriginLabel = "Catálogo Público VoluntariadPET";
        }

        String resolvedDiff = (capturedDifferentiation != null && !capturedDifferentiation.isBlank())
                ? capturedDifferentiation.trim()
                : "Identificado na ficha oficial da ONG";

        String healthSummary = (animal.getHealthChecklist() != null && !animal.getHealthChecklist().isEmpty())
                ? String.join(", ", animal.getHealthChecklist())
                : "Avaliação veterinária em dia e apto para adoção responsável";

        String staffResponsibleName = resolveStaffResponsibleName();

        // 6. Salva AdoptionRecord, AdoptionTerm e HomeComfortAssessment e retorna AdoptedPetResponse
        AdoptionRecord existingRecord = adoptionRecordRepository.findByAnimalId(animal.getId()).orElse(null);
        AdoptionRecord record = existingRecord != null
                ? existingRecord
                : AdoptionRecord.builder().animal(animal).build();

        record.setOriginPen(originPen);
        record.setOriginLocationLabel(resolvedOriginLabel);
        record.setDifferentiationSnapshot(resolvedDiff);
        record.setAdoptedAt(now);

        AdoptionTerm term = AdoptionTerm.builder()
                .adoptionRecord(record)
                .protocol(protocol)
                .adopterName(adopterName)
                .adopterCpf(adopterCpf)
                .adopterPhone(adopterPhone)
                .adopterAddress(adopterAddress)
                .staffResponsibleName(staffResponsibleName)
                .acceptedClauses(true)
                .signatureDataUrl(req.signatureDataUrl())
                .verificationHash(verificationHash)
                .healthSummarySnapshot(healthSummary)
                .signedAt(now)
                .build();

        ComfortAnswersDto comfortReq = req.comfortAnswers();
        HomeComfortAssessment comfortAssessment = HomeComfortAssessment.builder()
                .adoptionTerm(term)
                .housingType(comfortReq != null && comfortReq.housingType() != null
                        ? comfortReq.housingType()
                        : "Casa com quintal murado")
                .escapeSafety(comfortReq != null && comfortReq.escapeSafety() != null
                        ? comfortReq.escapeSafety()
                        : "Totalmente telado e portão fechado")
                .otherAnimals(comfortReq != null && comfortReq.otherAnimals() != null
                        ? comfortReq.otherAnimals()
                        : "Não possuo outros animais")
                .environment(comfortReq != null && comfortReq.environment() != null
                        ? comfortReq.environment()
                        : "Livre dentro de casa")
                .build();

        term.setComfortAssessment(comfortAssessment);
        record.setTerm(term);

        AdoptionRecord savedRecord = adoptionRecordRepository.save(record);
        return toAdoptedPetResponse(savedRecord);
    }

    private void removeAnimalFromAnyFairPenInternal(String animalId) {
        if (animalId == null || animalId.isBlank()) {
            return;
        }
        List<FairPen> allPens = fairPenRepository.findAll();
        for (FairPen pen : allPens) {
            if (pen.getAnimals() != null) {
                boolean removed = pen.getAnimals().removeIf(item ->
                        item.getAnimal() != null && animalId.equals(item.getAnimal().getId())
                );
                if (removed) {
                    fairPenRepository.save(pen);
                }
            }
        }
        fairPenAnimalRepository.findByAnimalId(animalId).ifPresent(fairPenAnimalRepository::delete);
    }

    private String generateNextProtocol() {
        long count = adoptionTermRepository.count();
        long nextNumber = 194 + count;
        String candidate = String.format("TERMO-2026-%04d", nextNumber);
        while (adoptionTermRepository.findByProtocol(candidate).isPresent()) {
            nextNumber++;
            candidate = String.format("TERMO-2026-%04d", nextNumber);
        }
        return candidate;
    }

    private String resolveStaffResponsibleName() {
        return staffMemberRepository.findAll()
                .stream()
                .findFirst()
                .map(StaffMember::getName)
                .filter(name -> name != null && !name.isBlank())
                .orElse("Coordenação VoluntariadPET");
    }

    private String computeSha256Hex(String payload) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashBytes = digest.digest(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashBytes);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Algoritmo SHA-256 indisponível na JVM", e);
        }
    }

    private FairPenResponse toFairPenResponse(FairPen pen) {
        List<FairPenAnimalDto> animalDtos = (pen.getAnimals() == null ? List.<FairPenAnimal>of() : pen.getAnimals())
                .stream()
                .filter(pa -> pa.getAnimal() != null && pa.getAnimal().getStatus() != AnimalStatus.ADOTADO)
                .map(this::toFairPenAnimalDto)
                .toList();

        String qrUrl = (pen.getQrCodeUrl() != null && !pen.getQrCodeUrl().isBlank())
                ? pen.getQrCodeUrl()
                : "/?baia=" + pen.getNumber();

        return new FairPenResponse(
                pen.getId(),
                pen.getNumber(),
                pen.getName() != null ? pen.getName() : "",
                qrUrl,
                animalDtos
        );
    }

    private FairPenAnimalDto toFairPenAnimalDto(FairPenAnimal penAnimal) {
        RescuedAnimal animal = penAnimal.getAnimal();
        return new FairPenAnimalDto(
                penAnimal.getId(),
                animal != null ? animal.getId() : null,
                animal != null ? animal.getPhotoUrl() : null,
                animal != null ? animal.getName() : "",
                animal != null ? formatSpecies(animal.getSpecies()) : "Cachorro",
                animal != null ? formatSex(animal.getSex()) : "Fêmea",
                animal != null ? formatSize(animal.getSize()) : "Porte médio",
                animal != null && animal.getWeight() != null ? animal.getWeight() : "",
                penAnimal.getDifferentiation() != null ? penAnimal.getDifferentiation() : "",
                animal != null && animal.getStory() != null ? animal.getStory() : "",
                animal != null && animal.getHealthChecklist() != null
                        ? new ArrayList<>(animal.getHealthChecklist())
                        : List.of()
        );
    }

    private AdoptedPetResponse toAdoptedPetResponse(AdoptionRecord record) {
        RescuedAnimal animal = record.getAnimal();
        AdoptionTerm term = record.getTerm();

        String penLabel;
        if (record.getOriginLocationLabel() != null && !record.getOriginLocationLabel().isBlank()) {
            penLabel = record.getOriginLocationLabel();
        } else if (record.getOriginPen() != null) {
            penLabel = formatPenLabel(record.getOriginPen());
        } else {
            penLabel = "Catálogo Público VoluntariadPET";
        }

        String adoptedAtLabel = record.getAdoptedAt() != null
                ? record.getAdoptedAt().format(ADOPTED_TIME_FORMATTER)
                : "Hoje";

        AdoptionTermDto termDto = null;
        if (term != null) {
            HomeComfortAssessment comfort = term.getComfortAssessment();
            ComfortAnswersDto comfortDto = comfort != null
                    ? new ComfortAnswersDto(
                            comfort.getHousingType(),
                            comfort.getEscapeSafety(),
                            comfort.getOtherAnimals(),
                            comfort.getEnvironment()
                    )
                    : new ComfortAnswersDto(
                            "Casa com quintal murado",
                            "Totalmente telado e portão fechado",
                            "Não possuo outros animais",
                            "Livre dentro de casa"
                    );

            String signedAtLabel = term.getSignedAt() != null
                    ? term.getSignedAt().format(SIGNED_AT_FORMATTER)
                    : "Assinado digitalmente com verificação SHA-256";

            termDto = new AdoptionTermDto(
                    term.getProtocol(),
                    signedAtLabel,
                    term.getAdopterName(),
                    term.getAdopterCpf(),
                    term.getAdopterPhone(),
                    term.getAdopterAddress(),
                    term.getStaffResponsibleName(),
                    term.getAdopterName(),
                    term.getSignatureDataUrl(),
                    term.getVerificationHash(),
                    term.getHealthSummarySnapshot(),
                    comfortDto
            );
        }

        return new AdoptedPetResponse(
                record.getId(),
                animal != null ? animal.getId() : null,
                animal != null ? animal.getPhotoUrl() : null,
                animal != null ? animal.getName() : "",
                animal != null ? formatSpecies(animal.getSpecies()) : "Cachorro",
                animal != null ? formatSex(animal.getSex()) : "Fêmea",
                animal != null ? formatSize(animal.getSize()) : "Porte médio",
                animal != null && animal.getWeight() != null ? animal.getWeight() : "",
                record.getDifferentiationSnapshot() != null
                        ? record.getDifferentiationSnapshot()
                        : "Identificado na ficha oficial da ONG",
                penLabel,
                adoptedAtLabel,
                termDto
        );
    }

    private String formatPenLabel(FairPen pen) {
        if (pen.getName() != null && !pen.getName().isBlank()) {
            return "Cercadinho " + pen.getNumber() + " · " + pen.getName();
        }
        return "Cercadinho " + pen.getNumber();
    }

    private String stripLeadingZeros(String value) {
        String stripped = value.replaceFirst("^0+(?!$)", "");
        return stripped.isEmpty() ? "0" : stripped;
    }

    private String formatSpecies(AnimalSpecies species) {
        if (species == null) {
            return "Cachorro";
        }
        return switch (species) {
            case CACHORRO -> "Cachorro";
            case GATO -> "Gato";
        };
    }

    private String formatSex(AnimalSex sex) {
        if (sex == null) {
            return "Fêmea";
        }
        return switch (sex) {
            case FEMEA -> "Fêmea";
            case MACHO -> "Macho";
        };
    }

    private String formatSize(AnimalSize size) {
        if (size == null) {
            return "Porte médio";
        }
        return switch (size) {
            case PORTE_PEQUENO -> "Porte pequeno";
            case PORTE_MEDIO -> "Porte médio";
            case PORTE_GRANDE -> "Porte grande";
        };
    }
}
