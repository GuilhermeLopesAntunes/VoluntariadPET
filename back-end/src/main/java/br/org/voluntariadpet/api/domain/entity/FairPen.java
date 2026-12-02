package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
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
@Table(name = "fair_pens")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FairPen {

    @Id
    private String id;

    private String number;

    private String name;

    private String qrCodeUrl;

    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "fairPen", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<FairPenAnimal> animals = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.animals == null) {
            this.animals = new ArrayList<>();
        }
    }

    public String getScannableUrl(String origin) {
        String baseOrigin = (origin == null || origin.isBlank()) ? "https://voluntariadpet.org.br" : origin.replaceAll("/+$", "");
        return baseOrigin + "/?baia=" + this.number;
    }
}
