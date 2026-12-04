package br.org.voluntariadpet.api.config.tenant;

import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.domain.entity.AdoptionJourneyPhase;
import br.org.voluntariadpet.api.domain.entity.OngBrandingConfig;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.entity.TelegramBotConfig;
import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import br.org.voluntariadpet.api.domain.enums.StaffRole;
import br.org.voluntariadpet.api.repository.AdoptionJourneyPhaseRepository;
import br.org.voluntariadpet.api.repository.OngBrandingConfigRepository;
import br.org.voluntariadpet.api.repository.StaffMemberRepository;
import br.org.voluntariadpet.api.repository.TelegramBotConfigRepository;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Garante o bootstrap seguro de toda ONG (inclusive em produção com APP_DEMO_ENABLED=false):
 * - Registros estruturais mínimos (branding padrão, configuração inicial do bot e fases de pós-adoção).
 * - Criação do primeiro ADMIN a partir de APP_BOOTSTRAP_ADMIN_PHONE e APP_BOOTSTRAP_ADMIN_PIN quando
 *   o tenant ainda não possui nenhum administrador ativo.
 */
@Component
@Order(2)
public class TenantBootstrapInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(TenantBootstrapInitializer.class);

    private final TenantProperties tenantProperties;
    private final StaffMemberRepository staffRepo;
    private final OngBrandingConfigRepository brandingRepo;
    private final TelegramBotConfigRepository botRepo;
    private final AdoptionJourneyPhaseRepository phaseRepo;
    private final TransactionTemplate transactionTemplate;
    private final boolean demoEnabled;
    private final String bootstrapAdminDdi;
    private final String bootstrapAdminPhone;
    private final String bootstrapAdminPin;
    private final String bootstrapAdminName;

    public TenantBootstrapInitializer(
            TenantProperties tenantProperties,
            StaffMemberRepository staffRepo,
            OngBrandingConfigRepository brandingRepo,
            TelegramBotConfigRepository botRepo,
            AdoptionJourneyPhaseRepository phaseRepo,
            PlatformTransactionManager transactionManager,
            @Value("${app.demo.enabled:false}") boolean demoEnabled,
            @Value("${app.bootstrap.admin.ddi:+55}") String bootstrapAdminDdi,
            @Value("${app.bootstrap.admin.phone:}") String bootstrapAdminPhone,
            @Value("${app.bootstrap.admin.pin:}") String bootstrapAdminPin,
            @Value("${app.bootstrap.admin.name:Coordenação da ONG}") String bootstrapAdminName
    ) {
        this.tenantProperties = tenantProperties;
        this.staffRepo = staffRepo;
        this.brandingRepo = brandingRepo;
        this.botRepo = botRepo;
        this.phaseRepo = phaseRepo;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.demoEnabled = demoEnabled;
        this.bootstrapAdminDdi = bootstrapAdminDdi != null && !bootstrapAdminDdi.isBlank() ? bootstrapAdminDdi.trim() : "+55";
        this.bootstrapAdminPhone = bootstrapAdminPhone != null ? bootstrapAdminPhone.trim() : "";
        this.bootstrapAdminPin = bootstrapAdminPin != null ? bootstrapAdminPin.trim() : "";
        this.bootstrapAdminName = bootstrapAdminName != null && !bootstrapAdminName.isBlank()
                ? bootstrapAdminName.trim()
                : "Coordenação da ONG";
    }

    @Override
    public void run(ApplicationArguments args) {
        for (TenantProperties.TenantDefinition tenant : tenantProperties.getTenants()) {
            try {
                TenantContext.setTenantId(tenant.id());
                transactionTemplate.executeWithoutResult(status -> bootstrapCurrentTenant(tenant.id()));
            } catch (Exception ex) {
                log.error("Falha no bootstrap estrutural do tenant '{}': {}", tenant.id(), ex.getMessage());
            } finally {
                TenantContext.clear();
            }
        }
    }

    private void bootstrapCurrentTenant(String tenantId) {
        if (brandingRepo.count() == 0) {
            brandingRepo.save(OngBrandingConfig.builder()
                    .id("branding-main")
                    .ongName("VoluntariadPET")
                    .primaryColor("#047857")
                    .iconName("paw")
                    .heroTitle("Adote, acolha ou apadrinhe.")
                    .heroSubtitle("Proteção animal com selo sanitário e prestação de contas em tempo real.")
                    .pixKey("12.345.678/0001-90")
                    .cityState("Montes Claros/MG")
                    .build());
        }

        if (botRepo.count() == 0) {
            String randomCode = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            botRepo.save(TelegramBotConfig.builder()
                    .id("telegram-bot-main")
                    .botUsername("")
                    .botTokenEncrypted("")
                    .groupChatId("")
                    .webhookUrl("")
                    .autoOcrEnabled(true)
                    .autoPublishTransparency(true)
                    .requireSefazKeyValidation(true)
                    .defaultCategoryKey(ExpenseCategoryKey.RACAO)
                    .pairingCommandCode("/vincular ONG-" + randomCode)
                    .build());
        }

        if (phaseRepo.count() == 0) {
            phaseRepo.saveAll(List.of(
                    AdoptionJourneyPhase.builder()
                            .id("phase-3-days")
                            .rangeBadge("3 dias")
                            .title("Primeiros 3 dias")
                            .subtitle("Descompressão e chegada ao novo lar")
                            .goldenRule("Fase de adaptação inicial: ofereça espaço tranquilo, água fresca e rotina calma.")
                            .checklistTasks(List.of(
                                    "Preparar cantinho calmo com água, ração e cama limpa",
                                    "Conferir portões, janelas e rotas de fuga",
                                    "Evitar visitas excessivas nas primeiras 72 horas"
                            ))
                            .build(),
                    AdoptionJourneyPhase.builder()
                            .id("phase-3-weeks")
                            .rangeBadge("3 semanas")
                            .title("Primeiras 3 semanas")
                            .subtitle("Rotina, confiança e vínculo")
                            .goldenRule("O pet começa a entender os horários da casa e demonstrar sua personalidade real.")
                            .checklistTasks(List.of(
                                    "Estabelecer horários fixos de alimentação e passeios",
                                    "Reforçar comportamentos positivos com petiscos e carinho",
                                    "Enviar Pet Check-in com foto para a equipe da ONG"
                            ))
                            .build(),
                    AdoptionJourneyPhase.builder()
                            .id("phase-3-months")
                            .rangeBadge("3 meses")
                            .title("Primeiros 3 meses")
                            .subtitle("Pertencimento e família consolidada")
                            .goldenRule("Vínculo firmado! Mantenha vacinas anuais, vermífugos e consultas preventivas em dia.")
                            .checklistTasks(List.of(
                                    "Revisar calendário anual de vacinas e vermifugação",
                                    "Atualizar plaquinha de identificação com seu telefone",
                                    "Compartilhar evolução do pet com a rede de proteção"
                            ))
                            .build()
            ));
        }

        boolean hasActiveAdmin = staffRepo.findAll().stream()
                .anyMatch(m -> m.isActive() && m.getSystemRole() == StaffRole.ADMIN);

        if (!hasActiveAdmin) {
            String phoneDigits = bootstrapAdminPhone.replaceAll("\\D", "");
            if (phoneDigits.length() >= 10 && bootstrapAdminPin.matches("\\d{4}")) {
                String ddiDigits = bootstrapAdminDdi.replaceAll("\\D", "");
                String waDigits = phoneDigits.startsWith(ddiDigits) && phoneDigits.length() >= 12
                        ? phoneDigits
                        : ddiDigits + phoneDigits;

                staffRepo.save(StaffMember.builder()
                        .id("staff-admin")
                        .name(bootstrapAdminName)
                        .roles("Administrador · Coordenação Geral")
                        .ddi(bootstrapAdminDdi)
                        .phone(bootstrapAdminPhone)
                        .whatsappNumber(waDigits)
                        .pinHash(StaffTokenService.hashPin(bootstrapAdminPin))
                        .systemRole(StaffRole.ADMIN)
                        .tokenVersion(1)
                        .isActive(true)
                        .build());
                log.info("Bootstrap de ADMIN inicial concluído no tenant '{}'.", tenantId);
            } else if (!demoEnabled) {
                log.warn("Tenant '{}' não possui nenhum ADMIN ativo e APP_DEMO_ENABLED=false. "
                        + "Configure APP_BOOTSTRAP_ADMIN_PHONE e APP_BOOTSTRAP_ADMIN_PIN (4 dígitos) para criar o primeiro administrador.",
                        tenantId);
            }
        }
    }
}
