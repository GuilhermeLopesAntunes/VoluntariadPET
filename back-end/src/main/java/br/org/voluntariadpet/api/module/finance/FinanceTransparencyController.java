package br.org.voluntariadpet.api.module.finance;

import br.org.voluntariadpet.api.module.finance.FinanceDtos.*;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/finance")
public class FinanceTransparencyController {

    private final FinanceTransparencyService finSvc;

    public FinanceTransparencyController(FinanceTransparencyService finSvc) {
        this.finSvc = finSvc;
    }

    @GetMapping("/pix-info")
    public PixInfoResponse obterDadosPixOng() {
        return finSvc.getPixInfo();
    }

    @GetMapping("/quotas")
    public List<SponsorshipQuotaResponse> listarCotasApadrinhamento() {
        return finSvc.listQuotas();
    }

    @PostMapping("/quotas")
    public SponsorshipQuotaResponse criarNovaCota(@RequestBody CreateQuotaRequest payload) {
        return finSvc.createQuota(payload);
    }

    @PutMapping("/quotas/{quotaId}")
    public SponsorshipQuotaResponse atualizarCota(
            @PathVariable String quotaId,
            @RequestBody CreateQuotaRequest payload
    ) {
        return finSvc.updateQuota(quotaId, payload);
    }

    @DeleteMapping("/quotas/{quotaId}")
    public Map<String, String> excluirCota(@PathVariable String quotaId) {
        return finSvc.deleteQuota(quotaId);
    }

    @PostMapping("/quotas/{quotaId}/sponsor")
    public SponsorshipQuotaResponse apadrinharCota(
            @PathVariable String quotaId,
            @RequestBody ConfirmSponsorshipRequest payload
    ) {
        return finSvc.sponsorQuota(quotaId, payload);
    }

    @GetMapping("/transparency/reports")
    public List<MonthlyReportResponse> listarPrestacoesMensais() {
        return finSvc.listTransparencyReports();
    }

    @GetMapping("/transparency/reports/{monthId}")
    public MonthlyReportResponse obterPrestacaoPorMes(@PathVariable String monthId) {
        return finSvc.getTransparencyReport(monthId);
    }

    @PostMapping("/transparency/reports")
    public MonthlyReportResponse abrirNovoMesContabil(@RequestBody CreateMonthlyReportRequest payload) {
        return finSvc.createMonthlyReport(payload);
    }

    @PostMapping("/transparency/incomes")
    public MonthlyReportResponse lancarNovaEntrada(@RequestBody CreateIncomeRequest payload) {
        return finSvc.launchIncome(payload);
    }

    @PutMapping("/transparency/incomes/{incomeId}")
    public MonthlyReportResponse atualizarEntrada(
            @PathVariable String incomeId,
            @RequestBody CreateIncomeRequest payload
    ) {
        return finSvc.updateIncome(incomeId, payload);
    }

    @DeleteMapping("/transparency/incomes/{incomeId}")
    public MonthlyReportResponse excluirEntrada(@PathVariable String incomeId) {
        return finSvc.deleteIncome(incomeId);
    }

    @PostMapping("/transparency/expenses")
    public MonthlyReportResponse lancarNovaDespesa(@RequestBody CreateExpenseRequest payload) {
        return finSvc.launchExpense(payload);
    }

    @PutMapping("/transparency/expenses/{expenseId}")
    public MonthlyReportResponse atualizarDespesa(
            @PathVariable String expenseId,
            @RequestBody CreateExpenseRequest payload
    ) {
        return finSvc.updateExpense(expenseId, payload);
    }

    @DeleteMapping("/transparency/expenses/{expenseId}")
    public MonthlyReportResponse excluirDespesa(@PathVariable String expenseId) {
        return finSvc.deleteExpense(expenseId);
    }

    @GetMapping("/telegram-bot")
    public TelegramBotConfigDto obterConfiguracaoBot() {
        return finSvc.getTelegramBotConfig();
    }

    @PutMapping("/telegram-bot")
    public TelegramBotConfigDto salvarConfiguracaoBot(@RequestBody TelegramBotConfigDto payload) {
        return finSvc.updateTelegramBotConfig(payload);
    }

    @PostMapping("/telegram-bot/senders")
    public TelegramBotConfigDto autorizarNovoRemetente(@RequestBody AddAuthorizedSenderRequest payload) {
        return finSvc.addAuthorizedSender(payload);
    }

    @DeleteMapping("/telegram-bot/senders/{senderId}")
    public TelegramBotConfigDto removerRemetenteAutorizado(@PathVariable String senderId) {
        return finSvc.removeAuthorizedSender(senderId);
    }

    @PostMapping("/telegram-bot/simulate-ocr")
    public MonthlyReportResponse simularRecebimentoCupomTelegram() {
        return finSvc.simulateTelegramBotOcrExpense();
    }

    @PostMapping("/telegram-bot/webhook")
    public Map<String, Object> receberWebhookTelegram(
            @RequestBody Map<String, Object> update,
            @RequestHeader(value = "X-Telegram-Bot-Api-Secret-Token", required = false) String secretToken
    ) {
        return finSvc.processTelegramWebhook(update, secretToken);
    }
}
