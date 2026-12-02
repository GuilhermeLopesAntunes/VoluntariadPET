package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.StaffMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface StaffMemberRepository extends JpaRepository<StaffMember, String> {

    Optional<StaffMember> findByDdiAndPhone(String ddi, String phone);

    Optional<StaffMember> findByWhatsappNumber(String whatsappNumber);
}
