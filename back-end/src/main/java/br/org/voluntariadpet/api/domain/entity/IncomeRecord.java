package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "income_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IncomeRecord {

    @Id
    private String id;

    @ManyToOne
    @JoinColumn(name = "report_id")
    private MonthlyTransparencyReport report;

    private String dateLabel;

    private LocalDate incomeDate;

    private String source;

    @Column(columnDefinition = "TEXT")
    private String note;

    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    @OneToOne
    @JoinColumn(name = "quota_contribution_id")
    private QuotaSponsorContribution quotaContribution;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.incomeDate == null) {
            this.incomeDate = LocalDate.now();
        }
    }
}
