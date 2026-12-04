package br.org.voluntariadpet.api.config;

import br.org.voluntariadpet.api.config.tenant.TenantContext;
import br.org.voluntariadpet.api.config.tenant.TenantProperties;
import br.org.voluntariadpet.api.domain.entity.*;
import br.org.voluntariadpet.api.domain.enums.*;
import br.org.voluntariadpet.api.repository.*;
import java.math.BigDecimal;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Component
@Order(10)
@ConditionalOnProperty(name = "app.demo.enabled", havingValue = "true", matchIfMissing = false)
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final StaffMemberRepository staffRepo;
    private final StaffAccessRequestRepository accessRequestRepo;
    private final RescuedAnimalRepository animalRepo;
    private final FosterHomeRepository fosterRepo;
    private final FosterAllocationRepository allocRepo;
    private final FairPenRepository penRepo;
    private final FairPenAnimalRepository penAnimalRepo;
    private final AdoptionRecordRepository adoptionRecordRepo;
    private final AdoptionTermRepository termRepo;
    private final AdoptionJourneyPhaseRepository phaseRepo;
    private final PreReturnSosAlertRepository sosRepo;
    private final PetCheckInRepository checkInRepo;
    private final SponsorshipQuotaRepository quotaRepo;
    private final QuotaSponsorContributionRepository contribRepo;
    private final MonthlyTransparencyReportRepository reportRepo;
    private final TelegramBotConfigRepository botRepo;
    private final OngBrandingConfigRepository brandingRepo;
    private final TenantProperties tenantProperties;
    private final TransactionTemplate transactionTemplate;

    public DataSeeder(
            StaffMemberRepository staffRepo,
            StaffAccessRequestRepository accessRequestRepo,
            RescuedAnimalRepository animalRepo,
            FosterHomeRepository fosterRepo,
            FosterAllocationRepository allocRepo,
            FairPenRepository penRepo,
            FairPenAnimalRepository penAnimalRepo,
            AdoptionRecordRepository adoptionRecordRepo,
            AdoptionTermRepository termRepo,
            AdoptionJourneyPhaseRepository phaseRepo,
            PreReturnSosAlertRepository sosRepo,
            PetCheckInRepository checkInRepo,
            SponsorshipQuotaRepository quotaRepo,
            QuotaSponsorContributionRepository contribRepo,
            MonthlyTransparencyReportRepository reportRepo,
            TelegramBotConfigRepository botRepo,
            OngBrandingConfigRepository brandingRepo,
            TenantProperties tenantProperties,
            PlatformTransactionManager transactionManager
    ) {
        this.staffRepo = staffRepo;
        this.accessRequestRepo = accessRequestRepo;
        this.animalRepo = animalRepo;
        this.fosterRepo = fosterRepo;
        this.allocRepo = allocRepo;
        this.penRepo = penRepo;
        this.penAnimalRepo = penAnimalRepo;
        this.adoptionRecordRepo = adoptionRecordRepo;
        this.termRepo = termRepo;
        this.phaseRepo = phaseRepo;
        this.sosRepo = sosRepo;
        this.checkInRepo = checkInRepo;
        this.quotaRepo = quotaRepo;
        this.contribRepo = contribRepo;
        this.reportRepo = reportRepo;
        this.botRepo = botRepo;
        this.brandingRepo = brandingRepo;
        this.tenantProperties = tenantProperties;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Override
    public void run(String... args) {
        for (TenantProperties.TenantDefinition tenant : tenantProperties.getTenants()) {
            try {
                TenantContext.setTenantId(tenant.id());
                transactionTemplate.executeWithoutResult(status -> seedCurrentTenant());
            } catch (Exception ex) {
                if (tenant.id().equals(tenantProperties.getDefaultTenantId())) {
                    throw ex;
                }
                log.error("Falha ao executar seed inicial no tenant secundário '{}': {}", tenant.id(), ex.getMessage());
            } finally {
                TenantContext.clear();
            }
        }
    }

    private void seedCurrentTenant() {
        seedBranding();
        seedStaff();
        seedAnimalsAndFairPens();
        seedInitialAdoptions();
        seedFosterHomes();
        seedJourneyAndPostAdoption();
        seedQuotasAndTransparency();
        seedTelegramBot();
    }

    @Transactional
    public void resetAndReseedAll() {
        brandingRepo.deleteAll();
        reportRepo.deleteAll();
        contribRepo.deleteAll();
        quotaRepo.deleteAll();
        botRepo.deleteAll();
        checkInRepo.deleteAll();
        sosRepo.deleteAll();
        phaseRepo.deleteAll();
        termRepo.deleteAll();
        adoptionRecordRepo.deleteAll();
        penAnimalRepo.deleteAll();
        penRepo.deleteAll();
        allocRepo.deleteAll();
        fosterRepo.deleteAll();
        animalRepo.deleteAll();
        accessRequestRepo.deleteAll();
        staffRepo.deleteAll();

        brandingRepo.flush();
        reportRepo.flush();
        contribRepo.flush();
        quotaRepo.flush();
        botRepo.flush();
        checkInRepo.flush();
        sosRepo.flush();
        phaseRepo.flush();
        termRepo.flush();
        adoptionRecordRepo.flush();
        penAnimalRepo.flush();
        penRepo.flush();
        allocRepo.flush();
        fosterRepo.flush();
        animalRepo.flush();
        accessRequestRepo.flush();
        staffRepo.flush();

        seedCurrentTenant();
    }

    private void seedBranding() {
        if (brandingRepo.count() > 0) return;
        brandingRepo.save(OngBrandingConfig.builder()
                .id("branding-main")
                .ongName("VoluntariadPET")
                .primaryColor("#047857")
                .iconName("paw")
                .customLogoUrl(null)
                .heroTitle("Adote, acolha ou apadrinhe.")
                .heroSubtitle("Proteção animal com selo sanitário e prestação de contas em tempo real.")
                .pixKey("12.345.678/0001-90")
                .cityState("Montes Claros/MG")
                .build());
    }

    private void seedStaff() {
        if (staffRepo.count() > 0) {
            boolean anyAdmin = staffRepo.findAll().stream()
                    .anyMatch(m -> m.isActive() && m.getSystemRole() == StaffRole.ADMIN);
            for (StaffMember m : staffRepo.findAll()) {
                boolean dirty = false;
                if (m.getSystemRole() == null) {
                    m.setSystemRole(("staff-admin".equals(m.getId()) || !anyAdmin) ? StaffRole.ADMIN : StaffRole.VOLUNTEER);
                    if (m.getSystemRole() == StaffRole.ADMIN) anyAdmin = true;
                    dirty = true;
                }
                if (m.getTokenVersion() <= 0) {
                    m.setTokenVersion(1);
                    dirty = true;
                }
                if (dirty) {
                    staffRepo.save(m);
                }
            }
            return;
        }
        staffRepo.save(StaffMember.builder()
                .id("staff-admin")
                .name("Coordenação VoluntariadPET")
                .roles("Administrador · Coordenação Geral")
                .ddi("+55")
                .phone("(38) 99754-6258")
                .whatsappNumber("5538997546258")
                .pinHash(StaffTokenService.hashPin("4357"))
                .systemRole(StaffRole.ADMIN)
                .tokenVersion(1)
                .isActive(true)
                .build());
    }

    private void seedAnimalsAndFairPens() {
        if (animalRepo.count() > 0) return;

        RescuedAnimal pipoca = animalRepo.save(RescuedAnimal.builder()
                .id("pet-pipoca")
                .name("Pipoca")
                .species(AnimalSpecies.CACHORRO)
                .sex(AnimalSex.FEMEA)
                .size(AnimalSize.PORTE_MEDIO)
                .weight("11,5 kg")
                .story("Resgatada próxima à praça central. Muito dócil, carinhosa com crianças e acostumada com ambientes internos.")
                .healthChecklist(List.of("Castrado(a)", "Vacina múltipla (V8/V10 ou V4/V5)", "Leishmaniose negativo", "Vermifugado(a)"))
                .status(AnimalStatus.NA_FEIRA)
                .build());

        RescuedAnimal luna = animalRepo.save(RescuedAnimal.builder()
                .id("pet-luna")
                .name("Luna")
                .species(AnimalSpecies.CACHORRO)
                .sex(AnimalSex.FEMEA)
                .size(AnimalSize.PORTE_PEQUENO)
                .weight("5,2 kg")
                .story("Filhote resgatada de abandono em lote vago. Brincalhona, sociável com outros cães e cheia de energia.")
                .healthChecklist(List.of("Vacina múltipla (V8/V10 ou V4/V5)", "Vermifugado(a)"))
                .status(AnimalStatus.NA_FEIRA)
                .build());

        RescuedAnimal thor = animalRepo.save(RescuedAnimal.builder()
                .id("pet-thor")
                .name("Thor")
                .species(AnimalSpecies.GATO)
                .sex(AnimalSex.MACHO)
                .size(AnimalSize.PORTE_PEQUENO)
                .weight("3,8 kg")
                .story("Encontrado em uma caixa perto de um comércio. Calmo, usa caixa de areia perfeitamente e adora sachê.")
                .healthChecklist(List.of("FIV/FeLV negativo", "Vermifugado(a)", "Antipulgas e carrapatos"))
                .status(AnimalStatus.NA_FEIRA)
                .build());

        RescuedAnimal amora = animalRepo.save(RescuedAnimal.builder()
                .id("pet-amora")
                .name("Amora")
                .species(AnimalSpecies.GATO)
                .sex(AnimalSex.FEMEA)
                .size(AnimalSize.PORTE_PEQUENO)
                .weight("2,9 kg")
                .story("Gatinha jovem resgatada de telhado. Muito mansa, ronrona no colo e convive bem com outros felinos.")
                .healthChecklist(List.of("Castrado(a)", "FIV/FeLV negativo", "Vermifugado(a)"))
                .status(AnimalStatus.NA_FEIRA)
                .build());

        RescuedAnimal caramelo = animalRepo.save(RescuedAnimal.builder()
                .id("pet-caramelo")
                .name("Caramelo")
                .species(AnimalSpecies.CACHORRO)
                .sex(AnimalSex.MACHO)
                .size(AnimalSize.PORTE_MEDIO)
                .weight("14,0 kg")
                .story("Resgatado no bairro Todos os Santos após chuva forte. Tranquilo, obediente e ótimo companheiro.")
                .healthChecklist(List.of("Castrado(a)", "Leishmaniose negativo", "Vacina antirrábica", "Vermifugado(a)"))
                .status(AnimalStatus.NA_FEIRA)
                .build());

        if (penRepo.count() == 0) {
            FairPen b1 = FairPen.builder().id("baia-01").number("01").name("Área Filhotes e Dóceis").qrCodeUrl("/?baia=01").build();
            b1.getAnimals().add(FairPenAnimal.builder().id("pen-pet-1").fairPen(b1).animal(pipoca).differentiation("Bandana verde · Pelagem dourada clara").build());
            b1.getAnimals().add(FairPenAnimal.builder().id("pen-pet-2").fairPen(b1).animal(luna).differentiation("Coleira vermelha · Pelagem caramelo com focinho escuro").build());
            penRepo.save(b1);

            FairPen b2 = FairPen.builder().id("baia-02").number("02").name("Espaço Felinos").qrCodeUrl("/?baia=02").build();
            b2.getAnimals().add(FairPenAnimal.builder().id("pen-pet-3").fairPen(b2).animal(thor).differentiation("Coleira azul com guizo · Pelagem tigrada acinzentada").build());
            b2.getAnimals().add(FairPenAnimal.builder().id("pen-pet-4").fairPen(b2).animal(amora).differentiation("Coleira lilás · Pelagem preta com mancha branca no peito").build());
            penRepo.save(b2);

            FairPen b3 = FairPen.builder().id("baia-03").number("03").name("Cães Adultos").qrCodeUrl("/?baia=03").build();
            b3.getAnimals().add(FairPenAnimal.builder().id("pen-pet-5").fairPen(b3).animal(caramelo).differentiation("Coleira amarela · Pelagem caramelo e patinhas brancas").build());
            penRepo.save(b3);
        }
    }

    private void seedInitialAdoptions() {
        if (adoptionRecordRepo.count() > 0) return;

        RescuedAnimal bento = animalRepo.findById("pet-bento").orElseGet(() -> animalRepo.save(RescuedAnimal.builder()
                .id("pet-bento")
                .name("Bento")
                .species(AnimalSpecies.CACHORRO)
                .sex(AnimalSex.MACHO)
                .size(AnimalSize.PORTE_PEQUENO)
                .weight("6,4 kg")
                .story("Cãozinho dócil resgatado e adotado na feira oficial do VoluntariadPET.")
                .healthChecklist(List.of("Castrado(a)", "Vacina múltipla (V8/V10 ou V4/V5)", "Leishmaniose negativo", "Vermifugado(a)"))
                .status(AnimalStatus.ADOTADO)
                .build()));

        AdoptionRecord rec1 = AdoptionRecord.builder()
                .id("adopted-1")
                .animal(bento)
                .originLocationLabel("Cercadinho 01 · Área Filhotes e Dóceis")
                .differentiationSnapshot("Bandana azul · Pelagem branca com orelhas caramelo")
                .build();
        AdoptionTerm term1 = AdoptionTerm.builder()
                .id("term-bento")
                .adoptionRecord(rec1)
                .protocol("TERMO-2026-0194")
                .adopterName("Lucas Andrade")
                .adopterCpf("094.812.346-18")
                .adopterPhone("(38) 99814-2230")
                .adopterAddress("Rua São João, 412 · Todos os Santos, Montes Claros/MG")
                .staffResponsibleName("Coordenação VoluntariadPET")
                .acceptedClauses(true)
                .verificationHash("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
                .healthSummarySnapshot("Castrado(a), Vacina V10 em dia, Leishmaniose negativo e Vermifugado")
                .build();
        term1.setComfortAssessment(HomeComfortAssessment.builder()
                .id("comfort-bento")
                .adoptionTerm(term1)
                .housingType("Casa com quintal murado")
                .escapeSafety("Totalmente telado e portão fechado")
                .otherAnimals("Possuo outros pets dóceis e vacinados")
                .environment("Livre dentro de casa e área coberta")
                .build());
        rec1.setTerm(term1);
        adoptionRecordRepo.save(rec1);

        RescuedAnimal nina = animalRepo.findById("pet-nina").orElseGet(() -> animalRepo.save(RescuedAnimal.builder()
                .id("pet-nina")
                .name("Nina")
                .species(AnimalSpecies.GATO)
                .sex(AnimalSex.FEMEA)
                .size(AnimalSize.PORTE_PEQUENO)
                .weight("3,1 kg")
                .story("Gatinha tricolor adotada com termo digital verificado na feira.")
                .healthChecklist(List.of("Castrado(a)", "FIV/FeLV negativo", "Vacina V4 em dia", "Vermifugado(a)"))
                .status(AnimalStatus.ADOTADO)
                .build()));

        AdoptionRecord rec2 = AdoptionRecord.builder()
                .id("adopted-2")
                .animal(nina)
                .originLocationLabel("Cercadinho 02 · Espaço Felinos")
                .differentiationSnapshot("Coleira rosa · Pelagem tricolor (branca, laranja e preta)")
                .build();
        AdoptionTerm term2 = AdoptionTerm.builder()
                .id("term-nina")
                .adoptionRecord(rec2)
                .protocol("TERMO-2026-0195")
                .adopterName("Camila Ferreira")
                .adopterCpf("118.492.736-05")
                .adopterPhone("(38) 99145-8801")
                .adopterAddress("Av. Mestra Fininha, 1280 · Apto 402, Morada do Sol, Montes Claros/MG")
                .staffResponsibleName("Coordenação VoluntariadPET")
                .acceptedClauses(true)
                .verificationHash("8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4")
                .healthSummarySnapshot("Castrado(a), FIV/FeLV negativo, Vacina V4 em dia e Vermifugado")
                .build();
        term2.setComfortAssessment(HomeComfortAssessment.builder()
                .id("comfort-nina")
                .adoptionTerm(term2)
                .housingType("Apartamento telado")
                .escapeSafety("Totalmente telado e portão fechado")
                .otherAnimals("Não possuo outros animais")
                .environment("Livre dentro de casa e área coberta")
                .build());
        rec2.setTerm(term2);
        adoptionRecordRepo.save(rec2);
    }

    private void seedFosterHomes() {
        if (fosterRepo.count() > 0) return;
        fosterRepo.save(FosterHome.builder()
                .id("lar-ana-clara")
                .name("Lar da Ana Clara")
                .volunteerName("Ana Clara")
                .neighborhood("Centro")
                .occupied(3)
                .capacity(5)
                .isSpecial(false)
                .phoneDisplay("(38) 99754-6258")
                .whatsappNumber("5538997546258")
                .tags(List.of(new FosterTag("Cachorros", false), new FosterTag("Porte médio", false)))
                .build());

        fosterRepo.save(FosterHome.builder()
                .id("lar-carlos-ana")
                .name("Casa do Carlos e Ana")
                .volunteerName("Carlos e Ana")
                .neighborhood("Todos os Santos")
                .occupied(1)
                .capacity(3)
                .isSpecial(true)
                .phoneDisplay("(38) 99845-2109")
                .whatsappNumber("5538998452109")
                .tags(List.of(new FosterTag("Pós-operatório", true), new FosterTag("Gatos", false)))
                .build());
    }

    private void seedJourneyAndPostAdoption() {
        if (phaseRepo.count() == 0) {
            phaseRepo.save(AdoptionJourneyPhase.builder()
                    .id("days-1-3")
                    .rangeBadge("Dias 1 a 3")
                    .title("Descompressão e Porto Seguro")
                    .subtitle("Foco em calma, silêncio e previsibilidade nos primeiros dias.")
                    .goldenRule("Menos estímulo é mais segurança: deixe que ele venha até você no tempo dele.")
                    .checklistTasks(List.of("Prepare um cantinho seguro e silencioso", "Evite visitas e passeios na rua nos primeiros 3 dias", "Mantenha a mesma ração que ele comia na ONG"))
                    .build());

            phaseRepo.save(AdoptionJourneyPhase.builder()
                    .id("days-4-7")
                    .rangeBadge("Dias 4 a 7")
                    .title("Construção de Rotina e Confiança")
                    .subtitle("Hora de criar horários fixos e ensinar onde fazer as necessidades.")
                    .goldenRule("Nunca brigue por xixi errado: recompense sempre que ele acertar o local.")
                    .checklistTasks(List.of("Defina horários fixos para alimentação", "Reforce o acerto do tapete higiênico ou caixa de areia", "Introduza brinquedos de enriquecimento ambiental"))
                    .build());

            phaseRepo.save(AdoptionJourneyPhase.builder()
                    .id("days-8-15")
                    .rangeBadge("Dias 8 a 15")
                    .title("Socialização, Vínculo e Vida Normal")
                    .subtitle("Momento ideal para passeios seguros e integração total.")
                    .goldenRule("Passeios na rua somente com coleira peitoral bem ajustada e plaquinha.")
                    .checklistTasks(List.of("Inicie passeios curtos em horários calmos", "Avance na apresentação com outros pets residentes", "Envie o Pet Check-in de 15 dias para o VoluntariadPET"))
                    .build());
        }

        if (sosRepo.count() == 0) {
            sosRepo.save(PreReturnSosAlert.builder()
                    .id("sos-1")
                    .petName("Bento")
                    .petInfo("Cachorro · Porte médio")
                    .adoptionDay(5)
                    .tutorName("Lucas Andrade")
                    .phoneDisplay("(38) 99814-2230")
                    .whatsappNumber("5538998142230")
                    .crisisCategory("Adaptação noturna")
                    .reason("Choro intenso à noite e recusando ração há 24h.")
                    .triedAutomatedGuidance(true)
                    .status(SosAlertStatus.PENDENTE)
                    .reportedAtLabel("Há 25 min")
                    .build());
        }

        if (checkInRepo.count() == 0) {
            checkInRepo.save(PetCheckIn.builder()
                    .id("check-1")
                    .petName("Mel")
                    .tutorName("Camila Ferreira")
                    .adoptionDay(7)
                    .statusBadge("Tudo ótimo")
                    .isAttentionRequired(false)
                    .highlights(List.of("Comendo e bebendo água bem", "Dormindo tranquilo à noite"))
                    .note("Super adaptada! Já aprendeu o local do tapete higiênico.")
                    .sentAtLabel("Hoje, 14:15")
                    .build());
        }
    }

    private void seedQuotasAndTransparency() {
        if (quotaRepo.count() == 0) {
            SponsorshipQuota q1 = SponsorshipQuota.builder()
                    .id("cota-racao-15kg")
                    .categoryKey("racao")
                    .categoryLabel("Ração e nutrição")
                    .title("Saco de Ração Super Premium 15kg")
                    .impactSummary("Alimenta 4 cães acolhidos em lar temporário por 15 dias")
                    .description("Garante nutrição completa para cães adultos e filhotes nos lares temporários.")
                    .quotaValue(BigDecimal.valueOf(135.00))
                    .totalQuotas(20)
                    .sponsoredQuotas(14)
                    .txidPrefix("COTARACAO15")
                    .build();
            quotaRepo.save(q1);

            SponsorshipQuota q2 = SponsorshipQuota.builder()
                    .id("cota-vacina-kit")
                    .categoryKey("vacinas")
                    .categoryLabel("Vacinas e remédios")
                    .title("Kit Imunização (Vacina V10/V5 + Vermífugo)")
                    .impactSummary("Imuniza 1 animal recém-resgatado para ir seguro à feira")
                    .description("Cobre 1 dose de vacina polivalente importada e vermifugação.")
                    .quotaValue(BigDecimal.valueOf(65.00))
                    .totalQuotas(30)
                    .sponsoredQuotas(22)
                    .txidPrefix("COTAVACINA")
                    .build();
            quotaRepo.save(q2);
        }

        if (!reportRepo.existsById("2026-11")) {
            MonthlyTransparencyReport nov = MonthlyTransparencyReport.builder()
                    .id("2026-11")
                    .shortLabel("Nov/2026")
                    .monthLabel("Novembro de 2026")
                    .updatedAtLabel("Atualizado hoje às 18:40")
                    .auditStatus("100% dos cupons fiscais conferidos e auditados")
                    .previousBalance(BigDecimal.valueOf(1480.00))
                    .donorsCount(114)
                    .animalsHelpedCount(47)
                    .bankFeesTotal(BigDecimal.ZERO)
                    .build();

            nov.getExpenses().add(ExpenseRecord.builder()
                    .id("exp-01")
                    .report(nov)
                    .dateLabel("22/11/2026")
                    .categoryKey(ExpenseCategoryKey.RACAO)
                    .categoryLabel("Ração e Nutrição")
                    .title("18 sacos de Ração Super Premium 15kg")
                    .supplierName("AgroPet Norte Distribuidora LTDA")
                    .supplierCnpj("24.819.302/0001-44")
                    .invoiceCode("NF-e #000.418.920")
                    .destination("Distribuído entre 9 Lares Temporários")
                    .amount(BigDecimal.valueOf(2890.00))
                    .verifiedBy("Coordenação VoluntariadPET · Equipe Financeira")
                    .receiptItems(List.of("12x Ração Cães Adultos 15kg — R$ 1.980,00", "6x Ração Filhotes 15kg — R$ 910,00"))
                    .sourceChannel("ADMIN_MANUAL")
                    .build());

            nov.getIncomes().add(IncomeRecord.builder()
                    .id("inc-01")
                    .report(nov)
                    .dateLabel("22/11/2026")
                    .source("Doações via Pix (68 apoiadores na semana)")
                    .note("Conta CNPJ · Taxa R$ 0,00")
                    .amount(BigDecimal.valueOf(5420.00))
                    .build());

            nov.recalculateSummary();
            reportRepo.save(nov);
        }
        if (!reportRepo.existsById("2026-10")) {
            MonthlyTransparencyReport out = MonthlyTransparencyReport.builder()
                    .id("2026-10")
                    .shortLabel("Out/2026")
                    .monthLabel("Outubro de 2026")
                    .updatedAtLabel("Fechamento auditado em 31/10/2026")
                    .auditStatus("100% dos cupons fiscais conferidos e auditados")
                    .previousBalance(BigDecimal.valueOf(1120.00))
                    .donorsCount(98)
                    .animalsHelpedCount(41)
                    .bankFeesTotal(BigDecimal.ZERO)
                    .build();
            out.getExpenses().add(ExpenseRecord.builder()
                    .id("exp-10-01")
                    .report(out)
                    .dateLabel("26/10/2026")
                    .categoryKey(ExpenseCategoryKey.RACAO)
                    .categoryLabel("Ração e Nutrição")
                    .title("16 sacos de Ração Cães Adultos e Filhotes 15kg")
                    .supplierName("AgroPet Norte Distribuidora LTDA")
                    .supplierCnpj("24.819.302/0001-44")
                    .invoiceCode("NF-e #000.397.104")
                    .destination("Abastecimento mensal de 8 Lares Temporários")
                    .amount(BigDecimal.valueOf(2610.00))
                    .verifiedBy("Coordenação VoluntariadPET · Equipe Financeira")
                    .receiptItems(List.of("11x Ração Cães Adultos 15kg — R$ 1.815,00", "5x Ração Filhotes 15kg — R$ 795,00"))
                    .sourceChannel("ADMIN_MANUAL")
                    .build());
            out.getIncomes().add(IncomeRecord.builder()
                    .id("inc-10-01")
                    .report(out)
                    .dateLabel("28/10/2026")
                    .source("Doações via Pix e Cotas (98 apoiadores no mês)")
                    .note("Conta CNPJ · Taxa R$ 0,00")
                    .amount(BigDecimal.valueOf(2970.00))
                    .build());
            out.recalculateSummary();
            reportRepo.save(out);
        }
        if (!reportRepo.existsById("2026-09")) {
            MonthlyTransparencyReport set = MonthlyTransparencyReport.builder()
                    .id("2026-09")
                    .shortLabel("Set/2026")
                    .monthLabel("Setembro de 2026")
                    .updatedAtLabel("Fechamento auditado em 30/09/2026")
                    .auditStatus("100% dos cupons fiscais conferidos e auditados")
                    .previousBalance(BigDecimal.valueOf(890.00))
                    .donorsCount(86)
                    .animalsHelpedCount(38)
                    .bankFeesTotal(BigDecimal.ZERO)
                    .build();
            set.getExpenses().add(ExpenseRecord.builder()
                    .id("exp-09-01")
                    .report(set)
                    .dateLabel("24/09/2026")
                    .categoryKey(ExpenseCategoryKey.VETERINARIO)
                    .categoryLabel("Clínica e Castração")
                    .title("Mutirão de 9 Castrações (Fêmeas e Machos Resgatados)")
                    .supplierName("Clínica Veterinária São Francisco de Assis")
                    .supplierCnpj("08.941.773/0001-62")
                    .invoiceCode("NFS-e #2026/003914")
                    .destination("Esterilização antes da Feira de Adoção")
                    .amount(BigDecimal.valueOf(1390.00))
                    .verifiedBy("Dra. Camila Pires (CRMV-MG 14.880)")
                    .receiptItems(List.of("9x Cirurgias de castração com kit pós-operatório — R$ 1.390,00"))
                    .sourceChannel("ADMIN_MANUAL")
                    .build());
            set.getIncomes().add(IncomeRecord.builder()
                    .id("inc-09-01")
                    .report(set)
                    .dateLabel("25/09/2026")
                    .source("Doações via Pix e Cotas (86 apoiadores no mês)")
                    .note("Conta CNPJ · Taxa R$ 0,00")
                    .amount(BigDecimal.valueOf(1620.00))
                    .build());
            set.recalculateSummary();
            reportRepo.save(set);
        }
    }

    private void seedTelegramBot() {
        if (botRepo.count() > 0) return;
        TelegramBotConfig cfg = TelegramBotConfig.builder()
                .id("bot-main")
                .botUsername("@VoluntariadPET_ContasBot")
                .botTokenEncrypted("7491028412:AAH9kP3mVx8Lq2wZr7Tn5B1cXy9Qp4LmN0K")
                .groupChatId("-1002194857102")
                .webhookUrl("https://api.voluntariadpet.org.br/webhooks/telegram-nfce")
                .autoOcrEnabled(true)
                .autoPublishTransparency(true)
                .requireSefazKeyValidation(true)
                .defaultCategoryKey(ExpenseCategoryKey.RACAO)
                .pairingCommandCode("/vincular VOLUNTARIAD-2026-FIN")
                .build();

        cfg.getAuthorizedSenders().add(TelegramAuthorizedSender.builder()
                .id("tg-user-1")
                .botConfig(cfg)
                .volunteerName("Coordenação Financeira")
                .telegramUsername("@coordenacao_pet")
                .telegramChatId("549182301")
                .role("Aprovadora e lançadora")
                .build());
        botRepo.save(cfg);
    }
}
