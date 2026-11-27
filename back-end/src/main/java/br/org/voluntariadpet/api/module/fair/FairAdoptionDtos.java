package br.org.voluntariadpet.api.module.fair;

import java.util.List;

public final class FairAdoptionDtos {

    private FairAdoptionDtos() {
    }

    public record PenAnimalInput(
            String animalId,
            String differentiation
    ) {
    }

    public record CreateFairPenRequest(
            String number,
            String name,
            List<PenAnimalInput> animals
    ) {
    }

    public record AddPenAnimalRequest(
            String animalId,
            String differentiation
    ) {
    }

    public record FairPenAnimalDto(
            String id,
            String animalId,
            String photo,
            String name,
            String species,
            String sex,
            String size,
            String weight,
            String differentiation,
            String story,
            List<String> healthChecklist
    ) {
    }

    public record FairPenResponse(
            String id,
            String number,
            String name,
            String qrCodeUrl,
            List<FairPenAnimalDto> animals
    ) {
    }

    public record ComfortAnswersDto(
            String housingType,
            String escapeSafety,
            String otherAnimals,
            String environment
    ) {
    }

    public record AdoptAnimalRequest(
            String animalId,
            String penId,
            String originLocationLabel,
            String differentiation,
            String adopterName,
            String adopterCpf,
            String adopterPhone,
            String adopterAddress,
            String signatureDataUrl,
            String verificationHash,
            ComfortAnswersDto comfortAnswers
    ) {
    }

    public record AdoptionTermDto(
            String protocol,
            String signedAt,
            String adopterName,
            String adopterCpf,
            String adopterPhone,
            String adopterAddress,
            String staffResponsible,
            String signatureText,
            String signatureDataUrl,
            String verificationHash,
            String healthSummary,
            ComfortAnswersDto comfortAnswers
    ) {
    }

    public record AdoptedPetResponse(
            String id,
            String animalId,
            String photo,
            String name,
            String species,
            String sex,
            String size,
            String weight,
            String differentiation,
            String penLabel,
            String adoptedAt,
            AdoptionTermDto term
    ) {
    }
}
