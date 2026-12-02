package br.org.voluntariadpet.api.config;

import br.org.voluntariadpet.api.config.tenant.TenantContext;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class StaffTokenService {

    private static final String LEGACY_PIN_SALT = "voluntariadpet-pin-v1:";
    private static final long TOKEN_TTL_SECONDS = 60L * 60L * 24L * 7L;
    private static final int MIN_SECRET_LENGTH = 32;
    private static final BCryptPasswordEncoder BCRYPT = new BCryptPasswordEncoder(10);

    private final String authSecret;

    public record TokenClaims(String staffId, int tokenVersion, String tenantId) {
    }

    @Autowired
    public StaffTokenService(@Value("${app.auth.secret}") String authSecret) {
        if (authSecret == null || authSecret.trim().length() < MIN_SECRET_LENGTH) {
            throw new IllegalStateException(
                    "Propriedade 'app.auth.secret' (APP_AUTH_SECRET) é obrigatória e deve ter pelo menos "
                            + MIN_SECRET_LENGTH + " caracteres."
            );
        }
        this.authSecret = authSecret.trim();
    }

    public static String hashPin(String rawPin) {
        if (rawPin == null || rawPin.isBlank()) {
            return "";
        }
        String trimmed = rawPin.trim();
        if (isBcryptHash(trimmed)) {
            return trimmed;
        }
        return BCRYPT.encode(trimmed);
    }

    public static boolean matchesPin(String rawPin, String storedHash) {
        if (rawPin == null || rawPin.isBlank() || storedHash == null || storedHash.isBlank()) {
            return false;
        }
        String trimmedPin = rawPin.trim();
        String trimmedHash = storedHash.trim();

        if (isBcryptHash(trimmedHash)) {
            return BCRYPT.matches(trimmedPin, trimmedHash);
        }

        if (trimmedHash.startsWith("sha256:")) {
            String legacyComputed = computeLegacySha256(trimmedPin);
            return MessageDigest.isEqual(
                    legacyComputed.getBytes(StandardCharsets.UTF_8),
                    trimmedHash.getBytes(StandardCharsets.UTF_8)
            );
        }

        return false;
    }

    private static boolean isBcryptHash(String value) {
        return value.startsWith("$2a$") || value.startsWith("$2b$") || value.startsWith("$2y$");
    }

    private static String computeLegacySha256(String rawPin) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((LEGACY_PIN_SALT + rawPin).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder("sha256:");
            for (byte b : digest) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Erro ao calcular hash SHA-256 legado do PIN", ex);
        }
    }

    public String issueToken(String staffId, int tokenVersion) {
        return issueToken(staffId, tokenVersion, TenantContext.getTenantId());
    }

    public String issueToken(String staffId, int tokenVersion, String tenantId) {
        String effectiveTenant = (tenantId == null || tenantId.isBlank())
                ? TenantContext.DEFAULT_TENANT
                : tenantId.trim().toLowerCase();
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String body = Base64.getUrlEncoder().withoutPadding().encodeToString(
                (staffId + "|" + tokenVersion + "|" + effectiveTenant + "|" + exp).getBytes(StandardCharsets.UTF_8)
        );
        return body + "." + sign(body);
    }

    public TokenClaims validateAndExtractClaims(String token) {
        if (token == null || token.isBlank() || !token.contains(".")) {
            return null;
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 2) {
            return null;
        }
        String expectedSig = sign(parts[0]);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[1].getBytes(StandardCharsets.UTF_8)
        )) {
            return null;
        }
        try {
            String decoded = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] fields = decoded.split("\\|");
            if (fields.length < 4) {
                return null;
            }
            String staffId = fields[0];
            int tokenVersion = Integer.parseInt(fields[1]);
            String tenantId = fields[2];
            long exp = Long.parseLong(fields[3]);
            if (staffId == null || staffId.isBlank()
                    || tenantId == null || tenantId.isBlank()
                    || Instant.now().getEpochSecond() > exp) {
                return null;
            }
            return new TokenClaims(staffId, tokenVersion, tenantId);
        } catch (Exception ex) {
            return null;
        }
    }

    private String sign(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(authSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] sig = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (Exception ex) {
            throw new IllegalStateException("Erro ao assinar token da equipe", ex);
        }
    }
}
