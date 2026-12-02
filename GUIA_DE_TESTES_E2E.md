# Guia de Testes Ponta a Ponta (E2E) — VoluntariadPET

Este guia descreve o passo a passo completo para subir a infraestrutura (**MySQL 8.4 + Spring Boot 3.4 / Java 21 + React 19 / Vite 8**) e validar todos os fluxos funcionais da plataforma **VoluntariadPET**, tanto pela interface web mobile-first quanto diretamente pela API REST / Swagger.

---

## 1. Pré-requisitos e Inicialização do Ambiente

### 1.1. Subir o Back-end e o Banco de Dados MySQL (Docker)

1. Certifique-se de que o **Docker Desktop** está aberto e em execução.
2. Abra um terminal (PowerShell) na pasta `back-end/` e execute:

```powershell
cd C:\projects\VoluntariadPET\back-end
docker compose up -d --build
```

3. Aguarde cerca de **20 a 25 segundos** na primeira inicialização para que o container `voluntariadpet-mysql` fique saudável (`healthy`) e o container `voluntariadpet-api` crie as tabelas via Hibernate e execute o `DataSeeder` com os dados iniciais de demonstração.
4. Confira se os containers estão rodando:

```powershell
docker compose ps
```

5. Valide a saúde do Back-end e a conexão com o MySQL no navegador:
   - **Healthcheck da API + Banco:** `http://localhost:8080/api/health`
     - *Resultado esperado:* JSON com `"status": "UP"`, `"database": "MySQL"` e `"databaseStatus": "CONNECTED"`.
   - **Documentação Interativa Swagger UI (OpenAPI 3):** `http://localhost:8080/swagger-ui.html`

---

### 1.2. Subir o Front-end (React + Vite)

1. Abra um **segundo terminal** na pasta `front-end/` e execute:

```powershell
cd C:\projects\VoluntariadPET\front-end
npm install
npm run dev
```

2. Acesse a aplicação no navegador:
   - **URL do Front-end:** `http://localhost:5173`

---

## 2. Credenciais e Dados Iniciais de Demonstração (`DataSeeder`)

Ao subir o sistema, o banco MySQL já vem populado automaticamente com:

| Recurso | Identificador / Credencial Inicial |
| :--- | :--- |
| **Login do Administrador (Equipe)** | Telefone: `(38) 99754-6258` (`38997546258`, DDI `+55`) · PIN: **`4357`** |
| **Animais disponíveis na Feira** | `Pipoca` (Baia 01), `Luna` (Baia 01), `Thor` (Baia 02), `Amora` (Baia 02), `Caramelo` (Baia 03) |
| **Baias com QR Code ativo** | Cercadinho `#01` (`/?baia=01`), Cercadinho `#02` (`/?baia=02`), Cercadinho `#03` (`/?baia=03`) |
| **Adoções concluídas (Termos SHA-256)** | `Bento` (`TERMO-2026-0194`) e `Nina` (`TERMO-2026-0195`) |
| **Lares Temporários ativos** | *Lar da Ana Clara* (Centro, 3/5 vagas) e *Casa do Carlos e Ana* (Todos os Santos, 1/3 vagas — Pós-operatório) |
| **Meses de Prestação de Contas** | `Novembro/2026` (`2026-11`), `Outubro/2026` (`2026-10`) e `Setembro/2026` (`2026-09`) — novos meses podem ser criados pela UI |
| **Comando de Vínculo do Bot Telegram** | `/vincular VOLUNTARIAD-2026-FIN` (usuário autorizado inicial: `@coordenacao_pet`) |
| **Segurança da API Administrativa** | Autenticação via **Bearer Token HMAC-SHA256** (`Authorization: Bearer <token>`) retornado no login + PIN armazenado com hash **SHA-256 com salt** |

---

## 3. Roteiro de Testes na Interface (`http://localhost:5173`)

> **Dica de Persistência:** Após realizar qualquer cadastro ou alteração abaixo, pressione **`F5` (Recarregar página)** no navegador para comprovar que os dados foram persistidos no banco **MySQL** e retornam da API Spring Boot.

---

### Cenário 1: Feira de Adoção via QR Code + Assinatura Digital com Hash SHA-256

**Objetivo:** Testar a jornada do visitante que escaneia o QR Code de uma baia na feira presencial (ou clica em um card) e assina o Termo de Adoção Responsável no celular.

1. Na tela inicial (`http://localhost:5173`), clique em qualquer card da seção **"Feira de Adoção"** (por exemplo, **Pipoca** ou **Thor**) **OU** acesse diretamente o link do QR Code da Baia 01:
   - `http://localhost:5173/?baia=01`
2. Na tela do Cercadinho `#01`, localize a **Pipoca** (diferenciada por *"Bandana verde · Pelagem dourada clara"*), confira o checklist veterinário e clique em **"Adotar Pipoca"**.
3. **Passo 1 de 3 — Conforto e Segurança do Lar:**
   - Selecione o tipo de moradia (ex.: *Casa com quintal murado*), proteção contra fugas, convívio com outros animais e ambiente.
   - Clique em **"Avançar para dados do adotante"**.
4. **Passo 2 de 3 — Identificação do Adotante:**
   - Preencha Nome Completo, CPF (ex.: `123.456.789-00`), WhatsApp (ex.: `(38) 99988-7766`) e Endereço Completo.
   - Clique em **"Revisar Termo e Assinar"**.
5. **Passo 3 de 3 — Termo e Assinatura Manuscrita Digital:**
   - Marque o aceite das cláusulas de guarda responsável.
   - **Desenhe sua assinatura** com o mouse ou dedo no quadro de assinatura digital (`canvas`).
   - Clique em **"Confirmar Adoção e Assinar Termo"**.
6. **Validação do Resultado:**
   - O sistema exibe o protocolo gerado no MySQL (ex.: `TERMO-2026-0196`) e o **Hash Criptográfico SHA-256** de autenticidade.
   - Clique em **"Visualizar / Imprimir 2ª Via do Termo"** para abrir o documento oficial com a sua assinatura desenhada.
   - Ao voltar para a tela inicial ou recarregar o Cercadinho `#01`, a **Pipoca** não aparece mais como disponível (seu status no banco mudou para `ADOTADO` e ela foi removida da baia).

---

### Cenário 2: Catálogo Público de Adoção (Busca e Filtros)

**Objetivo:** Validar a consulta unificada de animais na feira e em lares temporários.

1. Na tela inicial, clique em **"Ver catálogo completo de animais"**.
2. Teste os filtros rápidos por espécie (**Cachorros**, **Gatos**) e por porte (**Pequeno**, **Médio**, **Grande**).
3. Digite no campo de busca o nome de um pet ou característica (ex.: `Caramelo` ou `castrado`).
4. Clique em **"Conhecer história e adotar"** em qualquer card para abrir a ficha completa e iniciar o fluxo de adoção.

---

### Cenário 3: Apadrinhamento de Cotas via Pix (EMV BR Code / CRC16) + Reflexo Contábil

**Objetivo:** Verificar a geração de payload Pix real, o progresso das cotas e a atualização automática do caixa na Prestação de Contas Mensal.

1. Na barra de navegação inferior (`BottomNavBar`), clique em **"Doar / Cotas"** (ou no card *"Apadrinhar ração e vacinas"* na Home).
2. Escolha uma cota existente (ex.: **"Saco de Ração Super Premium 15kg"** — `R$ 135,00`).
3. Clique em **"Apadrinhar esta cota"**:
   - Escolha a quantidade de cotas (ex.: `2 cotas` = `R$ 270,00`) e a modalidade (**Padrinho mensal** ou **Cota única**).
   - Clique em **"Copiar código Pix da cota"** (o payload segue o padrão oficial do Banco Central `000201...6304XXXX` com CRC16-CCITT).
   - Preencha seu nome (ex.: `João Apoiador`) e WhatsApp opcional e clique em **"Já fiz o Pix · Registrar apoio"**.
4. **Validação Cruzada no Banco de Dados:**
   - A barra de progresso da cota sobe imediatamente (ex.: de `14/20` para `16/20`) e seu nome aparece na lista de padrinhos da cota.
   - Volte e abra a **"Prestação de Contas Mensal"** (mês **Nov/2026**):
     - O **Total Arrecadado**, o **Saldo em Caixa** e o **Número de Apoiadores** aumentaram automaticamente!
     - Na aba/lista de **Entradas Auditadas**, aparece o lançamento: `Apadrinhamento: 2x Saco de Ração Super Premium 15kg (João Apoiador)`.

---

### Cenário 4: Prestação de Contas Mensal e Auditoria de Notas Fiscais

**Objetivo:** Testar a transparência financeira, filtros por mês e conferência de cupons fiscais.

1. Na tela inicial, na seção **"Transparência e Ajuda"**, clique em **"Ver Prestação de Contas Completa"**.
2. Alterne entre os meses no seletor superior: **Nov/2026**, **Out/2026** e **Set/2026** — observe que todos os saldos, gráficos de destinação (Ração, Clínica/Castração, Medicamentos e `0%` de taxas) e notas fiscais mudam dinamicamente.
3. Filtre os gastos por categoria (**Ração e Nutrição**, **Clínica e Castração**, **Medicamentos**).
4. Clique em **"Ver cupom fiscal / itens da nota"** em qualquer despesa para inspecionar o CNPJ do fornecedor, número da NF-e/NFC-e, responsável pela conferência e itens detalhados.

---

### Cenário 5: Jornada Pós-Adoção (15 Dias), Pet Check-in e SOS Pré-Devolução

**Objetivo:** Testar o acompanhamento preventivo pós-adoção e a retenção contra devoluções.

1. Na tela inicial, clique no card **"Adotou recentemente? Guia dos Primeiros 15 Dias e Check-in"**.
2. Navegue pelas 3 fases da jornada (**Dias 1 a 3**, **Dias 4 a 7**, **Dias 8 a 15**) e marque tarefas do checklist interativo.
3. **Teste A — Enviar Pet Check-in Rápido:**
   - Na seção de Check-in, informe o nome do pet (ex.: `Luna`), seu nome, o dia pós-adoção (ex.: `Dia 4`), marque como está a adaptação (*"Tudo ótimo"* ou *"Precisa de atenção"*), selecione os destaques e clique em **"Enviar Check-in para a ONG"**.
4. **Teste B — Triagem de Crise e Alerta SOS Pré-Devolução:**
   - Role até a seção **"Está enfrentando dificuldades na adaptação?"**.
   - Selecione o motivo da crise (ex.: *"Choro noturno ou ansiedade"* ou *"Convívio difícil com outro pet"*).
   - Leia o **Guia de Orientação Imediata** exibido automaticamente pelo sistema.
   - Caso a orientação não resolva, preencha seus dados no formulário de apoio e clique em **"Acionar SOS · Solicitar ajuda da equipe"**.

---

### Cenário 6: Cadastro Público de Novo Lar Temporário

**Objetivo:** Permitir que moradores se voluntariem como Lar Temporário e apareçam imediatamente no painel de vagas da equipe.

1. Na tela inicial, clique em **"Oferecer Lar Temporário"** (na seção de Como Ajudar).
2. Preencha:
   - Nome do espaço (ex.: `Lar da Juliana`), seu nome, bairro (ex.: `Ibituruna`), WhatsApp, capacidade máxima de animais (ex.: `2 vagas`).
   - Selecione as tags de perfil (ex.: `Gatos`, `Porte pequeno`, `Pós-operatório`).
3. Clique em **"Enviar cadastro de Lar Temporário"**.

---

### Cenário 7: Área Restrita da Equipe (Login Estrito, Aprovação de Novos Membros e Administração)

**Objetivo:** Validar a autenticação estrita, a aprovação ou recusa de solicitações de primeiro acesso e todos os módulos operacionais da ONG.

1. Na barra inferior, clique em **"Equipe"** (ou no botão *"Equipe"* no topo da Home).
2. **Teste A — Solicitar Primeiro Acesso como Novo Voluntário:**
   - Clique em **"Primeiro acesso · Crie seu PIN de 4 números"**.
   - Informe seu Nome Completo (ex.: `Carlos Eduardo`), Atribuição (`Voluntário · Feira`), um novo WhatsApp (ex.: `(38) 99111-2233`) e um PIN de 4 dígitos (ex.: `2580`) e envie.
   - Tente fazer login com `(38) 99111-2233` e PIN `2580` antes da aprovação: o sistema **bloqueará o acesso** avisando que sua solicitação ainda aguarda aprovação de um administrador.
3. **Teste B — Entrar como Administrador e Aprovar/Recusar o Novo Membro:**
   - Faça login com as credenciais oficiais de Administrador semeadas no MySQL:
     - **DDI:** `+55`
     - **Telefone:** `(38) 99754-6258` (`38997546258`)
     - **PIN:** `4357`
   - No **Menu da Equipe**, veja o primeiro item de Operações: **"Equipe e solicitações de acesso"** com o contador de pendências em destaque.
   - **Aba Solicitações:** clique em **"Aceitar como membro"** (ou **"Recusar"**). Ao aceitar, o novo voluntário é salvo na tabela `staff_members` com PIN protegido por SHA-256 e já pode fazer login.
   - **Aba Membros ativos (CRUD da Equipe):** liste todos os membros ativos, edite nome/atribuições, redefina o PIN de 4 dígitos ou remova o acesso (com modal de confirmação e proteção contra auto-exclusão ou remoção do último administrador).
   - **Persistência de Sessão:** recarregue a página (`F5`) enquanto logado na área restrita — a sessão e o token Bearer permanecem ativos no `sessionStorage` até você clicar em **Sair**.
4. Dentro do **Menu da Equipe**, teste cada um dos módulos administrativos (todas as exclusões exigem confirmação via modal `ConfirmDialog`):

#### 7.1. Alertas Pós-Adoção e SOS
- Veja o **Alerta SOS** e o **Pet Check-in** que você enviou no *Cenário 5*.
- Clique em **"Chamar no WhatsApp"**, **"Marcar como acolhido"** (`PATCH /api/post-adoption/sos-alerts/{id}/resolve`) ou **Excluir** registro (`DELETE /api/post-adoption/sos-alerts/{id}` e `DELETE /api/post-adoption/check-ins/{id}`).

#### 7.2. Cadastrar Animal Resgatado (CRUD Completo)
- Clique em **"Cadastrar Animal Resgatado"**.
- Preencha nome (ex.: `Bolota`), espécie (`Cachorro`), sexo (`Macho`), porte (`Porte médio`), peso (`9,0 kg`), história do resgate e itens de saúde.
- Teste também **Editar** e **Excluir** qualquer animal cadastrado (a exclusão remove com segurança vínculos em lares temporários, baias da feira e registros relacionados no MySQL).

#### 7.3. Gestão de Lares Temporários (CRUD Completo)
- Abra **"Lares Temporários"**.
- Veja o novo lar que você cadastrou no *Cenário 6* (`Lar da Juliana`).
- Teste **Criar**, **Editar**, **Excluir** lar temporário e **Alocar / Desalocar** animais da base (`POST/DELETE /api/foster-homes/{id}/allocations`).

#### 7.4. Gestão da Feira por QR Code, Totem de Impressão e Termos Assinados (CRUD Completo)
- Abra **"Feira de Adoção (QR Code)"**.
- **Aba Cercadinhos / Baias:**
  - Teste **Criar**, **Editar** e **Excluir** cercadinhos (`POST/PUT/DELETE /api/fair/pens`), bem como **Adicionar**, **Editar diferenciação** e **Remover** animais de uma baia.
  - Clique em **"Gerar QR Code / Totem da Baia"** para abrir o modal com o QR Code ISO/IEC 18004 real pronto para impressão.
- **Aba Adotados & Termos (`GET /api/fair/adoptions`):**
  - Veja os animais adotados iniciais (**Bento** e **Nina**) e o animal que você adotou no *Cenário 1* (**Pipoca**).
  - Clique em **"Ver Termo Assinado"** para conferir o protocolo, o hash SHA-256, as respostas de conforto do lar e a assinatura digital salva no MySQL.

#### 7.5. Lançamentos Financeiros: Novos Meses, Despesas e Entradas (CRUD Completo)
- No Menu da Equipe, clique em **"Lançar despesa"** (Lançamentos financeiros).
- **Abrir novo mês contábil:** clique em **`+ Novo mês`**, selecione a competência (ex.: `2026-12`) e o saldo transportado; o novo mês entra imediatamente no topo da Prestação de Contas.
- **Aba Despesas (Saídas):** lance, **edite** ou **exclua** notas fiscais (`POST/PUT/DELETE /api/finance/transparency/expenses`).
- **Aba Entradas / Doações:** lance, **edite** ou **exclua** entradas manuais de doações (`POST/PUT/DELETE /api/finance/transparency/incomes`). Todos os saldos e gráficos são recalculados no MySQL automaticamente.

#### 7.6. Apadrinhar Campanhas / Cotas (CRUD Completo)
- No Menu da Equipe, clique em **"Cotas de apadrinhamento"**.
- Crie uma nova campanha/cota, **edite** valor ou meta, ou **exclua** uma campanha com confirmação (`POST/PUT/DELETE /api/finance/quotas`).

#### 7.7. Personalização White-Label da ONG (`Personalizar ONG`)
- No Menu da Equipe, clique em **"Personalizar ONG"**.
- Altere a **paleta de cores**, **Nome da ONG**, **subtítulo**, **cidade/UF**, **chave Pix** e escolha um ícone ou faça **upload do logo próprio** (que substitui automaticamente também o **favicon** da aba do navegador).
- Confira que o nome, ícone e **QR Code Pix EMV** são atualizados automaticamente na Home, Ajuda, Prestação de Contas e Cotas.

#### 7.8. Bot do Telegram (Automação de Cupons Fiscais via OCR)
- No Menu da Equipe, clique em **"Bot Telegram (Cupons)"**.
- Adicione ou remova voluntários autorizados a enviar fotos de notas fiscais no Telegram.
- Clique no botão **"Simular recebimento de cupom fiscal via Bot"** (`POST /api/finance/telegram-bot/simulate-ocr`):
  - O back-end simula a leitura OCR de uma NFC-e enviada no Telegram (`R$ 840,00` — AgroPet Norte) e publica automaticamente no mês mais recente da Prestação de Contas com a tag `TELEGRAM_BOT_OCR`.

#### 7.9. Restaurar Dados Iniciais de Demonstração (Reset Completo do MySQL)
- No rodapé do **Menu da Equipe**, clique em **"Restaurar dados iniciais de demonstração"** e confirme.
- O front-end aciona `POST /api/staff/reset-demo` autenticado com o Bearer Token, fazendo o back-end limpar todas as tabelas e rodar o `DataSeeder` novamente.

---

## 4. Testando os Endpoints Diretamente via Terminal (PowerShell) ou Swagger

Se desejar testar o Back-end isoladamente sem passar pelo Front-end, você pode usar o **Swagger UI** em `http://localhost:8080/swagger-ui.html` ou executar os comandos abaixo no PowerShell:

### 4.1. Testar Healthcheck e Status do MySQL
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/health" -Method Get | ConvertTo-Json
```

### 4.2. Testar Webhook Real do Bot do Telegram (`POST /api/finance/telegram-bot/webhook`)

**A) Simular voluntário enviando comando `/vincular` no chat do Bot:**
```powershell
$pairPayload = @{
  message = @{
    from = @{ username = "carlos_voluntario"; first_name = "Carlos Eduardo" }
    chat = @{ id = "918273645" }
    text = "/vincular VOLUNTARIAD-2026-FIN"
  }
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Uri "http://localhost:8080/api/finance/telegram-bot/webhook" -Method Post -ContentType "application/json" -Body $pairPayload | ConvertTo-Json
```

**B) Simular voluntário enviando foto de cupom fiscal com legenda de valor no Telegram:**
```powershell
$receiptPayload = @{
  message = @{
    from = @{ username = "coordenacao_pet"; first_name = "Coordenação VoluntariadPET" }
    chat = @{ id = "549182301" }
    caption = "Compra emergencial medicamentos e vermifugos R$ 315,50"
  }
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Uri "http://localhost:8080/api/finance/telegram-bot/webhook" -Method Post -ContentType "application/json" -Body $receiptPayload | ConvertTo-Json
```

### 4.3. Autenticar como Equipe (Obter Bearer Token) e Resetar o MySQL via API
```powershell
$login = Invoke-RestMethod -Uri "http://localhost:8080/api/staff/login" -Method Post -ContentType "application/json" -Body '{"ddi":"+55","phone":"38997546258","pin":"4357"}'
$headers = @{ Authorization = "Bearer $($login.token)" }

# Listar membros ativos (rota protegida: retorna 401 sem o header Authorization)
Invoke-RestMethod -Uri "http://localhost:8080/api/staff/members" -Method Get -Headers $headers | ConvertTo-Json

# Resetar o banco de dados de demonstração
Invoke-RestMethod -Uri "http://localhost:8080/api/staff/reset-demo" -Method Post -Headers $headers | ConvertTo-Json
```

---

## 5. Como Encerrar ou Reiniciar os Containers

- **Parar os containers mantendo os dados salvos no volume do MySQL:**
  ```powershell
  cd C:\projects\VoluntariadPET\back-end
  docker compose down
  ```
- **Parar os containers e apagar completamente o volume do MySQL do zero:**
  ```powershell
  cd C:\projects\VoluntariadPET\back-end
  docker compose down -v
  ```
