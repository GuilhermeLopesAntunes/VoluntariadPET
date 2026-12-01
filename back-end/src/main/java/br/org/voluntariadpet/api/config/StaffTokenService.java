package br.org.voluntariadpet.api.config;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class StaffTokenService {

    private static final String PIN_SALT = "voluntariadpet-pin-v1:";
    private static final long TOKEN_TTL_SECONDS = 60L * 60L * 24L * 7L;

    @Value("${app.auth.secret:voluntariadpet-jwt-hmac-secret-2026-prod}")
    private String authSecret = "voluntariadpet-jwt-hmac-secret-2026-prod";

    public static String hashPin(String rawPin) {
        if (rawPin == null || rawPin.isBlank()) {
            return "";
        }
        String trimmed = rawPin.trim();
        if (trimmed.startsWith("sha256:")) {
            return trimmed;
        }
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((PIN_SALT + trimmed).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder("sha256:");
            for (byte b : digest) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Erro ao calcular hash SHA-256 do PIN", ex);
        }
    }

    public static boolean matchesPin(String rawPin, String storedHash) {
        if (rawPin == null || storedHash == null || storedHash.isBlank()) {
            return false;
        }
        if (storedHash.startsWith("sha256:")) {
            return MessageDigest.isEqual(
                    hashPin(rawPin).getBytes(StandardCharsets.UTF_8),
                    storedHash.getBytes(StandardCharsets.UTF_8)
            );
        }
        return storedHash.equals(rawPin.trim());
    }

    public String issueToken(String staffId, String phone) {
        long exp = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String body = Base64.getUrlEncoder().withoutPadding().encodeToString(
                (staffId + "|" + (phone == null ? "" : phone) + "|" + exp).getBytes(StandardCharsets.UTF_8)
        );
        return body + "." + sign(body);
    }

    public String validateAndExtractStaffId(String token) {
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
            if (fields.length < 3) {
                return null;
            }
            long exp = Long.parseLong(fields[2]);
            if (Instant.now().getEpochSecond() > exp) {
                return null;
            }
            return fields[0];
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
