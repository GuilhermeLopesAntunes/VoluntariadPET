package br.org.voluntariadpet.api.config.storage;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.tenant.TenantContext;
import jakarta.annotation.PreDestroy;
import java.net.URI;
import java.util.Base64;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
public class MediaStorageService {

    private static final Logger log = LoggerFactory.getLogger(MediaStorageService.class);
    private static final Pattern DATA_URL_PATTERN = Pattern.compile(
            "^data:(image/(jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\\r\\n]+)$",
            Pattern.CASE_INSENSITIVE
    );

    private final boolean r2Active;
    private final String bucket;
    private final String publicBaseUrl;
    private final S3Client s3Client;

    public MediaStorageService(
            @Value("${app.storage.r2.enabled:false}") boolean enabled,
            @Value("${app.storage.r2.endpoint:}") String endpoint,
            @Value("${app.storage.r2.access-key:}") String accessKey,
            @Value("${app.storage.r2.secret-key:}") String secretKey,
            @Value("${app.storage.r2.bucket:}") String bucket,
            @Value("${app.storage.r2.public-url:}") String publicUrl
    ) {
        String cleanEndpoint = endpoint != null ? stripTrailingSlash(endpoint.trim()) : "";
        String cleanAccessKey = accessKey != null ? accessKey.trim() : "";
        String cleanSecretKey = secretKey != null ? secretKey.trim() : "";
        String cleanBucket = bucket != null ? bucket.trim() : "";
        String cleanPublicUrl = publicUrl != null ? stripTrailingSlash(publicUrl.trim()) : "";

        boolean hasCredentials = enabled
                && !cleanEndpoint.isBlank()
                && !cleanAccessKey.isBlank()
                && !cleanSecretKey.isBlank()
                && !cleanBucket.isBlank()
                && !cleanPublicUrl.isBlank();

        boolean validPublicUrl = isValidPublicBaseUrl(cleanPublicUrl);
        boolean validEndpoint = isValidEndpointUrl(cleanEndpoint);

        S3Client initializedClient = null;
        if (hasCredentials && validEndpoint && validPublicUrl) {
            try {
                initializedClient = S3Client.builder()
                        .httpClient(UrlConnectionHttpClient.builder().build())
                        .region(Region.of("auto"))
                        .endpointOverride(URI.create(cleanEndpoint))
                        .serviceConfiguration(S3Configuration.builder()
                                .pathStyleAccessEnabled(true)
                                .chunkedEncodingEnabled(false)
                                .build())
                        .credentialsProvider(StaticCredentialsProvider.create(
                                AwsBasicCredentials.create(cleanAccessKey, cleanSecretKey)))
                        .build();
            } catch (Exception ex) {
                log.error("Falha ao inicializar cliente Cloudflare R2 (endpoint='{}'): {}. Usando fallback Base64 no banco.",
                        cleanEndpoint, ex.getMessage());
            }
        }

        if (initializedClient != null) {
            this.s3Client = initializedClient;
            this.r2Active = true;
            this.bucket = cleanBucket;
            this.publicBaseUrl = cleanPublicUrl;
            log.info("Cloudflare R2 ativo para upload de imagens (bucket='{}', publicUrl='{}').",
                    this.bucket, this.publicBaseUrl);
        } else {
            this.s3Client = null;
            this.r2Active = false;
            this.bucket = "";
            this.publicBaseUrl = "";
            if (enabled) {
                if (cleanPublicUrl.isBlank() || !validPublicUrl) {
                    log.warn("app.storage.r2.enabled=true, mas APP_STORAGE_R2_PUBLIC_URL está ausente ou inválida "
                            + "(use a Public Development URL https://pub-xxx.r2.dev ou seu domínio customizado, nunca *.r2.cloudflarestorage.com). "
                            + "Usando fallback Base64 no banco.");
                } else {
                    log.warn("app.storage.r2.enabled=true, mas faltam credenciais/endpoint/bucket válidos. Usando fallback Base64 no banco.");
                }
            } else {
                log.info("Cloudflare R2 desabilitado — usando armazenamento local/Base64 (fallback dev).");
            }
        }
    }

    public boolean isR2Active() {
        return r2Active && s3Client != null;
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

        if (!isR2Active()) {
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
        String objectKey = safeTenant + "/" + safeFolder + "/" + UUID.randomUUID() + "." + ext;

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(objectKey)
                .contentType(mime)
                .contentLength((long) bytes.length)
                .cacheControl("public, max-age=31536000, immutable")
                .build();

        try {
            s3Client.putObject(request, RequestBody.fromBytes(bytes));
        } catch (Exception ex) {
            log.error("Falha ao enviar imagem para o Cloudflare R2 (bucket='{}', key='{}'): {}",
                    bucket, objectKey, ex.getMessage(), ex);
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Não foi possível salvar a imagem no armazenamento externo (Cloudflare R2). Tente novamente."
            );
        }

        return publicBaseUrl + "/" + objectKey;
    }

    /**
     * Remove do Cloudflare R2 uma imagem substituída (somente se pertencer ao tenant ativo e após commit).
     */
    public void deleteImageIfReplaced(String previousUrl, String currentUrl) {
        if (previousUrl == null || previousUrl.isBlank() || Objects.equals(previousUrl.trim(), currentUrl != null ? currentUrl.trim() : null)) {
            return;
        }
        deleteImageIfManaged(previousUrl);
    }

    /**
     * Remove do Cloudflare R2 uma imagem gerenciada pela aplicação (best-effort, isolada por tenant e executada após commit).
     */
    public void deleteImageIfManaged(String imageUrl) {
        if (!isR2Active() || imageUrl == null || imageUrl.isBlank()) {
            return;
        }

        String key = extractManagedKeyForTenant(imageUrl, this.publicBaseUrl, TenantContext.getTenantId());
        if (key == null) {
            return;
        }

        Runnable deleteTask = () -> {
            try {
                s3Client.deleteObject(DeleteObjectRequest.builder()
                        .bucket(bucket)
                        .key(key)
                        .build());
                log.info("Imagem antiga removida do Cloudflare R2 (bucket='{}', key='{}').", bucket, key);
            } catch (Exception ex) {
                log.warn("Não foi possível remover imagem antiga do Cloudflare R2 (bucket='{}', key='{}'): {}",
                        bucket, key, ex.getMessage());
            }
        };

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

    public static String extractManagedKeyForTenant(String imageUrl, String publicBaseUrl, String tenantId) {
        if (imageUrl == null || publicBaseUrl == null || publicBaseUrl.isBlank()) {
            return null;
        }
        String cleanBase = stripTrailingSlash(publicBaseUrl.trim());
        String safeTenant = sanitizePathSegment(tenantId, "default");
        String requiredPrefix = cleanBase + "/" + safeTenant + "/";
        String trimmedUrl = imageUrl.trim();
        if (!trimmedUrl.startsWith(requiredPrefix)) {
            return null;
        }
        String key = trimmedUrl.substring(cleanBase.length() + 1);
        if (key.isBlank() || key.contains("..") || key.contains("?") || key.contains("#")) {
            return null;
        }
        return key;
    }

    @PreDestroy
    public void close() {
        if (s3Client != null) {
            try {
                s3Client.close();
            } catch (Exception ignored) {
            }
        }
    }

    private static boolean isValidEndpointUrl(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        String lower = url.toLowerCase(Locale.ROOT);
        return lower.startsWith("https://") || lower.startsWith("http://");
    }

    private static boolean isValidPublicBaseUrl(String url) {
        if (url == null || url.isBlank()) {
            return false;
        }
        String lower = url.toLowerCase(Locale.ROOT);
        boolean validScheme = lower.startsWith("https://")
                || lower.startsWith("http://localhost")
                || lower.startsWith("http://127.0.0.1");
        if (!validScheme) {
            return false;
        }
        // *.r2.cloudflarestorage.com é o endpoint S3 autenticado (privado), não serve imagens públicas no navegador
        return !lower.contains(".r2.cloudflarestorage.com");
    }

    private static String sanitizePathSegment(String raw, String fallback) {
        if (raw == null || raw.isBlank()) {
            return fallback;
        }
        String cleaned = raw.trim().replaceAll("[^a-zA-Z0-9_-]", "");
        return cleaned.isEmpty() ? fallback : cleaned;
    }

    private static String stripTrailingSlash(String url) {
        String res = url;
        while (res.endsWith("/")) {
            res = res.substring(0, res.length() - 1);
        }
        return res;
    }
}
