package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.FairPenAnimal;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FairPenAnimalRepository extends JpaRepository<FairPenAnimal, String> {

    Optional<FairPenAnimal> findByAnimalId(String animalId);
}
