package br.org.voluntariadpet.api.domain.entity;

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
@Table(name = "fair_pen_animals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FairPenAnimal {

    @Id
    private String id;

    @ManyToOne
    @JoinColumn(name = "fair_pen_id")
    private FairPen fairPen;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "animal_id", unique = true)
    private RescuedAnimal animal;

    private String differentiation;

    private LocalDateTime addedAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.addedAt == null) {
            this.addedAt = LocalDateTime.now();
        }
    }
}
