package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.PetCheckIn;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PetCheckInRepository extends JpaRepository<PetCheckIn, String> {

    List<PetCheckIn> findAllByOrderBySentAtDesc();

    List<PetCheckIn> findByAnimalId(String animalId);
}
