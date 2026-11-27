# Decisões de Arquitetura, Fluxo e Refinamento — VoluntariadPET (Front-end)

> **Status:** Aprovado via alinhamento interativo (`/grill-me`)  
> **Escopo:** Correção de lacunas de fluxo público/administrativo, sincronização de estado, QR Codes reais, transparência financeira e experiência mobile.

---

## Resumo Executivo

Durante a auditoria do código-fonte de `front-end/` e cruzamento com a proposta de valor do **VoluntariadPET**, foram identificados **7 pontos estruturais** que precisavam ser definidos para fechar o ciclo completo entre **Visitante/Adotante**, **Apoiador/Padrinho** e **Equipe da ONG (Admin)**.

Abaixo estão documentadas as decisões oficiais aprovadas para implementação.

---

## 1. Fluxo Público de Adoção na Home e Catálogo de Animais

### Contexto Atual
- Na Home (`src/components/HeroSection.jsx`), o botão principal **"Ver animais para adoção"** apenas rola a página até a seção `"Na feira de adoção hoje"`.
- Os cards da seção `"Na feira de adoção hoje"` (`src/components/PetFairCard.jsx`) não possuem ação de clique, impedindo que o visitante da Home abra a história do pet ou inicie a adoção.

### Decisão Aprovada
1. **Cards Clicáveis na Home:** Clicar em qualquer animal da seção `"Na feira de adoção hoje"` (ou na aba inferior `"Adotar"`) abrirá diretamente a experiência em **tela inteira de "Ver história e adotar em 3 passos"** daquele animal.
2. **Tela Pública de Catálogo de Adoção:** Clicar no botão principal do Hero (**"Ver animais para adoção"**) ou na aba `"Adotar"` da `BottomNavBar` abrirá uma tela pública dedicada listando **todos os animais disponíveis para adoção**, contendo:
   - Filtros rápidos por espécie (**Todos**, **Cachorros**, **Gatos**) e destaque para **"Na feira hoje"**.
   - Indicação clara da localização atual de cada animal (se está em um **Cercadinho da Feira** com sua identificação visual ou acolhido em **Lar Temporário**).

---

## 2. Sincronização Unificada de Animais (Admin ↔ Lares Temporários ↔ Feira ↔ Home)

### Contexto Atual
- `src/components/AdoptionFairQrPage.jsx` mantinha estados locais isolados (`INITIAL_RESCUED_ANIMALS`, `INITIAL_FAIR_PENS`, `INITIAL_FAIR_ADOPTED_PETS`), desconectados do estado global em `src/App.jsx`.
- Um animal recém-cadastrado em `"Cadastrar animal resgatado"` não aparecia para ser alocado nos cercadinhos da feira, e uma adoção concluída não atualizava a vitrine nem o contador da Home.

### Decisão Aprovada
1. **Fonte Única de Verdade no `App.jsx`:** Elevar os estados de `fairPens` (cercadinhos da feira) e `adoptedPets` (animais adotados com termos assinados) para `src/App.jsx`, compartilhando a mesma base `rescuedAnimals`.
2. **Reflexo Imediato entre Módulos:**
   - Todo animal cadastrado em **Equipe → Cadastrar animal resgatado** ou **Lares Temporários** fica imediatamente disponível para ser adicionado a um cercadinho em **Feiras e totens QR Code**.
   - A seção **"Na feira de adoção hoje"** na Home e o contador de animais disponíveis passam a refletir dinamicamente os animais reais das baias e da base ativa.
   - Assim que um animal é adotado (seja via QR Code do cercadinho, catálogo público ou baixa rápida pela equipe), ele é removido das listas de disponíveis e transferido para a lista de **Adotados (com Termo e Hash SHA-256)**.

---

## 3. Fluxo de Adoção em 3 Passos no Catálogo Público

### Contexto Atual
- O fluxo em tela inteira de 3 etapas (*1. Seus dados → 2. Seu lar → 3. Termo de Responsabilidade + Assinatura com o dedo + Hash SHA-256*) existia apenas dentro de `FairPenScannedPage.jsx`.

### Decisão Aprovada
1. **Padronização da Adoção Digital em 3 Passos:** Qualquer animal disponível no catálogo público (esteja ele presencialmente em uma baia da feira ou acolhido em Lar Temporário) utilizará o **mesmo fluxo completo em tela inteira de 3 etapas**:
   - Exibição da história completa do resgate, selo/checklist sanitário e localização atual (Baia da Feira ou Lar Temporário).
   - Etapa 1: Dados do adotante (Nome completo, CPF, WhatsApp e Endereço).
   - Etapa 2: Questionário de conforto e segurança do lar (tipo de moradia, proteção contra fugas, outros animais e acomodação).
   - Etapa 3: Aceite das cláusulas, assinatura biométrica com o dedo na tela e selagem com **Hash SHA-256 de imutabilidade**.
   - Pós-confirmação: Botão direto para abrir a **Jornada de Adaptação (Dias 1 a 15)**.

---

## 4. QR Code Real (ISO/IEC 18004) nos Totens da Feira e Deep Link via URL (`?baia=XX`)

### Contexto Atual
- Enquanto o QR Code do Pix utiliza codificação real **ISO/IEC 18004** (`buildRealQrCodeMatrix`), o Totem impresso dos cercadinhos (`FairPenQrTotemModal.jsx`) ainda usava uma matriz simulada de 21x21 (`buildQrMatrix`) que não podia ser decodificada por câmeras reais.
- Além disso, o app não lia parâmetros de URL ao carregar.

### Decisão Aprovada
1. **QR Code Real nos Totens da Feira:** Substituir o gerador do totem em `FairPenQrTotemModal.jsx` (tanto na visualização em tela quanto no PDF de impressão `140mm x 140mm`) pelo codificador **ISO/IEC 18004 (`buildRealQrCodeMatrix`)**.
2. **URL Real Escaneável (`?baia=XX`):** O QR Code de cada cercadinho codificará a URL real da aplicação com o parâmetro do cercadinho (ex.: `${window.location.origin}/?baia=01`).
3. **Abertura Automática ao Escanear (Deep Link):** Ao iniciar a aplicação (`App.jsx`), caso exista `?baia=XX` na URL, o sistema abrirá automaticamente a **Ficha Pública do Cercadinho** correspondente para o visitante na feira.

---

## 5. Gestão Completa de Alertas SOS no Painel Pós-Adoção da Equipe

### Contexto Atual
- O badge vermelho em `"Alertas pós-adoção"` no menu da Equipe (`StaffMenuPage.jsx`) exibia um valor estático (`POST_ADOPTION_ALERTS_COUNT = 3`).
- A equipe não possuía uma ação para concluir/dar baixa em um alerta SOS após acolher o tutor.

### Decisão Aprovada
1. **Contador Dinâmico no Menu da Equipe:** O badge vermelho do item `"Alertas pós-adoção"` em `StaffMenuPage.jsx` passará a exibir dinamicamente `sosAlerts.length` (ocultando o badge ou mostrando `0` quando todos os casos estiverem resolvidos).
2. **Baixa de Caso Acolhido:** Em `PostAdoptionAlertsPage.jsx`, cada card de Alerta SOS terá, além do botão `"Acolher tutor"` (WhatsApp), o botão **"Marcar como acolhido / resolvido"**, que conclui o alerta ativo, move o registro para o histórico de acompanhamentos realizados e reduz imediatamente o contador de pendências da equipe.

---

## 6. Integração Financeira: Cotas Apadrinhadas → Transparência + Foto do Cupom Fiscal

### Contexto Atual
- Quando um apoiador confirma o apadrinhamento de uma cota em `SponsorshipQuotasPage.jsx`, o progresso da cota aumenta, mas o valor não entrava nas `"Entradas registradas no mês"` da tela de Transparência (`MonthlyAccountabilityPage.jsx`).
- Quando o administrador anexa a foto de um cupom fiscal em `LaunchExpensePage.jsx` (`receiptPhoto`), essa imagem não era exibida dentro do modal `"Ver itens da nota"` na Transparência.

### Decisão Aprovada
1. **Cotas Alimentam a Prestação de Contas em Tempo Real:** Ao confirmar o pagamento de uma Cota de Apadrinhamento, o sistema registrará automaticamente uma nova entrada financeira no mês vigente (`Nov/2026`) no Painel da Transparência, somando o valor em **"Doações recebidas"**, atualizando o **"Saldo atual em conta"** e incrementando o contador de apoiadores.
2. **Exibição da Foto do Cupom Fiscal Auditável:** No modal `"Ver itens da nota"` em `MonthlyAccountabilityPage.jsx`, sempre que o lançamento possuir `receiptPhoto`, a imagem da nota/cupom fiscal será exibida para conferência visual pública ao lado dos itens discriminados e do CNPJ do fornecedor.

---

## 7. Persistência no Navegador (`localStorage`) e Suporte ao Botão Voltar Mobile (`History API`)

### Contexto Atual
- Todos os estados ficavam apenas em memória (`useState`), perdendo cadastros, adoções, termos assinados e despesas ao recarregar a página (`F5`).
- O botão físico/gesto de **"Voltar"** do celular fechava o site em vez de retornar para a tela anterior dentro da aplicação.

### Decisão Aprovada
1. **Persistência Automática em `localStorage`:** Persistir os estados centrais da aplicação (`rescuedAnimals`, `fosterHomes`, `fairPens`, `adoptedPets`, `sponsorshipQuotas`, `transparencyReports`, `sosAlerts`, `recentChecks`, `staffProfile`) no `localStorage`, garantindo que cadastros, assinaturas e lançamentos permaneçam salvos mesmo após recarregar a página ou abrir o link de um QR Code.
2. **Botão de Reset para Demonstração:** Incluir no rodapé do menu da Equipe (`StaffMenuPage.jsx`) uma ação discreta **"Restaurar dados iniciais de demonstração"** para limpar o `localStorage` quando desejado em testes e apresentações.
3. **Integração com o Histórico do Navegador (`History API`):** Sincronizar as transições de `activeView` com `window.history.pushState` e o evento `popstate`, permitindo que o gesto/botão **"Voltar"** do Android, iOS e navegador retorne naturalmente para a tela anterior da aplicação.

---

## Matriz de Arquivos Impactados na Próxima Etapa de Implementação

| Arquivo | Ação Planejada |
| :--- | :--- |
| `src/App.jsx` | Unificar estados (`fairPens`, `adoptedPets`), persistência em `localStorage`, leitura de `?baia=XX`, integração com `History API` e conexão de cotas com entradas da transparência. |
| `src/components/PublicAdoptionCatalogPage.jsx` *(Novo)* | Tela pública de catálogo de adoção com filtros (*Todos*, *Cachorros*, *Gatos*, *Na feira hoje*), status de localização e fluxo completo de adoção em 3 etapas. |
| `src/components/AdoptionFairSection.jsx` & `PetFairCard.jsx` | Tornar os cards da Home interativos/clicáveis, abrindo diretamente a história e adoção em 3 passos do pet selecionado. |
| `src/components/AdoptionFairQrPage.jsx` | Consumir `pens`, `adoptedPets` e `baseAnimals` unificados vindos do `App.jsx`. |
| `src/components/FairPenQrTotemModal.jsx` | Usar `buildRealQrCodeMatrix` (ISO/IEC 18004) com a URL real `${window.location.origin}/?baia=${pen.number}` na tela e no PDF. |
| `src/components/StaffMenuPage.jsx` | Receber `sosAlertsCount` dinâmico e adicionar botão de restaurar dados de demonstração. |
| `src/components/PostAdoptionAlertsPage.jsx` | Adicionar botão `"Marcar como acolhido / resolvido"` nos cards de alerta SOS. |
| `src/components/MonthlyAccountabilityPage.jsx` | Exibir `selectedReceipt.receiptPhoto` dentro do modal `"Ver itens da nota"`. |
