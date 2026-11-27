package br.org.voluntariadpet.api.module.staff;

public final class StaffDtos {

    private StaffDtos() {
    }

    public record LoginRequest(String ddi, String phone, String pin) {
    }

    public record LoginResponse(
            String staffId,
            String name,
            String roles,
            String photoUrl,
            String ddi,
            String phone,
            boolean authenticated
    ) {
    }

    public record AccessRequestInput(
            String ddi,
            String phone,
            String requestType,
            String newPin
    ) {
    }

    public record UpdateProfileRequest(String name, String roles, String photoUrl) {
    }

    public record StaffProfileResponse(
            String id,
            String name,
            String roles,
            String photoUrl,
            String ddi,
            String phone,
            String whatsappNumber
    ) {
    }
}
