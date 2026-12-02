package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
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

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "adoption_journey_phases")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdoptionJourneyPhase {

    @Id
    private String id;

    private String rangeBadge;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String subtitle;

    @Column(columnDefinition = "TEXT")
    private String goldenRule;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "adoption_journey_phase_tasks", joinColumns = @JoinColumn(name = "phase_id"))
    @OrderColumn(name = "item_order")
    @Column(name = "task_item")
    @Builder.Default
    private List<String> checklistTasks = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.checklistTasks == null) {
            this.checklistTasks = new ArrayList<>();
        }
    }
}
