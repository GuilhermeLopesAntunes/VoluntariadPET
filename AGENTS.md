# Instruções Obrigatórias para Agentes de IA — VoluntariadPET

## Regra Obrigatória de Design System (LEITURA PRÉVIA EXIGIDA)

**ANTES de criar, editar, refatorar ou planejar qualquer tela, módulo ou componente de interface em `front-end/`, TODO agente de IA DEVE ler integralmente:**

- [`front-end/agents/DESIGN_SYSTEM.md`](front-end/agents/DESIGN_SYSTEM.md)

Esta regra não é opcional. Nenhum componente ou tela pode ser implementado sem seguir fielmente o Design System documentado nesse arquivo.

## Regras Inegociáveis (Resumo Rápido)

1. **Cor dinâmica da marca:** Nunca fixe `#047857`, `emerald-*` ou `green-*`. Use exclusivamente os tokens Tailwind v4 `brand`, `brand-hover`, `brand-soft` e `brand-border` (alimentados por `.env` → `cor=`).
2. **Paleta neutra:** Use exclusivamente a escala `stone-*`, superfícies `bg-white` e o canvas global `#f5f5f5`. Nunca use `gray-*`, `slate-*` ou `zinc-*`.
3. **Layout Mobile-First:** Respeite o shell `max-w-md`, margens globais de `16px` horizontal (`mx-[16px]`) e `24px` vertical (`my-[24px]`), além de `pb-24` para a `BottomNavBar`.
4. **Stack oficial:** React 19 (`.jsx`), Tailwind CSS v4 (sem `tailwind.config.js`), primitivos acessíveis de `radix-ui` e ícones exclusivamente de `lucide-react`.
5. **Idioma e acessibilidade:** Toda a UI deve estar em `pt-BR`, com `cursor-pointer`, foco visível (`focus-visible:outline-brand`), `type="button"` e `aria-hidden="true"` em ícones decorativos.
6. **Validação obrigatória:** Ao concluir alterações em `front-end/`, execute `npm run lint` e `npm run build` dentro de `front-end/`.
