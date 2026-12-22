# Testes

O projeto tem um único ponto de teste: o site rodando, acessado por HTTP e navegador com Playwright. Não há testes unitários. A mesma suíte valida o site atual (Next), o novo (Astro) e o staging, e é o contrato de paridade da migração (issue #86).

Um teste verifica o que o visitante vê ou o que chega ao destino externo. Nunca nomes de componentes, classes, estado interno ou qual framework gerou a página.

## Rodar

Requisitos: `npm install`, `npx playwright install chromium` e Docker (só para o grupo visual). O Turnstile usa as chaves oficiais de teste da Cloudflare, então é preciso ter internet.

| Comando | O que faz |
| --- | --- |
| `npm run test:e2e` | Tudo. Faz o build, sobe o site e os destinos simulados, e encerra no fim |
| `npm run test:e2e:routes` | Rotas, SEO e textos |
| `npm run test:e2e:interaction` | Menu, tema, carrossel e perguntas frequentes |
| `npm run test:e2e:forms` | Contato e Candidatura |
| `npm run test:e2e:visual` | Comparação de tela, dentro do contêiner |
| `npm run test:e2e:update` | Regrava as referências de tela e de texto que mudaram |
| `npm run lighthouse` | Mede o Lighthouse em celular, página por página |

Para repetir partes sem novo build, deixe `npm run e2e:site` aberto em outro terminal. Os comandos acima usam esse site e podem rodar ao mesmo tempo. A suíte inteira leva cerca de 2 minutos em uma máquina de 8 núcleos. Depois de mudar o código, reinicie-o.

O site novo usa os mesmos comandos com `E2E_TARGET=new`: a suíte faz o build de Preview do Astro e o serve no runtime do Workers. Só um site ocupa a porta por vez, e a suíte recusa testar o lado errado.

Argumentos do Playwright vão depois de `-- --`: `npm run test:e2e:forms -- -- -g "currículo"`. O relatório fica em `playwright-report/<grupo>`.

## Outro endereço

| Variável | Uso |
| --- | --- |
| `E2E_BASE_URL` | Endereço do site. Sem ela, a suíte sobe o site local em `http://127.0.0.1:3100` |
| `E2E_TARGET` | `current` (padrão) ou `new`: qual lado das diferenças declaradas vale |
| `E2E_SKIP_BUILD` | Reaproveita o último build, como no CI |
| `E2E_ALLOW_SUBMIT_HOSTS` | Hosts, com porta, que podem receber formulários, separados por vírgula |
| `E2E_STUB_URL` | Controle do n8n simulado usado por esse site. Sem ela, os testes de envio são pulados |
| `E2E_REJECT_URL` | Mesmo site com a chave do Turnstile que sempre reprova |
| `E2E_WORKERS` | Testes simultâneos por grupo (padrão: 4) |

O site testado precisa apontar o n8n para `<stub>/webhook` (no site novo, `<stub>/webhook/staging`) com o segredo falso de [`e2e/site/ports.mjs`](../e2e/site/ports.mjs).

## Travas de envio

- `wizecode.com.br` e `www` nunca recebem formulário, nem com `E2E_ALLOW_SUBMIT_HOSTS`. Os testes de envio falham antes de abrir a página.
- Qualquer outro endereço é recusado até ser liberado, inclusive `localhost:3000`: um `next dev` com `.env.local` real entrega no CRM real.
- Em endereço não liberado, toda escrita feita pelo navegador é cortada na rede, em qualquer teste.
- O navegador só alcança o site, o simulador e o Turnstile. Nenhum evento chega ao PostHog real.

Rotas e SEO podem rodar contra a produção, só leitura. Lá, quatro testes falham hoje por configuração da zona na Cloudflare, não do site: o `Strict-Transport-Security` é substituído por um mais curto (três testes) e o `robots.txt` ganha regras gerenciadas para robôs de IA. O staging está na mesma zona e herda as duas configurações.

## Destinos simulados

[`e2e/site/stub.mjs`](../e2e/site/stub.mjs) faz o papel do n8n e do PostHog, que hoje guarda o backup dos envios. Ele registra o que chegou e simula erro (500) ou indisponibilidade (conexão derrubada). O comportamento é escolhido por e-mail do visitante, e por isso os testes rodam em paralelo.

No site novo o backup é um e-mail. O runtime local não envia: grava cada mensagem em `.cloudflare/tmp/email`, e [`e2e/site/mailbox.mjs`](../e2e/site/mailbox.mjs) lê esses arquivos para `backups()`. A falha do e-mail não é escolhida por visitante: o teste de falha total abre a página em outra porta, onde o binding só aceita outro destinatário.

O site novo sobe em três portas: a normal, a do Turnstile que reprova e a sem e-mail. Cada uma é um processo, porque os segredos valem para o processo inteiro.

## Diferenças esperadas

Toda diferença permitida entre os dois sites fica em [`e2e/contract/differences.ts`](../e2e/contract/differences.ts), com motivo e os dois valores. Os dois são verificados: `E2E_TARGET` escolhe qual. O que não estiver ali é regressão. Cada execução lista as diferenças que usou.

## O que falta migrar

[`e2e/contract/migration.ts`](../e2e/contract/migration.ts) lista o que o site novo ainda não tem e o ticket que entrega cada parte. Os testes que dependem dela são pulados, com o motivo no relatório, só com `E2E_TARGET=new`. Quem entrega apaga a entrada. A lista está vazia desde o #98; a função sai junto com o Next, no #99.

## Busca, compartilhamento e medição

- **Sitemap:** página nova indexável entra em [`site/data/sitemap.data.ts`](../site/data/sitemap.data.ts) e em `sitemapPaths`, nas diferenças.
- **Imagem de compartilhamento:** desenhada no build por [`site/lib/sharing-image.ts`](../site/lib/sharing-image.ts), com a fonte baixada do Google Fonts. Não existe no `astro dev`.
- **Indexação:** só o Preview envia `X-Robots-Tag: noindex, nofollow`. A produção não envia.
- **Web Analytics:** a zona `wizecode.com.br` tem a instalação automática da Cloudflare ligada, e ela injeta o script em todo HTML que passa pelo proxy, inclusive no staging. **Não instale o script no código:** as visitas seriam contadas em dobro. O site não envia eventos personalizados.

## CI e staging

[`site.yml`](../.github/workflows/site.yml) roda tipos, lint, builds e a suíte dos dois sites em cada PR. Não usa segredos nem publica.

Quem publica é o Workers Builds, da Cloudflare: cada push em `feature/migracao-astro` vai para `https://staging.site.wizecode.com.br`, um Preview do Worker `wizecode-institucional`. Ele **não espera o CI**, então a proteção fica no merge: a branch só aceita PR com os checks `Tipos e lint`, `Site atual (Next)` e `Site novo (Astro)` verdes. Outras branches e PRs não geram build nem endereço público.

| Configuração do Workers Builds | Valor |
| --- | --- |
| Worker | `wizecode-institucional` |
| Branch de produção | `feature/migracao-astro`, até o #100 |
| Build | `npm run site:build:preview` |
| Deploy | `npx cf previews deploy --prebuilt --preview-name staging` |
| Builds de prévia | desligados |

"Branch de produção" é só o nome do campo: o comando de deploy cria um Preview, e nada vai para produção. Ligar os builds de prévia não serve, porque eles valem para todas as branches, sem filtro. A `main` não é acompanhada até a virada.

O `cf` recusa publicar um build de Preview em produção e o contrário; o CI confere essa trava. O Preview não herda variáveis nem segredos da produção; o que ele precisa está em [`FORMS.md`](FORMS.md).

O Node vem do `.nvmrc`, o mesmo do CI. Depois da publicação, no mesmo commit, rode `npm run site:check-staging`: ele confere o endereço real, incluindo `noindex` e se a versão no ar é a deste build.

O domínio `site.wizecode.com.br` serve só Previews e foi ligado ao Worker pela API, fora do `cloudflare.config.ts`. Ele cria o curinga `*.site.wizecode.com.br` no DNS e o certificado. Uma regra da zona desliga Rocket Loader e ofuscação de e-mail nesses endereços. O `workers.dev` fica desligado.

## Referências de tela e de texto

Ficam em `e2e/snapshots`: 48 telas (12 páginas, celular e desktop, dois temas) e o texto de cada página. A tela tolera 0,1% dos pixels; o texto não tolera nada, porque uma palavra trocada caberia nessa folga.

- **Ambiente:** fontes e suavização mudam entre sistemas. As telas são gravadas e comparadas só no contêiner oficial do Playwright, na versão instalada. Não regrave fora dele. No CI, use a mesma imagem.
- **Estabilidade:** animações paradas, digitação do terminal concluída, partículas ocultas e ano do rodapé fixo.
- **Peso:** cerca de 12 MB. A atualização recomprime os PNGs sem perda. Cada regravação soma ao histórico do Git, então regrave só o que mudou.
- **Atualizar:** rode `npm run test:e2e:update`, confira cada imagem no diff e explique a mudança no PR. Durante a migração, a referência é o site atual: não a regrave para fazer o site novo passar. Subir a versão do Playwright troca o navegador e pode exigir regravação; faça isso em PR próprio.

## Lighthouse

[`e2e/lighthouse/reference-next.json`](../e2e/lighthouse/reference-next.json) guarda a medição do site público antes da migração: celular, mediana de três execuções por página. O novo site não pode ficar pior em nenhuma página.

```bash
npm run lighthouse -- --base https://staging.site.wizecode.com.br --out test-results/lighthouse/new.json
```

As medições são em sequência e levam cerca de 10 minutos. Deixe a máquina ociosa e compare o `benchmarkIndex` com o da referência: se for muito diferente, a CPU influenciou o resultado. A medição só lê páginas e bloqueia o registro de eventos.
