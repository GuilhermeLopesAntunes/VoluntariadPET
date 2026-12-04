package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "foster_homes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FosterHome {

    @Id
    private String id;

    @Version
    @Column(nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0")
    @Builder.Default
    private Long version = 0L;

    private String name;

    private String volunteerName;

    private String neighborhood;

    private int capacity;

    private int occupied;

    private boolean isSpecial;

    private String phoneDisplay;

    private String whatsappNumber;

    @Column(columnDefinition = "TEXT")
    private String notes;

    private LocalDateTime createdAt;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "foster_home_tags", joinColumns = @JoinColumn(name = "foster_home_id"))
    @OrderColumn(name = "item_order")
    @Builder.Default
    private List<FosterTag> tags = new ArrayList<>();

    @OneToMany(mappedBy = "fosterHome", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<FosterAllocation> allocations = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.tags == null) {
            this.tags = new ArrayList<>();
        }
        if (this.allocations == null) {
            this.allocations = new ArrayList<>();
        }
    }

    public int getFreeSlots() {
        return Math.max(0, this.capacity - this.occupied);
    }

    public boolean hasVacancy() {
        return getFreeSlots() > 0;
    }
}
