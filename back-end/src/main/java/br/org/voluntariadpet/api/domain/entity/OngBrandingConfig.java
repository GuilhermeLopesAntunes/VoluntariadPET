package br.org.voluntariadpet.api.domain.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "ong_branding_config")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OngBrandingConfig {

    @Id
    private String id;

    private String ongName;

    private String primaryColor;

    private String iconName;

    @Column(columnDefinition = "LONGTEXT")
    private String customLogoUrl;

    private String heroTitle;

    @Column(columnDefinition = "TEXT")
    private String heroSubtitle;

    private String pixKey;

    private String cityState;
}
