package br.org.voluntariadpet.api.config;

import java.util.regex.Pattern;

public final class MediaValidationUtil {

    public static final int MAX_DATA_URL_LENGTH = 1_500_000;

    private static final Pattern ALLOWED_DATA_URL = Pattern.compile(
            "^data:image/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\\r\\n]+$",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern ALLOWED_HTTP_URL = Pattern.compile(
            "^https?://[^\\s\"'<>]+$",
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

        String lower = trimmed.toLowerCase();
        if (lower.startsWith("javascript:") || lower.contains("svg+xml")) {
            throw new IllegalArgumentException(
                    "Formato de " + label + " não permitido por segurança. Envie uma imagem JPEG, PNG ou WebP."
            );
        }

        if (ALLOWED_HTTP_URL.matcher(trimmed).matches()) {
            return;
        }

        if (ALLOWED_DATA_URL.matcher(trimmed).matches()) {
            return;
        }

        throw new IllegalArgumentException(
                "Formato inválido para " + label + ". Utilize uma imagem JPEG, PNG ou WebP (ou URL http/https)."
        );
    }

    public static void validateHexColor(String hexColor) {
        if (hexColor == null || !HEX_COLOR_PATTERN.matcher(hexColor.trim()).matches()) {
            throw new IllegalArgumentException(
                    "Cor primária inválida. Utilize formato hexadecimal #RRGGBB (ex.: #047857)."
            );
        }
    }
}
