package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.MonthlyTransparencyReport;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MonthlyTransparencyReportRepository extends JpaRepository<MonthlyTransparencyReport, String> {
    Optional<MonthlyTransparencyReport> findTopByOrderByIdDesc();
}
