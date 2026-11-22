# Design System — VoluntariadPET (Guia Obrigatório para Agentes de IA)

> **REGRA OBRIGATÓRIA:** Todo agente de IA DEVE ler este documento integralmente antes de criar, alterar ou prototipar qualquer tela, módulo ou componente em `front-end/`. Todas as novas interfaces devem seguir rigorosamente os tokens, padrões visuais, estrutura de layout, acessibilidade e convenções de código abaixo.

---

## 1. Princípios Visuais e Identidade

O **VoluntariadPET** é uma plataforma web **mobile-first** de proteção animal voltada à adoção responsável, lar temporário, apadrinhamento e prestação de contas em tempo real.

- **Estética:** Acolhedora, limpa, confiável e transparente. Fundo neutro claro (`#f5f5f5`), cartões brancos com bordas suaves em tons de pedra (`stone`), cantos generosamente arredondados (`rounded-2xl` / `rounded-xl`) e um único sistema dinâmico de cor de marca (`brand`).
- **White-label por variável de ambiente:** A cor primária da ONG é configurada via `.env` (`cor=#047857`) e injetada em tempo de execução por `src/theme.js` na variável CSS `--brand-color`. **Nunca** fixe valores hexadecimais ou escalas fixas de verde (`emerald-*`, `green-*`, `#047857`) dentro de componentes.
- **Idioma da interface:** 100% **Português do Brasil (`pt-BR`)**, com tom empático, objetivo e transparente.

---

## 2. Stack Técnica e Bibliotecas

Baseado em `front-end/package.json` e `front-end/vite.config.js`:

| Camada | Tecnologia | Observação Obrigatória |
| :--- | :--- | :--- |
| Framework | React `19.x` (JavaScript `.jsx`) | Componentes funcionais com *named exports* (`export function Nome()`), exceto `App`. Não introduzir TypeScript sem solicitação explícita. |
| Bundler | Vite `8.x` | `envPrefix: ['VITE_', 'cor']` — não remover `'cor'`. |
| Estilização | Tailwind CSS `v4` (`@tailwindcss/vite`) | Configurado via `@import "tailwindcss";`, `@theme` e `@theme inline` em `src/index.css`. **Não criar `tailwind.config.js`**. |
| Primitivos UI | `radix-ui` (pacote unificado) | Importar diretamente de `'radix-ui'` (ex.: `import { Dialog } from 'radix-ui'`). Usar Radix para modais, drawers, selects, tabs, tooltips, etc. |
| Ícones | `lucide-react` | Biblioteca exclusiva de ícones. Nunca misturar bibliotecas de ícones ou SVGs manuais desnecessários. |
| Linter | `oxlint` | Executar `npm run lint` e `npm run build` em `front-end/` ao finalizar qualquer módulo. |

---

## 3. Tokens de Cor

### 3.1 Cor Dinâmica da Marca (`brand`)

Definida em `src/index.css` e inicializada por `applyBrandColor()` em `src/main.jsx`:

```css
:root {
  --brand-color: #047857;
  --brand-color-hover: color-mix(in srgb, var(--brand-color) 85%, black);
  --brand-color-soft: color-mix(in srgb, var(--brand-color) 12%, white);
  --brand-color-border: color-mix(in srgb, var(--brand-color) 28%, transparent);
}
```

| Token Tailwind | Variável CSS | Uso Obrigatório |
| :--- | :--- | :--- |
| `brand` | `var(--brand-color)` | Botões primários (`bg-brand`), ícones de destaque (`text-brand`), indicador de aba ativa, localização na feira, foco (`focus:border-brand`, `focus-visible:outline-brand`), ponto de status "Ao vivo". |
| `brand-hover` | `var(--brand-color-hover)` | Estado `:hover` de botões primários (`hover:bg-brand-hover`). |
| `brand-soft` | `var(--brand-color-soft)` | Fundos suaves de containers de ícone, pílula ativa da barra inferior, badges ("Ao vivo") e banners de feedback. |
| `brand-border` | `var(--brand-color-border)` | Borda de badges e banners de feedback em `brand-soft`. |

### 3.2 Escala Neutra (Exclusivamente `stone-*` + Canvas Quente)

**Regra estrita:** Utilize **apenas** a família `stone-*` para neutros. **Nunca** misture `gray-*`, `slate-*`, `zinc-*` ou `neutral-*`.

| Papel Semântico | Valor / Classe | Onde é usado |
| :--- | :--- | :--- |
| Canvas da página (`html`) | `#f5f5f5` (`meta theme-color`) | Fundo global da aplicação. |
| Superfície elevada | `bg-white` | Cards, inputs, modais, botão secundário do header. |
| Superfície translúcida | `bg-white/95 backdrop-blur-md` | `BottomNavBar` fixa. |
| Superfície sutil | `bg-stone-50` | Caixa de chave Pix, hover de action item (`hover:bg-stone-50/70`). |
| Superfície secundária / Placeholder | `bg-stone-100` (`hover:bg-stone-200`) | Botão "Fechar" de modal, fundo de imagem enquanto carrega, hover de botões ghost/outlined. |
| Overlay de modal | `bg-stone-950/50 backdrop-blur-[2px]` | Fundo escurecido de `Dialog.Overlay`. |
| Borda padrão (cards e nav) | `border-stone-200/90` | `HelpActionItem`, `PetFairCard`, `BottomNavBar`. |
| Borda estrutural | `border-stone-200` / `ring-1 ring-stone-200` | Botão "Equipe", caixa de Pix, `Dialog.Content`. |
| Borda de input / hover de card | `border-stone-300` | Inputs em repouso e `hover:border-stone-300` nos cards clicáveis. |
| Texto primário / Títulos | `text-stone-900` (`#1c1917`) | `h1`, `h2`, `h3`, nome da marca, valores de input. |
| Texto secundário / Labels | `text-stone-700` | Labels de formulário, texto de botão secundário, info extra do pet. |
| Texto de apoio / Corpo | `text-stone-600` | Subtítulo do hero, descrições de modal. |
| Texto terciário / Metadados | `text-stone-500` | Idade/sexo do pet, descrição de action items, abas inativas da nav, botão fechar modal. |
| Texto/ícone sutil | `text-stone-400` | `placeholder:text-stone-400`, `ChevronRight` em repouso. |
| Texto sobre `bg-brand` | `text-white` | Botões primários, logo `PawPrint`. |

### 3.3 Cores Semânticas para Futuros Módulos

Quando novos módulos precisarem de estados de erro, alerta ou despesa financeira (ex.: validação de formulário, prestação de contas):
- **Positivo / Ativo / Entrada:** usar os tokens `brand` / `brand-soft` / `brand-border`.
- **Erro / Ação destrutiva / Saída financeira:** `text-red-700`, `bg-red-50`, `border-red-200` (e `bg-red-600 hover:bg-red-700 text-white` para confirmação destrutiva).
- **Alerta / Pendente:** `text-amber-800`, `bg-amber-50`, `border-amber-200`.

---

## 4. Tipografia

- **Fonte principal:** `'Plus Jakarta Sans'` (Google Fonts, pesos `400`, `500`, `600`, `700`, `800`), definida em `index.html` e `--font-sans` em `src/index.css`.
- **Fonte monoespaçada:** `font-mono` para chaves Pix, CNPJs, códigos de protocolo e valores de referência copiáveis.
- **Alinhamento numérico:** Usar `tabular-nums` em contadores, quantidades e valores monetários (ex.: saldo de transparência, número de animais disponíveis).

### Escala Tipográfica Oficial

| Nível / Papel | Classes Tailwind | Exemplo Atual |
| :--- | :--- | :--- |
| Título de Página (`h1`) | `text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-stone-900` | "Adote, acolha ou apadrinhe." |
| Marca no Header | `text-lg font-extrabold tracking-tight text-stone-900` | "VoluntariadPET" |
| Título de Modal (formulário) | `text-lg font-bold text-stone-900` | "Acesso da Equipe" |
| Título de Seção (`h2`) | `text-base font-bold tracking-tight text-stone-900` | "Como Ajudar", "Na feira de adoção hoje" |
| Título de Card (`h3`) / Modal com ícone | `text-base font-bold text-stone-900` (usar `truncate` em cards) | "Pipoca", "Doar via Pix" |
| Subtítulo do Hero | `text-[0.95rem] leading-relaxed font-normal text-stone-600` | "Proteção animal com selo sanitário..." |
| Título de Action Item / CTA Primário | `text-[0.95rem] font-semibold leading-snug` | "Ser lar temporário", "Ver animais para adoção" |
| Corpo / Descrição / Input / Botão padrão | `text-sm` (`leading-relaxed` em parágrafos; `font-semibold` em botões) | Textos de modal, campos e botões |
| Label / Metadados / Texto de apoio | `text-xs` (`font-semibold text-stone-700` em labels; `font-medium text-stone-500` em metadados; `font-semibold text-brand` em localização) | "2 anos - Fêmea", "Tenda 02 • Praça Central" |
| Micro-label / Badge / Bottom Nav | `text-[11px] font-semibold` (`font-medium` em rótulo de campo auxiliar) | "Ao vivo", "Início", "Chave Pix (CNPJ)" |

---

## 5. Layout, Grid, Espaçamento e Camadas

### 5.1 Shell Mobile-First Obrigatório

Toda tela pública da aplicação deve residir no shell centralizado definido em `src/App.jsx`:

```jsx
<div id="inicio" className="mx-auto flow-root min-h-dvh max-w-md">
  <div className="mx-[16px] my-[24px] pb-24 space-y-7">
    <Header />
    <main className="space-y-8">
      {/* Seções do módulo */}
    </main>
  </div>
  <BottomNavBar activeTab={activeTab} onTabChange={handleTabChange} />
</div>
```

- **Largura máxima:** `max-w-md` (`448px`), centralizado com `mx-auto`.
- **Margens globais obrigatórias:** **`16px` horizontal (`mx-[16px]`)** e **`24px` vertical (`my-[24px]`)**.
- **Prevenção de colapso de margem:** Manter `flow-root` no container externo.
- **Respiro inferior:** Sempre manter `pb-24` (`96px`) quando `BottomNavBar` estiver visível, impedindo que a barra fixa cubra o último elemento.
- **CSS Reset (Tailwind v4):** O reset global (`box-sizing: border-box; margin: 0; padding: 0;`) já está dentro de `@layer base` em `src/index.css`. **Nunca** adicionar regras `* { margin: 0; padding: 0; }` fora de `@layer base`.

### 5.2 Ritmo Vertical Padrão

| Contexto | Classe | Valor |
| :--- | :--- | :--- |
| Entre `<Header />` e `<main>` | `space-y-7` | `28px` |
| Entre seções (`<section>`) dentro de `<main>` | `space-y-8` | `32px` |
| Dentro do Hero (texto → CTA) | `space-y-4` | `16px` |
| Cabeçalho de seção → conteúdo | `space-y-3` | `12px` |
| Lista de cards com mídia (`PetFairCard`) | `space-y-3` | `12px` |
| Lista de itens de ação (`HelpActionItem`) | `space-y-2.5` | `10px` |
| Entre campos de formulário | `space-y-3.5` | `14px` |
| Entre `<label>` e `<input>` | `space-y-1.5` | `6px` |

### 5.3 Escala de `z-index`

- `z-40`: `BottomNavBar` fixa no rodapé.
- `z-50`: `Dialog.Overlay` e `Dialog.Content` (modais e sheets).

---

## 6. Raios de Borda, Elevação e Ícones

### 6.1 Border Radius

| Classe | Uso |
| :--- | :--- |
| `rounded-2xl` | Cards (`HelpActionItem`, `PetFairCard`), botão CTA principal full-width, container de modal (`Dialog.Content`). |
| `rounded-xl` | Badge da marca no header, containers de ícone (`h-10 w-10` / `h-11 w-11`), botões padrão/formulário/secundários, inputs, thumbnails de foto (`h-24 w-24`), banners de feedback, itens da `BottomNavBar`. |
| `rounded-lg` | Botões inline compactos (ex.: "Copiar"), botão fechar `X` de modal (`h-8 w-8`). |
| `rounded-full` | Pílulas e badges ("Ao vivo", contador do hero, indicador ativo `h-7 w-12` da `BottomNavBar`), ponto indicador (`h-1.5 w-1.5`). |

### 6.2 Sombras (Elevação Sutil)

| Classe | Uso |
| :--- | :--- |
| `shadow-2xs` | Cards de lista, cards de pet e botão secundário do header. |
| `shadow-xs` | Badge do ícone da marca no header. |
| `shadow-sm` | Botão CTA principal full-width. |
| `shadow-xl` + `ring-1 ring-stone-200` | Modais (`Dialog.Content`). |

### 6.3 Ícones (`lucide-react`)

- **Sempre** adicionar `aria-hidden="true"` em ícones decorativos acompanhados de texto ou `aria-label`.
- **Tamanhos padrão:**
  - `h-5 w-5`: Ícones principais (logo, `HelpActionItem`, `BottomNavBar`, cabeçalho de modal, `ChevronRight`).
  - `h-4 w-4`: Botões compactos (`Lock` em "Equipe", `X` em fechar modal).
  - `h-3.5 w-3.5`: Ícones inline em metadados/badges (`ShieldCheck`, `MapPin`, `ArrowRight`, `Copy`, `Check`).
- **Container de ícone padrão:**
  - Marca (Header): `flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-xs`
  - Ação / Lista: `flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand`
  - Cabeçalho de modal: `flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand`

---

## 7. Catálogo de Componentes e Blueprints

Antes de criar um componente novo, **verifique se um componente existente em `src/components/` pode ser reutilizado ou estendido**.

### 7.1 Botões

| Variante | Classes Base |
| :--- | :--- |
| **Primário Hero (Full-width)** | `flex w-full items-center justify-center gap-2.5 rounded-2xl bg-brand px-4 py-3.5 text-center text-white shadow-sm transition-all hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand` |
| **Primário Formulário / Padrão** | `w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand` |
| **Primário Compacto (Inline)** | `inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover cursor-pointer` |
| **Secundário Outlined (Header/Ações)** | `inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand` |
| **Secundário Soft (Fechar / Cancelar)** | `rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer` |
| **Ghost Ícone (Fechar modal)** | `flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-800 cursor-pointer` |

### 7.2 Header (`src/components/Header.jsx`)

- Layout: `flex items-center justify-between gap-3`.
- Esquerda: Link para `#inicio` com badge `PawPrint` (`bg-brand`) + título `VoluntariadPET`.
- Direita: Botão secundário `Equipe` com ícone `Lock` (`text-brand`) que abre o modal de acesso restrito.
- Em telas internas futuras (ex.: detalhe de pet ou formulário dedicado), se houver navegação de retorno, manter a mesma altura visual (`h-10`) e usar botão voltar `ArrowLeft` com estilo secundário outlined ou ghost.

### 7.3 Action Row / Item de Lista Clicável (`src/components/HelpActionItem.jsx`)

- Elemento `<button type="button">` full-width com `group`:
  `group flex w-full items-center gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-stone-300 hover:bg-stone-50/70 active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`
- Estrutura: `[Icon Container 44x44] + [Title + Description (min-w-0 flex-1)] + [ChevronRight com group-hover:translate-x-0.5]`.
- Reutilizar este padrão para menus de opções, atalhos de módulos, categorias de transparência ou listas navegáveis.

### 7.4 Card Horizontal de Entidade / Pet (`src/components/PetFairCard.jsx`)

- Elemento `<article>`:
  `flex gap-3.5 rounded-2xl border border-stone-200/90 bg-white p-3 shadow-2xs`
- Thumbnail: `h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-stone-100` com `<img className="h-full w-full object-cover" loading="lazy" />`.
- Conteúdo: `flex min-w-0 flex-1 flex-col justify-between py-0.5`:
  - Título `h3` com `truncate`
  - Linha de metadados (`{idade} - {sexo}`) em `text-xs font-medium text-stone-500`
  - Informação extra com ícone `ShieldCheck` em `text-brand`
  - Rodapé de destaque com ícone `MapPin` em `text-xs font-semibold text-brand`

### 7.5 Badges e Pílulas de Status

- **Badge com indicador (ex.: "Ao vivo"):**
  `inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand border border-brand-border`
  com ponto interno `<span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />`.
- **Pílula sobre botão primário (ex.: contador no Hero):**
  `inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold tabular-nums`.

### 7.6 Modais (`Dialog` de `radix-ui`)

Padrão adotado em `Header.jsx` e `HelpSection.jsx`:

- `Dialog.Overlay`: `fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[2px]`
- `Dialog.Content`: `fixed top-1/2 left-1/2 z-50 w-[calc(100%-32px)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl ring-1 ring-stone-200`
- Sempre incluir:
  - Cabeçalho com `flex items-start justify-between gap-4`
  - `Dialog.Title` e `Dialog.Description` (obrigatório para acessibilidade)
  - `Dialog.Close asChild` no canto superior direito com `aria-label="Fechar"` e `<X className="h-4 w-4" aria-hidden="true" />`
- Banner de aviso/feedback interno:
  `rounded-xl bg-brand-soft p-4 text-sm text-brand border border-brand-border`

### 7.7 Formulários e Inputs (`Header.jsx`)

- Grupo de campo: `space-y-1.5`.
- `<label>`: `block text-xs font-semibold text-stone-700` com `htmlFor` pareado ao `id` do campo.
- `<input>` / `<select>` / `<textarea>`:
  `w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-brand focus:outline-none`
- Caixa de informação copiável (ex.: Pix):
  `flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5`

### 7.8 Barra de Navegação Inferior (`src/components/BottomNavBar.jsx`)

- Fixa na base (`fixed right-0 bottom-0 left-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-md`).
- Grid alinhado ao shell: `mx-auto grid max-w-md grid-cols-4 px-2 py-2`.
- 4 destinos primários fixos:
  1. `inicio` — **Início** (`Home`)
  2. `adotar` — **Adotar** (`PawPrint`)
  3. `ajudar` — **Ajudar** (`HeartHandshake`)
  4. `transparencia` — **Transparência** (`Eye`)
- Estado ativo: `text-brand`, `aria-current="page"`, pílula `bg-brand-soft` (`h-7 w-12 rounded-full`) atrás do ícone.
- Estado inativo: `text-stone-500 hover:text-stone-800`, pílula `bg-transparent`.
- **Não** adicionar mais de 4–5 itens na barra inferior; sub-módulos devem ser acessados dentro das 4 áreas principais ou via `Header` ("Equipe").

---

## 8. Interação, Micro-animações e Acessibilidade

- **Cursor explícito:** Sempre colocar `cursor-pointer` em `<button>` interativos (Tailwind v4 não aplica ponteiro por padrão em `<button>`).
- **Feedback tátil:** `active:scale-[0.99]` em botões/cards full-width e `active:scale-[0.98]` em botões compactos.
- **Foco visível por teclado:** Todo botão, link e item interativo deve ter `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand` (ou `focus:border-brand` em inputs).
- **Semântica HTML:**
  - Usar `<header>`, `<main>`, `<section aria-labelledby="...">`, `<article>`, `<nav aria-label="...">`.
  - Manter hierarquia válida de headings (`h1` único por tela → `h2` por seção → `h3` por card).
  - Sempre especificar `type="button"` em botões que não submetem formulários.
  - Sempre fornecer `alt` descritivo em português nas imagens e `loading="lazy"` em listas de cards.
  - Prevenir overflow horizontal de textos longos usando `min-w-0 flex-1` nos containers flex e `truncate` onde apropriado.

---

## 9. Organização de Arquivos e Convenções de Código

```text
front-end/
├── agents/
│   ├── DESIGN_SYSTEM.md       # Este arquivo (fonte única de verdade de UI/UX)
│   └── Homepage.md            # Especificação estrutural da Homepage
├── src/
│   ├── assets/                # Imagens estáticas organizadas por domínio (ex.: pets/)
│   ├── components/            # Componentes reutilizáveis e seções em PascalCase (.jsx)
│   ├── data/                  # Dados mock/estáticos em camelCase (ex.: homepageData.js)
│   ├── App.jsx                # Shell principal e composição das telas
│   ├── index.css              # Tailwind v4, @theme, tokens --brand-color e @layer base
│   ├── main.jsx               # Entry point (chama applyBrandColor() antes do render)
│   └── theme.js               # Lógica de resolução da variável cor do .env
```

- **Novos módulos/telas:** Ao crescer para múltiplas páginas/módulos, criar `src/pages/` (ou `src/modules/<nome>/`) mantendo os componentes compartilhados em `src/components/` e os dados em `src/data/`.
- **Exports:** Usar *named exports* nos componentes (`export function MeuComponente()`). Manter constantes de dados em `src/data/` para evitar avisos do `oxlint` (`react/only-export-components`).
- **IDs de seção:** kebab-case em português (ex.: `id="feira-adocao"`, `id="ajudar"`).

---

## 10. O Que NÃO Fazer (Anti-patterns Proibidos)

1. **NÃO** usar cores hardcoded de marca (`#047857`, `bg-emerald-700`, `text-green-600`, etc.) — use sempre `bg-brand`, `text-brand`, `bg-brand-soft`, `border-brand-border`, `hover:bg-brand-hover`.
2. **NÃO** usar escalas neutras frias (`gray-*`, `slate-*`, `zinc-*`) — use sempre `stone-*` e fundo global `#f5f5f5`.
3. **NÃO** quebrar o shell mobile-first (`max-w-md`), as margens globais (`mx-[16px] my-[24px]`) ou o espaço inferior (`pb-24`) para a `BottomNavBar`.
4. **NÃO** criar modais, menus ou overlays artesanais sem acessibilidade — use `radix-ui`.
5. **NÃO** misturar outras bibliotecas de ícones além de `lucide-react`.
6. **NÃO** criar `tailwind.config.js` ou reset CSS fora de `@layer base`.
7. **NÃO** omitir `cursor-pointer`, `type="button"`, `aria-hidden="true"` em ícones ou `focus-visible` em elementos clicáveis.
8. **NÃO** introduzir textos de interface em inglês.

---

## 11. Checklist Obrigatório Antes de Entregar Qualquer Tela

Antes de concluir a criação ou edição de qualquer tela/módulo, o agente DEVE verificar:

- [ ] Todas as cores de destaque usam `brand` / `brand-hover` / `brand-soft` / `brand-border` (testável alterando `cor=` em `.env`).
- [ ] Todos os neutros usam exclusivamente `stone-*` sobre o canvas `#f5f5f5` e superfícies `bg-white`.
- [ ] A tela respeita `max-w-md`, margens `16px` horizontal / `24px` vertical e `pb-24` acima da `BottomNavBar`.
- [ ] A tipografia usa `Plus Jakarta Sans` e segue a escala da Seção 4 (`tabular-nums` em números dinâmicos).
- [ ] Cards, botões, inputs e modais seguem exatamente os raios (`rounded-2xl`/`xl`/`lg`/`full`), bordas (`border-stone-200/90`) e sombras (`shadow-2xs`/`sm`/`xl`).
- [ ] Componentes interativos possuem `cursor-pointer`, estados `hover`/`active`/`focus-visible` e semântica acessível (`aria-labelledby`, `aria-hidden`, `Dialog` do `radix-ui`).
- [ ] Todo o conteúdo visível ao usuário está em `pt-BR`.
- [ ] `npm run lint` e `npm run build` executam sem erros dentro de `front-end/`.
