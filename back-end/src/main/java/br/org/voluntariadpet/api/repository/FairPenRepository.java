package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.FairPen;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FairPenRepository extends JpaRepository<FairPen, String> {

    Optional<FairPen> findByNumber(String number);
}
