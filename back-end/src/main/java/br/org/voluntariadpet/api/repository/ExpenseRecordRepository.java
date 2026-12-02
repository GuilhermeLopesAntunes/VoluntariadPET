package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.ExpenseRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExpenseRecordRepository extends JpaRepository<ExpenseRecord, String> {

    List<ExpenseRecord> findByAuditedByStaffId(String staffId);
}
