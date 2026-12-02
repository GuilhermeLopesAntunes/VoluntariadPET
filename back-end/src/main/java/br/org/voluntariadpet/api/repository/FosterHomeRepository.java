package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.FosterHome;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FosterHomeRepository extends JpaRepository<FosterHome, String> {
}
