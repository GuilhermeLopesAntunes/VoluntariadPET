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
@Table(name = "monthly_transparency_reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class MonthlyTransparencyReport {

    @Id
    private String id;

    @Version
    @Column(nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0")
    @Builder.Default
    private Long version = 0L;

    private String shortLabel;

    private String monthLabel;

    private String updatedAtLabel;

    private String auditStatus;

    @Column(precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal previousBalance = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalIncome = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalExpenses = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal currentBalance = BigDecimal.ZERO;

    private int donorsCount;

    private int animalsHelpedCount;

    @Column(precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal bankFeesTotal = BigDecimal.ZERO;

    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<ExpenseRecord> expenses = new ArrayList<>();

    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<IncomeRecord> incomes = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.updatedAt == null) {
            this.updatedAt = LocalDateTime.now();
        }
        if (this.previousBalance == null) {
            this.previousBalance = BigDecimal.ZERO;
        }
        if (this.totalIncome == null) {
            this.totalIncome = BigDecimal.ZERO;
        }
        if (this.totalExpenses == null) {
            this.totalExpenses = BigDecimal.ZERO;
        }
        if (this.currentBalance == null) {
            this.currentBalance = BigDecimal.ZERO;
        }
        if (this.bankFeesTotal == null) {
            this.bankFeesTotal = BigDecimal.ZERO;
        }
        if (this.expenses == null) {
            this.expenses = new ArrayList<>();
        }
        if (this.incomes == null) {
            this.incomes = new ArrayList<>();
        }
    }

    public void recalculateSummary() {
        BigDecimal incomeSum = (this.incomes == null ? List.<IncomeRecord>of() : this.incomes)
                .stream()
                .map(i -> i.getAmount() != null ? i.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal expenseSum = (this.expenses == null ? List.<ExpenseRecord>of() : this.expenses)
                .stream()
                .map(e -> e.getAmount() != null ? e.getAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal prev = this.previousBalance != null ? this.previousBalance : BigDecimal.ZERO;
        this.totalIncome = incomeSum;
        this.totalExpenses = expenseSum;
        this.currentBalance = prev.add(incomeSum).subtract(expenseSum);
        this.bankFeesTotal = BigDecimal.ZERO;
        this.updatedAt = LocalDateTime.now();
    }
}
