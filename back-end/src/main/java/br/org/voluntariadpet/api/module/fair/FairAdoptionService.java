package br.org.voluntariadpet.api.module.fair;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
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
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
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
    private static final DateTimeFormatter ADOPTED_TODAY_FORMATTER = DateTimeFormatter.ofPattern("'Hoje às' HH:mm");

    private final FairPenRepository fairPenRepository;
    private final FairPenAnimalRepository fairPenAnimalRepository;
    private final RescuedAnimalRepository rescuedAnimalRepository;
    private final FosterAllocationRepository fosterAllocationRepository;
    private final FosterHomeRepository fosterHomeRepository;
    private final AdoptionRecordRepository adoptionRecordRepository;
    private final AdoptionTermRepository adoptionTermRepository;
    private final StaffMemberRepository staffMemberRepository;
    private final MediaStorageService mediaStorageService;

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
        ensurePenNumberUnique(cleanNumber, null);
        String cleanName = req.name() != null ? req.name().trim() : "";

        FairPen pen = FairPen.builder()
                .id(null)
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
                if (animal.getStatus() == AnimalStatus.ADOTADO) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "O animal '" + animal.getName() + "' já foi adotado e não pode ser adicionado à feira."
                    );
                }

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

        if (animal.getStatus() == AnimalStatus.ADOTADO) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Este animal já foi adotado e não pode ser adicionado a um cercadinho."
            );
        }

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
            List<RescuedAnimal> toRevert = new ArrayList<>();
            pen.getAnimals().removeIf(item -> {
                boolean matches = penAnimalId.equals(item.getId())
                        || (item.getAnimal() != null && penAnimalId.equals(item.getAnimal().getId()));
                if (matches && item.getAnimal() != null && item.getAnimal().getStatus() == AnimalStatus.NA_FEIRA) {
                    toRevert.add(item.getAnimal());
                }
                return matches;
            });
            for (RescuedAnimal reverted : toRevert) {
                reverted.setStatus(AnimalStatus.ACOLHIDO_LT);
                rescuedAnimalRepository.save(reverted);
            }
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
            ensurePenNumberUnique(cleanNumber, penId);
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

        if (pen.getAnimals() != null) {
            for (FairPenAnimal pa : pen.getAnimals()) {
                RescuedAnimal animal = pa.getAnimal();
                if (animal != null && animal.getStatus() == AnimalStatus.NA_FEIRA) {
                    animal.setStatus(AnimalStatus.ACOLHIDO_LT);
                    rescuedAnimalRepository.save(animal);
                }
            }
        }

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
        return listAdoptedPets(true);
    }

    @Transactional(readOnly = true)
    public List<AdoptedPetResponse> listAdoptedPets(boolean includeFullPii) {
        return adoptionRecordRepository.findAll()
                .stream()
                .sorted(Comparator.comparing(
                        (AdoptionRecord rec) -> rec.getAdoptedAt() != null ? rec.getAdoptedAt() : LocalDateTime.MIN
                ).reversed())
                .map(rec -> toAdoptedPetResponse(rec, includeFullPii))
                .toList();
    }

    @Transactional
    public AdoptedPetResponse confirmAdoption(AdoptAnimalRequest req) {
        if (req == null || req.animalId() == null || req.animalId().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o animal a ser adotado.");
        }

        String adopterName = req.adopterName() != null ? req.adopterName().trim() : "";
        if (adopterName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o nome completo do adotante.");
        }
        String adopterCpf = req.adopterCpf() != null ? req.adopterCpf().trim() : "";
        if (!isValidCpf(adopterCpf)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CPF válido com 11 dígitos.");
        }
        String adopterPhone = req.adopterPhone() != null ? req.adopterPhone().trim() : "";
        if (adopterPhone.replaceAll("\\D", "").length() < 10) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um telefone/WhatsApp válido do adotante.");
        }
        String adopterAddress = req.adopterAddress() != null ? req.adopterAddress().trim() : "";
        if (adopterAddress.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe o endereço completo do adotante.");
        }

        MediaValidationUtil.validateImageOrDataUrl(req.signatureDataUrl(), "assinatura digital");

        RescuedAnimal animal = rescuedAnimalRepository.findById(req.animalId().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Animal não encontrado: " + req.animalId()
                ));

        if (animal.getStatus() == AnimalStatus.ADOTADO || adoptionRecordRepository.findByAnimalId(animal.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este animal já foi adotado.");
        }

        // Só sobe a assinatura para o storage externo após todas as validações e checagens de conflito
        String storedSignatureUrl = mediaStorageService.storeImageIfDataUrl(req.signatureDataUrl(), "signatures");

        LocalDateTime now = LocalDateTime.now();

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

        animal.markAsAdopted();
        rescuedAnimalRepository.save(animal);

        removeAnimalFromAnyFairPenInternal(animal.getId());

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

        String protocol = generateNextProtocol();

        // Hash criptográfico SHA-256 calculado sempre no servidor
        String verificationHash = computeSha256Hex(
                protocol + "|" + animal.getId() + "|" + adopterName + "|" + adopterCpf + "|" + now
        );

        String resolvedOriginLabel;
        if (req.originLocationLabel() != null && !req.originLocationLabel().isBlank()) {
            resolvedOriginLabel = req.originLocationLabel().trim();
        } else if (originPen != null) {
            resolvedOriginLabel = formatPenLabel(originPen);
        } else {
            resolvedOriginLabel = "Catálogo Público da ONG";
        }

        String resolvedDiff = (capturedDifferentiation != null && !capturedDifferentiation.isBlank())
                ? capturedDifferentiation.trim()
                : "Identificado na ficha oficial da ONG";

        String healthSummary = (animal.getHealthChecklist() != null && !animal.getHealthChecklist().isEmpty())
                ? String.join(", ", animal.getHealthChecklist())
                : "Avaliação veterinária em dia e apto para adoção responsável";

        String staffResponsibleName = resolveStaffResponsibleName();

        AdoptionRecord record = AdoptionRecord.builder()
                .animal(animal)
                .originPen(originPen)
                .originLocationLabel(resolvedOriginLabel)
                .differentiationSnapshot(resolvedDiff)
                .adoptedAt(now)
                .build();

        AdoptionTerm term = AdoptionTerm.builder()
                .adoptionRecord(record)
                .protocol(protocol)
                .adopterName(adopterName)
                .adopterCpf(adopterCpf)
                .adopterPhone(adopterPhone)
                .adopterAddress(adopterAddress)
                .staffResponsibleName(staffResponsibleName)
                .acceptedClauses(true)
                .signatureDataUrl(storedSignatureUrl)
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

    private void ensurePenNumberUnique(String candidateNumber, String excludedPenId) {
        String normalizedCandidate = stripLeadingZeros(candidateNumber);
        boolean conflict = fairPenRepository.findAll().stream()
                .filter(p -> excludedPenId == null || !excludedPenId.equals(p.getId()))
                .anyMatch(p -> p.getNumber() != null && stripLeadingZeros(p.getNumber().trim()).equalsIgnoreCase(normalizedCandidate));
        if (conflict) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Já existe um cercadinho/baia cadastrado com o número " + candidateNumber + "."
            );
        }
    }

    public static boolean isValidCpf(String rawCpf) {
        if (rawCpf == null) {
            return false;
        }
        String digits = rawCpf.replaceAll("\\D", "");
        if (digits.length() != 11) {
            return false;
        }
        if (digits.chars().distinct().count() == 1) {
            return false;
        }
        int sum1 = 0;
        for (int i = 0; i < 9; i++) {
            sum1 += (digits.charAt(i) - '0') * (10 - i);
        }
        int check1 = (sum1 * 10) % 11;
        if (check1 == 10) check1 = 0;
        if (check1 != (digits.charAt(9) - '0')) {
            return false;
        }

        int sum2 = 0;
        for (int i = 0; i < 10; i++) {
            sum2 += (digits.charAt(i) - '0') * (11 - i);
        }
        int check2 = (sum2 * 10) % 11;
        if (check2 == 10) check2 = 0;
        return check2 == (digits.charAt(10) - '0');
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
        int currentYear = Year.now().getValue();
        long count = adoptionTermRepository.count();
        long nextNumber = 194 + count;
        String candidate = String.format("TERMO-%d-%04d", currentYear, nextNumber);
        while (adoptionTermRepository.findByProtocol(candidate).isPresent()) {
            nextNumber++;
            candidate = String.format("TERMO-%d-%04d", currentYear, nextNumber);
        }
        return candidate;
    }

    private String resolveStaffResponsibleName() {
        return staffMemberRepository.findAll()
                .stream()
                .findFirst()
                .map(StaffMember::getName)
                .filter(name -> name != null && !name.isBlank())
                .orElse("Coordenação da ONG");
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
        return toAdoptedPetResponse(record, true);
    }

    private AdoptedPetResponse toAdoptedPetResponse(AdoptionRecord record, boolean includeFullPii) {
        RescuedAnimal animal = record.getAnimal();
        AdoptionTerm term = record.getTerm();

        String penLabel;
        if (record.getOriginLocationLabel() != null && !record.getOriginLocationLabel().isBlank()) {
            penLabel = record.getOriginLocationLabel();
        } else if (record.getOriginPen() != null) {
            penLabel = formatPenLabel(record.getOriginPen());
        } else {
            penLabel = "Catálogo Público da ONG";
        }

        String adoptedAtLabel = formatAdoptedAtLabel(record.getAdoptedAt());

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

            String cpfValue = includeFullPii ? term.getAdopterCpf() : maskCpfForLgpd(term.getAdopterCpf());
            String addressValue = includeFullPii ? term.getAdopterAddress() : "Restrito a administradores (LGPD)";
            String signatureValue = includeFullPii ? term.getSignatureDataUrl() : null;

            termDto = new AdoptionTermDto(
                    term.getProtocol(),
                    signedAtLabel,
                    term.getAdopterName(),
                    cpfValue,
                    term.getAdopterPhone(),
                    addressValue,
                    term.getStaffResponsibleName(),
                    term.getAdopterName(),
                    signatureValue,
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

    public static String formatAdoptedAtLabel(LocalDateTime adoptedAt) {
        if (adoptedAt == null) {
            return "Registro confirmado";
        }
        if (adoptedAt.toLocalDate().equals(LocalDate.now())) {
            return adoptedAt.format(ADOPTED_TODAY_FORMATTER);
        }
        return adoptedAt.format(SIGNED_AT_FORMATTER);
    }

    public static String maskCpfForLgpd(String cpf) {
        if (cpf == null || cpf.isBlank()) {
            return "***.***.***-**";
        }
        String digits = cpf.replaceAll("\\D", "");
        if (digits.length() < 2) {
            return "***.***.***-**";
        }
        String suffix = digits.substring(digits.length() - 2);
        return "***.***.***-" + suffix;
    }
}
