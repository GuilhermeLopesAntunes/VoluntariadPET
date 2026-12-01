package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.StaffAccessRequest;
import br.org.voluntariadpet.api.domain.enums.AccessRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StaffAccessRequestRepository extends JpaRepository<StaffAccessRequest, String> {

    List<StaffAccessRequest> findByStatusOrderByRequestedAtDesc(AccessRequestStatus status);

    List<StaffAccessRequest> findByReviewedByStaffId(String staffId);
}
