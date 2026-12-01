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
            boolean authenticated,
            String token
    ) {
    }

    public record UpdateMemberRequest(
            String name,
            String roles,
            String newPin,
            Boolean isActive
    ) {
    }

    public record StaffMemberItemResponse(
            String id,
            String name,
            String roles,
            String photoUrl,
            String ddi,
            String phone,
            boolean isActive
    ) {
    }

    public record AccessRequestInput(
            String ddi,
            String phone,
            String name,
            String roles,
            String requestType,
            String newPin
    ) {
    }

    public record AccessRequestResponse(
            String id,
            String ddi,
            String phone,
            String volunteerName,
            String requestedRole,
            String requestType,
            String status,
            String requestedAtLabel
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

    public record BrandingConfigDto(
            String id,
            String ongName,
            String primaryColor,
            String iconName,
            String customLogoUrl,
            String heroTitle,
            String heroSubtitle,
            String pixKey,
            String cityState
    ) {
    }
}
