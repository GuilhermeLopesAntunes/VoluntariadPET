package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.AnimalSex;
import br.org.voluntariadpet.api.domain.enums.AnimalSize;
import br.org.voluntariadpet.api.domain.enums.AnimalSpecies;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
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
@Table(name = "rescued_animals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RescuedAnimal {

    @Id
    private String id;

    private String name;

    @Enumerated(EnumType.STRING)
    private AnimalSpecies species;

    @Enumerated(EnumType.STRING)
    private AnimalSex sex;

    @Enumerated(EnumType.STRING)
    private AnimalSize size;

    private String weight;

    @Column(columnDefinition = "LONGTEXT")
    private String photoUrl;

    @Column(columnDefinition = "TEXT")
    private String story;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "rescued_animal_health_checklist", joinColumns = @JoinColumn(name = "animal_id"))
    @OrderColumn(name = "item_order")
    @Column(name = "checklist_item")
    @Builder.Default
    private List<String> healthChecklist = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private AnimalStatus status = AnimalStatus.ACOLHIDO_LT;

    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = AnimalStatus.ACOLHIDO_LT;
        }
        if (this.healthChecklist == null) {
            this.healthChecklist = new ArrayList<>();
        }
    }

    public void markAsAdopted() {
        this.status = AnimalStatus.ADOTADO;
    }

    public void updateHealthChecklist(List<String> items) {
        this.healthChecklist = items != null ? new ArrayList<>(items) : new ArrayList<>();
    }
}
