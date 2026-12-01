package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.config.StaffTokenService;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

    private String whatsappNumber;

    private String pinHash;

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
    }

    public boolean authenticate(String pin) {
        return this.isActive && StaffTokenService.matchesPin(pin, this.pinHash);
    }

    public void updateProfile(String name, String roles, String photoUrl) {
        if (name != null && !name.isBlank()) {
            this.name = name;
        }
        if (roles != null && !roles.isBlank()) {
            this.roles = roles;
        }
        this.photoUrl = photoUrl;
    }

    public void resetPin(String newPin) {
        this.pinHash = StaffTokenService.hashPin(newPin);
    }
}
