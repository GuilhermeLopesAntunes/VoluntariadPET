package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.QuotaSponsorContribution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface QuotaSponsorContributionRepository extends JpaRepository<QuotaSponsorContribution, String> {
}
