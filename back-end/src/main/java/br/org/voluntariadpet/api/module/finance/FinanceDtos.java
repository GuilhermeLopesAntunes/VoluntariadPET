package br.org.voluntariadpet.api.module.finance;

import java.math.BigDecimal;
import java.util.List;

public final class FinanceDtos {

    private FinanceDtos() {
    }

    public record PixInfoResponse(
            String cnpj,
            String beneficiary,
            String city,
            String pixBrCode
    ) {
    }

    public record SponsorDto(
            String id,
            String name,
            int quantity,
            String frequency,
            String phone,
            String date
    ) {
    }

    public record CreateQuotaRequest(
            String categoryKey,
            String categoryLabel,
            String title,
            String impactSummary,
            String description,
            BigDecimal quotaValue,
            int totalQuotas
    ) {
    }

    public record ConfirmSponsorshipRequest(
            String name,
            String phone,
            int quantity,
            String frequency
    ) {
    }

    public record SponsorshipQuotaResponse(
            String id,
            String categoryKey,
            String categoryLabel,
            String title,
            String impactSummary,
            String description,
            BigDecimal quotaValue,
            int totalQuotas,
            int sponsoredQuotas,
            int progressPercent,
            int remainingQuotas,
            String txidPrefix,
            String pixBrCode,
            List<SponsorDto> sponsors
    ) {
    }

    public record ReportSummaryDto(
            BigDecimal previousBalance,
            BigDecimal totalIncome,
            BigDecimal totalExpenses,
            BigDecimal currentBalance,
            int donorsCount,
            int animalsHelpedCount,
            BigDecimal bankFeesTotal
    ) {
    }

    public record AllocationBreakdownDto(
            String id,
            String label,
            BigDecimal amount,
            int percentage
    ) {
    }

    public record ExpenseDto(
            String id,
            String date,
            String category,
            String categoryKey,
            String title,
            String supplier,
            String supplierCnpj,
            String invoiceCode,
            String destination,
            BigDecimal amount,
            String verifiedBy,
            String receiptPhoto,
            List<String> receiptItems,
            String sourceChannel
    ) {
    }

    public record CreateExpenseRequest(
            String monthId,
            String date,
            String categoryKey,
            String title,
            String supplier,
            String supplierCnpj,
            String invoiceCode,
            String destination,
            BigDecimal amount,
            String verifiedBy,
            String receiptPhoto,
            List<String> receiptItems,
            String sourceChannel
    ) {
    }

    public record IncomeDto(
            String id,
            String date,
            String source,
            String note,
            BigDecimal amount
    ) {
    }

    public record CreateIncomeRequest(
            String monthId,
            String date,
            String source,
            String note,
            BigDecimal amount
    ) {
    }

    public record CreateMonthlyReportRequest(
            String id,
            String shortLabel,
            String monthLabel,
            BigDecimal previousBalance
    ) {
    }

    public record MonthlyReportResponse(
            String id,
            String shortLabel,
            String monthLabel,
            String updatedAt,
            String auditStatus,
            ReportSummaryDto summary,
            List<AllocationBreakdownDto> allocationBreakdown,
            List<ExpenseDto> expenses,
            List<IncomeDto> recentIncomes
    ) {
    }

    public record AuthorizedSenderDto(
            String id,
            String name,
            String telegramUser,
            String chatId,
            String role
    ) {
    }

    public record AddAuthorizedSenderRequest(
            String name,
            String telegramUser
    ) {
    }

    public record TelegramBotConfigDto(
            String id,
            String botUsername,
            String botToken,
            String groupChatId,
            String webhookUrl,
            boolean autoOcrEnabled,
            boolean autoPublishTransparency,
            boolean requireSefazKeyValidation,
            String defaultCategoryKey,
            String pairingCommandCode,
            List<AuthorizedSenderDto> authorizedUsers
    ) {
    }
}
