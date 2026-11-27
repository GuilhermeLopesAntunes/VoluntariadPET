package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.TelegramBotConfig;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TelegramBotConfigRepository extends JpaRepository<TelegramBotConfig, String> {
}
