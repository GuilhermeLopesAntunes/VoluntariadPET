package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.RescuedAnimal;
import br.org.voluntariadpet.api.domain.enums.AnimalStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RescuedAnimalRepository extends JpaRepository<RescuedAnimal, String> {

    List<RescuedAnimal> findByStatusNotOrderByCreatedAtDesc(AnimalStatus status);
}
