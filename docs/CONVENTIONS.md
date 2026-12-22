# Convenções de Componentes e Páginas

> Como estruturamos componentes, páginas e o fluxo de trabalho neste projeto — e por quê.
> Este documento é a referência oficial da equipe. Leia antes de criar um
> componente novo, uma página nova ou abrir um PR.

---

## 1. O princípio central

**Componente de layout = esqueleto. Página = conteúdo.**

Um componente de layout descreve *como as coisas se arranjam na tela*. Ele não
sabe **o que** vai dentro. Quem sabe o "o quê" é a página.

A forma mais fácil de internalizar isso:

> Um componente é uma **função que você chama**, não um **template que você edita**.

Quando um componente vem com conteúdo fixo e você entra nele para trocar o texto,
você o está tratando como template. O sintoma é clássico com bibliotecas como o
shadcn/ui: em vez de passar o conteúdo por props, a pessoa edita o valor padrão
dentro do componente. Funciona uma vez — e trava todo o resto (reuso, teste,
consistência, biblioteca compartilhada).

A mentalidade correta: o componente expõe uma **interface** (as props), e cada
página **chama** essa interface com o conteúdo dela.

```astro
---
// ❌ Template que se edita — o conteúdo vive dentro do componente
---
<h1>Bem-vindo à WizeCode</h1>
```

```astro
---
// ✅ Função que se chama — o conteúdo vem de fora
const { title } = Astro.props
---
<h1>{title}</h1>
<!-- ...e a página chama: <Hero title={home.hero.title} /> -->
```

---

## 2. A linha entre "conteúdo" e "componente"

A pergunta que sempre aparece em code review: *"isso é conteúdo (vai pros dados)
ou é do componente (fica dentro)?"*. Use esta régua:

| Vai para os **dados** (conteúdo) | Fica no **componente** (estrutura/comportamento) |
| --- | --- |
| Textos: títulos, descrições, labels | Arranjo/layout (`flex`, `grid`, breakpoints) |
| Itens de lista (serviços, projetos, FAQ) | Tipografia e espaçamento do esqueleto |
| Imagens (`src`, `alt`) e `href` | Animações e transições |
| Dados de apresentação atrelados ao conteúdo (ex: a `color` de cada card de serviço) | Comportamento (ex: qual card está ativo no hover) |
| Nomes/labels de CTA e seus destinos | Integrações técnicas (e-mail, verificação de segurança) |
| Placeholders e labels de campos de formulário | Validação e envio (schema, rota) |

**Casos de borda resolvidos (para não brigar em PR):**

- **A `color` de um serviço** é dado do conteúdo → vai com o conteúdo, nos dados.
- **O envio de um formulário** é comportamento → o componente **não** conhece o
  fornecedor que entrega. Ver seção 11.
- **O slot de mídia** (`children`: um `<Terminal>`, uma imagem) **não** é conteúdo
  textual — é composição, e vive na página ou no template. Só o que é *dado*
  (título, texto, `src`, `href`) vai para o `.data.ts`.

Regra de bolso: **se muda quando você usa o componente em outra página, é
conteúdo.** Se é sempre igual em qualquer página, é do componente.

---

## 3. Props obrigatórias, sem valor padrão

Esta é a regra que faz a convenção **se fiscalizar sozinha**.

Componentes de layout **não** definem defaults de conteúdo, nem placeholders de
exemplo. As props de conteúdo são **obrigatórias**. Assim, se uma página esquecer
de passar o conteúdo, o TypeScript reclama — e o erro aparece no editor, não em
produção.

```ts
// ❌ Default esconde conteúdo dentro do componente e mascara esquecimentos
interface Props {
    title?: string
}
const { title = "Título padrão" } = Astro.props

// ✅ Obrigatória: a página é forçada a fornecer, o TS cobra
interface Props {
    title: string
}
const { title } = Astro.props
```

Props que controlam **variação de layout** (não conteúdo) podem ter default,
porque representam a escolha mais comum de arranjo — não um conteúdo escondido:

```ts
interface Props {
    variant?: "default" | "reversed" // ok: default de layout
    title: string // obrigatória: conteúdo
}
```

---

## 4. Onde o conteúdo mora: `*.data.ts`, sempre

**Todo o conteúdo vive em módulos de dados** em `site/data/`. Sem exceção de
tamanho: mesmo um título de uma linha vai para lá.

```text
site/
  pages/
    sobre.astro          ← compõe a página (escolhe componentes, injeta dados)
  data/
    about.data.ts        ← todo o conteúdo desta rota
```

Por que **sem exceção**, mesmo para texto curto:

- **A promessa fica íntegra.** "Para mudar um texto do site, você mexe no
  `.data.ts`" só é verdade se for verdade *sempre*. Com exceção por tamanho, quem
  vai editar precisa caçar o texto em dois lugares.
- **"Curto" é subjetivo** e vira discussão em PR. A regra sem exceção não precisa
  de julgamento.
- **É o degrau para o CMS.** No dia em que marketing/comercial precisar editar
  texto sem tocar em código, a fonte migra de `.data.ts` para um CMS ou MDX. Como
  o componente já é puro e o conteúdo já está inteiro num lugar, a migração troca
  a fonte do dado e o componente nem fica sabendo.

A página fica sendo **só composição**: importa o data, escolhe componentes,
injeta. Ela deve ler como um índice.

```astro
---
// site/pages/cases.astro
import UnderConstruction from "@/site/components/templates/under-construction.astro"
import { content, metadata } from "@/site/data/cases.data"
import BaseLayout from "@/site/layouts/base-layout.astro"
---

<BaseLayout title={metadata.title} canonical="/cases" robots="noindex, follow">
    <UnderConstruction data={content} />
</BaseLayout>
```

As páginas de Serviço têm o conteúdo próprio em `site/data/services/`;
`service-pages.data.ts` junta a ele o que todas dizem do mesmo jeito.

### O dado é sempre serializável (string, número, array — nunca JSX)

Um CMS jamais devolve JSX. Um `.data.ts` pode importar outros dados (os catálogos
de `lib/`) e imagens: o Astro entrega cada imagem como um objeto simples (`src`,
`width`, `height`).

**Ícones — registro central.** Um dado de conteúdo às vezes aponta para um
*componente* (`Brain`, `FaWhatsapp`). Um CMS guardaria a string `"brain"`, nunca
a função, e uma ilha React não recebe função como prop. A solução é um registro
`string → componente`:

```ts
// lib/icons.ts — a paleta de ícones disponíveis
export const icons = { brain: Brain, whatsapp: FaWhatsapp /* ... */ } as const
export type IconName = keyof typeof icons
```

```ts
// home.data.ts — referencia por string
{ letter: "W", title: "Wisdom", icon: "brain" }
```

```astro
---
import { icons } from "@/lib/icons"
const Icon = icons[item.icon]
---

<Icon />
```

Adicionar um ícone **novo** custa uma linha em `lib/icons.ts` — não é "mexer no
componente", é ampliar o catálogo.

**Destaque no texto — marcadores.** Para não colocar `<span>` nem `<em>` nos
dados, o texto usa marcadores e o `<RichText>` traduz na renderização:
`*destaque*` vira `text-accent` e `_ênfase_` vira `<em>`.

```ts
title: "Tecnologia *inteligente* para o seu negócio"
description: "Soluções escaláveis – _com a clareza de quem domina o processo._"
```

Quebra de linha no título é `\n` no dado.

Os dois são o mesmo padrão: **o dado depende de uma convenção estável (string),
não de um SDK ou de um elemento.**

---

## 5. Variante ou componente novo? O teste do CVA

A dúvida recorrente: "isso vira `variant="soft"` ou vira um `SectionSoft`?".
O critério é objetivo:

> **Se a variação cabe num `cva()`, é uma variante. Se não cabe, é um componente novo.**

`class-variance-authority` (CVA) já é dependência do projeto — os primitivos do
shadcn (`Button`, `Badge`) são escritos assim. Ele mapeia **variante → classes**.
Ele não sabe, e não deve saber, mudar a árvore HTML. É exatamente essa limitação
que serve de régua.

### Cabe no CVA → é variante

`Section` é o caso canônico: um único elemento, cujas variantes trocam apenas
fundo, cor e espaçamento.

```astro
---
const sectionVariants = cva("my-8 px-8 py-8 sm:py-16", {
    variants: {
        variant: {
            default: "",
            soft: "mx-4 rounded-md border bg-muted px-4 sm:px-8",
            accent: "relative mx-4 rounded-md bg-accent px-4 text-white sm:px-8 dark:bg-accent/10",
        },
    },
    defaultVariants: { variant: "default" },
})

interface Props
    extends HTMLAttributes<"section">, VariantProps<typeof sectionVariants> {}

const { variant, class: className, ...props } = Astro.props
---

<section class={cn(sectionVariants({ variant }), className)} {...props}>
    <slot name="backdrop" />
    <div class="container mx-auto"><slot /></div>
</section>
```

Três ganhos além da legibilidade: o tipo da união sai de `VariantProps` (não se
digita a mão, não desincroniza); o `cn()` externo mantém a `class` recebida
sobrescrevendo via `tailwind-merge` (nunca use `!important`); e `compoundVariants`
fica disponível quando duas variantes combinarem.

### Não cabe no CVA → é componente novo

Dois sintomas, ambos vistos no nosso próprio código:

**(a) A variante muda a árvore HTML.** Se para atender a variante você escreve um
`if` que renderiza ou omite um elemento, ela não é uma variante — é outro
componente. Um hero centralizado, sem slot de mídia, não é uma variante do
`Hero`: é estrutura, não estilo. O miolo que os dois dividiriam já é um
componente à parte (`hero-body.astro`).

**(b) A variante mexe em vários nós da árvore.** Ainda é estilo, e ainda cabe no
CVA — mas custa um `cva()` por elemento, porque CVA não tem o conceito de *slots*.
É o caso do `Hero`: um `cva()` para o wrapper, um para o miolo, um para a linha de
CTAs. Três, tudo bem. Se forem muitos, é sinal de que o componente está fazendo
coisa demais e deveria ser quebrado. (Existe `tailwind-variants`, um superset do
CVA com slots nativos. Não adotamos: seria uma segunda ferramenta de variantes
convivendo com o CVA do shadcn. Se a dor aparecer de verdade, reavaliamos.)

### Nomeação

Componentes irmãos, quando existirem, seguem o padrão dos blocks do shadcn: nome
descritivo quando houver um (`HeroCentered`), numerado quando não houver
(`Hero2`). Nunca duplique estrutura só para mudar cor — isso é o que `variant`
resolve.

---

## 6. Estrutura de arquivos

```text
site/
  pages/             ← rotas (.astro) e, em api/, o recebimento dos formulários
  layouts/           ← o documento comum (<head>, tema, header, footer)
  data/              ← todo o conteúdo
  components/
    layout/          ← chrome e wrappers GLOBAIS (Section, header, footer, menus)
    sections/        ← blocos de seção concretos deste produto
    templates/       ← composições de PÁGINA INTEIRA, alimentadas por data
    forms/           ← formulários e fields/
    ui/              ← primitivos do site
    seo/             ← metadados, JSON-LD, script de tema
  lib/               ← tema, formulários e código de servidor (server/)
  integrations/      ← o que roda no build (cabeçalhos, redirecionamentos…)
  styles/globals.css
components/ui/       ← primitivos React do shadcn, usados pelas ilhas
lib/                 ← fontes de verdade, validação, entrega e adaptadores
public/              ← arquivos servidos como estão
```

**A regra de cada gaveta:**

- `components/ui/` e `site/components/ui/` — primitivos apresentacionais; não
  editamos por conteúdo. O `ui` do site repete em Astro o que não precisa de
  JavaScript, com as mesmas variantes do shadcn (`badge.astro`,
  `button-link.astro`).
- `layout/` — **só o que é global**: chrome e wrappers que servem qualquer página.
  Se o componente só faz sentido em uma família de páginas, ele **não** é layout.
- `sections/` — **blocos de seção** concretos do produto. Esqueletos puros
  (conteúdo via props), mas específicos deste site. O nome não deve amarrá-los a
  uma rota.
- `templates/` — **composições de página inteira**. Quando várias rotas
  compartilham a mesma sequência de seções e só o conteúdo muda, a composição sobe
  para cá e cada página vira um chamador fino:

  ```astro
  <ServicePage data={systems.content} />
  ```

  Cuidado: `site/layouts/` não é o mesmo que um template. O layout embrulha
  qualquer página no documento; o template recebe `data` e monta as seções.

- `forms/` — cada formulário concreto tem campos e validação próprios; os
  primitivos de campo ficam em `fields/`.

A regra de conteúdo × estrutura vale **dentro** do template também: só o que varia
entre rotas entra no `data`; o que é igual em todas (variantes de `Section`,
partículas) fica fixo no template.

### Astro ou React

`.astro` é o padrão: vira HTML no build e não manda JavaScript. React fica onde há
estado de verdade — menu, carrossel e formulários — como ilha, com a diretiva que
adia o carregamento até onde fizer sentido (`client:visible`, `client:media`).
Interação pequena usa HTML nativo, CSS (respeitando quem prefere menos
movimento) ou um `<script>` no próprio `.astro`. Contexto do React não atravessa
ilhas: tema e UTM são módulos simples.

---

## 7. Exemplo trabalhado — a home

```ts
// site/data/home.data.ts — TODO o conteúdo, inclusive os textos curtos
export const hero = {
    badge: "/ Hero",
    title: "Tecnologia *inteligente* para o seu negócio",
    cta: { primary: { text: "Fale com nossa equipe", url: "/contato" } },
}
export const services: ServicesData = { /* … */ }
```

```astro
---
// site/pages/index.astro — só composição
import * as home from "@/site/data/home.data"
---

<BaseLayout {...home.metadata} robots="index, follow">
    <Section class="my-0">
        <Hero
            badge={home.hero.badge}
            title={home.hero.title}
            description={home.hero.description}
            cta={home.hero.cta}
        >
            {/* slot de mídia: composição, não dado */}
            <HeroTerminal {...home.hero.terminal} />
        </Hero>
    </Section>

    <Section variant="soft" class="sm:py-8">
        <Services {...home.services} />
    </Section>
</BaseLayout>
```

A página lê como uma **composição**: dá para ver o layout inteiro de relance, e
todo o conteúdo está num lugar só.

---

## 8. Comentários e idioma

### Idioma

- **Código em inglês:** nomes de arquivo, componentes, props, variáveis, funções e
  **comentários**.
- **Português no que é do usuário:** rotas (`/servicos`, `/trabalhe-conosco`) e
  todo o conteúdo (`*.data.ts`).

O corte é esse: se um dev lê, é inglês; se um visitante lê, é português.

> **Dívida assumida:** parte dos dados usa nomes em português (`dores`,
> `capacidades`, `diferenciais`). O rename não é pré-requisito de PR novo.
> **Código novo já nasce em inglês.**

### Comentários

- **Compactos.** Uma linha resolve a maioria dos casos. Blocos de quatro linhas
  para explicar duas linhas de código são ruído.
- **Não explique o óbvio.** Se o nome da prop já diz o que ela faz, o comentário
  não acrescenta. Comente **restrição e motivo** — o que o código não consegue
  mostrar sozinho.
- **JSDoc no topo de sections, templates e layouts**, documentando *como usar*:
  o que o componente renderiza, o que espera receber, e qualquer pegadinha. O
  VS Code mostra isso no hover, e é o que evita alguém ter que abrir o arquivo
  para descobrir a interface — vale especialmente para freelancers.

```ts
/**
 * Whole page of a Serviço. `portfolio`, `projects` and `stack` are left out of
 * the page when the data has none.
 */

// Turnstile runs in managed mode: the widget must stay visible.
```

---

## 9. Ordem de escrita das classes Tailwind

**Ninguém ordena classe na mão. A ferramenta faz.**

O projeto já usa `prettier-plugin-tailwindcss`, configurado no `.prettierrc`
(inclusive com `cn` e `cva` em `tailwindFunctions`, então classes dentro dessas
funções também são ordenadas). Basta `npm run format` — ou salvar com o Prettier
ativo no editor.

A ordem que o plugin aplica é a **oficial do Tailwind**, e ela segue exatamente o
raciocínio que queríamos: primeiro o que define a **estrutura** (layout, box model),
depois tipografia, depois pintura (cores, bordas, sombra), e as variantes
condicionais (`hover:`, `focus-visible:`, `dark:`, `data-[…]`) por último — porque
descrevem o que acontece *às vezes*, não o estado base.

```tsx
// ✅ o resultado do plugin
"flex flex-col items-center gap-4 rounded-md bg-card p-6 text-sm font-medium text-muted-foreground hover:bg-muted dark:bg-card/50"
```

Vantagem sobre uma convenção escrita: não há o que memorizar, não há o que revisar
em PR, e não existe discussão de gosto. Se a equipe quiser uma ordem *diferente* da
oficial, aí sim ela vira regra escrita — mas o custo (revisar à mão, para sempre)
provavelmente não compensa.

---

## 10. Horizonte: biblioteca de componentes da empresa

Estes componentes tendem a virar uma **biblioteca compartilhada entre projetos**.
Para um componente sobreviver a essa mudança, ele **não pode ter acoplamento a algo
específico de um app**. Quando extrair um componente para a lib, remova:

- **SDK de fornecedor** → quem usa decide, por props ou pela interface do app.
- **Rotas fixas** (`/servicos/institucional`) → sempre via props (`href`).
- **Tipos específicos do app** → o componente define sua própria interface mínima;
  o app faz o mapeamento.

Componente novo já nasce assim: **quanto menos ele souber sobre este app
específico, mais longe ele viaja.**

---

## 11. Fronteiras com fornecedores: evitando lock-in

As seções anteriores tiraram o **conteúdo** de dentro dos componentes. Esta
seção tira a **infraestrutura de fornecedores** de dentro da UI — pela mesma razão
e pelo mesmo mecanismo.

### A meta-regra

> **Fornecedor de infraestrutura — e-mail, feature flags, analytics, CMS — nunca é
> importado direto numa página ou componente. Sempre atrás de uma interface que
> o app define.**

É inversão de dependência (*Ports & Adapters*): assim como o componente depende de
uma *interface* (as props) e não de uma fonte concreta de conteúdo, o **app**
depende de uma *interface* que ele define, e não do SDK de um fornecedor.

### E-mail: o caso implementado

```text
lib/email/
  types.ts                ← o contrato (nosso): EmailSender
  adapters/cloudflare.ts  ← o adaptador (traduz para o binding do Worker)
  index.ts                ← escolhe o adaptador. Trocar de vendor = ESTA linha.
```

Fornecedor novo entra pelo mesmo molde: `lib/<dominio>/types.ts`, `adapters/`
(um por fornecedor) e `index.ts`. **Não construa a abstração antes de ter um
consumidor real.**

### O que o lint barra

Em componentes, layouts, páginas e dados, o ESLint recusa importar
`cloudflare:*`, `@cloudflare/*`, `@marsidev/*` e qualquer `lib/*/adapters/*`
(`no-restricted-imports`, em `eslint.config.mjs`). A única exceção é
`site/components/forms/security-check.tsx`, que embrulha o widget do Turnstile.
Fornecedor novo ganha a sua entrada nessa regra.

### Analytics

O site não tem código de analytics. O Cloudflare Web Analytics é instalado pela
zona, que injeta o script no HTML: **não o instale no código**, ou as visitas
contam em dobro. Não há eventos personalizados.

---

## 12. Fluxo de Git

Duas branches permanentes: **`main`** (produção) e **`development`** (integração;
é dela que o Workers Builds publica o staging).

| Merge | Como | Por quê |
| --- | --- | --- |
| `feature/*` → `development` | **PR com squash** | Cada feature vira um commit limpo na development. |
| `development` → `main` | **PR com merge normal (nunca squash)** | Preserva a ancestralidade. É o que evita o conflito descrito abaixo. |
| `hotfix/*` → `main` **e** `development` | PR em cada uma | A correção precisa existir nas duas, senão volta no próximo merge. |

**Regras:**

- Nada de commit direto na `main`. Sempre PR, sempre revisado.
- `feature/*` e `fix/*` nascem de `development`. `hotfix/*` nasce de **`main`** (é a
  produção que está quebrada) e volta para as duas.
- Branch pequena e de vida curta. Quanto mais tempo aberta, mais conflito.
- Antes de abrir o PR da sua feature, atualize-a com a `development` (rebase ou
  merge) e resolva o conflito na **sua** branch — não no PR.
- Versão se marca com **tag** (`v1.0`), não com branch.
- **Nunca** `git reset --hard` / `push --force` na `development`. Com merge normal
  na `main` isso deixa de ser necessário — e já causou perda de trabalho aqui uma
  vez.

### Por que nunca dar squash de `development` → `main`

O squash **cria um commit novo**, com hash novo, que **não tem** os commits da
`development` como pais. A `main` fica com o mesmo *conteúdo*, mas sem *parentesco*.
No ciclo seguinte, a `development` continua achando que descende do commit antigo, o
Git tenta reaplicar tudo, e você recebe um conflito `add/add` absurdo em arquivos que
"já estavam certos".

Foi exatamente isso que aconteceu neste projeto. O remendo era resetar a
`development` a partir da `main` depois de cada release — disciplina extra, perigosa
(um reset fora de ordem apaga trabalho não mergeado) e que só existia para consertar
um problema que o próprio squash criou. **Merge normal na `main` e o problema deixa
de existir.** O squash continua onde ele é bom: no PR de feature.

### E a branch `release/*`?

O GitFlow clássico coloca uma `release/x.y` entre a `development` e a `main`. Ela
serve para **congelar** um conjunto de mudanças e estabilizar enquanto o time já
trabalha na versão seguinte. Faz sentido em produto versionado (ex: Arca). Não faz
sentido num site com deploy contínuo, onde a "release" é o próprio merge na `main`.

**Neste projeto: não usamos `release/*`.** Se um projeto futuro precisar congelar
versões, adota-se; a regra de merge acima continua valendo, com a `release` entrando
no lugar da `development` na terceira coluna.

---

## Checklist de code review

Antes de aprovar um componente ou página, confira:

- [ ] O componente **não tem conteúdo fixo** (textos/itens hardcoded), nem placeholder.
- [ ] Props de **conteúdo são obrigatórias**; só props de **layout** têm default.
- [ ] **Todo** o conteúdo está em `site/data/*.data.ts` — inclusive os textos curtos.
- [ ] Os dados são **serializáveis** (string/número/array) — nada de JSX ou função
      (ícone entra por string, via `lib/icons.ts`).
- [ ] Toda `variant` **cabe num `cva()`**. Se ela muda a árvore HTML, vira componente.
- [ ] O componente está na gaveta certa: global → `layout/`; bloco → `sections/`;
      página inteira → `templates/`.
- [ ] A página lê como **composição** — dá pra entender o layout de relance.
- [ ] É `.astro`, a não ser que precise de React (seção 6).
- [ ] Código, props e comentários em **inglês**; conteúdo e rotas em **pt-BR**.
- [ ] O componente **não acopla** rotas/tipos específicos sem necessidade.
- [ ] Fornecedor (e-mail, flags, CMS…) **não é importado direto** na UI — passa por
      uma interface do app (seção 11).
- [ ] O PR segue o fluxo da seção 12 (squash para `develop`, merge normal para `main`).
