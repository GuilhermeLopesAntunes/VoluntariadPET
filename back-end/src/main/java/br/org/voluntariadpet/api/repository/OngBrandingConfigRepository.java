package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.OngBrandingConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface OngBrandingConfigRepository extends JpaRepository<OngBrandingConfig, String> {
}
