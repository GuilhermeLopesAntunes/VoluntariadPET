# =========================================================
# Estágio 1: Build da aplicação com Maven + JDK 21
# =========================================================
FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder

WORKDIR /app

# Baixa as dependências primeiro para aproveitar o cache de camadas do Docker
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copia o código-fonte, executa os testes unitários e gera o .jar executável
COPY src ./src
RUN mvn clean package -B

# =========================================================
# Estágio 2: Runtime leve com JRE 21 Alpine
# =========================================================
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Configura timezone padrão para o Brasil e limite de heap
ENV TZ=America/Sao_Paulo
ENV JAVA_OPTS="-XX:MaxRAMPercentage=55.0 -XX:+UseSerialGC"

# Cria usuário não-root por segurança
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

COPY --from=builder /app/target/*.jar app.jar

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD sh -c 'wget -qO- http://localhost:${PORT:-8080}/api/health || exit 1'

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
