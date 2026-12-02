package br.org.voluntariadpet.api.domain.entity;

import br.org.voluntariadpet.api.domain.enums.ExpenseCategoryKey;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "telegram_bot_configs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TelegramBotConfig {

    @Id
    private String id;

    private String botUsername;

    private String botTokenEncrypted;

    private String groupChatId;

    private String webhookUrl;

    private boolean autoOcrEnabled;

    private boolean autoPublishTransparency;

    private boolean requireSefazKeyValidation;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private ExpenseCategoryKey defaultCategoryKey = ExpenseCategoryKey.RACAO;

    private String pairingCommandCode;

    @OneToMany(mappedBy = "botConfig", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @Builder.Default
    private List<TelegramAuthorizedSender> authorizedSenders = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (this.id == null || this.id.isBlank()) {
            this.id = UUID.randomUUID().toString();
        }
        if (this.defaultCategoryKey == null) {
            this.defaultCategoryKey = ExpenseCategoryKey.RACAO;
        }
        if (this.authorizedSenders == null) {
            this.authorizedSenders = new ArrayList<>();
        }
    }
}
