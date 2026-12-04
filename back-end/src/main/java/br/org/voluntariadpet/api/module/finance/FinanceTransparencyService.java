package br.org.voluntariadpet.api.module.finance;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.domain.entity.*;
import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import br.org.voluntariadpet.api.domain.enums.SponsorshipFrequency;
import br.org.voluntariadpet.api.module.finance.FinanceDtos.*;
import br.org.voluntariadpet.api.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Random;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class FinanceTransparencyService {

    private final SponsorshipQuotaRepository quotaRepo;
    private final MonthlyTransparencyReportRepository reportRepo;
    private final IncomeRecordRepository incomeRepo;
    private final ExpenseRecordRepository expenseRepo;
    private final TelegramBotConfigRepository botRepo;
    private final TelegramAuthorizedSenderRepository senderRepo;
    private final OngBrandingConfigRepository brandingRepo;
    private final MediaStorageService mediaStorageService;
    private final String telegramWebhookSecret;
    private final boolean demoEnabled;

    public FinanceTransparencyService(
            SponsorshipQuotaRepository quotaRepo,
            MonthlyTransparencyReportRepository reportRepo,
            IncomeRecordRepository incomeRepo,
            ExpenseRecordRepository expenseRepo,
            TelegramBotConfigRepository botRepo,
            TelegramAuthorizedSenderRepository senderRepo,
            OngBrandingConfigRepository brandingRepo,
            MediaStorageService mediaStorageService,
            @Value("${app.telegram.webhook-secret:}") String telegramWebhookSecret,
            @Value("${app.demo.enabled:false}") boolean demoEnabled
    ) {
        this.quotaRepo = quotaRepo;
        this.reportRepo = reportRepo;
        this.incomeRepo = incomeRepo;
        this.expenseRepo = expenseRepo;
        this.botRepo = botRepo;
        this.senderRepo = senderRepo;
        this.brandingRepo = brandingRepo;
        this.mediaStorageService = mediaStorageService;
        this.telegramWebhookSecret = telegramWebhookSecret != null ? telegramWebhookSecret.trim() : "";
        this.demoEnabled = demoEnabled;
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

    public static String normalizePixKey(String rawKey) {
        if (rawKey == null || rawKey.isBlank()) {
            return PixBrCodeGenerator.ONG_CNPJ;
        }
        String trimmed = rawKey.trim();
        if (trimmed.contains("@")) {
            return trimmed;
        }
        if (trimmed.matches("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")) {
            return trimmed;
        }
        if (trimmed.startsWith("+") && trimmed.matches("^\\+[\\d\\s().-]+$")) {
            return "+" + trimmed.replaceAll("\\D", "");
        }
        if (trimmed.matches("^[\\d\\s().-]+$") && (trimmed.contains("(") || trimmed.contains(" "))) {
            String digits = trimmed.replaceAll("\\D", "");
            return digits.length() <= 11 ? "+55" + digits : "+" + digits;
        }
        if (trimmed.matches("^[\\d./-]+$")) {
            return trimmed.replaceAll("\\D", "");
        }
        return trimmed;
    }

    private String generateBrandingPixCode(String txid, BigDecimal amount) {
        OngBrandingConfig brand = resolveBranding();
        String rawKey = brand.getPixKey() != null && !brand.getPixKey().isBlank()
                ? brand.getPixKey().trim()
                : PixBrCodeGenerator.ONG_CNPJ;
        String cleanKey = normalizePixKey(rawKey);
        return PixBrCodeGenerator.generatePayload(
                cleanKey,
                brand.getOngName(),
                extractCity(brand.getCityState()),
                txid,
                amount
        );
    }

    private Optional<MonthlyTransparencyReport> findLatestReport() {
        return reportRepo.findTopByOrderByIdDesc();
    }

    private MonthlyTransparencyReport resolveReportForMutation(String monthId) {
        if (monthId != null && !monthId.isBlank()) {
            return reportRepo.findById(monthId.trim())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Relatório mensal não encontrado: " + monthId.trim()
                    ));
        }
        return findLatestReport()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Nenhum relatório mensal disponível."
                ));
    }

    @Transactional(readOnly = true)
    public List<SponsorshipQuotaResponse> listQuotas() {
        return quotaRepo.findAll().stream().map(this::toQuotaDto).toList();
    }

    @Transactional
    public SponsorshipQuotaResponse createQuota(CreateQuotaRequest req) {
        if (req == null || req.title() == null || req.title().isBlank()) {
            throw new IllegalArgumentException("Informe o título da cota de apadrinhamento.");
        }
        if (req.quotaValue() == null || req.quotaValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("O valor da cota deve ser maior que R$ 0,00.");
        }
        if (req.totalQuotas() <= 0 || req.totalQuotas() > 100_000) {
            throw new IllegalArgumentException("A quantidade total de cotas deve estar entre 1 e 100.000.");
        }

        String key = (req.categoryKey() == null || req.categoryKey().isBlank()) ? "racao" : req.categoryKey().trim();
        String lbl = (req.categoryLabel() == null || req.categoryLabel().isBlank()) ? "Ração e nutrição" : req.categoryLabel().trim();
        SponsorshipQuota q = SponsorshipQuota.builder()
                .categoryKey(key)
                .categoryLabel(lbl)
                .title(req.title().trim())
                .impactSummary(req.impactSummary() == null ? "" : req.impactSummary().trim())
                .description(req.description() == null ? "" : req.description().trim())
                .quotaValue(req.quotaValue())
                .totalQuotas(req.totalQuotas())
                .sponsoredQuotas(0)
                .txidPrefix("COTAPET2026")
                .build();
        return toQuotaDto(quotaRepo.save(q));
    }

    @Transactional
    public SponsorshipQuotaResponse updateQuota(String quotaId, CreateQuotaRequest req) {
        SponsorshipQuota q = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cota não localizada: " + quotaId));

        if (req.quotaValue() != null && req.quotaValue().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("O valor da cota deve ser maior que R$ 0,00.");
        }
        if (req.totalQuotas() <= 0 || req.totalQuotas() > 100_000) {
            throw new IllegalArgumentException("A quantidade total de cotas deve estar entre 1 e 100.000.");
        }
        if (req.totalQuotas() < q.getSponsoredQuotas()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "O total de cotas não pode ser menor que a quantidade já apadrinhada (" + q.getSponsoredQuotas() + ")."
            );
        }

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
        if (req.quotaValue() != null) {
            q.setQuotaValue(req.quotaValue());
        }
        q.setTotalQuotas(req.totalQuotas());

        return toQuotaDto(quotaRepo.save(q));
    }

    @Transactional
    public Map<String, String> deleteQuota(String quotaId) {
        SponsorshipQuota q = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cota não localizada: " + quotaId));
        quotaRepo.delete(q);
        return Map.of("deletedId", quotaId, "status", "DELETED");
    }

    @Transactional
    public SponsorshipQuotaResponse sponsorQuota(String quotaId, ConfirmSponsorshipRequest req) {
        SponsorshipQuota quota = quotaRepo.findById(quotaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Cota não localizada: " + quotaId));

        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new IllegalArgumentException("Informe o nome do padrinho/apoiador.");
        }
        int qty = req.quantity();
        if (qty <= 0 || qty > 1000) {
            throw new IllegalArgumentException("A quantidade de cotas por contribuição deve estar entre 1 e 1000.");
        }
        int remaining = quota.getRemainingQuotas();
        if (qty > remaining) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Quantidade solicitada excede o saldo disponível de cotas (" + remaining + " restante(s))."
            );
        }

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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Relatório não encontrado: " + monthId));
    }

    @Transactional
    public MonthlyReportResponse createMonthlyReport(CreateMonthlyReportRequest req) {
        if (req == null || req.id() == null || !req.id().trim().matches("\\d{4}-(0[1-9]|1[0-2])")) {
            throw new IllegalArgumentException("Informe um mês válido no formato AAAA-MM (ex.: 2026-12).");
        }
        String monthId = req.id().trim();
        if (reportRepo.existsById(monthId)) {
            return toReportDto(reportRepo.findById(monthId).orElseThrow());
        }

        // Para meses novos ou retroativos, busca o saldo do mês imediatamente anterior (não um mês futuro)
        BigDecimal prevBal = req.previousBalance() != null
                ? req.previousBalance()
                : reportRepo.findAll().stream()
                        .filter(r -> r.getId() != null && r.getId().compareTo(monthId) < 0)
                        .max(Comparator.comparing(MonthlyTransparencyReport::getId))
                        .map(MonthlyTransparencyReport::getCurrentBalance)
                        .orElse(BigDecimal.ZERO);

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
        MonthlyTransparencyReport saved = reportRepo.save(rep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    /**
     * Garante continuidade contábil (rollover): ao alterar um mês anterior, propaga o novo
     * currentBalance para o previousBalance e currentBalance dos meses posteriores.
     */
    private void recalculateSubsequentMonths(String mutatedMonthId) {
        if (mutatedMonthId == null || mutatedMonthId.isBlank()) {
            return;
        }
        List<MonthlyTransparencyReport> ordered = reportRepo.findAll().stream()
                .filter(r -> r.getId() != null)
                .sorted(Comparator.comparing(MonthlyTransparencyReport::getId))
                .toList();

        BigDecimal runningBalance = null;
        boolean started = false;
        for (MonthlyTransparencyReport r : ordered) {
            if (r.getId().equals(mutatedMonthId)) {
                r.recalculateSummary();
                runningBalance = r.getCurrentBalance();
                started = true;
                continue;
            }
            if (started && runningBalance != null) {
                r.setPreviousBalance(runningBalance);
                r.recalculateSummary();
                reportRepo.save(r);
                runningBalance = r.getCurrentBalance();
            }
        }
    }

    @Transactional
    public MonthlyReportResponse launchIncome(CreateIncomeRequest req) {
        if (req == null || req.source() == null || req.source().isBlank()) {
            throw new IllegalArgumentException("Informe a origem da entrada ou doação.");
        }
        if (req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Informe um valor maior que R$ 0,00.");
        }

        MonthlyTransparencyReport rep = resolveReportForMutation(req.monthId());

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
        MonthlyTransparencyReport saved = reportRepo.save(rep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    @Transactional
    public MonthlyReportResponse updateIncome(String incomeId, CreateIncomeRequest req) {
        if (req == null) {
            throw new IllegalArgumentException("Dados da entrada inválidos.");
        }
        if (req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Informe um valor maior que R$ 0,00.");
        }

        IncomeRecord inc = incomeRepo.findById(incomeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entrada não localizada: " + incomeId));
        MonthlyTransparencyReport targetRep = inc.getReport();
        if (targetRep == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Relatório vinculado não encontrado.");
        }

        if (req.date() != null && !req.date().isBlank()) inc.setDateLabel(req.date().trim());
        if (req.source() != null && !req.source().isBlank()) inc.setSource(req.source().trim());
        if (req.note() != null) inc.setNote(req.note().trim());
        if (req.amount() != null) inc.setAmount(req.amount());

        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        MonthlyTransparencyReport saved = reportRepo.save(targetRep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    @Transactional
    public MonthlyReportResponse deleteIncome(String incomeId) {
        IncomeRecord inc = incomeRepo.findById(incomeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Entrada não localizada: " + incomeId));
        MonthlyTransparencyReport targetRep = inc.getReport();
        if (targetRep == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Relatório vinculado não encontrado.");
        }

        boolean removed = targetRep.getIncomes().removeIf(i -> incomeId.equals(i.getId()));
        if (removed) {
            targetRep.setDonorsCount(Math.max(0, targetRep.getDonorsCount() - 1));
        }
        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        MonthlyTransparencyReport saved = reportRepo.save(targetRep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    @Transactional
    public MonthlyReportResponse launchExpense(CreateExpenseRequest req) {
        if (req == null || req.title() == null || req.title().isBlank()) {
            throw new IllegalArgumentException("Informe a descrição da despesa.");
        }
        if (req.supplier() == null || req.supplier().isBlank()) {
            throw new IllegalArgumentException("Informe o fornecedor ou clínica.");
        }
        if (req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Informe um valor de despesa maior que R$ 0,00.");
        }
        MediaValidationUtil.validateImageOrDataUrl(req.receiptPhoto(), "comprovante fiscal");

        // Resolve o relatório ANTES de subir a mídia ao storage externo para evitar objetos órfãos em caso de 404
        MonthlyTransparencyReport rep = resolveReportForMutation(req.monthId());
        String storedReceiptPhoto = mediaStorageService.storeImageIfDataUrl(req.receiptPhoto(), "receipts");

        ExpenseCategoryKey catKey = parseCatKey(req.categoryKey());
        String catLabel = formatCatLabel(catKey);

        ExpenseRecord exp = ExpenseRecord.builder()
                .report(rep)
                .dateLabel(req.date() == null || req.date().isBlank() ? "Hoje" : req.date().trim())
                .categoryKey(catKey)
                .categoryLabel(catLabel)
                .title(req.title().trim())
                .supplierName(req.supplier().trim())
                .supplierCnpj(req.supplierCnpj() == null || req.supplierCnpj().isBlank() ? "Não informado" : req.supplierCnpj().trim())
                .invoiceCode(req.invoiceCode() == null || req.invoiceCode().isBlank() ? "" : req.invoiceCode().trim())
                .destination(req.destination() == null || req.destination().isBlank() ? "Animais acolhidos pela ONG" : req.destination().trim())
                .amount(req.amount())
                .verifiedBy(req.verifiedBy() == null || req.verifiedBy().isBlank() ? "Coordenação · Equipe Financeira" : req.verifiedBy().trim())
                .receiptPhotoUrl(storedReceiptPhoto)
                .receiptItems(req.receiptItems() == null || req.receiptItems().isEmpty()
                        ? List.of(req.title().trim() + " — R$ " + req.amount())
                        : req.receiptItems())
                .sourceChannel(req.sourceChannel() == null ? "ADMIN_MANUAL" : req.sourceChannel())
                .build();

        rep.getExpenses().add(0, exp);
        rep.setUpdatedAtLabel("Atualizado agora mesmo");
        rep.recalculateSummary();
        MonthlyTransparencyReport saved = reportRepo.save(rep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    @Transactional
    public MonthlyReportResponse updateExpense(String expenseId, CreateExpenseRequest req) {
        if (req == null) {
            throw new IllegalArgumentException("Dados da despesa inválidos.");
        }
        if (req.amount() != null && req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Informe um valor de despesa maior que R$ 0,00.");
        }
        if (req.receiptPhoto() != null && !req.receiptPhoto().isBlank()) {
            MediaValidationUtil.validateImageOrDataUrl(req.receiptPhoto(), "comprovante fiscal");
        }

        ExpenseRecord exp = expenseRepo.findById(expenseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Despesa não localizada: " + expenseId));
        MonthlyTransparencyReport targetRep = exp.getReport();
        if (targetRep == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Relatório vinculado não encontrado.");
        }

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
        if (req.supplierCnpj() != null) {
            exp.setSupplierCnpj(req.supplierCnpj().isBlank() ? "Não informado" : req.supplierCnpj().trim());
        }
        if (req.invoiceCode() != null) {
            exp.setInvoiceCode(req.invoiceCode().trim());
        }
        if (req.destination() != null && !req.destination().isBlank()) {
            exp.setDestination(req.destination().trim());
        }
        if (req.amount() != null) {
            exp.setAmount(req.amount());
        }
        if (req.receiptPhoto() != null) {
            String previousReceiptUrl = exp.getReceiptPhotoUrl();
            String nextReceiptUrl = mediaStorageService.storeImageIfDataUrl(req.receiptPhoto(), "receipts");
            exp.setReceiptPhotoUrl(nextReceiptUrl);
            mediaStorageService.deleteImageIfReplaced(previousReceiptUrl, nextReceiptUrl);
        }
        if (req.receiptItems() != null && !req.receiptItems().isEmpty()) {
            exp.setReceiptItems(new ArrayList<>(req.receiptItems()));
        }

        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        MonthlyTransparencyReport saved = reportRepo.save(targetRep);
        recalculateSubsequentMonths(saved.getId());
        return toReportDto(saved);
    }

    @Transactional
    public MonthlyReportResponse deleteExpense(String expenseId) {
        ExpenseRecord exp = expenseRepo.findById(expenseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Despesa não localizada: " + expenseId));
        MonthlyTransparencyReport targetRep = exp.getReport();
        if (targetRep == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Relatório vinculado não encontrado.");
        }

        String previousReceiptUrl = exp.getReceiptPhotoUrl();
        targetRep.getExpenses().removeIf(e -> expenseId.equals(e.getId()));
        targetRep.setUpdatedAtLabel("Atualizado agora mesmo");
        targetRep.recalculateSummary();
        MonthlyTransparencyReport saved = reportRepo.save(targetRep);
        recalculateSubsequentMonths(saved.getId());
        mediaStorageService.deleteImageIfManaged(previousReceiptUrl);
        return toReportDto(saved);
    }

    @Transactional(readOnly = true)
    public TelegramBotConfigDto getTelegramBotConfig() {
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Configuração do bot não encontrada."));
        return toBotDto(cfg);
    }

    @Transactional
    public TelegramBotConfigDto updateTelegramBotConfig(TelegramBotConfigDto dto) {
        if (dto == null) {
            throw new IllegalArgumentException("Configuração do bot inválida.");
        }
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseGet(TelegramBotConfig::new);
        cfg.setBotUsername(dto.botUsername());
        if (dto.botToken() != null && !dto.botToken().isBlank() && !dto.botToken().contains("•••")) {
            cfg.setBotTokenEncrypted(dto.botToken().trim());
        }
        cfg.setGroupChatId(dto.groupChatId());
        cfg.setWebhookUrl(dto.webhookUrl());
        cfg.setAutoOcrEnabled(dto.autoOcrEnabled());
        cfg.setAutoPublishTransparency(dto.autoPublishTransparency());
        cfg.setRequireSefazKeyValidation(dto.requireSefazKeyValidation());
        cfg.setDefaultCategoryKey(parseCatKey(dto.defaultCategoryKey()));
        if (dto.pairingCommandCode() != null && !dto.pairingCommandCode().isBlank()) {
            cfg.setPairingCommandCode(dto.pairingCommandCode().trim());
        }
        return toBotDto(botRepo.save(cfg));
    }

    @Transactional
    public TelegramBotConfigDto addAuthorizedSender(AddAuthorizedSenderRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()
                || req.telegramUser() == null || req.telegramUser().isBlank()) {
            throw new IllegalArgumentException("Informe o nome e o @usuário do Telegram para autorizar.");
        }
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bot não configurado."));
        String trimmedUser = req.telegramUser().trim();
        String handle = trimmedUser.startsWith("@") ? trimmedUser : "@" + trimmedUser;
        boolean alreadyExists = cfg.getAuthorizedSenders() != null && cfg.getAuthorizedSenders().stream()
                .anyMatch(s -> s.getTelegramUsername() != null && s.getTelegramUsername().equalsIgnoreCase(handle));
        if (alreadyExists) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este usuário do Telegram já está autorizado.");
        }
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
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bot não configurado."));
        cfg.getAuthorizedSenders().removeIf(s -> s.getId().equals(senderId));
        senderRepo.deleteById(senderId);
        return toBotDto(botRepo.save(cfg));
    }

    @Transactional
    public MonthlyReportResponse simulateTelegramBotOcrExpense() {
        if (!demoEnabled) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Simulação de OCR do Telegram está desabilitada neste ambiente."
            );
        }
        String latestMonthId = findLatestReport()
                .map(MonthlyTransparencyReport::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Nenhum relatório mensal disponível."));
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
    public Map<String, Object> processTelegramWebhook(Map<String, Object> update, String secretHeader) {
        if (telegramWebhookSecret.isBlank() || secretHeader == null || secretHeader.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Webhook do Telegram não autorizado.");
        }
        boolean secretMatches = MessageDigest.isEqual(
                telegramWebhookSecret.getBytes(StandardCharsets.UTF_8),
                secretHeader.trim().getBytes(StandardCharsets.UTF_8)
        );
        if (!secretMatches) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Assinatura secreta do webhook inválida.");
        }

        Map<String, Object> res = new LinkedHashMap<>();
        TelegramBotConfig cfg = botRepo.findAll().stream().findFirst().orElse(null);
        if (update == null || cfg == null) {
            res.put("ok", true);
            res.put("action", "IGNORED_NO_CONFIG");
            return res;
        }

        // Ignora updates sem objeto "message" (ex.: edited_message, callback_query) retornando 200 OK para evitar retry infinito
        Object rawMessage = update.get("message");
        if (!(rawMessage instanceof Map<?, ?> msg)) {
            res.put("ok", true);
            res.put("action", "IGNORED_NON_MESSAGE");
            return res;
        }
        Map<?, ?> from = (msg.get("from") instanceof Map<?, ?> f) ? f : Map.of();
        Map<?, ?> chat = (msg.get("chat") instanceof Map<?, ?> c) ? c : Map.of();

        String rawUser = from.get("username") != null ? String.valueOf(from.get("username")).trim() : "";
        String username = rawUser.isEmpty() ? "" : (rawUser.startsWith("@") ? rawUser : "@" + rawUser);
        String firstName = from.get("first_name") != null
                ? String.valueOf(from.get("first_name")).trim()
                : "Voluntario(a) Financeiro";
        String chatId = chat.get("id") != null ? String.valueOf(chat.get("id")).trim() : "";
        String text = msg.get("text") != null ? String.valueOf(msg.get("text")).trim()
                : (msg.get("caption") != null ? String.valueOf(msg.get("caption")).trim() : "");

        if (text.toLowerCase().startsWith("/vincular")) {
            String expectedCode = cfg.getPairingCommandCode() != null ? cfg.getPairingCommandCode().trim() : "";
            if (expectedCode.isBlank() || !text.equals(expectedCode)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Código de pareamento inválido.");
            }
            if (chatId.isBlank() && username.isBlank()) {
                throw new IllegalArgumentException("Não foi possível identificar o remetente do Telegram.");
            }
            boolean alreadyPaired = cfg.getAuthorizedSenders() != null && cfg.getAuthorizedSenders().stream().anyMatch(s ->
                    (!chatId.isBlank() && chatId.equals(s.getTelegramChatId()))
                            || (!username.isBlank() && s.getTelegramUsername() != null && username.equalsIgnoreCase(s.getTelegramUsername()))
            );
            String resolvedHandle = username.isEmpty() ? ("chat:" + chatId) : username;
            if (!alreadyPaired) {
                TelegramAuthorizedSender s = TelegramAuthorizedSender.builder()
                        .botConfig(cfg)
                        .volunteerName(firstName)
                        .telegramUsername(resolvedHandle)
                        .telegramChatId(chatId)
                        .role("Vinculado via comando /vincular")
                        .build();
                cfg.getAuthorizedSenders().add(s);
                botRepo.save(cfg);
            }
            res.put("ok", true);
            res.put("action", alreadyPaired ? "SENDER_ALREADY_PAIRED" : "SENDER_PAIRED");
            res.put("telegramUsername", resolvedHandle);
            return res;
        }

        boolean isAuthorized = cfg.getAuthorizedSenders() != null && cfg.getAuthorizedSenders().stream().anyMatch(s ->
                (!chatId.isEmpty() && chatId.equals(s.getTelegramChatId()))
                        || (!username.isEmpty() && s.getTelegramUsername() != null && username.equalsIgnoreCase(s.getTelegramUsername()))
        );
        if (!isAuthorized) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Remetente não autorizado a lançar despesas via bot.");
        }

        BigDecimal parsedVal = parseTelegramAmount(text);
        if (parsedVal == null) {
            res.put("ok", false);
            res.put("action", "IGNORED_NO_AMOUNT");
            res.put("message", "Nenhum valor monetário válido detectado na mensagem.");
            return res;
        }

        if (!cfg.isAutoPublishTransparency()) {
            res.put("ok", true);
            res.put("action", "PENDING_MANUAL_REVIEW");
            res.put("amount", parsedVal);
            return res;
        }

        String displayUser = username.isEmpty() ? ("chat:" + chatId) : username;
        String title = "Cupom Telegram (" + displayUser + "): " + text;
        String cat = formatCatKeyLower(cfg.getDefaultCategoryKey());

        String latestMonthId = findLatestReport()
                .map(MonthlyTransparencyReport::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Nenhum relatório mensal disponível."));

        MonthlyReportResponse updatedReport = launchExpense(new CreateExpenseRequest(
                latestMonthId,
                "Hoje",
                cat,
                title,
                "Fornecedor via Telegram Bot",
                "Não informado",
                "",
                "Recebido via Webhook Oficial do Telegram (" + displayUser + ")",
                parsedVal,
                (cfg.getBotUsername() != null && !cfg.getBotUsername().isBlank() ? cfg.getBotUsername() : "Bot Telegram") + " · Webhook Automático",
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

    /**
     * Extrai valor monetário em formato brasileiro (ex.: "1.250,00", "420,50") ou internacional ("840.00").
     * Retorna null quando nenhum valor válido é encontrado (evitando lançamentos fantasma).
     */
    public static BigDecimal parseTelegramAmount(String text) {
        if (text == null || text.isBlank()) {
            return null;
        }
        Matcher brMatcher = Pattern.compile("(?:R\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})+,\\d{2}|\\d+,\\d{2})").matcher(text);
        if (brMatcher.find()) {
            try {
                String normalized = brMatcher.group(1).replace(".", "").replace(",", ".");
                BigDecimal candidate = new BigDecimal(normalized);
                if (candidate.compareTo(BigDecimal.ZERO) > 0) {
                    return candidate;
                }
            } catch (Exception ignored) {
            }
        }
        Matcher dotMatcher = Pattern.compile("(?:R\\$\\s*)?(\\d+(?:\\.\\d{2}))(?!\\d)").matcher(text);
        if (dotMatcher.find()) {
            try {
                BigDecimal candidate = new BigDecimal(dotMatcher.group(1));
                if (candidate.compareTo(BigDecimal.ZERO) > 0) {
                    return candidate;
                }
            } catch (Exception ignored) {
            }
        }
        return null;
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

    private String maskBotToken(String token) {
        if (token == null || token.isBlank()) {
            return "";
        }
        String trimmed = token.trim();
        if (trimmed.length() <= 4) {
            return "•••••";
        }
        return "•••••" + trimmed.substring(trimmed.length() - 4);
    }

    private SponsorshipQuotaResponse toQuotaDto(SponsorshipQuota q) {
        // LGPD: telefone do padrinho nunca é exposto na listagem pública de cotas
        List<SponsorDto> sp = q.getContributions() == null ? List.of() : q.getContributions().stream()
                .map(c -> new SponsorDto(c.getId(), c.getSponsorName(), c.getQuantity(), c.getFrequencyLabel(), null, c.getDateLabel()))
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
                c.getId(), c.getBotUsername(), maskBotToken(c.getBotTokenEncrypted()), c.getGroupChatId(),
                c.getWebhookUrl(), c.isAutoOcrEnabled(), c.isAutoPublishTransparency(),
                c.isRequireSefazKeyValidation(), formatCatKeyLower(c.getDefaultCategoryKey()),
                c.getPairingCommandCode(), users
        );
    }
}
