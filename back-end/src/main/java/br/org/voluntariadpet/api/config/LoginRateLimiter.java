package br.org.voluntariadpet.api.config;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class LoginRateLimiter {

    public static final int MAX_ATTEMPTS = 5;
    public static final int MAX_IP_LOGIN_ATTEMPTS = 20;
    public static final long WINDOW_SECONDS = 15L * 60L;
    public static final int MAX_ENTRIES = 10_000;
    private static final int PRUNE_EVERY_N_WRITES = 256;

    private static final class AttemptState {
        int count;
        long windowStartEpochSecond;
        long windowSeconds;
    }

    private final ConcurrentHashMap<String, AttemptState> attempts = new ConcurrentHashMap<>();
    private final AtomicInteger writeCounter = new AtomicInteger(0);

    public void checkAllowed(String key) {
        checkAllowed(key, MAX_ATTEMPTS, WINDOW_SECONDS,
                "Muitas tentativas de login incorretas. Aguarde %d minuto(s) para tentar novamente.");
    }

    public void checkAllowed(String key, int maxAttempts) {
        checkAllowed(key, maxAttempts, WINDOW_SECONDS,
                "Muitas tentativas de login incorretas. Aguarde %d minuto(s) para tentar novamente.");
    }

    public void checkAllowed(String key, int maxAttempts, long windowSeconds, String errorTemplate) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = Instant.now().getEpochSecond();
        AttemptState state = attempts.get(key);
        if (state == null) {
            return;
        }
        synchronized (state) {
            if (now - state.windowStartEpochSecond >= windowSeconds) {
                attempts.remove(key, state);
                return;
            }
            if (state.count >= maxAttempts) {
                long remainingSec = Math.max(1L, windowSeconds - (now - state.windowStartEpochSecond));
                long remainingMin = (remainingSec + 59L) / 60L;
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        String.format(errorTemplate, remainingMin)
                );
            }
        }
    }

    public void recordFailure(String key) {
        recordFailure(key, WINDOW_SECONDS);
    }

    public void recordFailure(String key, long windowSeconds) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = Instant.now().getEpochSecond();
        maybePrune(now);
        AttemptState state = attempts.computeIfAbsent(key, k -> {
            AttemptState fresh = new AttemptState();
            fresh.windowStartEpochSecond = now;
            fresh.windowSeconds = windowSeconds;
            fresh.count = 0;
            return fresh;
        });
        synchronized (state) {
            if (now - state.windowStartEpochSecond >= windowSeconds) {
                state.windowStartEpochSecond = now;
                state.windowSeconds = windowSeconds;
                state.count = 1;
            } else {
                state.count++;
            }
        }
    }

    /**
     * Limite de taxa reutilizável para endpoints públicos (evita spam, BCrypt CPU DoS e abuso de storage).
     */
    public void checkAndConsumePublicAction(String key, int maxRequests, long windowSeconds, String errorMessage) {
        if (key == null || key.isBlank()) {
            return;
        }
        long now = Instant.now().getEpochSecond();
        maybePrune(now);
        AttemptState state = attempts.computeIfAbsent(key, k -> {
            AttemptState fresh = new AttemptState();
            fresh.windowStartEpochSecond = now;
            fresh.windowSeconds = windowSeconds;
            fresh.count = 0;
            return fresh;
        });
        synchronized (state) {
            if (now - state.windowStartEpochSecond >= windowSeconds) {
                state.windowStartEpochSecond = now;
                state.windowSeconds = windowSeconds;
                state.count = 1;
                return;
            }
            if (state.count >= maxRequests) {
                long remainingSec = Math.max(1L, windowSeconds - (now - state.windowStartEpochSecond));
                long remainingMin = (remainingSec + 59L) / 60L;
                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        errorMessage + " Aguarde " + remainingMin + " minuto(s)."
                );
            }
            state.count++;
        }
    }

    public void recordSuccess(String key) {
        if (key == null || key.isBlank()) {
            return;
        }
        attempts.remove(key);
    }

    public int trackedEntryCount() {
        return attempts.size();
    }

    private void maybePrune(long now) {
        int writes = writeCounter.incrementAndGet();
        if (attempts.size() < MAX_ENTRIES && (writes % PRUNE_EVERY_N_WRITES) != 0) {
            return;
        }
        for (Map.Entry<String, AttemptState> entry : attempts.entrySet()) {
            AttemptState st = entry.getValue();
            boolean expired;
            synchronized (st) {
                long win = st.windowSeconds > 0 ? st.windowSeconds : WINDOW_SECONDS;
                expired = (now - st.windowStartEpochSecond) >= win;
            }
            if (expired) {
                attempts.remove(entry.getKey(), st);
            }
        }
        // Proteção rígida contra OOM: se ainda acima do teto após expirar, remove excedentes mais antigos
        if (attempts.size() >= MAX_ENTRIES) {
            int toRemove = (attempts.size() - MAX_ENTRIES) + (MAX_ENTRIES / 10);
            int removed = 0;
            for (String k : attempts.keySet()) {
                if (removed >= toRemove) {
                    break;
                }
                if (attempts.remove(k) != null) {
                    removed++;
                }
            }
        }
    }
}
