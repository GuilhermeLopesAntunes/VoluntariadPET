package br.org.voluntariadpet.api.module.staff;

import br.org.voluntariadpet.api.config.LoginRateLimiter;
import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.config.tenant.TenantContext;
import br.org.voluntariadpet.api.domain.entity.ExpenseRecord;
import br.org.voluntariadpet.api.domain.entity.OngBrandingConfig;
import br.org.voluntariadpet.api.domain.entity.PreReturnSosAlert;
import br.org.voluntariadpet.api.domain.entity.StaffAccessRequest;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.AccessRequestStatus;
import br.org.voluntariadpet.api.domain.enums.StaffRole;
import br.org.voluntariadpet.api.module.staff.StaffDtos.AccessRequestInput;
import br.org.voluntariadpet.api.module.staff.StaffDtos.AccessRequestResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.BrandingConfigDto;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.LoginResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.StaffMemberItemResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.StaffProfileResponse;
import br.org.voluntariadpet.api.module.staff.StaffDtos.UpdateMemberRequest;
import br.org.voluntariadpet.api.module.staff.StaffDtos.UpdateProfileRequest;
import br.org.voluntariadpet.api.repository.ExpenseRecordRepository;
import br.org.voluntariadpet.api.repository.OngBrandingConfigRepository;
import br.org.voluntariadpet.api.repository.PreReturnSosAlertRepository;
import br.org.voluntariadpet.api.repository.StaffAccessRequestRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StaffService {

    private static final DateTimeFormatter REQ_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy 'às' HH:mm");

    private final StaffMemberRepository staffRepo;
    private final StaffAccessRequestRepository requestRepo;
    private final OngBrandingConfigRepository brandingRepo;
    private final ExpenseRecordRepository expenseRepo;
    private final PreReturnSosAlertRepository sosRepo;
    private final StaffTokenService tokenService;
    private final LoginRateLimiter loginRateLimiter;
    private final MediaStorageService mediaStorageService;

    public StaffService(
            StaffMemberRepository staffRepo,
            StaffAccessRequestRepository requestRepo,
            OngBrandingConfigRepository brandingRepo,
            ExpenseRecordRepository expenseRepo,
            PreReturnSosAlertRepository sosRepo,
            StaffTokenService tokenService,
            LoginRateLimiter loginRateLimiter,
            MediaStorageService mediaStorageService
    ) {
        this.staffRepo = staffRepo;
        this.requestRepo = requestRepo;
        this.brandingRepo = brandingRepo;
        this.expenseRepo = expenseRepo;
        this.sosRepo = sosRepo;
        this.tokenService = tokenService;
        this.loginRateLimiter = loginRateLimiter;
        this.mediaStorageService = mediaStorageService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest req, String clientIp) {
        if (req == null || req.pin() == null || !req.pin().trim().matches("\\d{4}")) {
            throw new IllegalArgumentException("Informe um PIN numérico de 4 dígitos.");
        }

        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();
        String targetDigits = normalizeWhatsappDigits(ddi, phone);

        if (targetDigits.length() < 10) {
            throw new IllegalArgumentException("Informe um número de WhatsApp válido com DDD.");
        }

        String tenantId = TenantContext.getTenantId();
        String safeIp = (clientIp == null || clientIp.isBlank()) ? "unknown" : clientIp.trim();
        String phoneOnlyDigits = phone.replaceAll("\\D", "");
        String canonicalPhoneKey = phoneOnlyDigits.length() >= 8 ? phoneOnlyDigits : targetDigits;
        String accountRateKey = tenantId + "|acct|" + canonicalPhoneKey;
        String ipRateKey = tenantId + "|ip|" + safeIp;

        // Bloqueia força bruta tanto por conta (independente de IP/DDI) quanto por IP (credential stuffing)
        loginRateLimiter.checkAllowed(accountRateKey);
        loginRateLimiter.checkAllowed(ipRateKey, LoginRateLimiter.MAX_IP_LOGIN_ATTEMPTS);

        StaffMember member = findMemberByPhoneDigits(ddi, phone, targetDigits).orElse(null);

        if (member == null) {
            boolean hasPending = requestRepo.findByStatusOrderByRequestedAtDesc(AccessRequestStatus.PENDENTE)
                    .stream()
                    .anyMatch(r -> normalizeWhatsappDigits(r.getDdi(), r.getPhone()).equals(targetDigits));
            loginRateLimiter.recordFailure(accountRateKey);
            loginRateLimiter.recordFailure(ipRateKey);
            if (hasPending) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Sua solicitação de acesso ainda está aguardando aprovação de um administrador."
                );
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "WhatsApp ou PIN incorretos.");
        }

        if (!member.authenticate(req.pin().trim())) {
            loginRateLimiter.recordFailure(accountRateKey);
            loginRateLimiter.recordFailure(ipRateKey);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "WhatsApp ou PIN incorretos.");
        }

        loginRateLimiter.recordSuccess(accountRateKey);
        int tokenVersion = member.getTokenVersion() <= 0 ? 1 : member.getTokenVersion();
        String token = tokenService.issueToken(member.getId(), tokenVersion, tenantId);
        StaffRole systemRole = member.getSystemRole() != null ? member.getSystemRole() : StaffRole.VOLUNTEER;

        return new LoginResponse(
                member.getId(),
                member.getName(),
                member.getRoles(),
                member.getPhotoUrl(),
                member.getDdi(),
                member.getPhone(),
                true,
                token,
                systemRole.name()
        );
    }

    @Transactional
    public AccessRequestResponse createAccessRequest(AccessRequestInput req) {
        if (req == null) {
            throw new IllegalArgumentException("Dados da solicitação inválidos.");
        }
        String ddi = (req.ddi() == null || req.ddi().isBlank()) ? "+55" : req.ddi().trim();
        String phone = req.phone() == null ? "" : req.phone().trim();
        String digits = normalizeWhatsappDigits(ddi, phone);
        if (digits.length() < 10) {
            throw new IllegalArgumentException("Informe um número de WhatsApp válido com DDD.");
        }

        String rawPin = req.newPin() != null ? req.newPin().trim() : "";
        if (!rawPin.matches("\\d{4}")) {
            throw new IllegalArgumentException("Informe um PIN numérico de 4 dígitos para a solicitação.");
        }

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
                .requestedPin(StaffTokenService.hashPin(rawPin))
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
    public AccessRequestResponse approveAccessRequest(String requestId, String reviewerStaffId) {
        StaffAccessRequest req = requestRepo.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitação não encontrada: " + requestId));

        if (req.getStatus() != AccessRequestStatus.PENDENTE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Esta solicitação já foi analisada anteriormente (" + req.getStatus().name() + ")."
            );
        }

        String ddi = (req.getDdi() == null || req.getDdi().isBlank()) ? "+55" : req.getDdi().trim();
        String phone = req.getPhone() == null ? "" : req.getPhone().trim();
        String digits = normalizeWhatsappDigits(ddi, phone);
        boolean isPinRecovery = "RECUPERACAO_PIN".equalsIgnoreCase(req.getRequestType());

        StaffMember existing = findMemberByPhoneDigits(ddi, phone, digits).orElse(null);

        String pinHash;
        if (req.getRequestedPin() != null && !req.getRequestedPin().isBlank()) {
            pinHash = StaffTokenService.hashPin(req.getRequestedPin().trim());
        } else {
            throw new IllegalArgumentException("Solicitação sem PIN válido definido.");
        }

        if (isPinRecovery) {
            if (existing == null || !existing.isActive()) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Nenhuma conta ativa encontrada com este WhatsApp para redefinição de PIN."
                );
            }
            existing.setPinHash(pinHash);
            existing.setTokenVersion((existing.getTokenVersion() <= 0 ? 1 : existing.getTokenVersion()) + 1);
            staffRepo.save(existing);
        } else {
            if (existing != null && existing.isActive()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Já existe um membro ativo cadastrado com este WhatsApp. Use a aba 'Membros ativos' para gerenciar a conta."
                );
            }
            if (existing != null) {
                existing.setPinHash(pinHash);
                existing.setTokenVersion((existing.getTokenVersion() <= 0 ? 1 : existing.getTokenVersion()) + 1);
                existing.setActive(true);
                // Segurança: reativação via solicitação de acesso SEMPRE recomeça como VOLUNTEER (evita escalação silenciosa de ex-ADMIN)
                existing.setSystemRole(StaffRole.VOLUNTEER);
                if (req.getVolunteerName() != null && !req.getVolunteerName().isBlank()) {
                    existing.setName(req.getVolunteerName().trim());
                }
                if (req.getRequestedRole() != null && !req.getRequestedRole().isBlank()) {
                    existing.setRoles(req.getRequestedRole().trim());
                }
                staffRepo.save(existing);
            } else {
                staffRepo.save(StaffMember.builder()
                        .name(req.getVolunteerName() != null && !req.getVolunteerName().isBlank() ? req.getVolunteerName().trim() : "Voluntário(a) Aprovado")
                        .roles(req.getRequestedRole() != null && !req.getRequestedRole().isBlank() ? req.getRequestedRole().trim() : "Voluntário(a) · Equipe")
                        .ddi(ddi)
                        .phone(phone)
                        .whatsappNumber(digits)
                        .pinHash(pinHash)
                        .systemRole(StaffRole.VOLUNTEER)
                        .tokenVersion(1)
                        .isActive(true)
                        .build());
            }
        }

        if (reviewerStaffId != null && !reviewerStaffId.isBlank()) {
            staffRepo.findById(reviewerStaffId).ifPresent(req::setReviewedByStaff);
        }
        req.setRequestedPin(null);
        req.setStatus(AccessRequestStatus.APROVADO);
        return toRequestResponse(requestRepo.save(req));
    }

    @Transactional
    public AccessRequestResponse rejectAccessRequest(String requestId, String reviewerStaffId) {
        StaffAccessRequest req = requestRepo.findById(requestId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitação não encontrada: " + requestId));
        if (req.getStatus() != AccessRequestStatus.PENDENTE) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Apenas solicitações pendentes podem ser recusadas."
            );
        }
        if (reviewerStaffId != null && !reviewerStaffId.isBlank()) {
            staffRepo.findById(reviewerStaffId).ifPresent(req::setReviewedByStaff);
        }
        req.setRequestedPin(null);
        req.setStatus(AccessRequestStatus.RECUSADO);
        return toRequestResponse(requestRepo.save(req));
    }

    @Transactional(readOnly = true)
    public List<StaffMemberItemResponse> listStaffMembers() {
        return staffRepo.findAll().stream()
                .map(this::toMemberItemResponse)
                .toList();
    }

    @Transactional
    public StaffMemberItemResponse updateStaffMember(String memberId, UpdateMemberRequest req) {
        StaffMember m = staffRepo.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Membro da equipe não encontrado: " + memberId));

        if (req.name() != null && !req.name().isBlank()) {
            m.setName(req.name().trim());
        }
        if (req.roles() != null && !req.roles().isBlank()) {
            m.setRoles(req.roles().trim());
        }
        if (req.newPin() != null && !req.newPin().isBlank()) {
            String cleanPin = req.newPin().trim();
            if (!cleanPin.matches("\\d{4}")) {
                throw new IllegalArgumentException("O novo PIN deve conter exatamente 4 dígitos numéricos.");
            }
            m.resetPin(cleanPin);
        }

        StaffRole currentRole = m.getSystemRole() != null ? m.getSystemRole() : StaffRole.VOLUNTEER;
        StaffRole nextRole = currentRole;
        if (req.systemRole() != null && !req.systemRole().isBlank()) {
            try {
                nextRole = StaffRole.valueOf(req.systemRole().trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new IllegalArgumentException("Papel de acesso inválido. Utilize ADMIN ou VOLUNTEER.");
            }
        }

        boolean nextActive = req.isActive() != null ? req.isActive() : m.isActive();

        boolean wasActiveAdmin = m.isActive() && currentRole == StaffRole.ADMIN;
        boolean willRemainActiveAdmin = nextActive && nextRole == StaffRole.ADMIN;

        if (wasActiveAdmin && !willRemainActiveAdmin) {
            long otherActiveAdmins = countOtherActiveAdmins(memberId);
            if (otherActiveAdmins == 0) {
                throw new IllegalArgumentException("Não é possível desativar ou rebaixar o único administrador ativo da ONG.");
            }
        }

        m.setSystemRole(nextRole);
        m.setActive(nextActive);

        StaffMember saved = staffRepo.save(m);
        return toMemberItemResponse(saved);
    }

    @Transactional
    public Map<String, String> deleteStaffMember(String memberId, String currentStaffId) {
        if (memberId.equals(currentStaffId)) {
            throw new IllegalArgumentException("Você não pode excluir a própria conta enquanto está logado.");
        }
        StaffMember target = staffRepo.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Membro da equipe não encontrado: " + memberId));

        StaffRole targetRole = target.getSystemRole() != null ? target.getSystemRole() : StaffRole.VOLUNTEER;
        if (target.isActive() && targetRole == StaffRole.ADMIN && countOtherActiveAdmins(memberId) == 0) {
            throw new IllegalArgumentException("Não é possível remover o único administrador ativo da ONG.");
        }

        for (StaffAccessRequest r : requestRepo.findByReviewedByStaffId(memberId)) {
            r.setReviewedByStaff(null);
            requestRepo.save(r);
        }
        for (ExpenseRecord exp : expenseRepo.findByAuditedByStaffId(memberId)) {
            exp.setAuditedByStaff(null);
            expenseRepo.save(exp);
        }
        for (PreReturnSosAlert alert : sosRepo.findByResolvedByStaffId(memberId)) {
            alert.setResolvedByStaff(null);
            sosRepo.save(alert);
        }

        String previousPhotoUrl = target.getPhotoUrl();
        staffRepo.delete(target);
        mediaStorageService.deleteImageIfManaged(previousPhotoUrl);
        return Map.of("deletedId", memberId, "status", "DELETED");
    }

    private long countOtherActiveAdmins(String excludedMemberId) {
        return staffRepo.findAll().stream()
                .filter(other -> other.isActive()
                        && other.getSystemRole() == StaffRole.ADMIN
                        && !other.getId().equals(excludedMemberId))
                .count();
    }

    private Optional<StaffMember> findMemberByPhoneDigits(String ddi, String phone, String targetDigits) {
        Optional<StaffMember> exact = staffRepo.findByDdiAndPhone(ddi, phone);
        if (exact.isPresent()) return exact;
        Optional<StaffMember> byWa = staffRepo.findByWhatsappNumber(targetDigits);
        if (byWa.isPresent()) return byWa;
        String cleanDdiDigits = ddi == null ? "55" : ddi.replaceAll("\\D", "");
        String phoneOnlyDigits = phone.replaceAll("\\D", "");
        return staffRepo.findAll().stream()
                .filter(m -> {
                    String mWa = m.getWhatsappNumber() != null ? m.getWhatsappNumber().replaceAll("\\D", "") : "";
                    if (mWa.equals(targetDigits)) {
                        return true;
                    }
                    String mDdi = (m.getDdi() == null || m.getDdi().isBlank())
                            ? "55"
                            : m.getDdi().replaceAll("\\D", "");
                    String mPh = m.getPhone() != null ? m.getPhone().replaceAll("\\D", "") : "";
                    return !phoneOnlyDigits.isEmpty()
                            && mDdi.equals(cleanDdiDigits)
                            && mPh.equals(phoneOnlyDigits);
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
    public StaffProfileResponse getProfileById(String staffId) {
        if (staffId == null || staffId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida.");
        }
        StaffMember member = staffRepo.findById(staffId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil não encontrado."));
        return toProfileResponse(member);
    }

    @Transactional
    public StaffProfileResponse updateProfile(String targetId, String authenticatedStaffId, UpdateProfileRequest req) {
        if (authenticatedStaffId == null || !authenticatedStaffId.equals(targetId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você só pode alterar o seu próprio perfil.");
        }
        StaffMember member = staffRepo.findById(authenticatedStaffId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Perfil não encontrado."));

        if (req.photoUrl() != null && !req.photoUrl().isBlank()) {
            MediaValidationUtil.validateImageOrDataUrl(req.photoUrl(), "foto de perfil");
        }

        member.updateProfile(req.name(), req.roles(), null);
        if (req.photoUrl() != null) {
            String previousPhotoUrl = member.getPhotoUrl();
            String nextPhotoUrl = req.photoUrl().isBlank()
                    ? null
                    : mediaStorageService.storeImageIfDataUrl(req.photoUrl(), "staff");
            member.setPhotoUrl(nextPhotoUrl);
            mediaStorageService.deleteImageIfReplaced(previousPhotoUrl, nextPhotoUrl);
        }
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
        if (req == null) {
            throw new IllegalArgumentException("Dados de personalização inválidos.");
        }
        if (req.primaryColor() != null && !req.primaryColor().isBlank()) {
            MediaValidationUtil.validateHexColor(req.primaryColor());
        }
        if (req.customLogoUrl() != null && !req.customLogoUrl().isBlank()) {
            MediaValidationUtil.validateImageOrDataUrl(req.customLogoUrl(), "logo da ONG");
        }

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
        if (req.customLogoUrl() != null) {
            String previousLogoUrl = cfg.getCustomLogoUrl();
            String nextLogoUrl = req.customLogoUrl().isBlank()
                    ? null
                    : mediaStorageService.storeImageIfDataUrl(req.customLogoUrl(), "branding");
            cfg.setCustomLogoUrl(nextLogoUrl);
            mediaStorageService.deleteImageIfReplaced(previousLogoUrl, nextLogoUrl);
        }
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

    private StaffMemberItemResponse toMemberItemResponse(StaffMember m) {
        StaffRole role = m.getSystemRole() != null ? m.getSystemRole() : StaffRole.VOLUNTEER;
        return new StaffMemberItemResponse(
                m.getId(),
                m.getName(),
                m.getRoles(),
                m.getPhotoUrl(),
                m.getDdi(),
                m.getPhone(),
                m.isActive(),
                role.name()
        );
    }

    private StaffProfileResponse toProfileResponse(StaffMember m) {
        StaffRole role = m.getSystemRole() != null ? m.getSystemRole() : StaffRole.VOLUNTEER;
        return new StaffProfileResponse(
                m.getId(),
                m.getName(),
                m.getRoles(),
                m.getPhotoUrl(),
                m.getDdi(),
                m.getPhone(),
                m.getWhatsappNumber(),
                role.name()
        );
    }
}
