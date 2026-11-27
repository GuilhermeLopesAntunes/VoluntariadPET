package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.SponsorshipFrequency;
import jakarta.persistence.Column;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "quota_sponsor_contributions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class QuotaSponsorContribution {

    @Id
    private String id;

    @ManyToOne
    @JoinColumn(name = "quota_id")
    private SponsorshipQuota quota;

    private String sponsorName;

    private String sponsorPhone;

    private int quantity;

    @Column(precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    private SponsorshipFrequency frequency;

    private String frequencyLabel;

    private String dateLabel;

    private LocalDateTime contributedAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.contributedAt == null) {
            this.contributedAt = LocalDateTime.now();
        }
    }
}
