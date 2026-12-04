package br.org.voluntariadpet.api.config.storage;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.tenant.TenantContext;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MediaStorageService {

    private static final Logger log = LoggerFactory.getLogger(MediaStorageService.class);
    private static final Pattern DATA_URL_PATTERN = Pattern.compile(
            "^data:(image/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\\r\\n]+)$",
            Pattern.CASE_INSENSITIVE
    );
    private static final Pattern CLOUD_NAME_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{2,128}$");
    private static final Pattern VERSION_PREFIX_PATTERN = Pattern.compile("^v\\d+/");
    private static final Pattern IMAGE_EXTENSION_PATTERN = Pattern.compile("\\.(jpe?g|png|webp)$", Pattern.CASE_INSENSITIVE);
    private static final String CLOUDINARY_API_BASE = "https://api.cloudinary.com/v1_1";

    private final boolean cloudinaryActive;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String rootFolder;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Autowired
    public MediaStorageService(
            @Value("${app.storage.cloudinary.enabled:false}") boolean enabled,
            @Value("${app.storage.cloudinary.url:}") String cloudinaryUrl,
            @Value("${app.storage.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.storage.cloudinary.api-key:}") String apiKey,
            @Value("${app.storage.cloudinary.api-secret:}") String apiSecret,
            @Value("${app.storage.cloudinary.root-folder:voluntariadpet}") String rootFolder,
            ObjectMapper objectMapper
    ) {
        CloudinaryCredentials parsedFromUrl = parseCloudinaryUrl(cloudinaryUrl);

        String resolvedCloudName = firstNonBlank(cloudName, parsedFromUrl != null ? parsedFromUrl.cloudName() : "");
        String resolvedApiKey = firstNonBlank(apiKey, parsedFromUrl != null ? parsedFromUrl.apiKey() : "");
        String resolvedApiSecret = firstNonBlank(apiSecret, parsedFromUrl != null ? parsedFromUrl.apiSecret() : "");
        String resolvedRootFolder = sanitizePathSegment(rootFolder, "voluntariadpet");

        boolean validCredentials = enabled
                && !resolvedCloudName.isBlank()
                && CLOUD_NAME_PATTERN.matcher(resolvedCloudName).matches()
                && !resolvedApiKey.isBlank()
                && !resolvedApiSecret.isBlank();

        this.objectMapper = objectMapper != null ? objectMapper : new ObjectMapper();
        this.rootFolder = resolvedRootFolder;

        if (validCredentials) {
            this.cloudinaryActive = true;
            this.cloudName = resolvedCloudName;
            this.apiKey = resolvedApiKey;
            this.apiSecret = resolvedApiSecret;
            this.httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(10))
                    .build();
            log.info("Cloudinary ativo para upload de imagens (cloudName='{}', rootFolder='{}').",
                    this.cloudName, this.rootFolder);
        } else {
            this.cloudinaryActive = false;
            this.cloudName = "";
            this.apiKey = "";
            this.apiSecret = "";
            this.httpClient = null;
            if (enabled) {
                log.warn("app.storage.cloudinary.enabled=true, mas faltam credenciais válidas "
                        + "(APP_STORAGE_CLOUDINARY_CLOUD_NAME, APP_STORAGE_CLOUDINARY_API_KEY e APP_STORAGE_CLOUDINARY_API_SECRET "
                        + "ou CLOUDINARY_URL). Usando fallback Base64 no banco.");
            } else {
                log.info("Cloudinary desabilitado — usando armazenamento local/Base64 (fallback dev).");
            }
        }
    }

    public boolean isCloudinaryActive() {
        return cloudinaryActive && httpClient != null;
    }

    public String storeImageIfDataUrl(String imageValue, String folder) {
        MediaValidationUtil.validateImageOrNull(imageValue);

        if (imageValue == null || imageValue.isBlank()) {
            return null;
        }

        String trimmed = imageValue.trim();
        if (!trimmed.toLowerCase(Locale.ROOT).startsWith("data:image/")) {
            return trimmed;
        }

        if (!isCloudinaryActive()) {
            return trimmed;
        }

        Matcher matcher = DATA_URL_PATTERN.matcher(trimmed);
        if (!matcher.matches()) {
            throw new IllegalArgumentException("Formato de imagem Base64 inválido. Utilize JPEG, PNG ou WebP.");
        }

        String rawMime = matcher.group(1).toLowerCase(Locale.ROOT);
        String subtype = matcher.group(2).toLowerCase(Locale.ROOT);
        String base64Body = matcher.group(3);

        String mime = "image/jpg".equals(rawMime) ? "image/jpeg" : rawMime;
        String ext = switch (subtype) {
            case "jpeg", "jpg" -> "jpg";
            case "png" -> "png";
            case "webp" -> "webp";
            default -> "bin";
        };

        byte[] bytes = Base64.getMimeDecoder().decode(base64Body);
        String safeTenant = sanitizePathSegment(TenantContext.getTenantId(), "default");
        String safeFolder = sanitizePathSegment(folder, "misc");
        String publicId = rootFolder + "/" + safeTenant + "/" + safeFolder + "/" + UUID.randomUUID();
        String timestamp = String.valueOf(Instant.now().getEpochSecond());

        Map<String, String> signedParams = new LinkedHashMap<>();
        signedParams.put("public_id", publicId);
        signedParams.put("timestamp", timestamp);
        String signature = signCloudinaryParams(signedParams, apiSecret);

        String boundary = "----VoluntariadPetCloudinary" + UUID.randomUUID().toString().replace("-", "");
        byte[] multipartBody = buildMultipartUploadBody(
                boundary,
                Map.of(
                        "api_key", apiKey,
                        "public_id", publicId,
                        "timestamp", timestamp,
                        "signature", signature
                ),
                "upload." + ext,
                mime,
                bytes
        );

        URI uploadUri = URI.create(CLOUDINARY_API_BASE + "/" + cloudName + "/image/upload");
        HttpRequest request = HttpRequest.newBuilder(uploadUri)
                .timeout(Duration.ofSeconds(25))
                .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                .POST(HttpRequest.BodyPublishers.ofByteArray(multipartBody))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Falha ao enviar imagem para o Cloudinary (status={}, publicId='{}', erro='{}').",
                        response.statusCode(), publicId, extractCloudinaryErrorMessage(response.body()));
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Não foi possível salvar a imagem no Cloudinary. Verifique as credenciais e tente novamente."
                );
            }

            JsonNode root = objectMapper.readTree(response.body());
            String secureUrl = root.path("secure_url").asText("");
            if (secureUrl.isBlank()) {
                log.error("Cloudinary retornou resposta 2xx sem secure_url (publicId='{}').", publicId);
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Resposta inesperada do Cloudinary ao salvar a imagem."
                );
            }
            return secureUrl;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.error("Upload para o Cloudinary interrompido (publicId='{}'): {}", publicId, ex.getMessage());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Envio da imagem para o Cloudinary foi interrompido. Tente novamente."
            );
        } catch (Exception ex) {
            log.error("Erro ao enviar imagem para o Cloudinary (publicId='{}'): {}", publicId, ex.getMessage(), ex);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível salvar a imagem no Cloudinary. Tente novamente."
            );
        }
    }

    /**
     * Remove do Cloudinary uma imagem substituída (somente se pertencer ao tenant ativo e após commit).
     */
    public void deleteImageIfReplaced(String previousUrl, String currentUrl) {
        if (previousUrl == null
                || previousUrl.isBlank()
                || Objects.equals(previousUrl.trim(), currentUrl != null ? currentUrl.trim() : null)) {
            return;
        }
        deleteImageIfManaged(previousUrl);
    }

    /**
     * Remove do Cloudinary uma imagem gerenciada pela aplicação (best-effort, isolada por tenant e executada após commit).
     */
    public void deleteImageIfManaged(String imageUrl) {
        if (!isCloudinaryActive() || imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        String publicId = extractManagedPublicIdForTenant(imageUrl, this.cloudName, this.rootFolder, TenantContext.getTenantId());
        if (publicId == null) {
            return;
        }

        Runnable deleteTask = () -> destroyCloudinaryAsset(publicId);

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteTask.run();
                }
            });
        } else {
            deleteTask.run();
        }
    }

    private void destroyCloudinaryAsset(String publicId) {
        try {
            String timestamp = String.valueOf(Instant.now().getEpochSecond());
            Map<String, String> signedParams = new LinkedHashMap<>();
            signedParams.put("invalidate", "true");
            signedParams.put("public_id", publicId);
            signedParams.put("timestamp", timestamp);
            String signature = signCloudinaryParams(signedParams, apiSecret);

            String formBody = "api_key=" + urlEncode(apiKey)
                    + "&invalidate=true"
                    + "&public_id=" + urlEncode(publicId)
                    + "&signature=" + urlEncode(signature)
                    + "&timestamp=" + urlEncode(timestamp);

            URI destroyUri = URI.create(CLOUDINARY_API_BASE + "/" + cloudName + "/image/destroy");
            HttpRequest request = HttpRequest.newBuilder(destroyUri)
                    .timeout(Duration.ofSeconds(15))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(formBody, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Imagem antiga removida do Cloudinary (publicId='{}').", publicId);
            } else {
                log.warn("Não foi possível remover imagem antiga do Cloudinary (status={}, publicId='{}', erro='{}').",
                        response.statusCode(), publicId, extractCloudinaryErrorMessage(response.body()));
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            log.warn("Remoção no Cloudinary interrompida (publicId='{}'): {}", publicId, ex.getMessage());
        } catch (Exception ex) {
            log.warn("Não foi possível remover imagem antiga do Cloudinary (publicId='{}'): {}", publicId, ex.getMessage());
        }
    }

    public static String signCloudinaryParams(Map<String, String> params, String apiSecret) {
        TreeMap<String, String> sorted = new TreeMap<>();
        if (params != null) {
            for (Map.Entry<String, String> entry : params.entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null && !entry.getValue().isEmpty()) {
                    sorted.put(entry.getKey(), entry.getValue());
                }
            }
        }
        StringBuilder payload = new StringBuilder();
        boolean first = true;
        for (Map.Entry<String, String> entry : sorted.entrySet()) {
            if (!first) {
                payload.append('&');
            }
            payload.append(entry.getKey()).append('=').append(entry.getValue());
            first = false;
        }
        payload.append(apiSecret != null ? apiSecret : "");
        return sha1Hex(payload.toString());
    }

    public static String extractManagedPublicIdForTenant(
            String imageUrl,
            String cloudName,
            String rootFolder,
            String tenantId
    ) {
        if (imageUrl == null || cloudName == null || cloudName.isBlank()) {
            return null;
        }
        String cleanCloud = cloudName.trim();
        String expectedBase = "https://res.cloudinary.com/" + cleanCloud + "/image/upload/";
        String trimmedUrl = imageUrl.trim();
        if (!trimmedUrl.startsWith(expectedBase)) {
            return null;
        }
        String remainder = trimmedUrl.substring(expectedBase.length());
        if (remainder.isBlank() || remainder.contains("..") || remainder.contains("?") || remainder.contains("#")) {
            return null;
        }
        remainder = VERSION_PREFIX_PATTERN.matcher(remainder).replaceFirst("");

        String safeRoot = sanitizePathSegment(rootFolder, "voluntariadpet");
        String safeTenant = sanitizePathSegment(tenantId, "default");
        String requiredPrefix = safeRoot + "/" + safeTenant + "/";
        if (!remainder.startsWith(requiredPrefix)) {
            return null;
        }

        String publicId = IMAGE_EXTENSION_PATTERN.matcher(remainder).replaceFirst("");
        return publicId.equals(requiredPrefix) || publicId.isBlank() ? null : publicId;
    }

    public record CloudinaryCredentials(String cloudName, String apiKey, String apiSecret) {
    }

    public static CloudinaryCredentials parseCloudinaryUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return null;
        }
        String trimmed = rawUrl.trim();
        if (!trimmed.toLowerCase(Locale.ROOT).startsWith("cloudinary://")) {
            return null;
        }
        try {
            // Não usa URI.getHost() porque cloud_name do Cloudinary pode conter '_' (inválido na RFC 2396)
            String remainder = trimmed.substring("cloudinary://".length());
            int endAuthority = remainder.length();
            for (int i = 0; i < remainder.length(); i++) {
                char c = remainder.charAt(i);
                if (c == '/' || c == '?' || c == '#') {
                    endAuthority = i;
                    break;
                }
            }
            String authority = remainder.substring(0, endAuthority);
            int atIdx = authority.lastIndexOf('@');
            if (atIdx <= 0 || atIdx >= authority.length() - 1) {
                return null;
            }
            String userInfo = authority.substring(0, atIdx);
            String cloud = authority.substring(atIdx + 1).trim();
            int colonIdx = userInfo.indexOf(':');
            if (colonIdx <= 0 || colonIdx >= userInfo.length() - 1) {
                return null;
            }
            String key = URLDecoder.decode(userInfo.substring(0, colonIdx), StandardCharsets.UTF_8).trim();
            String secret = URLDecoder.decode(userInfo.substring(colonIdx + 1), StandardCharsets.UTF_8).trim();
            if (cloud.isBlank() || key.isBlank() || secret.isBlank()) {
                return null;
            }
            return new CloudinaryCredentials(cloud, key, secret);
        } catch (Exception ex) {
            return null;
        }
    }

    private byte[] buildMultipartUploadBody(
            String boundary,
            Map<String, String> fields,
            String filename,
            String contentType,
            byte[] fileBytes
    ) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream(fileBytes.length + 1024);
            for (Map.Entry<String, String> entry : fields.entrySet()) {
                writeAscii(out, "--" + boundary + "\r\n");
                writeAscii(out, "Content-Disposition: form-data; name=\"" + entry.getKey() + "\"\r\n\r\n");
                out.write(entry.getValue().getBytes(StandardCharsets.UTF_8));
                writeAscii(out, "\r\n");
            }
            writeAscii(out, "--" + boundary + "\r\n");
            writeAscii(out, "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n");
            writeAscii(out, "Content-Type: " + contentType + "\r\n\r\n");
            out.write(fileBytes);
            writeAscii(out, "\r\n--" + boundary + "--\r\n");
            return out.toByteArray();
        } catch (IOException ex) {
            throw new IllegalStateException("Erro ao montar payload multipart para o Cloudinary.", ex);
        }
    }

    private String extractCloudinaryErrorMessage(String responseBody) {
        if (responseBody == null || responseBody.isBlank()) {
            return "sem detalhes";
        }
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String msg = root.path("error").path("message").asText("");
            if (!msg.isBlank()) {
                return msg;
            }
        } catch (Exception ignored) {
        }
        return responseBody.length() > 200 ? responseBody.substring(0, 200) : responseBody;
    }

    private static void writeAscii(ByteArrayOutputStream out, String text) throws IOException {
        out.write(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String sha1Hex(String payload) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-1");
            byte[] hash = digest.digest(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("Algoritmo SHA-1 indisponível na JVM.", ex);
        }
    }

    private static String urlEncode(String value) {
        return URLEncoder.encode(value != null ? value : "", StandardCharsets.UTF_8);
    }

    private static String firstNonBlank(String primary, String fallback) {
        if (primary != null && !primary.isBlank()) {
            return primary.trim();
        }
        return fallback != null ? fallback.trim() : "";
    }

    private static String sanitizePathSegment(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String cleaned = raw.trim().replaceAll("[^a-zA-Z0-9_-]", "");
        return cleaned.isEmpty() ? fallback : cleaned;
    }
}
