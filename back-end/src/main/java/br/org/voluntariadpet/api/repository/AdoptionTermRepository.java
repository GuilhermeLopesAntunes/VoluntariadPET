package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.AdoptionTerm;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AdoptionTermRepository extends JpaRepository<AdoptionTerm, String> {

    Optional<AdoptionTerm> findByProtocol(String protocol);
}
