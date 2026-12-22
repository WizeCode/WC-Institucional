# AGENTS.md

Regras de trabalho neste repositório. Valem para qualquer agente de IA.
Elas são o resumo imperativo de `docs/CONVENTIONS.md` — leia o documento
completo quando precisar do **porquê** de uma regra ou de exemplos.

## Stack

Astro (páginas estáticas) no Cloudflare Workers · React só onde há interação ·
TypeScript · Tailwind v4 · shadcn/ui · Prettier · ESLint. Suíte Playwright
(`docs/TESTING.md`); não há testes unitários. Valide com `npm run typecheck`,
`npm run lint`, `npm run build:preview`, `npm run test:e2e` e o navegador.

## Componentes e conteúdo

- **Conteúdo nunca vive dentro do componente.** Todo texto de uma rota vai em
  `site/data/*.data.ts` — **inclusive texto curto**. Sem exceção de tamanho.
- **Props de conteúdo são obrigatórias.** Sem valor default, sem placeholder de
  exemplo. Só props de *layout* (ex: `variant`) podem ter default.
- **Dados são serializáveis:** string, número, array, objeto simples (inclusive a
  imagem importada, que é um objeto). **Nunca JSX, markup nem função no
  `.data.ts`.**
  - Ícone entra por **string**, resolvida pelo registro `lib/icons.ts`.
  - Destaque usa marcador, traduzido por `<RichText>`: `*texto*` vira
    `text-accent`, `_texto_` vira `<em>`. Quebra de linha em título é `\n`.
- **A página é só composição:** `site/pages/*.astro` importa o `.data.ts`,
  escolhe componentes, injeta props. Deve ler como um índice da página.
- O **slot de mídia** (`<slot />`: `<Terminal>`, imagem) é composição, fica na
  página ou no template — não é dado.

## Astro ou React

`.astro` por padrão: sai HTML, sem JavaScript no navegador. React (`.tsx`) só no
menu, no carrossel e nos formulários, carregado como ilha (`client:*`). Interação
pequena vira HTML nativo, CSS ou um `<script>` no próprio `.astro`. Contexto do
React não atravessa ilhas.

## Variante ou componente novo

> Se a variação **cabe num `cva()`**, é uma variante. Se **não cabe**, é um
> componente novo.

`class-variance-authority` já é dependência (é como `Button`/`Badge` do shadcn são
escritos). CVA mapeia variante → classes; ele não muda a árvore HTML — e é essa
limitação que serve de régua. Se a variante precisa de um `if` que renderiza ou
omite um elemento, ela é um componente separado disfarçado.

Ao criar variantes, use `cva()` + `VariantProps` (não digite a união de tipos à
mão) e componha com `cn()` para que a classe recebida (`class` no Astro,
`className` no React) continue sobrescrevendo via `tailwind-merge`.
**Nunca use `!important`.**

## Onde cada coisa mora

| Pasta | O que entra |
| --- | --- |
| `site/pages/` | rotas; `api/` recebe os formulários |
| `site/layouts/` | o documento comum a toda página (`base-layout.astro`) |
| `site/data/` | todo o conteúdo |
| `site/components/layout/` | **só o que é global**: header, footer, menus, `Section` |
| `site/components/sections/` | blocos de seção concretos do produto (`Hero`, Serviços, FAQ…) |
| `site/components/templates/` | composições de **página inteira** alimentadas por `data` (`ServicePage`, `LegalPage`, `FormPage`, `UnderConstruction`, `NotFound`) |
| `site/components/forms/` | formulários e `fields/` (primitivos de campo) |
| `site/components/ui/` | primitivos do site em Astro (e o carrossel) |
| `site/components/seo/` | metadados, JSON-LD, script de tema |
| `site/lib/` | o que só o site usa: tema, formulários, código de servidor (`server/`) |
| `components/ui/` | primitivos React do shadcn (não editar por conteúdo) |
| `lib/` | fontes de verdade compartilhadas, validação, entrega e adaptadores |
| `public/` | arquivos servidos como estão |

Um template **não** é um layout: o layout embrulha a página inteira no documento;
o template recebe `data` e monta as seções.

## Fornecedores (e-mail, analytics, flags, CMS)

Fornecedor de infraestrutura **nunca é importado direto** numa página ou
componente — sempre atrás de uma interface que o app define, em `lib/`.

- **E-mail:** `lib/email/` — `types.ts` (contrato), `adapters/` (um por
  fornecedor), `index.ts` (escolhe qual). Fornecedor novo segue o mesmo molde.
- **Turnstile:** o widget só é importado em
  `site/components/forms/security-check.tsx`.
- **Plataforma:** `cloudflare:workers` só no código de servidor (`site/lib/server/`).
- O **ESLint barra** esses imports em componentes, layouts, páginas e dados — não
  crie exceção.
- **Analytics:** o Cloudflare Web Analytics é injetado pela zona. **Não instale
  script no código** e não há eventos personalizados.

## Idioma

- **Inglês:** nomes de arquivo, componentes, props, variáveis, funções e comentários.
- **pt-BR:** rotas (`/servicos`, `/contato`) e todo o conteúdo (`*.data.ts`).

Nomes antigos em português nos dados (`dores`, `diferenciais`) — dívida
assumida. **Código novo nasce em inglês.**

## Comentários

Curtos, uma linha quando possível. Não comente o óbvio; comente **restrição e
motivo** — o que o código não mostra sozinho. Use **JSDoc no topo** de sections,
templates e layouts explicando *como usar* (aparece no hover do editor).

## Estilo e formatação

Ordem das classes Tailwind é **automática** via `prettier-plugin-tailwindcss` —
rode `npm run format`; não ordene classe na mão.

## Git

- `feature/*` e `fix/*` nascem de **`development`** → PR com **squash**.
- `development` → `main`: PR com **merge normal**. **Nunca squash** (quebra a
  ancestralidade e gera conflito `add/add` no ciclo seguinte).
- `hotfix/*` nasce de **`main`** e volta para `main` **e** `development`.
- Versão se marca com **tag**. Não usamos `release/*` neste projeto.
- **Nunca** `reset --hard` ou `push --force` na `development`.
- Não commite sem o Pedro pedir explicitamente.

## Agent skills

### Issue tracker

Specs e tickets vivem no GitHub Issues de `WizeCode/WC-Institucional` (repositório público). Ver `docs/agents/issue-tracker.md`.

### Triage labels

Vocabulário padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Ver `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` e `docs/adr/` na raiz. Ver `docs/agents/domain.md`.
