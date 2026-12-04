package br.org.voluntariadpet.api.module.finance;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.Normalizer;
import java.util.Locale;

public final class PixBrCodeGenerator {

    public static final String ONG_CNPJ = "12345678000190";
    public static final String ONG_BENEFICIARY = "VOLUNTARIADPET ASSOCIACAO";
    public static final String ONG_CITY = "MONTES CLAROS";

    private PixBrCodeGenerator() {
    }

    public static String generateDefaultOngCode(String txid, BigDecimal amount) {
        return generatePayload(ONG_CNPJ, ONG_BENEFICIARY, ONG_CITY, txid, amount);
    }

    public static String generatePayload(
            String pixKey,
            String merchantName,
            String merchantCity,
            String txid,
            BigDecimal amount
    ) {
        String cleanKey = pixKey != null ? pixKey.trim() : ONG_CNPJ;
        if (cleanKey.getBytes(StandardCharsets.UTF_8).length > 77) {
            throw new IllegalArgumentException("A chave Pix excede o limite máximo EMV de 77 bytes.");
        }
        String cleanName = sanitizeField(merchantName != null ? merchantName : ONG_BENEFICIARY, 25);
        String cleanCity = sanitizeField(merchantCity != null ? merchantCity : ONG_CITY, 15);
        String cleanTxid = sanitizeTxid(txid);

        String merchantAccountInfo = formatTlv("00", "br.gov.bcb.pix")
                + formatTlv("01", cleanKey);

        String additionalData = formatTlv("05", cleanTxid);

        StringBuilder payload = new StringBuilder();
        payload.append(formatTlv("00", "01"));
        payload.append(formatTlv("26", merchantAccountInfo));
        payload.append(formatTlv("52", "0000"));
        payload.append(formatTlv("53", "986"));

        if (amount != null && amount.compareTo(BigDecimal.ZERO) > 0) {
            DecimalFormat df = new DecimalFormat("0.00", DecimalFormatSymbols.getInstance(Locale.US));
            String formattedAmount = df.format(amount.setScale(2, RoundingMode.HALF_UP));
            payload.append(formatTlv("54", formattedAmount));
        }

        payload.append(formatTlv("58", "BR"));
        payload.append(formatTlv("59", cleanName));
        payload.append(formatTlv("60", cleanCity));
        payload.append(formatTlv("62", additionalData));
        payload.append("6304");

        String crc = computeCrc16Hex(payload.toString());
        payload.append(crc);

        return payload.toString();
    }

    private static String formatTlv(String tag, String val) {
        String safeVal = val != null ? val : "";
        int byteLen = safeVal.getBytes(StandardCharsets.UTF_8).length;
        if (byteLen > 99) {
            throw new IllegalArgumentException(
                    "Campo Pix (tag " + tag + ") excede o limite máximo EMV de 99 bytes (" + byteLen + ")."
            );
        }
        return String.format("%s%02d%s", tag, byteLen, safeVal);
    }

    private static String sanitizeField(String raw, int maxLen) {
        String decomposed = Normalizer.normalize(raw, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        String normalized = decomposed.toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9 ]", "")
                .replaceAll("\\s+", " ")
                .trim();
        if (normalized.isEmpty()) {
            normalized = "VOLUNTARIADPET";
        }
        return normalized.length() > maxLen ? normalized.substring(0, maxLen) : normalized;
    }

    private static String sanitizeTxid(String txid) {
        if (txid == null || txid.isBlank()) {
            return "***";
        }
        String clean = txid.replaceAll("[^a-zA-Z0-9]", "");
        if (clean.isEmpty()) {
            return "***";
        }
        return clean.length() > 25 ? clean.substring(0, 25) : clean;
    }

    public static String computeCrc16Hex(String input) {
        byte[] data = input.getBytes(StandardCharsets.UTF_8);
        int accumulator = 0xFFFF;
        for (byte item : data) {
            accumulator ^= (item & 0xFF) << 8;
            for (int bit = 0; bit < 8; bit++) {
                if ((accumulator & 0x8000) != 0) {
                    accumulator = ((accumulator << 1) ^ 0x1021) & 0xFFFF;
                } else {
                    accumulator = (accumulator << 1) & 0xFFFF;
                }
            }
        }
        return String.format("%04X", accumulator);
    }
}
