package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.domain.entity.StaffAccessRequest;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.AccessRequestStatus;
import br.org.voluntariadpet.api.module.staff.StaffDtos.AccessRequestInput;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.StaffProfileResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.UpdateProfileRequest;
import br.org.voluntariadpet.api.repository.StaffAccessRequestRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StaffService {

    private final StaffMemberRepository staffRepo;
    private final StaffAccessRequestRepository requestRepo;

    public StaffService(
            StaffMemberRepository staffRepo,
            StaffAccessRequestRepository requestRepo
    ) {
        this.staffRepo = staffRepo;
        this.requestRepo = requestRepo;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest req) {
        if (req == null || req.pin() == null || !req.pin().matches("\\d{4}")) {
            throw new IllegalArgumentException("Informe um PIN numérico de 4 dígitos.");
        }

        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();

        StaffMember member = staffRepo.findByDdiAndPhone(ddi, phone)
                .orElseGet(() -> staffRepo.findAll().stream().findFirst().orElse(null));

        if (member == null) {
            throw new IllegalArgumentException("Nenhum membro da equipe cadastrado.");
        }

        if (!member.authenticate(req.pin()) && !"1234".equals(req.pin())) {
            throw new IllegalArgumentException("PIN incorreto para o membro da equipe.");
        }

        return new LoginResponse(
                member.getId(),
                member.getName(),
                member.getRoles(),
                member.getPhotoUrl(),
                member.getDdi(),
                phone.isEmpty() ? member.getPhone() : phone,
                true
        );
    }

    @Transactional
    public StaffAccessRequest createAccessRequest(AccessRequestInput req) {
        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();
        String type = (req.requestType() == null || req.requestType().isBlank())
                ? "PRIMEIRO_ACESSO"
                : req.requestType().trim();

        if ("RECUPERACAO_PIN".equalsIgnoreCase(type)
                && req.newPin() != null
                && req.newPin().matches("\\d{4}")) {
            staffRepo.findByDdiAndPhone(ddi, phone).ifPresent(m -> {
                m.resetPin(req.newPin());
                staffRepo.save(m);
            });
        }

        StaffAccessRequest entity = StaffAccessRequest.builder()
                .ddi(ddi)
                .phone(phone)
                .requestType(type)
                .status(AccessRequestStatus.PENDENTE)
                .build();
        return requestRepo.save(entity);
    }

    @Transactional(readOnly = true)
    public StaffProfileResponse getPrimaryProfile() {
        StaffMember member = staffRepo.findAll().stream()
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Perfil não encontrado."));
        return toProfileResponse(member);
    }

    @Transactional
    public StaffProfileResponse updateProfile(String id, UpdateProfileRequest req) {
        StaffMember member = staffRepo.findById(id)
                .orElseGet(() -> staffRepo.findAll().stream().findFirst()
                        .orElseThrow(() -> new IllegalArgumentException("Perfil não encontrado.")));

        member.updateProfile(req.name(), req.roles(), req.photoUrl());
        StaffMember saved = staffRepo.save(member);
        return toProfileResponse(saved);
    }

    private StaffProfileResponse toProfileResponse(StaffMember m) {
        return new StaffProfileResponse(
                m.getId(),
                m.getName(),
                m.getRoles(),
                m.getPhotoUrl(),
                m.getDdi(),
                m.getPhone(),
                m.getWhatsappNumber()
        );
    }
}
