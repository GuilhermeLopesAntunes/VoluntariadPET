package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
@Table(name = "foster_allocations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FosterAllocation {

    @Id
    private String id;

    @ManyToOne
    @JoinColumn(name = "foster_home_id")
    private FosterHome fosterHome;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "animal_id")
    private RescuedAnimal animal;

    @Column(columnDefinition = "TEXT")
    private String suppliesProvided;

    private LocalDateTime allocatedAt;

    private LocalDateTime releasedAt;

    @Builder.Default
    private boolean isActive = true;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.allocatedAt == null) {
            this.allocatedAt = LocalDateTime.now();
        }
    }
}
