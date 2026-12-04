package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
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

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "adoption_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdoptionRecord {

    @Id
    private String id;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "animal_id")
    private RescuedAnimal animal;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "origin_pen_id")
    private FairPen originPen;

    private String originLocationLabel;

    private String differentiationSnapshot;

    private LocalDateTime adoptedAt;

    @OneToOne(mappedBy = "adoptionRecord", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private AdoptionTerm term;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.adoptedAt == null) {
            this.adoptedAt = LocalDateTime.now();
        }
    }
}
