package br.org.voluntariadpet.api.config.storage;

import br.org.voluntariadpet.api.config.MediaValidationUtil;
import br.org.voluntariadpet.api.config.tenant.TenantContext;
import jakarta.annotation.PreDestroy;
import java.net.URI;
import java.util.Base64;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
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
        String cleanEndpoint = endpoint != null ? endpoint.trim() : "";
        String cleanAccessKey = accessKey != null ? accessKey.trim() : "";
        String cleanSecretKey = secretKey != null ? secretKey.trim() : "";
        String cleanBucket = bucket != null ? bucket.trim() : "";
        String cleanPublicUrl = publicUrl != null ? stripTrailingSlash(publicUrl.trim()) : "";

        boolean configured = enabled
                && !cleanEndpoint.isBlank()
                && !cleanAccessKey.isBlank()
                && !cleanSecretKey.isBlank()
                && !cleanBucket.isBlank();

        if (configured) {
            this.s3Client = S3Client.builder()
                    .httpClient(UrlConnectionHttpClient.builder().build())
                    .region(Region.of("auto"))
                    .endpointOverride(URI.create(cleanEndpoint))
                    .serviceConfiguration(S3Configuration.builder()
                            .pathStyleAccessEnabled(true)
                            .build())
                    .credentialsProvider(StaticCredentialsProvider.create(
                            AwsBasicCredentials.create(cleanAccessKey, cleanSecretKey)))
                    .build();
            this.r2Active = true;
            this.bucket = cleanBucket;
            this.publicBaseUrl = !cleanPublicUrl.isBlank()
                    ? cleanPublicUrl
                    : stripTrailingSlash(cleanEndpoint) + "/" + cleanBucket;
            log.info("Cloudflare R2 ativo para upload de imagens (bucket='{}', publicUrl='{}').",
                    this.bucket, this.publicBaseUrl);
        } else {
            this.s3Client = null;
            this.r2Active = false;
            this.bucket = "";
            this.publicBaseUrl = "";
            if (enabled) {
                log.warn("app.storage.r2.enabled=true, mas faltam credenciais/endpoint/bucket. Usando fallback Base64 no banco.");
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
        String safeFolder = (folder == null || folder.isBlank())
                ? "misc"
                : folder.trim().replaceAll("[^a-zA-Z0-9_-]", "");
        String objectKey = TenantContext.getTenantId() + "/" + safeFolder + "/" + UUID.randomUUID() + "." + ext;

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(objectKey)
                .contentType(mime)
                .cacheControl("public, max-age=31536000, immutable")
                .build();

        s3Client.putObject(request, RequestBody.fromBytes(bytes));
        return publicBaseUrl + "/" + objectKey;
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

    private static String stripTrailingSlash(String url) {
        String res = url;
        while (res.endsWith("/")) {
            res = res.substring(0, res.length() - 1);
        }
        return res;
    }
}
