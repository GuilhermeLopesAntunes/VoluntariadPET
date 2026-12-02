package br.org.voluntariadpet.api.module.postadoption;

import java.util.List;

public final class PostAdoptionDtos {

    private PostAdoptionDtos() {
    }

    public record CreatePetCheckInRequest(
            String animalId,
            String petName,
            String tutorName,
            int adoptionDay,
            String statusBadge,
            boolean isAttention,
            List<String> highlights,
            String photo,
            String note
    ) {
    }

    public record PetCheckInResponse(
            String id,
            String petName,
            String tutorName,
            int adoptionDay,
            String statusBadge,
            boolean isAttention,
            List<String> highlights,
            String photo,
            String note,
            String sentAt
    ) {
    }

    public record CreateSosAlertRequest(
            String animalId,
            String petName,
            String tutorName,
            String phoneDisplay,
            int adoptionDay,
            String crisisCategory,
            String reason,
            boolean triedAutomatedGuidance
    ) {
    }

    public record SosAlertResponse(
            String id,
            String petName,
            String petInfo,
            int adoptionDay,
            String tutorName,
            String phoneDisplay,
            String whatsappNumber,
            String reason,
            String reportedAt,
            String status
    ) {
    }

    public record JourneyPhaseResponse(
            String id,
            String rangeBadge,
            String title,
            String subtitle,
            String goldenRule,
            List<String> checklistTasks
    ) {
    }
}
