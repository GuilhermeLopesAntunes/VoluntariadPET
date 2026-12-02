package br.org.voluntariadpet.api.repository;

import br.org.voluntariadpet.api.domain.entity.TelegramAuthorizedSender;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TelegramAuthorizedSenderRepository extends JpaRepository<TelegramAuthorizedSender, String> {
}
