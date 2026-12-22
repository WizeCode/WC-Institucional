# Virada para o Cloudflare Workers

Roteiro do [#100](https://github.com/WizeCode/WC-Institucional/issues/100): `www.wizecode.com.br` deixa a Vercel e passa a ser servido pelo Worker `wizecode-institucional`. Só começa com a aprovação do Pedro. Depois da virada, este arquivo pode ser apagado.

O repositório é público: nada de segredo, URL de webhook ou dado pessoal aqui, em PRs ou em issues.

## Estado em 22/12/2026

| Item | Hoje |
| --- | --- |
| `www` | CNAME para o domínio sem `www`, **já com proxy** da Cloudflare; a origem é a Vercel |
| Sem `www` | CNAME para a Vercel, **sem proxy**, TTL de 10 min; a Vercel responde 307 para o `www` |
| Worker | produção ainda é o modelo vazio do painel: sem segredos e sem domínio público. Staging no ar |
| `site.wizecode.com.br` | ligado ao Worker só para Previews |
| Workers Builds | acompanha a `development`; prévias desligadas; sem variáveis de build |
| Vercel | publica a `main` (`9375ee7`). O build do código novo **já falha** lá, e a última versão boa continua no ar |
| Zona | Rocket Loader e ofuscação de e-mail ligados no `www`; HSTS de 30 dias, sem subdomínios; sem regra de redirecionamento |
| Turnstile | o widget do site aceita `wizecode.com.br`, o que [inclui os subdomínios](https://developers.cloudflare.com/turnstile/concepts/hostname-management/) |
| E-mail | `envios` ativo no Email Sending; Email Routing desligado; MX do Titan no domínio principal |
| Web Analytics | instalação automática já ativa no `www` e no staging |
| GitHub | `development` protegida; `main` sem proteção |

## Decisões

**`www` por rota, não por domínio personalizado.** O painel não aceita um domínio personalizado onde já existe um CNAME, e apagar o registro abriria uma janela sem DNS. Como o `www` já tem proxy, uma [rota](https://developers.cloudflare.com/workers/configuration/routing/routes/) `www.wizecode.com.br/*` põe o Worker na frente sem mexer no DNS, e apagá-la devolve o site à Vercel. Um novo deploy não mexe nela (abaixo).

**A rota nasce no painel e entra no repositório depois da virada.** No `cf` 1.3.0, o instalado, o deploy só grava rotas quando o `cloudflare.config.ts` declara alguma; sem declaração, nenhuma chamada altera as existentes (`node_modules/cf/dist/upload-error-6d884e8a.mjs`, função `Cs`: `a.length>0&&f.push(ns(…))`, em que `a` são as rotas da configuração). A documentação do Wrangler, de onde vem esse código, [diz o mesmo](https://developers.cloudflare.com/workers/wrangler/configuration/#source-of-truth): sem rotas no arquivo, elas são geridas só pelo painel. O passo 13 prova isso antes de o DNS mudar.

- **Durante a virada, no painel.** Se a rota estivesse no repositório, o passo 8 já trocaria o `www`, e um deploy recriaria a rota apagada para voltar ao site antigo.
- **Depois, no repositório (passo 22).** Após o passo 15 não há origem atrás do `www`: uma rota apagada por engano no painel derruba o site. Declarada, ela volta no deploy seguinte e fica visível em revisão. Como a rota já existe nessa hora, declarar não antecipa nada, e [rotas não valem para Previews](https://developers.cloudflare.com/workers/previews/).

**Tempo fora do ar esperado: nenhum.** Por até cerca de um minuto, visitantes podem receber o site antigo ou o novo. Quem estiver com um formulário do site antigo aberto na hora da troca verá erro ao enviar. Prefira um horário de pouco movimento.

**Credencial dos webhooks trocada depois do `www`.** O n8n guarda um valor só. Trocar antes deixaria o site atual sem entregar. Depois da troca do `www`, o intervalo entre mudar o n8n e o Worker cai no e-mail de backup, sem perda.

**HSTS da zona sem mudança.** Continua como no site atual.

### Staging depois da virada

| Opção | PR de fork | Outras branches | Manutenção |
| --- | --- | --- | --- |
| **Prévias do Workers Builds, com trava de branch** | Sem segredo no GitHub. A documentação fala em push no repositório conectado e não cita forks: testar (passo 14) | Cada push inicia um build que termina sem publicar | Só configuração no painel |
| Prévias sem trava | Igual | Todas publicam; com `--preview-name staging`, sobrescrevem o staging | Nenhuma |
| Deploy Hook para a `development` | A URL é um segredo e exige outro sistema para chamá-la | Nenhuma | Um segredo e um workflow a mais |
| GitHub Actions | `pull_request` de fork não recebe segredos, mas o token da Cloudflare passa a morar no GitHub | Controladas no workflow | Token para guardar e trocar |
| Outro Worker | Igual à primeira | Nenhuma | Segredos, domínio e configuração em dobro |

**Recomendação: a primeira.** Mantém o Workers Builds, um Worker e `staging.site.wizecode.com.br`. As [prévias valem para todas as branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), então a trava fica no próprio comando, com a variável [`WORKERS_CI_BRANCH`](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#default-variables). Se um fork conseguir iniciar um build, desligue as prévias e use o Deploy Hook, chamado por um workflow de `push` na `development`.

Configuração do Workers Builds a partir da virada:

```bash
# Produção: branch main, com a variável de build TURNSTILE_SITE_KEY
npm run site:build
npx cf deploy --prebuilt

# Prévias (Previews Base): só a development publica
[ "$WORKERS_CI_BRANCH" != development ] || npm run site:build:preview
[ "$WORKERS_CI_BRANCH" != development ] || npx cf previews deploy --prebuilt --preview-name staging
```

Em cada par, o primeiro é o comando de build e o segundo, o de deploy. A trava ainda não foi testada no Workers Builds: confira o primeiro build de outra branch, que deve terminar sem publicar.

## Antes do dia

Nada aqui muda o site público.

| # | Quem | Ação | Como conferir | Como desfazer |
| --- | --- | --- | --- | --- |
| 1 | Pedro | **Parcialmente feito.** Staging aprovado (`734f12d`), com registro no #100. Falta escolher dia e horário | Dia e horário em um comentário no ticket | – |
| 2 | Agente | Salvar fora do repositório a lista de registros DNS e as regras da zona. Rodar `npm run check:staging` | Arquivo salvo; staging igual ao build | – |
| 3 | Pedro | Em Worker `wizecode-institucional` > Settings > Variables and Secrets (Production), criar os segredos `N8N_WEBHOOK_URL` (o atual, sem barra no fim), `TURNSTILE_SECRET_KEY` (do widget do site) e `N8N_WEBHOOK_SECRET` com um **valor errado de propósito**, para o passo 9 | Os três nomes aparecem na lista | Apagar os segredos |
| 4 | Agente | Teste do alerta de falha (abaixo) | Alerta recebido no WhatsApp | Apagar a cópia do fluxo |

## No dia

### Publicar a versão de produção, ainda sem visitantes

| # | Quem | Ação | Como conferir | Como desfazer |
| --- | --- | --- | --- | --- |
| 5 | Agente | PR para a `development` com a data do dia em `review.date`, em `site/data/privacy-policy.data.ts` | Checks verdes; data certa no staging | Reverter o PR |
| 6 | Agente | Abrir o PR `development` → `main` e esperar os checks. Só então criar a regra da `main`: PR obrigatório, `Tipos e lint` e `Site novo (Astro)` verdes, só merge normal, sem force-push nem exclusão. Antes disso, um hotfix do site atual ficaria bloqueado | PR aprovado pela regra | Desativar a regra |
| 7 | Pedro | Na Vercel, projeto do site > Settings > Git > **Disconnect**. A última versão continua no ar; o merge deixa de acionar a Vercel | `www` responde com `x-vercel-id` | Reconectar o repositório |
| 8 | Agente | Trocar o Workers Builds pela configuração acima, em uma única alteração. **Depois**, fazer o merge normal do PR. Trocar a branch não inicia build; o push do merge, sim | Build da `main` com sucesso; `www` ainda na Vercel | Voltar a configuração anterior (`docs/TESTING.md`). Reverter o merge na `main` não afeta visitantes |

A partir do passo 8, a `main` não gera mais o site antigo: um hotfix dele teria de sair de `9375ee7`, à mão. Siga até o passo 12 no mesmo dia.

### Testar a versão de produção

| # | Quem | Ação | Como conferir | Como desfazer |
| --- | --- | --- | --- | --- |
| 9 | Agente e Pedro | Abrir `site.wizecode.com.br` só para a equipe e testar (abaixo) | Todos os itens do teste | Voltar o domínio para "Preview" e apagar a regra de bloqueio |

1. **Agente:** criar uma regra de WAF que bloqueie `site.wizecode.com.br` para qualquer IP que não seja o da equipe. O IP fica só na regra. Incluir `site.wizecode.com.br` na regra de configuração que desliga Rocket Loader e ofuscação de e-mail nos Previews. Só depois, em Worker > Domains, mudar `site.wizecode.com.br` de "Preview" para "Production and Preview". Conferir que uma rede de fora recebe 403 e que o staging continua no ar.
2. **Agente:** com `TURNSTILE_SITE_KEY` no ambiente, rodar `npm run check:production -- https://site.wizecode.com.br`.
3. **Pedro:** com o segredo errado do passo 3, enviar um contato e uma Candidatura com o nome `TESTE BACKUP`, dados fictícios e um PDF fictício. O n8n recusa; os dois e-mails chegam a `contato@`, com todos os campos e o PDF.
4. **Pedro:** trocar `N8N_WEBHOOK_SECRET` pelo valor **atual** e avisar a equipe. Enviar um contato e uma Candidatura com o nome `TESTE Virada`, abrindo o site com `?utm_source=teste&utm_medium=virada&utm_campaign=ticket-100`.
5. **Agente:** conferir as linhas nas planilhas, com as três UTMs, e o currículo na pasta. Isso cobre o critério de UTM do #97. Apagar as linhas e o arquivo.
6. **Agente:** voltar `site.wizecode.com.br` para "Preview" e apagar a regra de bloqueio.

Se algo falhar, pare aqui: nenhum visitante foi afetado.

### Trocar o endereço público

| # | Quem | Ação | Como conferir | Como desfazer |
| --- | --- | --- | --- | --- |
| 10 | Agente | Incluir `http.host eq "www.wizecode.com.br"` na mesma regra de configuração do teste | HTML do `www` sem `rocket-loader` nem `email-decode`; site atual normal | Voltar a expressão anterior |
| 11 | Pedro | Confirmar a troca em uma frase | – | – |
| 12 | Agente | Criar a rota `www.wizecode.com.br/*` para o Worker | `npm run check:production`; resposta sem `x-vercel-id` | **Apagar a rota**: o site antigo volta em segundos |
| 13 | Agente | Provar que a rota sobrevive a um deploy, com a origem antiga ainda no DNS: em Worker > Deployments, refazer o último build da `main` | Versão nova ativa; a rota continua em Domains & Routes; `npm run check:production` passa; resposta sem `x-vercel-id` | Se a rota sumir, o `www` volta sozinho à Vercel. **Pare: o passo 15 só acontece se este passar** |
| 14 | Agente e Pedro | Um contato `TESTE Virada` com UTM pelo `www`. Um PR inofensivo vindo de um fork, com a branch chamada `development` | Linha na planilha, apagada depois. Nenhum build do fork no Workers Builds | Se o formulário falhar, apagar a rota. Se o fork gerar build, desligar as prévias |
| 15 | Agente | Só com o passo 13 aprovado: trocar, no mesmo registro, o conteúdo do `www` para `AAAA 100::`, com proxy. Ele deixa de depender do domínio sem `www` | `www` normal | Voltar o CNAME |
| 16 | Agente | Criar a regra de redirecionamento 301 de `wizecode.com.br` para `https://www.wizecode.com.br`, com caminho e query. Depois, trocar o registro do domínio sem `www` para `AAAA 100::`, com proxy | `https://wizecode.com.br/contato?a=1` responde 301 da Cloudflare para o mesmo caminho no `www`. Por até 10 min a Vercel ainda responde a alguns, com o mesmo destino | Voltar o CNAME da Vercel, sem proxy, e desativar a regra |
| 17 | Agente | Comparar MX, SPF, DKIM e DMARC do domínio, de `envios` e de `send` com a lista do passo 2. **Não tocar neles** | Nenhuma diferença; Pedro envia e recebe um e-mail | Restaurar pela lista |

### Fechar

| # | Quem | Ação | Como conferir | Como desfazer |
| --- | --- | --- | --- | --- |
| 18 | Pedro | Com o `www` estável, trocar a credencial: gerar um valor novo (`openssl rand -hex 32`), salvar na credencial dos webhooks no n8n e, logo em seguida, em `N8N_WEBHOOK_SECRET` no Worker. Não despublicar nem editar o fluxo | Um contato e uma Candidatura `TESTE Virada` chegam às planilhas, sem e-mail de backup, e são apagados | Não volte ao valor antigo; gere outro. Enquanto os dois lados divergirem, os envios chegam por e-mail |
| 19 | Agente | Rodar rotas e SEO contra o `www`: `E2E_BASE_URL=https://www.wizecode.com.br npm run test:e2e:routes`. Só leitura | Só as falhas da zona descritas em `docs/TESTING.md` (HSTS e `robots.txt`) | – |
| 20 | Agente | Criar a tag `v2.0.0` no merge da `main` e a release | Tag no commit publicado | Apagar a tag |
| 21 | Pedro | Reenviar `https://www.wizecode.com.br/sitemap.xml` no Search Console. No Web Analytics, ver visitas do `www` | Sitemap aceito; visitas do dia | – |
| 22 | Agente | PR com a configuração nova em `docs/TESTING.md` e a rota no `cloudflare.config.ts`, só para produção: `triggers: isPreview ? [] : [triggers.fetch({ pattern: "www.wizecode.com.br/*", zone: "wizecode.com.br" })]`. Antes do merge na `main`, conferir que o token do Workers Builds tem Workers Routes (edit) na zona. Marcar os critérios no #97 e no #100 | Depois do deploy: uma só rota em Domains & Routes e `npm run check:production` | Reverter o PR; a rota do painel continua. Para voltar ao site antigo daqui em diante, reverter antes de apagar a rota |

O Preview de staging não muda durante a virada.

## O que dá para desfazer, e até quando

Não há reserva planejada na Vercel. A volta abaixo só existe enquanto a última versão continuar publicada lá.

| Momento | Volta possível |
| --- | --- |
| Até o passo 11 | Total. O site antigo continua no ar; só o passo 10 o altera, ao desligar Rocket Loader e ofuscação de e-mail |
| Do 12 ao 17 | O site antigo volta ao apagar a rota e restaurar os registros. Os formulários dele ainda funcionam |
| Depois do 18 | As páginas antigas ainda voltam, mas **os formulários delas deixam de chegar ao n8n**. Prefira corrigir para a frente |
| Depois do #101 | Nenhuma volta ao site antigo |

**Versões do Worker:** a primeira publicação não tem versão boa anterior; a que existe é o modelo vazio do painel. Nunca volte para ela. Voltar para uma versão anterior ao passo 18 pode trazer junto o segredo antigo: confira com um envio de teste.

## Alerta de falha da planilha (#97)

O fluxo de produção "WC Institucional" não é editado nem despublicado. O teste usa uma cópia que nunca é publicada:

1. Avisar quem recebe os alertas.
2. Criar um fluxo novo, "TESTE alerta de falha", com um gatilho **manual** e um item de dados fictícios no formato que o webhook entrega. Sem webhook, para não disputar o endereço real.
3. Copiar da produção só os nós "Salvar Lead na planilha" e "Avisar falha de gravação", ligados pela saída de erro. **Não** copiar o aviso ao grupo.
4. No nó da planilha, trocar o documento por um identificador que não existe. Conferir isso antes de executar.
5. Executar uma vez, à mão. O nó tenta três vezes, em cerca de 10 segundos, e segue pela saída de erro.
6. **Esperado:** um alerta no WhatsApp com "Contato", o nome da etapa e o número da execução, sem dados pessoais. Nenhuma linha nova na planilha real.
7. Repetir com "Salvar candidatura na planilha", se quiser cobrir a Candidatura. Apagar a cópia.

O teste prova o nó de aviso, a credencial e a entrega da mensagem. A ligação entre os nós na produção é conferida por leitura do fluxo.
