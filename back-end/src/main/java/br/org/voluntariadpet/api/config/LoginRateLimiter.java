package br.org.voluntariadpet.api.config;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class LoginRateLimiter {

    public static final int MAX_ATTEMPTS = 5;
    public static final long WINDOW_SECONDS = 15L * 60L;

    private static final class AttemptState {
        int failedCount;
        long windowStartEpochSecond;
    }

    private final ConcurrentHashMap<String, AttemptState> attempts = new ConcurrentHashMap<>();

    public void checkAllowed(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = Instant.now().getEpochSecond();
        AttemptState state = attempts.get(key);
        if (state == null) {
            return;
        }
        synchronized (state) {
            if (now - state.windowStartEpochSecond >= WINDOW_SECONDS) {
                attempts.remove(key, state);
                return;
            }
            if (state.failedCount >= MAX_ATTEMPTS) {
                long remainingSec = Math.max(1L, WINDOW_SECONDS - (now - state.windowStartEpochSecond));
                long remainingMin = (remainingSec + 59L) / 60L;
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Muitas tentativas de login incorretas. Aguarde " + remainingMin + " minuto(s) para tentar novamente."
                );
            }
        }
    }

    public void recordFailure(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = Instant.now().getEpochSecond();
        AttemptState state = attempts.computeIfAbsent(key, k -> {
            AttemptState fresh = new AttemptState();
            fresh.windowStartEpochSecond = now;
            fresh.failedCount = 0;
            return fresh;
        });
        synchronized (state) {
            if (now - state.windowStartEpochSecond >= WINDOW_SECONDS) {
                state.windowStartEpochSecond = now;
                state.failedCount = 1;
            } else {
                state.failedCount++;
            }
        }
    }

    public void recordSuccess(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        attempts.remove(key);
    }
}
