package br.org.voluntariadpet.api;

import br.org.voluntariadpet.api.config.ClientIpResolver;
import br.org.voluntariadpet.api.config.LoginRateLimiter;
import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.StaffAuthFilter;
import br.org.voluntariadpet.api.config.StaffTokenService;
import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.config.tenant.TenantDataSourceConfig;
import br.org.voluntariadpet.api.config.tenant.TenantProperties;
import br.org.voluntariadpet.api.domain.entity.ExpenseRecord;
import br.org.voluntariadpet.api.domain.entity.IncomeRecord;
import br.org.voluntariadpet.api.domain.entity.MonthlyTransparencyReport;
import br.org.voluntariadpet.api.domain.entity.StaffMember;
import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import br.org.voluntariadpet.api.domain.enums.StaffRole;
import br.org.voluntariadpet.api.module.fair.FairAdoptionService;
import br.org.voluntariadpet.api.module.finance.FinanceTransparencyService;
import br.org.voluntariadpet.api.module.finance.PixBrCodeGenerator;
import br.org.voluntariadpet.api.module.postadoption.PostAdoptionService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Map;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class VoluntariadPetDomainTest {

    private static final String TEST_SECRET = "voluntariadpet-unit-test-hmac-secret-key-min-32-bytes";

    @Test
    void shouldGenerateValidEmvPixPayloadWithCrc16AndNormalizedAccents() {
        String code = PixBrCodeGenerator.generatePayload(
                FinanceTransparencyService.normalizePixKey("+55 (38) 99754-6258"),
                "Associação São José Pet",
                "São Paulo",
                "COTARACAO15",
                BigDecimal.valueOf(135.00)
        );
        Assertions.assertNotNull(code);
        Assertions.assertTrue(code.startsWith("000201"));
        Assertions.assertTrue(code.contains("br.gov.bcb.pix"));
        Assertions.assertTrue(code.contains("+5538997546258"));
        Assertions.assertTrue(code.contains("ASSOCIACAO SAO JOSE PET"));
        Assertions.assertTrue(code.contains("SAO PAULO"));
        Assertions.assertTrue(code.contains("135.00"));
        Assertions.assertTrue(code.contains("6304"));
        Assertions.assertEquals(4, code.substring(code.indexOf("6304") + 4).length());

        // Chave Pix acima do teto EMV de 77 bytes deve ser rejeitada em vez de gerar TLV de 3 dígitos inválido
        String oversizedPixKey = "a".repeat(80) + "@ong.org";
        Assertions.assertThrows(IllegalArgumentException.class, () -> PixBrCodeGenerator.generatePayload(
                oversizedPixKey, "ONG", "Cidade", "TX1", BigDecimal.TEN
        ));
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
    void shouldAuthenticateActiveStaffPinWithBcryptAndIncrementTokenVersionOnReset() {
        String hashed = StaffTokenService.hashPin("4357");
        Assertions.assertTrue(hashed.startsWith("$2a$") || hashed.startsWith("$2b$") || hashed.startsWith("$2y$"));
        Assertions.assertNotEquals("4357", hashed);

        StaffMember admin = StaffMember.builder()
                .id("staff-admin")
                .name("Coordenação VoluntariadPET")
                .phone("(38) 99754-6258")
                .whatsappNumber("5538997546258")
                .pinHash(hashed)
                .systemRole(StaffRole.ADMIN)
                .tokenVersion(1)
                .isActive(true)
                .build();

        Assertions.assertTrue(admin.authenticate("4357"));
        Assertions.assertFalse(admin.authenticate("1234"));
        Assertions.assertEquals(1, admin.getTokenVersion());

        admin.resetPin("9876");
        Assertions.assertTrue(admin.getPinHash().startsWith("$2a$") || admin.getPinHash().startsWith("$2b$"));
        Assertions.assertEquals(2, admin.getTokenVersion());
        Assertions.assertTrue(admin.authenticate("9876"));
        Assertions.assertFalse(admin.authenticate("4357"));
    }

    @Test
    void shouldIssueAndValidateStatelessStaffBearerTokenWithVersionAndTenantClaims() {
        Assertions.assertThrows(IllegalStateException.class, () -> new StaffTokenService("short-secret"));

        StaffTokenService tokenService = new StaffTokenService(TEST_SECRET);
        String token = tokenService.issueToken("staff-admin", 2, "ong2");

        Assertions.assertNotNull(token);
        StaffTokenService.TokenClaims claims = tokenService.validateAndExtractClaims(token);
        Assertions.assertNotNull(claims);
        Assertions.assertEquals("staff-admin", claims.staffId());
        Assertions.assertEquals(2, claims.tokenVersion());
        Assertions.assertEquals("ong2", claims.tenantId());

        Assertions.assertNull(tokenService.validateAndExtractClaims(token + "tampered"));
        Assertions.assertNull(tokenService.validateAndExtractClaims("invalid-token"));
    }

    @Test
    void shouldReplaceDatabaseNameInJdbcUrlPreservingHostPortAndQueryParams() {
        String aivenUrl = "jdbc:mysql://mysql-host.aivencloud.com:25060/defaultdb?sslMode=REQUIRED&serverTimezone=America/Sao_Paulo";
        Assertions.assertEquals(
                "jdbc:mysql://mysql-host.aivencloud.com:25060/db_ong2?sslMode=REQUIRED&serverTimezone=America/Sao_Paulo",
                TenantDataSourceConfig.replaceDatabaseInJdbcUrl(aivenUrl, "db_ong2")
        );

        String localNoQuery = "jdbc:mysql://localhost:3306/voluntariadpet_db";
        Assertions.assertEquals(
                "jdbc:mysql://localhost:3306/voluntariadpet_ong2",
                TenantDataSourceConfig.replaceDatabaseInJdbcUrl(localNoQuery, "voluntariadpet_ong2")
        );
    }

    @Test
    void shouldResolveTenantByHeaderOriginHostAndFallback() {
        String tenantsJson = "["
                + "{\"id\":\"ong1\",\"database\":\"db_ong1\",\"hosts\":[\"ong1.pages.dev\",\"localhost\"]},"
                + "{\"id\":\"ong2\",\"database\":\"db_ong2\",\"hosts\":[\"ong2.pages.dev\",\"ong2.localhost\"]}"
                + "]";
        TenantProperties props = new TenantProperties(
                tenantsJson,
                "ong1",
                "jdbc:mysql://localhost:3306/db_ong1",
                new ObjectMapper()
        );
        props.init();

        Assertions.assertEquals("ong2", props.resolveTenantId("localhost:8080", "https://ong1.pages.dev", "ong2"));
        Assertions.assertEquals("ong2", props.resolveTenantId("api.example.com", "https://ong2.pages.dev", null));
        Assertions.assertEquals("ong2", props.resolveTenantId("ong2.localhost:8080", null, null));
        Assertions.assertEquals("ong1", props.resolveTenantId("desconhecido.org", "https://outro.com", "inexistente"));
    }

    @Test
    void shouldBlockAfterFiveFailedLoginAttemptsAndResetOnSuccess() {
        LoginRateLimiter limiter = new LoginRateLimiter();
        String key = "127.0.0.1|5538997546258";

        for (int i = 0; i < LoginRateLimiter.MAX_ATTEMPTS; i++) {
            limiter.checkAllowed(key);
            limiter.recordFailure(key);
        }

        ResponseStatusException ex = Assertions.assertThrows(
                ResponseStatusException.class,
                () -> limiter.checkAllowed(key)
        );
        Assertions.assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatusCode());

        limiter.recordSuccess(key);
        Assertions.assertDoesNotThrow(() -> limiter.checkAllowed(key));
    }

    @Test
    void shouldValidateMediaDataUrlsAndHexColors() {
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl(null, "foto"));
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl("https://cdn.ong.org/pet.jpg", "foto"));
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl("data:image/jpeg;base64,/9j/4AAQSkZJRg==", "foto"));
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl("data:image/webp;base64,UklGRh4AAABXRUJQ", "foto"));

        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl("data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", "logo"));
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl("javascript:alert(1)", "logo"));

        String oversized = "data:image/png;base64," + "A".repeat(MediaValidationUtil.MAX_DATA_URL_LENGTH + 10);
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl(oversized, "foto"));

        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateHexColor("#047857"));
        Assertions.assertThrows(IllegalArgumentException.class, () -> MediaValidationUtil.validateHexColor("#047857;background:red"));
    }

    @Test
    void shouldFormatWhatsappNumberWithDdd55WithoutDroppingCountryCode() {
        Assertions.assertEquals("", PostAdoptionService.formatWhatsappNumberWith55(""));
        Assertions.assertEquals("5555991234567", PostAdoptionService.formatWhatsappNumberWith55("(55) 99123-4567"));
        Assertions.assertEquals("5538997546258", PostAdoptionService.formatWhatsappNumberWith55("(38) 99754-6258"));
        Assertions.assertEquals("5538997546258", PostAdoptionService.formatWhatsappNumberWith55("+55 (38) 99754-6258"));
    }

    @Test
    void shouldRejectUriBypassTricksAndDecodePercentEncodedApiSegments() {
        Assertions.assertNull(StaffAuthFilter.normalizeAndValidatePath("/api;x=1/fair/adoptions", ""));
        Assertions.assertNull(StaffAuthFilter.normalizeAndValidatePath("/api/staff/branding;x=1", ""));
        Assertions.assertNull(StaffAuthFilter.normalizeAndValidatePath("/api/staff/%2e%2e/branding", ""));
        Assertions.assertNull(StaffAuthFilter.normalizeAndValidatePath("/api//staff/members", ""));
        Assertions.assertNull(StaffAuthFilter.normalizeAndValidatePath("/api/staff%3bx=1/members", ""));

        Assertions.assertEquals("/api/staff/members",
                StaffAuthFilter.normalizeAndValidatePath("/%61pi/staff/members", ""));
        Assertions.assertEquals("/api/staff/branding",
                StaffAuthFilter.normalizeAndValidatePath("/api/staff/branding/", ""));
        Assertions.assertEquals("/api/fair/pens/by-number/Baia 01",
                StaffAuthFilter.normalizeAndValidatePath("/api/fair/pens/by-number/Baia%2001", ""));
    }

    @Test
    void shouldEnforceAdminOnlyRbacOnFinanceDestructiveAndAdminRoutes() {
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("PUT", "/api/staff/branding"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/staff/reset-demo"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("GET", "/api/finance/telegram-bot"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/finance/telegram-bot/webhook"));

        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/finance/quotas"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("PUT", "/api/finance/quotas/q1"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/finance/quotas/q1"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/finance/quotas/q1/sponsor"));

        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/finance/transparency/reports"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/finance/transparency/expenses"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/finance/transparency/incomes/inc1"));

        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/animals/pet-1"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("POST", "/api/animals"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/fair/pens/pen-1"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/fair/pens/pen-1/animals/pa-1"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("PUT", "/api/foster-homes/lt-1"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/foster-homes/lt-1"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/foster-homes/lt-1/allocations/a-1"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/post-adoption/check-ins/c-1"));
        Assertions.assertTrue(StaffAuthFilter.isAdminOnlyRoute("DELETE", "/api/post-adoption/sos-alerts/s-1"));
        Assertions.assertFalse(StaffAuthFilter.isAdminOnlyRoute("PATCH", "/api/post-adoption/sos-alerts/s-1/resolve"));
    }

    @Test
    void shouldExtractRightmostForwardedIpAndBoundRateLimiterMemory() {
        Assertions.assertEquals("203.0.113.9",
                ClientIpResolver.extractRightmostForwardedIp("1.2.3.4, 198.51.100.7, 203.0.113.9"));
        Assertions.assertEquals("198.51.100.7",
                ClientIpResolver.extractRightmostForwardedIp("198.51.100.7"));
        Assertions.assertNull(ClientIpResolver.extractRightmostForwardedIp("  "));

        LoginRateLimiter limiter = new LoginRateLimiter();
        for (int i = 0; i < 3; i++) {
            limiter.checkAndConsumePublicAction("pub|test|ip", 3, 900, "Limite atingido.");
        }
        ResponseStatusException ex = Assertions.assertThrows(
                ResponseStatusException.class,
                () -> limiter.checkAndConsumePublicAction("pub|test|ip", 3, 900, "Limite atingido.")
        );
        Assertions.assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatusCode());

        // Valida proteção contra OOM/memory leak (teto rígido MAX_ENTRIES)
        for (int i = 0; i < LoginRateLimiter.MAX_ENTRIES + 500; i++) {
            limiter.recordFailure("spam-key-" + i);
        }
        Assertions.assertTrue(limiter.trackedEntryCount() <= LoginRateLimiter.MAX_ENTRIES);
    }

    @Test
    void shouldMaskCpfForNonAdminVolunteersUnderLgpd() {
        Assertions.assertEquals("***.***.***-09", FairAdoptionService.maskCpfForLgpd("123.456.789-09"));
        Assertions.assertEquals("***.***.***-**", FairAdoptionService.maskCpfForLgpd(null));
    }

    @Test
    void shouldInitializeSingleTenantWhenTenantsJsonIsBlankAndParseBrazilianTelegramAmounts() {
        TenantProperties singleProps = new TenantProperties(
                "",
                "eusalvo",
                "jdbc:mysql://localhost:3306/defaultdb",
                new ObjectMapper()
        );
        singleProps.init();
        Assertions.assertEquals(1, singleProps.getTenants().size());
        Assertions.assertEquals("eusalvo", singleProps.getDefaultTenantId());

        Assertions.assertEquals(0, BigDecimal.valueOf(1250.00).compareTo(
                FinanceTransparencyService.parseTelegramAmount("Cupom ração R$ 1.250,00 pago hoje")));
        Assertions.assertEquals(0, BigDecimal.valueOf(420.50).compareTo(
                FinanceTransparencyService.parseTelegramAmount("Vacinas 420,50")));
        Assertions.assertEquals(0, BigDecimal.valueOf(840.00).compareTo(
                FinanceTransparencyService.parseTelegramAmount("Total 840.00")));
        Assertions.assertNull(FinanceTransparencyService.parseTelegramAmount("Oi pessoal, bom dia!"));
    }

    @Test
    void shouldRejectSpoofedMagicBytesAndUntrustedHttpAndFormatPastAdoptionDate() {
        String validPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl(validPng, "logo"));
        Assertions.assertDoesNotThrow(() -> MediaValidationUtil.validateImageOrDataUrl("http://localhost:8080/media/pet.jpg", "foto"));

        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl("data:image/png;base64,SGVsbG8gd29ybGQ=", "logo"));
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl("data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUg==", "foto"));
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> MediaValidationUtil.validateImageOrDataUrl("http://evil.example.com/pixel.jpg", "foto"));

        LocalDateTime todayAtTen = LocalDateTime.of(LocalDate.now(), LocalTime.of(10, 30));
        Assertions.assertEquals("Hoje às 10:30", FairAdoptionService.formatAdoptedAtLabel(todayAtTen));

        LocalDateTime pastDate = LocalDateTime.of(2025, 1, 15, 14, 45);
        Assertions.assertEquals("15/01/2025 às 14:45", FairAdoptionService.formatAdoptedAtLabel(pastDate));
    }

    @Test
    void shouldValidateCloudinaryCredentialsSignatureAndTenantIsolation() {
        ObjectMapper mapper = new ObjectMapper();

        // Sem credenciais, Cloudinary não deve ativar
        MediaStorageService missingCreds = new MediaStorageService(
                true, "", "", "", "", "voluntariadpet", mapper
        );
        Assertions.assertFalse(missingCreds.isCloudinaryActive());

        // Aceita CLOUDINARY_URL no formato padrão cloudinary://<api_key>:<api_secret>@<cloud_name>
        MediaStorageService fromUrl = new MediaStorageService(
                true,
                "cloudinary://1234567890:secret-xyz@minha_ong_cloud",
                "",
                "",
                "",
                "voluntariadpet",
                mapper
        );
        Assertions.assertTrue(fromUrl.isCloudinaryActive());

        // Assinatura SHA-1 oficial do Cloudinary (parâmetros ordenados alfabeticamente + apiSecret)
        // Vetor oficial da documentação Cloudinary:
        // "eager=w_400,h_300,c_pad|w_260,h_200,c_crop&public_id=sample_image&timestamp=1315060510abcd"
        String officialSignature = MediaStorageService.signCloudinaryParams(
                Map.of(
                        "timestamp", "1315060510",
                        "public_id", "sample_image",
                        "eager", "w_400,h_300,c_pad|w_260,h_200,c_crop"
                ),
                "abcd"
        );
        Assertions.assertEquals("bfd09f95f331f558cbd1320e67aa8d488770583e", officialSignature);

        // Extração de public_id gerenciado exige prefixo exato <rootFolder>/<tenant>/
        Assertions.assertEquals(
                "voluntariadpet/eusalvo/animals/foto-1",
                MediaStorageService.extractManagedPublicIdForTenant(
                        "https://res.cloudinary.com/minha_ong_cloud/image/upload/v1733330000/voluntariadpet/eusalvo/animals/foto-1.jpg",
                        "minha_ong_cloud",
                        "voluntariadpet",
                        "eusalvo"
                )
        );
        Assertions.assertEquals(
                "voluntariadpet/eusalvo/branding/logo-2",
                MediaStorageService.extractManagedPublicIdForTenant(
                        "https://res.cloudinary.com/minha_ong_cloud/image/upload/voluntariadpet/eusalvo/branding/logo-2.png",
                        "minha_ong_cloud",
                        "voluntariadpet",
                        "eusalvo"
                )
        );
        Assertions.assertNull(
                MediaStorageService.extractManagedPublicIdForTenant(
                        "https://res.cloudinary.com/minha_ong_cloud/image/upload/v1733330000/voluntariadpet/sosfelinos/animals/foto-1.jpg",
                        "minha_ong_cloud",
                        "voluntariadpet",
                        "eusalvo"
                )
        );
        Assertions.assertNull(
                MediaStorageService.extractManagedPublicIdForTenant(
                        "https://res.cloudinary.com/minha_ong_cloud/image/upload/voluntariadpet/eusalvo/../sosfelinos/foto-1.jpg",
                        "minha_ong_cloud",
                        "voluntariadpet",
                        "eusalvo"
                )
        );
        Assertions.assertNull(
                MediaStorageService.extractManagedPublicIdForTenant(
                        "https://outro-dominio.com/voluntariadpet/eusalvo/animals/foto-1.jpg",
                        "minha_ong_cloud",
                        "voluntariadpet",
                        "eusalvo"
                )
        );
    }
}
