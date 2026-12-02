package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "expense_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExpenseRecord {

    @Id
    private String id;

    @ManyToOne
    @JoinColumn(name = "report_id")
    private MonthlyTransparencyReport report;

    private String dateLabel;

    private LocalDate expenseDate;

    @Enumerated(EnumType.STRING)
    private ExpenseCategoryKey categoryKey;

    private String categoryLabel;

    private String title;

    private String supplierName;

    private String supplierCnpj;

    private String invoiceCode;

    private String destination;

    @Column(precision = 12, scale = 2)
    private BigDecimal amount;

    private String verifiedBy;

    @Column(columnDefinition = "LONGTEXT")
    private String receiptPhotoUrl;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "expense_record_receipt_items", joinColumns = @JoinColumn(name = "expense_id"))
    @OrderColumn(name = "item_order")
    @Column(name = "receipt_item")
    @Builder.Default
    private List<String> receiptItems = new ArrayList<>();

    private String sourceChannel;

    @ManyToOne
    @JoinColumn(name = "audited_by_staff_id")
    private StaffMember auditedByStaff;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.expenseDate == null) {
            this.expenseDate = LocalDate.now();
        }
        if (this.receiptItems == null) {
            this.receiptItems = new ArrayList<>();
        }
    }
}
