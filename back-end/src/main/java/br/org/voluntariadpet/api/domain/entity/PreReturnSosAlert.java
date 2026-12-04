package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.SosAlertStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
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
@Table(name = "pre_return_sos_alerts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreReturnSosAlert {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "adoption_record_id")
    private AdoptionRecord adoptionRecord;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "animal_id")
    private RescuedAnimal animal;

    private String petName;

    private String petInfo;

    private int adoptionDay;

    private String tutorName;

    private String phoneDisplay;

    private String whatsappNumber;

    private String crisisCategory;

    @Column(columnDefinition = "TEXT")
    private String reason;

    private boolean triedAutomatedGuidance;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private SosAlertStatus status = SosAlertStatus.PENDENTE;

    private LocalDateTime reportedAt;

    private String reportedAtLabel;

    private LocalDateTime resolvedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by_staff_id")
    private StaffMember resolvedByStaff;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.reportedAt == null) {
            this.reportedAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = SosAlertStatus.PENDENTE;
        }
    }
}
