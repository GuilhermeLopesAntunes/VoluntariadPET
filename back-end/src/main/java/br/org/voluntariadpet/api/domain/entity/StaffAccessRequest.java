package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.AccessRequestStatus;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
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
@Table(name = "staff_access_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StaffAccessRequest {

    @Id
    private String id;

    @Builder.Default
    private String ddi = "+55";

    private String phone;

    private String volunteerName;

    private String requestedRole;

    private String requestedPin;

    private String requestType;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private AccessRequestStatus status = AccessRequestStatus.PENDENTE;

    private LocalDateTime requestedAt;

    @ManyToOne
    @JoinColumn(name = "reviewed_by_staff_id")
    private StaffMember reviewedByStaff;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.requestedAt == null) {
            this.requestedAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = AccessRequestStatus.PENDENTE;
        }
    }
}
