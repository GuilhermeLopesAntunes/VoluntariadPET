package br.org.voluntariadpet.api.controller;

import br.org.voluntariadpet.api.config.storage.MediaStorageService;
import br.org.voluntariadpet.api.config.tenant.TenantContext;
import java.sql.Connection;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthCheckController {

    private final DataSource dataSource;
    private final MediaStorageService mediaStorageService;

    public HealthCheckController(DataSource dataSource, MediaStorageService mediaStorageService) {
        this.dataSource = dataSource;
        this.mediaStorageService = mediaStorageService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("service", "voluntariadpet-api");
        response.put("tenant", TenantContext.getTenantId());
        response.put("storage", mediaStorageService.isCloudinaryActive() ? "cloudinary" : "database-base64");
        response.put("timestamp", OffsetDateTime.now().toString());

        try (Connection connection = dataSource.getConnection()) {
            boolean connected = connection.isValid(2);
            response.put("status", connected ? "UP" : "DOWN");
            response.put("databaseStatus", connected ? "CONNECTED" : "DISCONNECTED");
            if (!connected) {
                return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response);
            }
            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            response.put("status", "DOWN");
            response.put("databaseStatus", "UNAVAILABLE");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response);
        }
    }
}
