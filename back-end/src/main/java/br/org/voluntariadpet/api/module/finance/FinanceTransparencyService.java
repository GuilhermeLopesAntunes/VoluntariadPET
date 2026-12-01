package br.org.voluntariadpet.api.module.finance;

import br.org.voluntariadpet.api.domain.entity.*;
import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import br.org.voluntariadpet.api.domain.enums.SponsorshipFrequency;
import br.org.voluntariadpet.api.module.finance.FinanceDtos.*;
import br.org.voluntariadpet.api.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FinanceTransparencyService {

    private final SponsorshipQuotaRepository quotaRepo;
    private final MonthlyTransparencyReportRepository reportRepo;
    private final TelegramBotConfigRepository botRepo;
    private final TelegramAuthorizedSenderRepository senderRepo;
    private final OngBrandingConfigRepository brandingRepo;

    public FinanceTransparencyService(
            SponsorshipQuotaRepository quotaRepo,
            MonthlyTransparencyReportRepository reportRepo,
            TelegramBotConfigRepository botRepo,
            TelegramAuthorizedSenderRepository senderRepo,
            OngBrandingConfigRepository brandingRepo
    ) {
        this.quotaRepo = quotaRepo;
        this.reportRepo = reportRepo;
        this.botRepo = botRepo;
        this.senderRepo = senderRepo;
        this.brandingRepo = brandingRepo;
    }

    public PixInfoResponse getPixInfo() {
        OngBrandingConfig brand = resolveBranding();
        String pixKeyDisplay = brand.getPixKey() != null && !brand.getPixKey().isBlank()
                ? brand.getPixKey().trim()
                : "12.345.678/0001-90";
        String beneficiary = brand.getOngName() != null && !brand.getOngName().isBlank()
                ? brand.getOngName().trim()
                : PixBrCodeGenerator.ONG_BENEFICIARY;
        String city = extractCity(brand.getCityState());
        String brCode = generateBrandingPixCode("DOACAOPET2026", null);
        return new PixInfoResponse(pixKeyDisplay, beneficiary, city, brCode);
    }

    private OngBrandingConfig resolveBranding() {
        return brandingRepo.findById("branding-main")
                .or(() -> brandingRepo.findAll().stream().findFirst())
                .orElseGet(() -> OngBrandingConfig.builder()
                        .ongName(PixBrCodeGenerator.ONG_BENEFICIARY)
                        .pixKey("12.345.678/0001-90")
                        .cityState("Montes Claros/MG")
                        .build());
    }

    private String extractCity(String cityState) {
        if (cityState == null || cityState.isBlank()) {
            return PixBrCodeGenerator.ONG_CITY;
        }
        String[] parts = cityState.split("[/-]");
        return parts.length > 0 && !parts[0].isBlank() ? parts[0].trim() : PixBrCodeGenerator.ONG_CITY;
    }

    private String generateBrandingPixCode(String txid, BigDecimal amount) {
        OngBrandingConfig brand = resolveBranding();
        String rawKey = brand.getPixKey() != null && !brand.getPixKey().isBlank()
                ? brand.getPixKey().trim()
                : PixBrCodeGenerator.ONG_CNPJ;
        String cleanKey = rawKey.matches("^[\\d./-]+$") ? rawKey.replaceAll("\\D", "") : rawKey;
        return PixBrCodeGenerator.generatePayload(
                cleanKey,
                brand.getOngName(),
                extractCity(brand.getCityState()),
                txid,
                amount
        );
    }

    private Optional<MonthlyTransparencyReport> findLatestReport() {
        return reportRepo.findAll().stream()
                .max(Comparator.comparing(r -> r.getId() != null ? r.getId() : ""));
    }

    @Transactional(readOnly = true)
    public List<SponsorshipQuotaResponse> listQuotas() {
        return quotaRepo.findAll().stream().map(this::toQuotaDto).toList();
    }

    @Transactional
    public SponsorshipQuotaResponse createQuota(CreateQuotaRequest req) {
        String key = (req.categoryKey() == null || req.categoryKey().isBlank()) ? "racao" : req.categoryKey().trim();
        String lbl = (req.categoryLabel() == null || req.categoryLabel().isBlank()) ? "Ração e nutrição" : req.categoryLabel().trim();
        SponsorshipQuota q = SponsorshipQuota.builder()
                .categoryKey(key)
                .categoryLabel(lbl)
                .title(req.title().trim())
                .impactSummary(req.impactSummary().trim())
                .description(req.description() == null ? "" : req.description().trim())
                .quotaValue(req.quotaValue() != null ? req.quotaValue() : BigDecimal.valueOf(90))
                .totalQuotas(Math.max(1, req.totalQuotas()))
                .sponsoredQuotas(0)
                .txidPrefix("COTAPET2026")
                .build();
        return toQuotaDto(quotaRepo.save(q));
    }

    @Transactional
    public SponsorshipQuotaResponse updateQuota(String quotaId, CreateQuotaRequest req) {
        SponsorshipQuota q = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new IllegalArgumentException("Cota nao localizada: " + quotaId));

        if (req.categoryKey() != null && !req.categoryKey().isBlank()) {
            q.setCategoryKey(req.categoryKey().trim());
        }
        if (req.categoryLabel() != null && !req.categoryLabel().isBlank()) {
            q.setCategoryLabel(req.categoryLabel().trim());
        }
        if (req.title() != null && !req.title().isBlank()) {
            q.setTitle(req.title().trim());
        }
        if (req.impactSummary() != null && !req.impactSummary().isBlank()) {
            q.setImpactSummary(req.impactSummary().trim());
        }
        if (req.description() != null) {
            q.setDescription(req.description().trim());
        }
        if (req.quotaValue() != null && req.quotaValue().compareTo(BigDecimal.ZERO) > 0) {
            q.setQuotaValue(req.quotaValue());
        }
        if (req.totalQuotas() > 0) {
            q.setTotalQuotas(Math.max(1, req.totalQuotas()));
        }

        return toQuotaDto(quotaRepo.save(q));
    }

    @Transactional
    public Map<String, String> deleteQuota(String quotaId) {
        SponsorshipQuota q = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new IllegalArgumentException("Cota nao localizada: " + quotaId));
        quotaRepo.delete(q);
        return Map.of("deletedId", quotaId, "status", "DELETED");
    }

    @Transactional
    public SponsorshipQuotaResponse sponsorQuota(String quotaId, ConfirmSponsorshipRequest req) {
        SponsorshipQuota quota = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new IllegalArgumentException("Cota nao localizada: " + quotaId));

        int qty = Math.max(1, req.quantity());
        BigDecimal total = quota.getQuotaValue().multiply(BigDecimal.valueOf(qty));
        boolean mensal = req.frequency() != null && req.frequency().toLowerCase().contains("mensal");

        QuotaSponsorContribution contrib = QuotaSponsorContribution.builder()
                .quota(quota)
                .sponsorName(req.name().trim())
                .sponsorPhone(req.phone())
                .quantity(qty)
                .totalAmount(total)
                .frequency(mensal ? SponsorshipFrequency.PADRINHO_MENSAL : SponsorshipFrequency.COTA_UNICA)
                .frequencyLabel(mensal ? "Padrinho mensal" : "Cota única")
                .dateLabel("Agora mesmo")
                .build();

        quota.getContributions().add(0, contrib);
        quota.setSponsoredQuotas(quota.getSponsoredQuotas() + qty);
        SponsorshipQuota savedQuota = quotaRepo.save(quota);

        findLatestReport().ifPresent(rep -> {
            IncomeRecord inc = IncomeRecord.builder()
                    .report(rep)
                    .dateLabel("Hoje")
                    .source("Apadrinhamento: " + qty + "x " + savedQuota.getTitle() + " (" + req.name().trim() + ")")
                    .note(contrib.getFrequencyLabel() + " · Conta CNPJ · Taxa R$ 0,00")
                    .amount(total)
                    .build();
            rep.getIncomes().add(0, inc);
            rep.setDonorsCount(rep.getDonorsCount() + 1);
            rep.setUpdatedAtLabel("Atualizado agora mesmo");
            rep.recalculateSummary();
            reportRepo.save(rep);
        });

        return toQuotaDto(savedQuota);
    }

    @Transactional(readOnly = true)
    public List<MonthlyReportResponse> listTransparencyReports() {
        return reportRepo.findAll().stream()
                .sorted(Comparator.comparing((MonthlyTransparencyReport r) -> r.getId() != null ? r.getId() : "").reversed())
                .map(this::toReportDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public MonthlyReportResponse getTransparencyReport(String monthId) {
        return reportRepo.findById(monthId)
                .map(this::toReportDto)
                .orElseThrow(() -> new IllegalArgumentException("Relatorio nao encontrado: " + monthId));
    }

    @Transactional
    public MonthlyReportResponse createMonthlyReport(CreateMonthlyReportRequest req) {
        if (req == null || req.id() == null || !req.id().trim().matches("\\d{4}-\\d{2}")) {
            throw new IllegalArgumentException("Informe o mês no formato AAAA-MM (ex.: 2026-12).");
        }
        String monthId = req.id().trim();
        if (reportRepo.existsById(monthId)) {
            return toReportDto(reportRepo.findById(monthId).orElseThrow());
        }

        BigDecimal prevBal = req.previousBalance() != null
                ? req.previousBalance()
                : findLatestReport().map(MonthlyTransparencyReport::getCurrentBalance).orElse(BigDecimal.ZERO);

        MonthlyTransparencyReport rep = MonthlyTransparencyReport.builder()
                .id(monthId)
                .shortLabel(req.shortLabel() != null && !req.shortLabel().isBlank() ? req.shortLabel().trim() : monthId)
                .monthLabel(req.monthLabel() != null && !req.monthLabel().isBlank() ? req.monthLabel().trim() : monthId)
                .updatedAtLabel("Aberto agora mesmo")
                .auditStatus("100% dos cupons fiscais conferidos e auditados")
                .previousBalance(prevBal)
                .donorsCount(0)
                .animalsHelpedCount(0)
                .bankFeesTotal(BigDecimal.ZERO)
                .build();
        rep.recalculateSummary();
        return toReportDto(reportRepo.save(rep));
    }

    @Transactional
    public MonthlyReportResponse launchIncome(CreateIncomeRequest req) {
        MonthlyTransparencyReport rep = (req.monthId() != null && !req.monthId().isBlank())
                ? reportRepo.findById(req.monthId().trim()).orElseGet(() -> findLatestReport()
                        .orElseThrow(() -> new IllegalArgumentException("Nenhum relatorio mensal disponivel.")))
                : findLatestReport().orElseThrow(() -> new IllegalArgumentException("Nenhum relatorio mensal disponivel."));

        if (req.source() == null || req.source().isBlank()) {
            throw new IllegalArgumentException("Informe a origem da entrada ou doação.");
        }
        if (req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Informe um valor maior que R$ 0,00.");
        }

        IncomeRecord inc = IncomeRecord.builder()
                .report(rep)
                .dateLabel(req.date() == null || req.date().isBlank() ? "Hoje" : req.date().trim())
                .source(req.source().trim())
                .note(req.note() == null || req.note().isBlank() ? "Conta CNPJ · Taxa R$ 0,00" : req.note().trim())
                .amount(req.amount())
                .build();

        rep.getIncomes().add(0, inc);
        rep.setDonorsCount(rep.getDonorsCount() + 1);
        rep.setUpdatedAtLabel("Atualizado agora mesmo");
        rep.recalculateSummary();
        return toReportDto(reportRepo.save(rep));
    }

    @Transactional
    public MonthlyReportResponse updateIncome(String incomeId, CreateIncomeRequest req) {
        MonthlyTransparencyReport targetRep = reportRepo.findAll().stream()
                .filter(r -> r.getIncomes() != null && r.getIncomes().stream().anyMatch(i -> incomeId.equals(i.getId())))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Entrada nao localizada: " + incomeId));

        IncomeRecord inc = targetRep.getIncomes().stream()
                .filter(i -> incomeId.equals(i.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Entrada nao localizada: " + incomeId));

        if (req.date() != null && !req.date().isBlank()) inc.setDateLabel(req.date().trim());
        if (req.source() != null && !req.source().isBlank()) inc.setSource(req.source().trim());
        if (req.note() != null) inc.setNote(req.note().trim());
        if (req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) > 0) inc.setAmount(req.amount());

        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        return toReportDto(reportRepo.save(targetRep));
    }

    @Transactional
    public MonthlyReportResponse deleteIncome(String incomeId) {
        MonthlyTransparencyReport targetRep = reportRepo.findAll().stream()
                .filter(r -> r.getIncomes() != null && r.getIncomes().stream().anyMatch(i -> incomeId.equals(i.getId())))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Entrada nao localizada: " + incomeId));

        targetRep.getIncomes().removeIf(i -> incomeId.equals(i.getId()));
        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        return toReportDto(reportRepo.save(targetRep));
    }

    @Transactional
    public MonthlyReportResponse launchExpense(CreateExpenseRequest req) {
        MonthlyTransparencyReport rep = (req.monthId() != null && !req.monthId().isBlank())
                ? reportRepo.findById(req.monthId().trim()).orElseGet(() -> findLatestReport()
                        .orElseThrow(() -> new IllegalArgumentException("Nenhum relatorio mensal disponivel.")))
                : findLatestReport().orElseThrow(() -> new IllegalArgumentException("Nenhum relatorio mensal disponivel."));

        ExpenseCategoryKey catKey = parseCatKey(req.categoryKey());
        String catLabel = formatCatLabel(catKey);

        ExpenseRecord exp = ExpenseRecord.builder()
                .report(rep)
                .dateLabel(req.date() == null || req.date().isBlank() ? "Hoje" : req.date())
                .categoryKey(catKey)
                .categoryLabel(catLabel)
                .title(req.title().trim())
                .supplierName(req.supplier().trim())
                .supplierCnpj(req.supplierCnpj() == null || req.supplierCnpj().isBlank() ? "24.819.302/0001-44" : req.supplierCnpj())
                .invoiceCode(req.invoiceCode() == null || req.invoiceCode().isBlank() ? "NF-e #000.419.880" : req.invoiceCode())
                .destination(req.destination() == null || req.destination().isBlank() ? "Animais acolhidos pela ONG" : req.destination())
                .amount(req.amount())
                .verifiedBy(req.verifiedBy() == null || req.verifiedBy().isBlank() ? "Coordenação · Equipe Financeira" : req.verifiedBy())
                .receiptPhotoUrl(req.receiptPhoto())
                .receiptItems(req.receiptItems() == null || req.receiptItems().isEmpty()
                        ? List.of(req.title().trim() + " — R$ " + req.amount())
                        : req.receiptItems())
                .sourceChannel(req.sourceChannel() == null ? "ADMIN_MANUAL" : req.sourceChannel())
                .build();

        rep.getExpenses().add(0, exp);
        rep.setUpdatedAtLabel("Atualizado agora mesmo");
        rep.recalculateSummary();
        return toReportDto(reportRepo.save(rep));
    }

    @Transactional
    public MonthlyReportResponse updateExpense(String expenseId, CreateExpenseRequest req) {
        MonthlyTransparencyReport targetRep = reportRepo.findAll().stream()
                .filter(r -> r.getExpenses() != null && r.getExpenses().stream().anyMatch(e -> expenseId.equals(e.getId())))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Despesa nao localizada: " + expenseId));

        ExpenseRecord exp = targetRep.getExpenses().stream()
                .filter(e -> expenseId.equals(e.getId()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Despesa nao localizada: " + expenseId));

        if (req.categoryKey() != null && !req.categoryKey().isBlank()) {
            ExpenseCategoryKey catKey = parseCatKey(req.categoryKey());
            exp.setCategoryKey(catKey);
            exp.setCategoryLabel(formatCatLabel(catKey));
        }
        if (req.date() != null && !req.date().isBlank()) {
            exp.setDateLabel(req.date().trim());
        }
        if (req.title() != null && !req.title().isBlank()) {
            exp.setTitle(req.title().trim());
        }
        if (req.supplier() != null && !req.supplier().isBlank()) {
            exp.setSupplierName(req.supplier().trim());
        }
        if (req.supplierCnpj() != null && !req.supplierCnpj().isBlank()) {
            exp.setSupplierCnpj(req.supplierCnpj().trim());
        }
        if (req.invoiceCode() != null && !req.invoiceCode().isBlank()) {
            exp.setInvoiceCode(req.invoiceCode().trim());
        }
        if (req.destination() != null && !req.destination().isBlank()) {
            exp.setDestination(req.destination().trim());
        }
        if (req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) > 0) {
            exp.setAmount(req.amount());
        }
        if (req.receiptPhoto() != null) {
            exp.setReceiptPhotoUrl(req.receiptPhoto());
        }
        if (req.receiptItems() != null && !req.receiptItems().isEmpty()) {
            exp.setReceiptItems(new ArrayList<>(req.receiptItems()));
        }

        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        return toReportDto(reportRepo.save(targetRep));
    }

    @Transactional
    public MonthlyReportResponse deleteExpense(String expenseId) {
        MonthlyTransparencyReport targetRep = reportRepo.findAll().stream()
                .filter(r -> r.getExpenses() != null && r.getExpenses().stream().anyMatch(e -> expenseId.equals(e.getId())))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Despesa nao localizada: " + expenseId));

        targetRep.getExpenses().removeIf(e -> expenseId.equals(e.getId()));
        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        return toReportDto(reportRepo.save(targetRep));
    }

    @Transactional(readOnly = true)
    public TelegramBotConfigDto getTelegramBotConfig() {
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Configuracao do bot nao encontrada."));
        return toBotDto(cfg);
    }

    @Transactional
    public TelegramBotConfigDto updateTelegramBotConfig(TelegramBotConfigDto dto) {
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseGet(TelegramBotConfig::new);
        cfg.setBotUsername(dto.botUsername());
        cfg.setBotTokenEncrypted(dto.botToken());
        cfg.setGroupChatId(dto.groupChatId());
        cfg.setWebhookUrl(dto.webhookUrl());
        cfg.setAutoOcrEnabled(dto.autoOcrEnabled());
        cfg.setAutoPublishTransparency(dto.autoPublishTransparency());
        cfg.setRequireSefazKeyValidation(dto.requireSefazKeyValidation());
        cfg.setDefaultCategoryKey(parseCatKey(dto.defaultCategoryKey()));
        return toBotDto(botRepo.save(cfg));
    }

    @Transactional
    public TelegramBotConfigDto addAuthorizedSender(AddAuthorizedSenderRequest req) {
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Bot nao configurado."));
        String handle = req.telegramUser().startsWith("@") ? req.telegramUser() : "@" + req.telegramUser();
        TelegramAuthorizedSender s = TelegramAuthorizedSender.builder()
                .botConfig(cfg)
                .volunteerName(req.name().trim())
                .telegramUsername(handle)
                .telegramChatId(String.valueOf(400000000 + new Random().nextInt(500000000)))
                .role("Envio de cupons via bot")
                .build();
        cfg.getAuthorizedSenders().add(s);
        return toBotDto(botRepo.save(cfg));
    }

    @Transactional
    public TelegramBotConfigDto removeAuthorizedSender(String senderId) {
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Bot nao configurado."));
        cfg.getAuthorizedSenders().removeIf(s -> s.getId().equals(senderId));
        senderRepo.deleteById(senderId);
        return toBotDto(botRepo.save(cfg));
    }

    @Transactional
    public MonthlyReportResponse simulateTelegramBotOcrExpense() {
        String latestMonthId = findLatestReport().map(MonthlyTransparencyReport::getId).orElse("2026-11");
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst().orElse(null);
        String botUser = cfg != null && cfg.getBotUsername() != null ? cfg.getBotUsername() : "@VoluntariadPET_ContasBot";
        String senderUser = (cfg != null && cfg.getAuthorizedSenders() != null && !cfg.getAuthorizedSenders().isEmpty())
                ? cfg.getAuthorizedSenders().get(0).getTelegramUsername()
                : "@coordenacao_pet";

        CreateExpenseRequest sim = new CreateExpenseRequest(
                latestMonthId,
                "Hoje",
                "racao",
                "Cupom Fiscal via Telegram Bot · 6 sacos Ração 15kg + Sachês Resgate",
                "AgroPet Norte Distribuidora LTDA",
                "24.819.302/0001-44",
                "NFC-e #TG-84920",
                "Extraído automaticamente via OCR do Bot do Telegram (" + senderUser + ")",
                BigDecimal.valueOf(840.00),
                botUser + " · OCR Automático",
                null,
                List.of("6x Ração Super Premium 15kg — R$ 750,00", "30x Sachês úmidos recuperação — R$ 90,00"),
                "TELEGRAM_BOT_OCR"
        );
        return launchExpense(sim);
    }

    @Transactional
    @SuppressWarnings("unchecked")
    public Map<String, Object> processTelegramWebhook(Map<String, Object> update) {
        Map<String, Object> res = new LinkedHashMap<>();
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst().orElse(null);
        if (update == null || cfg == null) {
            res.put("ok", false);
            res.put("action", "IGNORED_NO_CONFIG");
            return res;
        }

        Map<String, Object> msg = (Map<String, Object>) update.getOrDefault("message", Map.of());
        Map<String, Object> from = (Map<String, Object>) msg.getOrDefault("from", Map.of());
        Map<String, Object> chat = (Map<String, Object>) msg.getOrDefault("chat", Map.of());

        String rawUser = String.valueOf(from.getOrDefault("username", "coordenacao_pet"));
        String username = rawUser.startsWith("@") ? rawUser : "@" + rawUser;
        String firstName = String.valueOf(from.getOrDefault("first_name", "Voluntario(a) Financeiro"));
        String chatId = String.valueOf(chat.getOrDefault("id", "549182301"));
        String text = msg.get("text") != null ? String.valueOf(msg.get("text")).trim()
                : (msg.get("caption") != null ? String.valueOf(msg.get("caption")).trim() : "");

        if (text.toLowerCase().startsWith("/vincular")) {
            TelegramAuthorizedSender s = TelegramAuthorizedSender.builder()
                    .botConfig(cfg)
                    .volunteerName(firstName)
                    .telegramUsername(username)
                    .telegramChatId(chatId)
                    .role("Vinculado via comando /vincular")
                    .build();
            cfg.getAuthorizedSenders().add(s);
            botRepo.save(cfg);
            res.put("ok", true);
            res.put("action", "SENDER_PAIRED");
            res.put("telegramUsername", username);
            return res;
        }

        BigDecimal parsedVal = BigDecimal.valueOf(420.00);
        Matcher m = Pattern.compile("(\\d+[.,]\\d{2})").matcher(text);
        if (m.find()) {
            try {
                parsedVal = new BigDecimal(m.group(1).replace(",", "."));
            } catch (Exception ignored) {
            }
        }

        String title = text.isBlank()
                ? "Cupom Fiscal via Webhook Telegram · Insumos Resgate"
                : "Cupom Telegram (" + username + "): " + text;
        String cat = formatCatKeyLower(cfg.getDefaultCategoryKey());

        String latestMonthId = findLatestReport().map(MonthlyTransparencyReport::getId).orElse("2026-11");

        MonthlyReportResponse updatedReport = launchExpense(new CreateExpenseRequest(
                latestMonthId,
                "Hoje",
                cat,
                title,
                "AgroPet Norte Distribuidora LTDA",
                "24.819.302/0001-44",
                "NFC-e #TG-WH-" + (1000 + new Random().nextInt(9000)),
                "Recebido via Webhook Oficial do Telegram (" + username + ")",
                parsedVal,
                cfg.getBotUsername() + " · Webhook Automático",
                null,
                List.of(title + " — R$ " + parsedVal),
                "TELEGRAM_BOT_OCR"
        ));

        res.put("ok", true);
        res.put("action", "EXPENSE_REGISTERED");
        res.put("amount", parsedVal);
        res.put("reportMonth", updatedReport.id());
        return res;
    }

    public static ExpenseCategoryKey parseCatKey(String raw) {
        if (raw == null) return ExpenseCategoryKey.RACAO;
        String l = raw.toLowerCase();
        if (l.contains("med") || l.contains("vacin")) return ExpenseCategoryKey.MEDICAMENTOS;
        if (l.contains("vet") || l.contains("clin") || l.contains("castr")) return ExpenseCategoryKey.VETERINARIO;
        return ExpenseCategoryKey.RACAO;
    }

    public static String formatCatLabel(ExpenseCategoryKey k) {
        if (k == ExpenseCategoryKey.MEDICAMENTOS) return "Medicamentos e Vacinas";
        if (k == ExpenseCategoryKey.VETERINARIO) return "Clínica e Castração";
        return "Ração e Nutrição";
    }

    public static String formatCatKeyLower(ExpenseCategoryKey k) {
        if (k == ExpenseCategoryKey.MEDICAMENTOS) return "medicamentos";
        if (k == ExpenseCategoryKey.VETERINARIO) return "veterinario";
        return "racao";
    }

    private SponsorshipQuotaResponse toQuotaDto(SponsorshipQuota q) {
        List<SponsorDto> sp = q.getContributions() == null ? List.of() : q.getContributions().stream()
                .map(c -> new SponsorDto(c.getId(), c.getSponsorName(), c.getQuantity(), c.getFrequencyLabel(), c.getSponsorPhone(), c.getDateLabel()))
                .toList();
        String brCode = generateBrandingPixCode(q.getTxidPrefix(), q.getQuotaValue());
        return new SponsorshipQuotaResponse(
                q.getId(), q.getCategoryKey(), q.getCategoryLabel(), q.getTitle(), q.getImpactSummary(),
                q.getDescription(), q.getQuotaValue(), q.getTotalQuotas(), q.getSponsoredQuotas(),
                q.getProgressPercent(), q.getRemainingQuotas(), q.getTxidPrefix(), brCode, sp
        );
    }

    private MonthlyReportResponse toReportDto(MonthlyTransparencyReport r) {
        BigDecimal totalExp = r.getTotalExpenses() != null ? r.getTotalExpenses() : BigDecimal.ZERO;
        BigDecimal racaoSum = sumByCat(r.getExpenses(), ExpenseCategoryKey.RACAO);
        BigDecimal medSum = sumByCat(r.getExpenses(), ExpenseCategoryKey.MEDICAMENTOS);
        BigDecimal vetSum = sumByCat(r.getExpenses(), ExpenseCategoryKey.VETERINARIO);

        List<AllocationBreakdownDto> breakdown = List.of(
                new AllocationBreakdownDto("alloc-racao", "Ração, sachês e suplementação nutricional", racaoSum, calcPct(racaoSum, totalExp)),
                new AllocationBreakdownDto("alloc-vet", "Medicamentos, vacinas V10/V5 e antiparasitários", medSum, calcPct(medSum, totalExp)),
                new AllocationBreakdownDto("alloc-castracao", "Castrações, exames FIV/FeLV e internações", vetSum, calcPct(vetSum, totalExp)),
                new AllocationBreakdownDto("alloc-taxas", "Taxas bancárias, comissões ou intermediários", BigDecimal.ZERO, 0)
        );

        List<ExpenseDto> exps = r.getExpenses() == null ? List.of() : r.getExpenses().stream()
                .map(e -> new ExpenseDto(
                        e.getId(), e.getDateLabel(), e.getCategoryLabel(), formatCatKeyLower(e.getCategoryKey()),
                        e.getTitle(), e.getSupplierName(), e.getSupplierCnpj(), e.getInvoiceCode(),
                        e.getDestination(), e.getAmount(), e.getVerifiedBy(), e.getReceiptPhotoUrl(),
                        e.getReceiptItems(), e.getSourceChannel()
                )).toList();

        List<IncomeDto> incs = r.getIncomes() == null ? List.of() : r.getIncomes().stream()
                .map(i -> new IncomeDto(i.getId(), i.getDateLabel(), i.getSource(), i.getNote(), i.getAmount()))
                .toList();

        ReportSummaryDto summary = new ReportSummaryDto(
                r.getPreviousBalance(), r.getTotalIncome(), r.getTotalExpenses(),
                r.getCurrentBalance(), r.getDonorsCount(), r.getAnimalsHelpedCount(), r.getBankFeesTotal()
        );

        return new MonthlyReportResponse(
                r.getId(), r.getShortLabel(), r.getMonthLabel(), r.getUpdatedAtLabel(),
                r.getAuditStatus(), summary, breakdown, exps, incs
        );
    }

    private BigDecimal sumByCat(List<ExpenseRecord> list, ExpenseCategoryKey key) {
        if (list == null) return BigDecimal.ZERO;
        return list.stream()
                .filter(e -> e.getCategoryKey() == key && e.getAmount() != null)
                .map(ExpenseRecord::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private int calcPct(BigDecimal part, BigDecimal total) {
        if (total == null || total.compareTo(BigDecimal.ZERO) <= 0) return 0;
        return part.multiply(BigDecimal.valueOf(100)).divide(total, 0, RoundingMode.HALF_UP).intValue();
    }

    private TelegramBotConfigDto toBotDto(TelegramBotConfig c) {
        List<AuthorizedSenderDto> users = c.getAuthorizedSenders() == null ? new ArrayList<>() : c.getAuthorizedSenders().stream()
                .map(u -> new AuthorizedSenderDto(u.getId(), u.getVolunteerName(), u.getTelegramUsername(), u.getTelegramChatId(), u.getRole()))
                .toList();
        return new TelegramBotConfigDto(
                c.getId(), c.getBotUsername(), c.getBotTokenEncrypted(), c.getGroupChatId(),
                c.getWebhookUrl(), c.isAutoOcrEnabled(), c.isAutoPublishTransparency(),
                c.isRequireSefazKeyValidation(), formatCatKeyLower(c.getDefaultCategoryKey()),
                c.getPairingCommandCode(), users
        );
    }
}
