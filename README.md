# WizeCode — Site Institucional

Site institucional da **WizeCode**, em Astro, publicado no Cloudflare Workers.
Apresenta os serviços e os trabalhos da empresa e recebe contatos comerciais e
candidaturas.

## Stack

| Camada | Tecnologias |
| --- | --- |
| Framework | [Astro](https://docs.astro.build/), páginas estáticas |
| Interação | React, só no menu, no carrossel e nos formulários |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS v4, `tw-animate-css`, shadcn/ui, lucide-react |
| Hospedagem | Cloudflare Workers, com a CLI `cf` |
| Formulários | React Hook Form + Zod, Turnstile, n8n, e-mail de backup |
| Testes | Playwright |

## Como rodar localmente

Requisitos: a versão do Node em [`.nvmrc`](.nvmrc) e npm.

```bash
npm ci
```

```bash
cp .env.example .dev.vars
```

```bash
npm run dev
```

O site fica em [http://localhost:4321](http://localhost:4321). O `.dev.vars` só é
preciso para enviar formulários; preencha-o com valores de staging (veja
[`docs/FORMS.md`](docs/FORMS.md)).

## Variáveis

| Nome | Uso | Onde fica |
| --- | --- | --- |
| `N8N_WEBHOOK_URL` | destino dos formulários | segredo (`.dev.vars` no local) |
| `N8N_WEBHOOK_SECRET` | autentica as chamadas ao n8n | segredo |
| `TURNSTILE_SECRET_KEY` | verificação de segurança no servidor | segredo |
| `TURNSTILE_SITE_KEY` | chave pública do Turnstile | build de produção |

Nunca commite segredos: o repositório é público.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção. Falha sem a data de revisão da política de privacidade e sem `TURNSTILE_SITE_KEY` |
| `npm run build:preview` | build do staging, com as chaves de teste |
| `npm run preview` | serve o último build |
| `npm run typecheck` | tipos do site, da suíte e de `lib/` |
| `npm run lint` | ESLint, inclusive em `.astro` |
| `npm run format` | Prettier |
| `npm run test:e2e` | suíte Playwright ([`docs/TESTING.md`](docs/TESTING.md)) |
| `npm run check:staging` | confere se o staging está com o build deste commit |
| `npm run check:production` | o mesmo, no site público; precisa de `TURNSTILE_SITE_KEY` no ambiente |

`site:build` e `site:build:preview` são os mesmos builds; o Workers Builds os
chama por esses nomes.

## Estrutura

```
site/
  pages/          rotas e, em api/, o recebimento dos formulários
  layouts/        documento comum a toda página
  data/           todo o conteúdo
  components/     layout, sections, templates, forms, ui, seo
  lib/            tema, formulários e código de servidor
components/ui/    primitivos React do shadcn
lib/              fontes de verdade, validação, entrega e adaptadores
public/           arquivos servidos como estão
e2e/              suíte, referências e destinos simulados
```

As regras de trabalho estão em [`AGENTS.md`](AGENTS.md) e
[`docs/CONVENTIONS.md`](docs/CONVENTIONS.md).

## Rotas

| Rota | Descrição |
| --- | --- |
| `/` | Home |
| `/sobre` | Sobre a WizeCode |
| `/servicos/institucional`, `/servicos/landing-page`, `/servicos/sistemas`, `/servicos/automacoes` | Serviços |
| `/cases` | Em construção |
| `/contato` | Formulário de contato |
| `/trabalhe-conosco` | Candidatura |
| `/termos-de-uso`, `/politica-de-privacidade` | Documentos legais |

## Deploy

Quem publica é o **Workers Builds**, da Cloudflare. Cada push na `main`
publica `https://www.wizecode.com.br`, e cada push na `development` publica o
staging, `https://staging.site.wizecode.com.br`. Os detalhes estão em
[`docs/TESTING.md`](docs/TESTING.md#ci-staging-e-produção), e a operação do site
no ar, em [`docs/OPERATIONS.md`](docs/OPERATIONS.md).

---

© WizeCode. Todos os direitos reservados.
