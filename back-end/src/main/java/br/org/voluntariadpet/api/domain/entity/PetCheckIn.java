package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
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

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "pet_check_ins")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PetCheckIn {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "adoption_record_id")
    private AdoptionRecord adoptionRecord;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "animal_id")
    private RescuedAnimal animal;

    private String petName;

    private String tutorName;

    private int adoptionDay;

    private String statusBadge;

    private boolean isAttentionRequired;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "pet_check_in_highlights", joinColumns = @JoinColumn(name = "check_in_id"))
    @OrderColumn(name = "item_order")
    @Column(name = "highlight")
    @Builder.Default
    private List<String> highlights = new ArrayList<>();

    @Column(columnDefinition = "LONGTEXT")
    private String photoUrl;

    @Column(columnDefinition = "TEXT")
    private String note;

    private LocalDateTime sentAt;

    private String sentAtLabel;

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.sentAt == null) {
            this.sentAt = LocalDateTime.now();
        }
        if (this.highlights == null) {
            this.highlights = new ArrayList<>();
        }
    }
}
