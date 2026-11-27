package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.SponsorshipQuota;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SponsorshipQuotaRepository extends JpaRepository<SponsorshipQuota, String> {
}
