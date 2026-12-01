package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.PreReturnSosAlert;
import br.org.voluntariadpet.api.domain.enums.SosAlertStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PreReturnSosAlertRepository extends JpaRepository<PreReturnSosAlert, String> {

    List<PreReturnSosAlert> findByStatusOrderByReportedAtDesc(SosAlertStatus status);

    List<PreReturnSosAlert> findByAnimalId(String animalId);

    List<PreReturnSosAlert> findByResolvedByStaffId(String staffId);
}
