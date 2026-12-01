package br.org.voluntariadpet.api;

import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.domain.entity.ExpenseRecord;
import br.org.voluntariadpet.api.domain.entity.IncomeRecord;
import br.org.voluntariadpet.api.domain.entity.MonthlyTransparencyReport;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import br.org.voluntariadpet.api.module.finance.PixBrCodeGenerator;
import java.math.BigDecimal;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;

class VoluntariadPetDomainTest {

    @Test
    void shouldGenerateValidEmvPixPayloadWithCrc16() {
        String code = PixBrCodeGenerator.generateDefaultOngCode("COTARACAO15", BigDecimal.valueOf(135.00));
        Assertions.assertNotNull(code);
        Assertions.assertTrue(code.startsWith("000201"));
        Assertions.assertTrue(code.contains("br.gov.bcb.pix"));
        Assertions.assertTrue(code.contains("135.00"));
        Assertions.assertTrue(code.contains("6304"));
        Assertions.assertEquals(4, code.substring(code.indexOf("6304") + 4).length());
    }

    @Test
    void shouldRecalculateMonthlyTransparencyBalanceAccurately() {
        MonthlyTransparencyReport rep = MonthlyTransparencyReport.builder()
                .id("2026-11")
                .previousBalance(BigDecimal.valueOf(1000.00))
                .build();

        rep.getIncomes().add(IncomeRecord.builder()
                .report(rep)
                .amount(BigDecimal.valueOf(2500.00))
                .build());

        rep.getExpenses().add(ExpenseRecord.builder()
                .report(rep)
                .categoryKey(ExpenseCategoryKey.RACAO)
                .amount(BigDecimal.valueOf(900.00))
                .build());

        rep.recalculateSummary();

        Assertions.assertEquals(0, BigDecimal.valueOf(2500.00).compareTo(rep.getTotalIncome()));
        Assertions.assertEquals(0, BigDecimal.valueOf(900.00).compareTo(rep.getTotalExpenses()));
        Assertions.assertEquals(0, BigDecimal.valueOf(2600.00).compareTo(rep.getCurrentBalance()));
    }

    @Test
    void shouldAuthenticateActiveStaffPinWithSha256Hash() {
        String hashed = StaffTokenService.hashPin("4357");
        Assertions.assertTrue(hashed.startsWith("sha256:"));
        Assertions.assertNotEquals("4357", hashed);

        StaffMember admin = StaffMember.builder()
                .id("staff-admin")
                .name("Coordenação VoluntariadPET")
                .phone("(38) 99754-6258")
                .whatsappNumber("5538997546258")
                .pinHash(hashed)
                .isActive(true)
                .build();

        Assertions.assertTrue(admin.authenticate("4357"));
        Assertions.assertFalse(admin.authenticate("1234"));

        admin.resetPin("9876");
        Assertions.assertTrue(admin.getPinHash().startsWith("sha256:"));
        Assertions.assertTrue(admin.authenticate("9876"));
        Assertions.assertFalse(admin.authenticate("4357"));
    }

    @Test
    void shouldIssueAndValidateStatelessStaffBearerToken() {
        StaffTokenService tokenService = new StaffTokenService();
        String token = tokenService.issueToken("staff-admin", "(38) 99754-6258");

        Assertions.assertNotNull(token);
        Assertions.assertEquals("staff-admin", tokenService.validateAndExtractStaffId(token));
        Assertions.assertNull(tokenService.validateAndExtractStaffId(token + "tampered"));
        Assertions.assertNull(tokenService.validateAndExtractStaffId("invalid-token"));
    }
}
