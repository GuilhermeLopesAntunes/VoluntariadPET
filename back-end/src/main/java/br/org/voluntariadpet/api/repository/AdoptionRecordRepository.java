package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.AdoptionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AdoptionRecordRepository extends JpaRepository<AdoptionRecord, String> {

    Optional<AdoptionRecord> findByAnimalId(String animalId);

    List<AdoptionRecord> findByOriginPenId(String originPenId);
}
