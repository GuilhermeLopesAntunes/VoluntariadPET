package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.domain.entity.OngBrandingConfig;
import br.org.voluntariadpet.api.domain.entity.StaffAccessRequest;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.AccessRequestStatus;
import br.org.voluntariadpet.api.module.staff.StaffDtos.AccessRequestInput;
import br.org.voluntariadpet.api.module.staff.StaffDtos.AccessRequestResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.BrandingConfigDto;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.StaffMemberItemResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.StaffProfileResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.UpdateMemberRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.UpdateProfileRequest;
import br.org.voluntariadpet.api.repository.OngBrandingConfigRepository;
import br.org.voluntariadpet.api.repository.StaffAccessRequestRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StaffService {

    private static final DateTimeFormatter REQ_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm");

    private final StaffMemberRepository staffRepo;
    private final StaffAccessRequestRepository requestRepo;
    private final OngBrandingConfigRepository brandingRepo;
    private final StaffTokenService tokenService;

    public StaffService(
            StaffMemberRepository staffRepo,
            StaffAccessRequestRepository requestRepo,
            OngBrandingConfigRepository brandingRepo,
            StaffTokenService tokenService
    ) {
        this.staffRepo = staffRepo;
        this.requestRepo = requestRepo;
        this.brandingRepo = brandingRepo;
        this.tokenService = tokenService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest req) {
        if (req == null || req.pin() == null || !req.pin().matches("\\d{4}")) {
            throw new IllegalArgumentException("Informe um PIN numérico de 4 dígitos.");
        }

        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();
        String targetDigits = normalizeWhatsappDigits(ddi, phone);

        if (targetDigits.length() < 10) {
            throw new IllegalArgumentException("Informe um número de WhatsApp válido com DDD.");
        }

        StaffMember member = findMemberByPhoneDigits(ddi, phone, targetDigits).orElse(null);

        if (member == null) {
            boolean hasPending = requestRepo.findByStatusOrderByRequestedAtDesc(AccessRequestStatus.PENDENTE)
                    .stream()
                    .anyMatch(r -> normalizeWhatsappDigits(r.getDdi(), r.getPhone()).equals(targetDigits));
            if (hasPending) {
                throw new IllegalArgumentException("Sua solicitação de acesso ainda está aguardando aprovação de um administrador.");
            }
            throw new IllegalArgumentException("WhatsApp não cadastrado na equipe. Solicite seu acesso em 'Primeiro acesso'.");
        }

        if (!member.authenticate(req.pin())) {
            throw new IllegalArgumentException("PIN incorreto para o WhatsApp informado.");
        }

        String token = tokenService.issueToken(member.getId(), member.getPhone());

        return new LoginResponse(
                member.getId(),
                member.getName(),
                member.getRoles(),
                member.getPhotoUrl(),
                member.getDdi(),
                member.getPhone(),
                true,
                token
        );
    }

    @Transactional
    public AccessRequestResponse createAccessRequest(AccessRequestInput req) {
        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();
        String type = (req.requestType() == null || req.requestType().isBlank())
                ? "PRIMEIRO_ACESSO"
                : req.requestType().trim();
        String name = (req.name() == null || req.name().isBlank())
                ? "Novo Voluntário(a)"
                : req.name().trim();
        String roles = (req.roles() == null || req.roles().isBlank())
                ? "Voluntário(a) · Equipe"
                : req.roles().trim();

        StaffAccessRequest entity = StaffAccessRequest.builder()
                .ddi(ddi)
                .phone(phone)
                .volunteerName(name)
                .requestedRole(roles)
                .requestedPin(req.newPin() != null ? req.newPin().trim() : "1234")
                .requestType(type)
                .status(AccessRequestStatus.PENDENTE)
                .build();
        return toRequestResponse(requestRepo.save(entity));
    }

    @Transactional(readOnly = true)
    public List<AccessRequestResponse> listAccessRequests() {
        return requestRepo.findAll().stream()
                .sorted((a, b) -> {
                    if (a.getStatus() == AccessRequestStatus.PENDENTE && b.getStatus() != AccessRequestStatus.PENDENTE) return -1;
                    if (a.getStatus() != AccessRequestStatus.PENDENTE && b.getStatus() == AccessRequestStatus.PENDENTE) return 1;
                    if (a.getRequestedAt() == null || b.getRequestedAt() == null) return 0;
                    return b.getRequestedAt().compareTo(a.getRequestedAt());
                })
                .map(this::toRequestResponse)
                .toList();
    }

    @Transactional
    public AccessRequestResponse approveAccessRequest(String requestId) {
        StaffAccessRequest req = requestRepo.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Solicitação não encontrada: " + requestId));

        String ddi = (req.getDdi() == null || req.getDdi().isBlank()) ? "+55" : req.getDdi().trim();
        String phone = req.getPhone() == null ? "" : req.getPhone().trim();
        String digits = normalizeWhatsappDigits(ddi, phone);
        String pin = (req.getRequestedPin() != null && req.getRequestedPin().matches("\\d{4}"))
                ? req.getRequestedPin()
                : "1234";

        StaffMember member = findMemberByPhoneDigits(ddi, phone, digits).orElse(null);
        if (member != null) {
            member.resetPin(pin);
            member.setActive(true);
            if (req.getVolunteerName() != null && !req.getVolunteerName().isBlank()) {
                member.setName(req.getVolunteerName());
            }
            if (req.getRequestedRole() != null && !req.getRequestedRole().isBlank()) {
                member.setRoles(req.getRequestedRole());
            }
            staffRepo.save(member);
        } else {
            staffRepo.save(StaffMember.builder()
                    .name(req.getVolunteerName() != null && !req.getVolunteerName().isBlank() ? req.getVolunteerName() : "Voluntário(a) Aprovado")
                    .roles(req.getRequestedRole() != null && !req.getRequestedRole().isBlank() ? req.getRequestedRole() : "Voluntário(a) · Equipe")
                    .ddi(ddi)
                    .phone(phone)
                    .whatsappNumber(digits)
                    .pinHash(StaffTokenService.hashPin(pin))
                    .isActive(true)
                    .build());
        }

        req.setStatus(AccessRequestStatus.APROVADO);
        return toRequestResponse(requestRepo.save(req));
    }

    @Transactional(readOnly = true)
    public List<StaffMemberItemResponse> listStaffMembers() {
        return staffRepo.findAll().stream()
                .map(m -> new StaffMemberItemResponse(
                        m.getId(),
                        m.getName(),
                        m.getRoles(),
                        m.getPhotoUrl(),
                        m.getDdi(),
                        m.getPhone(),
                        m.isActive()
                ))
                .toList();
    }

    @Transactional
    public StaffMemberItemResponse updateStaffMember(String memberId, UpdateMemberRequest req) {
        StaffMember m = staffRepo.findById(memberId)
                .orElseThrow(() -> new IllegalArgumentException("Membro da equipe não encontrado: " + memberId));
        if (req.name() != null && !req.name().isBlank()) {
            m.setName(req.name().trim());
        }
        if (req.roles() != null && !req.roles().isBlank()) {
            m.setRoles(req.roles().trim());
        }
        if (req.newPin() != null && req.newPin().trim().matches("\\d{4}")) {
            m.resetPin(req.newPin().trim());
        }
        if (req.isActive() != null) {
            if (!req.isActive()) {
                long activeOthers = staffRepo.findAll().stream()
                        .filter(other -> other.isActive() && !other.getId().equals(memberId))
                        .count();
                if (activeOthers == 0) {
                    throw new IllegalArgumentException("Não é possível desativar o único administrador ativo da ONG.");
                }
            }
            m.setActive(req.isActive());
        }
        StaffMember saved = staffRepo.save(m);
        return new StaffMemberItemResponse(
                saved.getId(), saved.getName(), saved.getRoles(), saved.getPhotoUrl(),
                saved.getDdi(), saved.getPhone(), saved.isActive()
        );
    }

    @Transactional
    public Map<String, String> deleteStaffMember(String memberId, String currentStaffId) {
        if (memberId.equals(currentStaffId)) {
            throw new IllegalArgumentException("Você não pode excluir a própria conta enquanto está logado.");
        }
        StaffMember target = staffRepo.findById(memberId)
                .orElseThrow(() -> new IllegalArgumentException("Membro da equipe não encontrado: " + memberId));
        long activeOthers = staffRepo.findAll().stream()
                .filter(other -> other.isActive() && !other.getId().equals(memberId))
                .count();
        if (activeOthers == 0) {
            throw new IllegalArgumentException("Não é possível remover o único administrador ativo da ONG.");
        }
        requestRepo.findAll().forEach(r -> {
            if (r.getReviewedByStaff() != null && memberId.equals(r.getReviewedByStaff().getId())) {
                r.setReviewedByStaff(null);
                requestRepo.save(r);
            }
        });
        staffRepo.delete(target);
        return Map.of("deletedId", memberId, "status", "DELETED");
    }

    @Transactional
    public AccessRequestResponse rejectAccessRequest(String requestId) {
        StaffAccessRequest req = requestRepo.findById(requestId)
                .orElseThrow(() -> new IllegalArgumentException("Solicitação não encontrada: " + requestId));
        req.setStatus(AccessRequestStatus.RECUSADO);
        return toRequestResponse(requestRepo.save(req));
    }

    private Optional<StaffMember> findMemberByPhoneDigits(String ddi, String phone, String targetDigits) {
        Optional<StaffMember> exact = staffRepo.findByDdiAndPhone(ddi, phone);
        if (exact.isPresent()) return exact;
        Optional<StaffMember> byWa = staffRepo.findByWhatsappNumber(targetDigits);
        if (byWa.isPresent()) return byWa;
        String phoneOnlyDigits = phone.replaceAll("\\D", "");
        return staffRepo.findAll().stream()
                .filter(m -> {
                    String mWa = m.getWhatsappNumber() != null ? m.getWhatsappNumber().replaceAll("\\D", "") : "";
                    String mPh = m.getPhone() != null ? m.getPhone().replaceAll("\\D", "") : "";
                    return mWa.equals(targetDigits) || (!phoneOnlyDigits.isEmpty() && mPh.equals(phoneOnlyDigits));
                })
                .findFirst();
    }

    private String normalizeWhatsappDigits(String ddi, String phone) {
        String ddiDigits = ddi == null ? "55" : ddi.replaceAll("\\D", "");
        String phoneDigits = phone == null ? "" : phone.replaceAll("\\D", "");
        if (phoneDigits.startsWith(ddiDigits) && phoneDigits.length() >= 12) {
            return phoneDigits;
        }
        return ddiDigits + phoneDigits;
    }

    private AccessRequestResponse toRequestResponse(StaffAccessRequest r) {
        String dateLabel = r.getRequestedAt() != null ? r.getRequestedAt().format(REQ_FMT) : "Agora mesmo";
        return new AccessRequestResponse(
                r.getId(),
                r.getDdi(),
                r.getPhone(),
                r.getVolunteerName() != null ? r.getVolunteerName() : "Novo Voluntário(a)",
                r.getRequestedRole() != null ? r.getRequestedRole() : "Voluntário(a) · Equipe",
                r.getRequestType(),
                r.getStatus() != null ? r.getStatus().name() : AccessRequestStatus.PENDENTE.name(),
                dateLabel
        );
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

    @Transactional(readOnly = true)
    public BrandingConfigDto getBrandingConfig() {
        OngBrandingConfig cfg = brandingRepo.findById("branding-main")
                .or(() -> brandingRepo.findAll().stream().findFirst())
                .orElseGet(() -> OngBrandingConfig.builder()
                        .id("branding-main")
                        .ongName("VoluntariadPET")
                        .primaryColor("#047857")
                        .iconName("paw")
                        .heroTitle("Adote, acolha ou apadrinhe.")
                        .heroSubtitle("Proteção animal com selo sanitário e prestação de contas em tempo real.")
                        .pixKey("12.345.678/0001-90")
                        .cityState("Montes Claros/MG")
                        .build());
        return toBrandingDto(cfg);
    }

    @Transactional
    public BrandingConfigDto updateBrandingConfig(BrandingConfigDto req) {
        OngBrandingConfig cfg = brandingRepo.findById("branding-main")
                .or(() -> brandingRepo.findAll().stream().findFirst())
                .orElseGet(() -> OngBrandingConfig.builder().id("branding-main").build());

        if (req.ongName() != null && !req.ongName().isBlank()) {
            cfg.setOngName(req.ongName().trim());
        }
        if (req.primaryColor() != null && !req.primaryColor().isBlank()) {
            cfg.setPrimaryColor(req.primaryColor().trim());
        }
        if (req.iconName() != null && !req.iconName().isBlank()) {
            cfg.setIconName(req.iconName().trim());
        }
        cfg.setCustomLogoUrl(req.customLogoUrl());
        if (req.heroTitle() != null && !req.heroTitle().isBlank()) {
            cfg.setHeroTitle(req.heroTitle().trim());
        }
        if (req.heroSubtitle() != null && !req.heroSubtitle().isBlank()) {
            cfg.setHeroSubtitle(req.heroSubtitle().trim());
        }
        if (req.pixKey() != null && !req.pixKey().isBlank()) {
            cfg.setPixKey(req.pixKey().trim());
        }
        if (req.cityState() != null && !req.cityState().isBlank()) {
            cfg.setCityState(req.cityState().trim());
        }

        return toBrandingDto(brandingRepo.save(cfg));
    }

    private BrandingConfigDto toBrandingDto(OngBrandingConfig c) {
        return new BrandingConfigDto(
                c.getId(),
                c.getOngName(),
                c.getPrimaryColor(),
                c.getIconName(),
                c.getCustomLogoUrl(),
                c.getHeroTitle(),
                c.getHeroSubtitle(),
                c.getPixKey(),
                c.getCityState()
        );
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
