# Testes

O projeto tem um único ponto de teste: o site rodando, acessado por HTTP e navegador com Playwright. Não há testes unitários. A mesma suíte valida o build local, o staging e, só leitura, a produção. Ela nasceu contra o site antigo, em Next.js, e as referências continuam sendo a prova de paridade da migração (issue #86).

Um teste verifica o que o visitante vê ou o que chega ao destino externo. Nunca nomes de componentes, classes, estado interno ou qual framework gerou a página.

## Rodar

Requisitos: `npm ci`, `npx playwright install chromium` e Docker (só para o grupo visual). O Turnstile usa as chaves oficiais de teste da Cloudflare, então é preciso ter internet.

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

Argumentos do Playwright vão depois de `-- --`: `npm run test:e2e:forms -- -- -g "currículo"`. O relatório fica em `playwright-report/<grupo>`.

## Outro endereço

| Variável | Uso |
| --- | --- |
| `E2E_BASE_URL` | Endereço do site. Sem ela, a suíte sobe o site local em `http://127.0.0.1:3100` |
| `E2E_SKIP_BUILD` | Reaproveita o último build, como no CI |
| `E2E_ALLOW_SUBMIT_HOSTS` | Hosts, com porta, que podem receber formulários, separados por vírgula |
| `E2E_STUB_URL` | Controle do n8n simulado usado por esse site. Sem ela, os testes de envio são pulados |
| `E2E_REJECT_URL` | Mesmo site com a chave do Turnstile que sempre reprova |
| `E2E_WORKERS` | Testes simultâneos por grupo (padrão: 4) |

O site testado precisa apontar o n8n para `<stub>/webhook/staging` com o segredo falso de [`e2e/site/ports.mjs`](../e2e/site/ports.mjs).

## Travas de envio

- `wizecode.com.br` e `www` nunca recebem formulário, nem com `E2E_ALLOW_SUBMIT_HOSTS`. Os testes de envio falham antes de abrir a página.
- Qualquer outro endereço é recusado até ser liberado, inclusive `localhost`: um servidor de desenvolvimento com valores reais no `.dev.vars` entrega na automação real.
- Em endereço não liberado, toda escrita feita pelo navegador é cortada na rede, em qualquer teste.
- O navegador só alcança o site, o simulador e o Turnstile.

Contra a produção, rode só os grupos que não enviam nada: rotas, SEO e textos, interação e visual.

```bash
E2E_BASE_URL=https://www.wizecode.com.br npm run test:e2e:routes
E2E_BASE_URL=https://www.wizecode.com.br npm run test:e2e:interaction
E2E_BASE_URL=https://www.wizecode.com.br npm run test:e2e:visual
```

Lá, o teste do `noindex` é pulado, e os de texto, os de tela e o do atalho de tema no contato respondem no lugar do Turnstile, que com a chave real pede um clique ao navegador automatizado. O Turnstile real só é conferido à mão. Alguns testes falham por configuração da zona na Cloudflare, não do site: o `Strict-Transport-Security` é substituído por um mais curto e o `robots.txt` ganha regras gerenciadas para robôs de IA. O staging está na mesma zona e herda as duas configurações.

## Destinos simulados

[`e2e/site/stub.mjs`](../e2e/site/stub.mjs) faz o papel do n8n. Ele registra o que chegou e simula erro (500) ou indisponibilidade (conexão derrubada). O comportamento é escolhido por e-mail do visitante, e por isso os testes rodam em paralelo.

O backup é um e-mail. O runtime local não envia: grava cada mensagem em `.cloudflare/tmp/email`, e [`e2e/site/mailbox.mjs`](../e2e/site/mailbox.mjs) lê esses arquivos para `backups()`. A falha do e-mail não é escolhida por visitante: o teste de falha total abre a página em outra porta, onde o binding só aceita outro destinatário.

O site sobe em três portas: a normal, a do Turnstile que reprova e a sem e-mail. Cada uma é um processo, porque os segredos valem para o processo inteiro.

## Diferenças esperadas

O contrato e as referências foram tirados do site antigo. O que o site faz diferente **de propósito** fica em [`e2e/contract/differences.ts`](../e2e/contract/differences.ts): o motivo, o valor antigo (`before`) e o esperado (`after`), que é o que os testes verificam. O que não estiver ali é regressão. Cada execução lista as diferenças que usou.

A política de privacidade tem referências próprias de texto e de tela, e a home tem de tela, com o sufixo `-new`. As antigas continuam em `e2e/snapshots` como registro.

## Busca, compartilhamento e medição

- **Sitemap:** página nova indexável entra em [`site/data/sitemap.data.ts`](../site/data/sitemap.data.ts) e em `sitemapPaths`, nas diferenças.
- **Assistentes de IA:** `/llms.txt` e `/llms-full.txt` são gerados no build a partir dos dados das páginas e de [`site/data/llms.data.ts`](../site/data/llms.data.ts). Cidade e região atendida ficam em [`lib/structured-data.ts`](../lib/structured-data.ts), nesse arquivo e nas perguntas da home: ao mudar uma, mude as três.
- **Imagem de compartilhamento:** desenhada no build por [`site/lib/sharing-image.ts`](../site/lib/sharing-image.ts), com a fonte baixada do Google Fonts. Não existe no `astro dev`.
- **Indexação:** só o Preview envia `X-Robots-Tag: noindex, nofollow`. A produção não envia.
- **Web Analytics:** a zona `wizecode.com.br` tem a instalação automática da Cloudflare ligada, e ela injeta o script em todo HTML que passa pelo proxy, inclusive no staging. **Não instale o script no código:** as visitas seriam contadas em dobro. O site não envia eventos personalizados.

## CI, staging e produção

[`site.yml`](../.github/workflows/site.yml) roda tipos, lint, builds e a suíte em cada PR. Não usa segredos nem publica.

Quem publica é o Workers Builds, da Cloudflare, no Worker `wizecode-institucional`:

| | Produção | Staging |
| --- | --- | --- |
| Endereço | `https://www.wizecode.com.br` | `https://staging.site.wizecode.com.br`, um Preview |
| Quando | push na `main` | push na `development` |
| No painel | configuração de produção | builds de prévia (Previews Base) |
| Build | `npm run site:build` | `[ "$WORKERS_CI_BRANCH" != development ] \|\| npm run site:build:preview` |
| Deploy | `npx cf deploy --prebuilt` | `[ "$WORKERS_CI_BRANCH" != development ] \|\| npx cf previews deploy --prebuilt --preview-name staging` |
| Variável de build | `TURNSTILE_SITE_KEY` | nenhuma |

Os builds de prévia valem para todas as branches, sem filtro. Por isso a trava fica no próprio comando: em outra branch, o build termina com sucesso sem publicar nada. **Não a remova:** qualquer branch passaria a sobrescrever o staging.

O Workers Builds **não espera o CI**, então a proteção fica no merge: `development` e `main` só aceitam PR com os checks `Tipos e lint` e `Site novo (Astro)` verdes, e a `main` só aceita merge normal.

O `cf` recusa publicar um build de Preview em produção e o contrário; o CI confere essa trava. O Preview não herda variáveis nem segredos da produção; o que ele precisa está em [`FORMS.md`](FORMS.md).

O Node vem do `.nvmrc`, o mesmo do CI. Depois da publicação, no mesmo commit, rode `npm run check:staging` ou, para a produção, `npm run check:production` com `TURNSTILE_SITE_KEY` no ambiente. Ele faz o build e compara com o endereço real: cada página e cada arquivo publicado, os cabeçalhos, os redirecionamentos e o `noindex`. Antes de comparar, descarta o que a zona acrescenta (regras para robôs de IA no `robots.txt`, o link-armadilha e a detecção de JavaScript no HTML, o script do Web Analytics) e a data do sitemap. O HSTS não é comparado, porque a zona o substitui. Um arquivo que existe no ar e saiu do build não é detectado.

O domínio `site.wizecode.com.br` serve só Previews e foi ligado ao Worker pela API, fora do `cloudflare.config.ts`. Ele cria o curinga `*.site.wizecode.com.br` no DNS e o certificado. Uma regra da zona desliga Rocket Loader e ofuscação de e-mail nesses endereços e no `www`. O `workers.dev` fica desligado. O endereço público, a volta de versão e o teste com fork estão em [`OPERATIONS.md`](OPERATIONS.md).

## Referências de tela e de texto

Ficam em `e2e/snapshots`: 44 telas (11 páginas, celular e desktop, dois temas) e o texto de cada página. A tela tolera 0,1% dos pixels; o texto não tolera nada, porque uma palavra trocada caberia nessa folga.

- **Ambiente:** fontes e suavização mudam entre sistemas. As telas são gravadas e comparadas só no contêiner oficial do Playwright, na versão instalada. Não regrave fora dele. No CI, use a mesma imagem.
- **Estabilidade:** animações paradas, digitação do terminal concluída, partículas ocultas e ano do rodapé fixo.
- **Peso:** cerca de 12 MB. A atualização recomprime os PNGs sem perda. Cada regravação soma ao histórico do Git, então regrave só o que mudou.
- **Atualizar:** rode `npm run test:e2e:update`, confira cada imagem no diff e explique a mudança no PR. Não regrave só para fazer um teste passar. Subir a versão do Playwright troca o navegador e pode exigir regravação; faça isso em PR próprio.

## Lighthouse

[`e2e/lighthouse/reference-next.json`](../e2e/lighthouse/reference-next.json) guarda a medição do site antigo: celular, mediana de três execuções por página. O site não pode ficar pior em nenhuma página.

```bash
npm run lighthouse -- --base https://staging.site.wizecode.com.br --out test-results/lighthouse/summary.json
```

As medições são em sequência e levam cerca de 10 minutos. Deixe a máquina ociosa e compare o `benchmarkIndex` com o da referência: se for muito diferente, a CPU influenciou o resultado. A medição só lê páginas e bloqueia o registro de visitas.
