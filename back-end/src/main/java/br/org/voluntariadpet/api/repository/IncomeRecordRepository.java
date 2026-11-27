package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.IncomeRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface IncomeRecordRepository extends JpaRepository<IncomeRecord, String> {
}
