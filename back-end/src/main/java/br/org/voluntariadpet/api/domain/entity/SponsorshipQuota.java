package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "sponsorship_quotas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SponsorshipQuota {

    @Id
    private String id;

    @Version
    @Column(nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0")
    @Builder.Default
    private Long version = 0L;

    private String categoryKey;

    private String categoryLabel;

    private String title;

    private String impactSummary;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(precision = 12, scale = 2)
    private BigDecimal quotaValue;

    private int totalQuotas;

    private int sponsoredQuotas;

    private String txidPrefix;

    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "quota", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<QuotaSponsorContribution> contributions = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.contributions == null) {
            this.contributions = new ArrayList<>();
        }
    }

    public int getProgressPercent() {
        if (this.totalQuotas <= 0) {
            return 0;
        }
        int percent = (int) Math.round(((double) this.sponsoredQuotas / this.totalQuotas) * 100.0);
        return Math.min(100, Math.max(0, percent));
    }

    public int getRemainingQuotas() {
        return Math.max(0, this.totalQuotas - this.sponsoredQuotas);
    }
}
