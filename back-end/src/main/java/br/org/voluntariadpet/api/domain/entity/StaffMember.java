package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.domain.enums.StaffRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "staff_members")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StaffMember {

    @Id
    private String id;

    private String name;

    private String roles;

    @Column(columnDefinition = "LONGTEXT")
    private String photoUrl;

    @Builder.Default
    private String ddi = "+55";

    private String phone;

    @Column(unique = true, length = 32)
    private String whatsappNumber;

    private String pinHash;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private StaffRole systemRole = StaffRole.VOLUNTEER;

    @Builder.Default
    private int tokenVersion = 1;

    @Builder.Default
    private boolean isActive = true;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.ddi == null || this.ddi.isBlank()) {
            this.ddi = "+55";
        }
        if (this.systemRole == null) {
            this.systemRole = StaffRole.VOLUNTEER;
        }
        if (this.tokenVersion <= 0) {
            this.tokenVersion = 1;
        }
    }

    public boolean authenticate(String pin) {
        return this.isActive && StaffTokenService.matchesPin(pin, this.pinHash);
    }

    public void updateProfile(String name, String roles, String photoUrl) {
        if (name != null && !name.isBlank()) {
            this.name = name.trim();
        }
        if (roles != null && !roles.isBlank()) {
            this.roles = roles.trim();
        }
        if (photoUrl != null) {
            this.photoUrl = photoUrl.isBlank() ? null : photoUrl;
        }
    }

    public void resetPin(String newPin) {
        this.pinHash = StaffTokenService.hashPin(newPin);
        this.tokenVersion = (this.tokenVersion <= 0 ? 1 : this.tokenVersion) + 1;
    }
}
