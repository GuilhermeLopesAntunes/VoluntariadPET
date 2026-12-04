package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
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
@Table(name = "adoption_terms")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdoptionTerm {

    @Id
    private String id;

    @OneToOne
    @JoinColumn(name = "adoption_record_id")
    private AdoptionRecord adoptionRecord;

    @Column(unique = true, length = 60)
    private String protocol;

    private String adopterName;

    private String adopterCpf;

    private String adopterPhone;

    private String adopterAddress;

    private String staffResponsibleName;

    private boolean acceptedClauses;

    @Column(columnDefinition = "LONGTEXT")
    private String signatureDataUrl;

    @Column(length = 64)
    private String verificationHash;

    @Column(columnDefinition = "TEXT")
    private String healthSummarySnapshot;

    private LocalDateTime signedAt;

    @OneToOne(mappedBy = "adoptionTerm", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private HomeComfortAssessment comfortAssessment;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.signedAt == null) {
            this.signedAt = LocalDateTime.now();
        }
    }
}
