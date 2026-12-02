package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.FosterAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FosterAllocationRepository extends JpaRepository<FosterAllocation, String> {

    Optional<FosterAllocation> findByAnimalIdAndIsActiveTrue(String animalId);

    List<FosterAllocation> findByAnimalId(String animalId);
}
