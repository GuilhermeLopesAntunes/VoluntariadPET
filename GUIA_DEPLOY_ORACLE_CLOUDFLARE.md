# Guia de Deploy 100% Gratuito 24/7 — Cloudflare Pages + Oracle Cloud Always Free

Este guia coloca o **VoluntariadPET** no ar **24 horas por dia, 7 dias por semana, a custo R$ 0/mês**, com **HTTPS automático** no front-end e no back-end (essencial para câmera/QR Code Pix e cópia de chave Pix no celular).

---

## Visão Geral da Arquitetura

- **Front-end (`front-end/`):** **Cloudflare Pages** (grátis, CDN global, HTTPS e deploy automático via GitHub).
- **Back-end + MySQL + HTTPS (`back-end/`):** **Oracle Cloud Always Free** (VM Ubuntu ARM Ampere — até 4 OCPUs e 24 GB RAM **grátis para sempre**) rodando [docker-compose.prod.yml](back-end/docker-compose.prod.yml) + [Caddyfile](back-end/Caddyfile).

> Todas as imagens Docker do projeto (`maven:3.9.9-eclipse-temurin-21-alpine`, `eclipse-temurin:21-jre-alpine`, `mysql:8.4` e `caddy:2-alpine`) suportam **ARM64** nativamente.

---

## Passo 1 — Criar a VM na Oracle Cloud (Always Free)

1. Crie sua conta em [cloud.oracle.com](https://cloud.oracle.com) (escolha a região **Brazil East — São Paulo** ou **Vinhedo** para baixa latência).
2. No menu **Compute → Instances → Create Instance**:
   - **Image:** `Canonical Ubuntu 24.04` (ou `22.04`).
   - **Shape:** **Ampere (`VM.Standard.A1.Flex`)** — selecione **2 OCPUs e 12 GB RAM** (bem dentro do limite Always Free de 4 OCPUs / 24 GB RAM).
   - **Boot Volume:** `50 GB` (dentro dos 200 GB gratuitos).
   - **SSH Keys:** baixe a chave privada `.key` para acessar via SSH.
3. **Liberar portas 80 e 443 na Oracle Cloud (VCN):**
   - Na tela da instância criada, clique na **Subnet** → **Default Security List** → **Add Ingress Rules**:
     - Regra 1: Source CIDR `0.0.0.0/0`, Protocol `TCP`, Destination Port `80`.
     - Regra 2: Source CIDR `0.0.0.0/0`, Protocol `TCP`, Destination Port `443`.
   - *(Não abra a porta `3306` nem a `8080` para a internet!)*

---

## Passo 2 — Preparar a VM e Subir o Back-end + MySQL + Caddy

Conecte na VM via SSH (`ssh -i sua-chave.key ubuntu@SEU_IP_PUBLICO`) e execute:

```bash
# 1. Atualizar sistema e instalar Docker + Docker Compose
sudo apt update && sudo apt upgrade -y
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
newgrp docker

# 2. Liberar portas 80 e 443 no firewall interno do Ubuntu na Oracle
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save || sudo apt install -y iptables-persistent

# 3. Clonar o repositório na branch development
git clone -b development https://github.com/GuilhermeLopesAntunes/VoluntariadPET.git
cd VoluntariadPET/back-end

# 4. Criar o arquivo .env de produção
cp .env.prod.example .env
nano .env
```

### Como preencher o `.env`

Gere as chaves aleatórias direto na VM:

```bash
echo "APP_AUTH_SECRET=$(openssl rand -hex 32)"
echo "MYSQL_PASSWORD=$(openssl rand -base64 24)"
echo "MYSQL_ROOT_PASSWORD=$(openssl rand -base64 24)"
```

No `.env`:
- **`API_DOMAIN`**:
  - Se tiver domínio próprio: crie um registro DNS `A` para `api.suaong.org.br` apontando para o IP público da VM e coloque `API_DOMAIN=api.suaong.org.br`.
  - **Sem domínio próprio (grátis na hora):** use o serviço `sslip.io` trocando os pontos do IP público por hífens, ex.: se o IP for `144.22.10.55`, coloque `API_DOMAIN=144-22-10-55.sslip.io`. O **Caddy** vai gerar um certificado **HTTPS Let's Encrypt válido** automaticamente!
- **`CORS_ALLOWED_ORIGINS`**: coloque a URL do seu front-end no Cloudflare Pages (ex.: `https://voluntariadpet.pages.dev`).

Suba a stack de produção:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Aguarde ~30 segundos e teste no navegador:
- `https://SEU_API_DOMAIN/api/health` → deve responder `{"status":"UP","database":"MySQL","databaseStatus":"CONNECTED"}` com cadeado HTTPS válido!

---

## Passo 3 — Publicar o Front-end no Cloudflare Pages (Gratuito)

1. Acesse [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Connect to Git**.
2. Selecione o repositório `VoluntariadPET` e a branch **`development`** (ou `main` após merge).
3. Configure o build:
   - **Root directory (path):** `front-end`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Adicione as **Environment variables**:
   - `VITE_API_URL` = `https://SEU_API_DOMAIN` (sem barra no final)
   - `cor` = `#047857` (ou a cor inicial desejada)
5. Clique em **Save and Deploy**.
6. Copie a URL gerada (`https://voluntariadpet.pages.dev`) e confirme que ela está em `CORS_ALLOWED_ORIGINS` no `.env` da VM Oracle (se alterou o `.env`, rode `docker compose -f docker-compose.prod.yml up -d api`).

---

## Passo 4 — Primeiro Acesso e Checklist de Segurança para Dados Reais

1. Acesse o site no celular e faça login em **Equipe** com o administrador inicial:
   - Telefone: `(38) 99754-6258` · PIN: `4357`.
2. Em **Membros e solicitações de acesso → Membros ativos**, **altere o PIN padrão `4357`** (ou crie os administradores reais da ONG).
3. Quando terminar a fase de demonstração e começar a usar dados reais, edite o `.env` na VM e mude:
   ```env
   APP_DEMO_ENABLED=false
   SWAGGER_ENABLED=false
   ```
   E reinicie a API: `docker compose -f docker-compose.prod.yml up -d api`.

---

## Passo 5 — Backup Automático Diário do MySQL (Cron)

Na VM Oracle, dê permissão ao script e agende para rodar todos os dias às 03:00:

```bash
chmod +x /home/ubuntu/VoluntariadPET/back-end/scripts/backup-mysql.sh
(crontab -l 2>/dev/null; echo "0 3 * * * /home/ubuntu/VoluntariadPET/back-end/scripts/backup-mysql.sh >> /home/ubuntu/backups-voluntariadpet/cron.log 2>&1") | crontab -
```

Os dumps comprimidos (`.sql.gz`) ficam salvos em `/home/ubuntu/backups-voluntariadpet/` com retenção automática dos últimos 7 dias.
