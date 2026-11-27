# Modelo de Domínio, Classes e Relacionamentos — VoluntariadPET (Visão Macro para Back-end)

> **Objetivo:** Este documento apresenta a arquitetura macro de domínio do **VoluntariadPET** em **PlantUML**, mapeando todas as classes, atributos, métodos de negócio, enums e relacionamentos (`1:1`, `1:N`, `N:M`, composição e agregação) extraídos diretamente das funcionalidades já consolidadas no front-end.

---

## 1. Diagrama de Classes Completo (PlantUML)

```plantuml
@startuml VoluntariadPET_Class_Diagram
!theme plain
skinparam linetype ortho
skinparam classAttributeIconSize 0
skinparam roundcorner 8
skinparam shadowing false
skinparam packageStyle rectangle

title VoluntariadPET — Diagrama de Classes e Relacionamentos (Visão Macro)

' =========================================================
' 1. PACOTE: AUTENTICAÇÃO E EQUIPE (ADMIN / VOLUNTÁRIOS)
' =========================================================
package "1. Equipe & Autenticação" #F5F5F4 {
  enum AccessRequestStatus {
    PENDENTE
    APROVADO
    RECUSADO
  }

  class StaffMember {
    +id: UUID
    +name: String
    +roles: String
    +photoUrl: String?
    +ddi: String = "+55"
    +phone: String
    +whatsappNumber: String
    +pinHash: String
    +isActive: Boolean
    +createdAt: DateTime
    --
    +authenticate(pin: String): Boolean
    +updateProfile(name: String, roles: String, photoUrl: String?): void
    +resetPin(newPin: String): void
  }

  class StaffAccessRequest {
    +id: UUID
    +ddi: String
    +phone: String
    +requestType: String <<PRIMEIRO_ACESSO | RECUPERACAO_PIN>>
    +status: AccessRequestStatus
    +requestedAt: DateTime
    +reviewedByStaffId: UUID?
  }
}

' =========================================================
' 2. PACOTE: ANIMAIS RESGATADOS & SELO SANITÁRIO
' =========================================================
package "2. Animais & Selo Sanitário" #ECFDF5 {
  enum AnimalSpecies {
    CACHORRO
    GATO
  }

  enum AnimalSex {
    FEMEA
    MACHO
  }

  enum AnimalSize {
    PORTE_PEQUENO
    PORTE_MEDIO
    PORTE_GRANDE
  }

  enum AnimalStatus {
    ACOLHIDO_LT
    NA_FEIRA
    ADOTADO
  }

  class RescuedAnimal {
    +id: UUID
    +name: String
    +species: AnimalSpecies
    +sex: AnimalSex
    +size: AnimalSize
    +weight: String?
    +photoUrl: String?
    +story: Text
    +healthChecklist: List<String>
    +status: AnimalStatus
    +createdAt: DateTime
    --
    +markAsAdopted(): void
    +updateHealthChecklist(items: List<String>): void
  }
}

' =========================================================
' 3. PACOTE: LARES TEMPORÁRIOS (LT) & ALOCAÇÕES
' =========================================================
package "3. Lares Temporários (LT)" #FEF3C7 {
  class FosterHome {
    +id: UUID
    +name: String
    +volunteerName: String?
    +neighborhood: String
    +capacity: Integer
    +occupied: Integer
    +isSpecial: Boolean
    +phoneDisplay: String
    +whatsappNumber: String
    +notes: Text?
    +createdAt: DateTime
    --
    +getFreeSlots(): Integer
    +hasVacancy(): Boolean
    +allocateAnimal(animal: RescuedAnimal, supplies: String): FosterAllocation
    +releaseSlot(animalId: UUID): void
  }

  class FosterTag {
    +id: UUID
    +label: String
    +isSpecial: Boolean
  }

  class FosterAllocation {
    +id: UUID
    +fosterHomeId: UUID
    +animalId: UUID
    +suppliesProvided: String?
    +allocatedAt: DateTime
    +releasedAt: DateTime?
    +isActive: Boolean
  }
}

' =========================================================
' 4. PACOTE: FEIRA DE ADOÇÃO, TOTENS QR CODE & TERMO SHA-256
' =========================================================
package "4. Feira de Adoção & Termo Digital" #E0F2FE {
  class FairPen {
    +id: UUID
    +number: String
    +name: String?
    +qrCodeUrl: String
    +createdAt: DateTime
    --
    +getScannableUrl(origin: String): String
    +generateQrCodeMatrix(): Boolean[][]
    +addAnimal(animal: RescuedAnimal, differentiation: String): FairPenAnimal
    +removeAnimal(animalId: UUID): void
  }

  class FairPenAnimal {
    +id: UUID
    +fairPenId: UUID
    +animalId: UUID
    +differentiation: String
    +addedAt: DateTime
  }

  class AdoptionRecord {
    +id: UUID
    +animalId: UUID
    +originPenId: UUID?
    +originLocationLabel: String
    +differentiationSnapshot: String
    +adoptedAt: DateTime
  }

  class AdoptionTerm {
    +id: UUID
    +adoptionRecordId: UUID
    +protocol: String <<TERMO-YYYY-NNNN>>
    +adopterName: String
    +adopterCpf: String
    +adopterPhone: String
    +adopterAddress: String
    +staffResponsibleName: String
    +acceptedClauses: Boolean
    +signatureDataUrl: Text
    +verificationHash: String <<SHA-256 (64 hex)>>
    +healthSummarySnapshot: String
    +signedAt: DateTime
    --
    +computeCanonicalSha256(): String
    +verifyIntegrity(): Boolean
  }

  class HomeComfortAssessment {
    +id: UUID
    +adoptionTermId: UUID
    +housingType: String
    +escapeSafety: String
    +otherAnimals: String
    +environment: String
  }
}

' =========================================================
' 5. PACOTE: PÓS-ADOÇÃO, JORNADA 15 DIAS, CHECK-IN & SOS
' =========================================================
package "5. Pós-Adoção, Check-in & Socorro Pré-Devolução" #FCE7F3 {
  enum SosAlertStatus {
    PENDENTE
    ACOLHIDO_RESOLVIDO
  }

  class PetCheckIn {
    +id: UUID
    +animalId: UUID?
    +petName: String
    +tutorName: String
    +adoptionDay: Integer <<3 | 7 | 15 | 30>>
    +statusBadge: String
    +isAttentionRequired: Boolean
    +highlights: List<String>
    +photoUrl: String?
    +note: Text
    +sentAt: DateTime
  }

  class PreReturnSosAlert {
    +id: UUID
    +animalId: UUID?
    +petName: String
    +petInfo: String
    +adoptionDay: Integer
    +tutorName: String
    +phoneDisplay: String
    +whatsappNumber: String
    +crisisCategory: String
    +reason: Text
    +triedAutomatedGuidance: Boolean
    +status: SosAlertStatus
    +reportedAt: DateTime
    +resolvedAt: DateTime?
    +resolvedByStaffId: UUID?
    --
    +markAsResolved(staff: StaffMember): PetCheckIn
    +buildTutorWhatsAppSupportUrl(): String
  }

  class AdoptionJourneyPhase {
    +id: String <<days-1-3 | days-4-7 | days-8-15>>
    +rangeBadge: String
    +title: String
    +subtitle: String
    +goldenRule: String
    +checklistTasks: List<String>
  }
}

' =========================================================
' 6. PACOTE: FINANCEIRO, PIX EMV, COTAS, TRANSPARÊNCIA & BOT
' =========================================================
package "6. Financeiro, Cotas, Transparência & Bot Telegram" #F3E8FF {
  enum ExpenseCategoryKey {
    RACAO
    MEDICAMENTOS
    VETERINARIO
  }

  enum SponsorshipFrequency {
    COTA_UNICA
    PADRINHO_MENSAL
  }

  class SponsorshipQuota {
    +id: UUID
    +categoryKey: String
    +categoryLabel: String
    +title: String
    +impactSummary: String
    +description: Text
    +quotaValue: Decimal
    +totalQuotas: Integer
    +sponsoredQuotas: Integer
    +txidPrefix: String
    +createdAt: DateTime
    --
    +getProgressPercent(): Integer
    +getRemainingQuotas(): Integer
    +buildPixBrCode(quantity: Integer): String
  }

  class QuotaSponsorContribution {
    +id: UUID
    +quotaId: UUID
    +sponsorName: String
    +sponsorPhone: String?
    +quantity: Integer
    +totalAmount: Decimal
    +frequency: SponsorshipFrequency
    +contributedAt: DateTime
  }

  class MonthlyTransparencyReport {
    +id: String <<YYYY-MM>>
    +shortLabel: String <<Nov/2026>>
    +monthLabel: String <<Novembro de 2026>>
    +previousBalance: Decimal
    +totalIncome: Decimal
    +totalExpenses: Decimal
    +currentBalance: Decimal
    +donorsCount: Integer
    +animalsHelpedCount: Integer
    +bankFeesTotal: Decimal = 0.00
    +updatedAt: DateTime
    --
    +recalculateSummary(): void
    +getAllocationBreakdown(): List<AllocationBreakdownItem>
  }

  class ExpenseRecord {
    +id: UUID
    +reportMonthId: String
    +date: Date
    +categoryKey: ExpenseCategoryKey
    +categoryLabel: String
    +title: String
    +supplierName: String
    +supplierCnpj: String
    +invoiceCode: String <<NF-e / NFC-e / NFS-e>>
    +destination: String
    +amount: Decimal
    +verifiedBy: String
    +receiptPhotoUrl: String?
    +receiptItems: List<String>
    +sourceChannel: String <<ADMIN_MANUAL | TELEGRAM_BOT_OCR>>
  }

  class IncomeRecord {
    +id: UUID
    +reportMonthId: String
    +date: Date
    +source: String
    +note: String
    +amount: Decimal
    +quotaContributionId: UUID?
  }

  class TelegramBotConfig {
    +id: UUID
    +botUsername: String
    +botTokenEncrypted: String
    +groupChatId: String
    +webhookUrl: String
    +autoOcrEnabled: Boolean
    +autoPublishTransparency: Boolean
    +requireSefazKeyValidation: Boolean
    +defaultCategoryKey: ExpenseCategoryKey
    +pairingCommandCode: String
  }

  class TelegramAuthorizedSender {
    +id: UUID
    +botConfigId: UUID
    +volunteerName: String
    +telegramUsername: String
    +telegramChatId: String
    +role: String
  }
}

' =========================================================
' RELACIONAMENTOS ENTRE OS PACOTES E CLASSES
' =========================================================

' 1. Equipe & Autenticação
StaffMember "1" --> "0..*" StaffAccessRequest : avalia / aprova >
StaffMember "1" --> "0..*" ExpenseRecord : audita / lança >
StaffMember "1" --> "0..*" AdoptionTerm : responsável pela feira >
StaffMember "1" --> "0..*" PreReturnSosAlert : acolhe e resolve >

' 2. Lares Temporários & Animais
FosterHome "1" *-- "1..*" FosterTag : aceita perfis >
FosterHome "1" *-- "0..*" FosterAllocation : possui alocações >
RescuedAnimal "1" -- "0..*" FosterAllocation : é acolhido em <

' 3. Feira de Adoção & Termo Digital
FairPen "1" *-- "0..*" FairPenAnimal : abriga na feira >
RescuedAnimal "1" -- "0..1" FairPenAnimal : exposto como <
RescuedAnimal "1" -- "0..1" AdoptionRecord : resulta em >
FairPen "0..1" -- "0..*" AdoptionRecord : origina adoção >
AdoptionRecord "1" *-- "1" AdoptionTerm : formalizado por >
AdoptionTerm "1" *-- "1" HomeComfortAssessment : contém avaliação do lar >

' 4. Pós-Adoção, Check-in & SOS
AdoptionRecord "1" --> "0..*" PetCheckIn : acompanha adaptação >
AdoptionRecord "1" --> "0..*" PreReturnSosAlert : monitora crises >
PreReturnSosAlert "1" ..> "0..1" PetCheckIn : gera registro ao resolver >

' 5. Financeiro, Cotas, Transparência & Bot Telegram
SponsorshipQuota "1" *-- "0..*" QuotaSponsorContribution : recebe apoios >
QuotaSponsorContribution "1" --> "1" IncomeRecord : gera entrada financeira >
MonthlyTransparencyReport "1" *-- "0..*" ExpenseRecord : comprova saídas >
MonthlyTransparencyReport "1" *-- "0..*" IncomeRecord : registra entradas >
TelegramBotConfig "1" *-- "0..*" TelegramAuthorizedSender : autoriza remetentes >
TelegramBotConfig "1" ..> "0..*" ExpenseRecord : extrai cupom via OCR >

@enduml
```

---

## 2. Mapa de Relacionamentos e Regras de Negócio (Para o Back-end)

### 2.1 Ciclo de Vida do Animal (`RescuedAnimal`)
- **`RescuedAnimal` ↔ `FosterAllocation` (`1:N` histórico, `1:1` ativo):** Um animal resgatado pode passar por um ou mais Lares Temporários ao longo do tempo, mas possui no máximo **1 alocação ativa** (`isActive = true`). Ao ser alocado, incrementa `FosterHome.occupied` e registra os insumos entregues (`suppliesProvided`).
- **`RescuedAnimal` ↔ `FairPenAnimal` (`1:0..1`):** Quando o animal vai para a feira de adoção, ele é vinculado a um cercadinho (`FairPen`) com sua respectiva característica de identificação visual (`differentiation`, ex.: *"Coleira vermelha · Pelagem caramelo"*).
- **`RescuedAnimal` → `AdoptionRecord` → `AdoptionTerm` (`1:1`):** Quando a adoção é confirmada (seja escaneando o QR Code da baia `/?baia=XX`, pelo Catálogo Público ou por baixa rápida da equipe):
  1. O status do animal muda para `ADOTADO`;
  2. Ele é removido automaticamente da baia (`FairPenAnimal`) e/ou libera a vaga no Lar Temporário (`FosterAllocation.isActive = false`, decrementando `FosterHome.occupied`);
  3. É gerado o `AdoptionTerm` imutável contendo os dados do adotante, o `HomeComfortAssessment` (respostas sobre moradia e segurança contra fuga), a imagem da assinatura biométrica (`signatureDataUrl`) e o **`verificationHash` (SHA-256)** calculado sobre o payload canônico.

### 2.2 Ciclo Pós-Adoção e Retenção (`PetCheckIn` & `PreReturnSosAlert`)
- **`AdoptionRecord` → `PetCheckIn` (`1:N`):** O adotante envia atualizações periódicas nos marcos da jornada (**Dia 3**, **Dia 7**, **Dia 15**, **Dia 30**) com foto opcional e destaques de adaptação, que alimentam o painel administrativo.
- **`AdoptionRecord` → `PreReturnSosAlert` (`1:N`):** Caso o adotante acione o botão **"Acionar socorro pré-devolução"** e as 2 orientações do **Pré-Socorro Automatizado** não resolvam, um `PreReturnSosAlert` com status `PENDENTE` é criado.
- **Resolução do SOS (`PreReturnSosAlert.markAsResolved`):** Quando um `StaffMember` acolhe o tutor via WhatsApp e clica em **"Marcar como acolhido / resolvido"**, o alerta muda para `ACOLHIDO_RESOLVIDO`, decrementa o contador de alertas da equipe e gera automaticamente um registro histórico em `PetCheckIn`.

### 2.3 Ciclo Financeiro e Transparência Auditável (`MonthlyTransparencyReport`)
- **`SponsorshipQuota` → `QuotaSponsorContribution` → `IncomeRecord`:** Cada vez que um padrinho confirma o pagamento Pix de uma ou mais cotas (`quantity * quotaValue`), o sistema incrementa `sponsoredQuotas` na campanha e cria automaticamente um `IncomeRecord` vinculado ao `MonthlyTransparencyReport` do mês vigente, somando em `totalIncome`, `currentBalance` e `donorsCount`.
- **`ExpenseRecord` (Manual ou via `TelegramBotConfig`):** Toda despesa lançada (pela tela **Lançar despesa** ou extraída via OCR pelo **Bot do Telegram** a partir de um `TelegramAuthorizedSender`) é vinculada ao `MonthlyTransparencyReport` (`YYYY-MM`), recalculando `totalExpenses`, `currentBalance` e os percentuais de destinação (*Ração e nutrição*, *Medicamentos e vacinas*, *Clínica e castração*), sempre mantendo `bankFeesTotal = 0.00` e exibindo `receiptItems` + `receiptPhotoUrl` no modal de auditoria pública.
