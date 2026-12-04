package br.org.voluntariadpet.api.config;

import java.util.Base64;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class MediaValidationUtil {

    public static final int MAX_DATA_URL_LENGTH = 1_500_000;

    private static final Pattern ALLOWED_DATA_URL = Pattern.compile(
            "^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\\r\\n]+)$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ALLOWED_HTTPS_URL = Pattern.compile(
            "^https://[^\\s\"'<>]+$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ALLOWED_LOCAL_HTTP_URL = Pattern.compile(
            "^http://(localhost|127\\.0\\.0\\.1)(:\\d+)?/[^\\s\"'<>]*$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#[0-9a-fA-F]{6}$");

    private MediaValidationUtil() {
    }

    public static void validateImageOrNull(String value) {
        validateImageOrDataUrl(value, "imagem");
    }

    public static void validateImageOrDataUrl(String value, String fieldLabel) {
        if (value == null || value.isBlank()) {
            return;
        }
        String trimmed = value.trim();
        String label = (fieldLabel == null || fieldLabel.isBlank()) ? "imagem" : fieldLabel;

        if (trimmed.length() > MAX_DATA_URL_LENGTH) {
            throw new IllegalArgumentException(
                    "O arquivo de " + label + " excede o tamanho máximo permitido (aprox. 1,1 MB)."
            );
        }

        String lower = trimmed.toLowerCase(Locale.ROOT);
        if (lower.startsWith("javascript:") || lower.contains("svg+xml")) {
            throw new IllegalArgumentException(
                    "Formato de " + label + " não permitido por segurança. Envie uma imagem JPEG, PNG ou WebP."
            );
        }

        if (ALLOWED_HTTPS_URL.matcher(trimmed).matches() || ALLOWED_LOCAL_HTTP_URL.matcher(trimmed).matches()) {
            return;
        }

        Matcher dataMatcher = ALLOWED_DATA_URL.matcher(trimmed);
        if (dataMatcher.matches()) {
            String subtype = dataMatcher.group(1).toLowerCase(Locale.ROOT);
            String base64Payload = dataMatcher.group(2).replaceAll("\\s+", "");
            validateDecodedMagicBytes(subtype, base64Payload, label);
            return;
        }

        throw new IllegalArgumentException(
                "Formato inválido para " + label + ". Utilize uma imagem JPEG, PNG ou WebP (ou URL HTTPS)."
        );
    }

    private static void validateDecodedMagicBytes(String subtype, String base64Payload, String label) {
        byte[] bytes;
        try {
            // Decodifica apenas o prefixo suficiente para verificar assinatura binária (magic bytes)
            int prefixChars = Math.min(base64Payload.length(), 32);
            int aligned = (prefixChars / 4) * 4;
            if (aligned < 4) {
                throw new IllegalArgumentException("Conteúdo Base64 inválido para " + label + ".");
            }
            bytes = Base64.getDecoder().decode(base64Payload.substring(0, aligned));
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("Conteúdo Base64 corrompido ou inválido para " + label + ".");
        }

        boolean valid = switch (subtype) {
            case "jpeg", "jpg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;
            case "png" -> bytes.length >= 8
                    && (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 0x50
                    && bytes[2] == 0x4E
                    && bytes[3] == 0x47
                    && bytes[4] == 0x0D
                    && bytes[5] == 0x0A
                    && bytes[6] == 0x1A
                    && bytes[7] == 0x0A;
            case "webp" -> bytes.length >= 12
                    && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
            default -> false;
        };

        if (!valid) {
            throw new IllegalArgumentException(
                    "O conteúdo enviado para " + label + " não corresponde a uma imagem " + subtype.toUpperCase(Locale.ROOT) + " válida."
            );
        }
    }

    public static void validateHexColor(String hexColor) {
        if (hexColor == null || !HEX_COLOR_PATTERN.matcher(hexColor.trim()).matches()) {
            throw new IllegalArgumentException(
                    "Cor primária inválida. Utilize formato hexadecimal #RRGGBB (ex.: #047857)."
            );
        }
    }
}
