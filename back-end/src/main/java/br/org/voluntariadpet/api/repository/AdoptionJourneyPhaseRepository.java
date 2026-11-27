package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.AdoptionJourneyPhase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AdoptionJourneyPhaseRepository extends JpaRepository<AdoptionJourneyPhase, String> {
}
