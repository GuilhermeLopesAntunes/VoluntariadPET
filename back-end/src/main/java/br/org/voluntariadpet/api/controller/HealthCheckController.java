package br.org.voluntariadpet.api.controller;

import java.sql.Connection;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthCheckController {

    private final DataSource dataSource;

    public HealthCheckController(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> checkHealth() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("service", "voluntariadpet-api");
        response.put("status", "UP");
        response.put("timestamp", OffsetDateTime.now().toString());

        try (Connection connection = dataSource.getConnection()) {
            response.put("database", connection.getMetaData().getDatabaseProductName());
            response.put("databaseVersion", connection.getMetaData().getDatabaseProductVersion());
            response.put("databaseStatus", connection.isValid(2) ? "CONNECTED" : "DISCONNECTED");
        } catch (Exception ex) {
            response.put("databaseStatus", "ERROR: " + ex.getMessage());
        }

        return ResponseEntity.ok(response);
    }
}
