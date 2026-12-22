# Formulários

Como um envio sai do site e o que precisa estar configurado em cada ambiente. Vale para o contato (#94) e para a Candidatura (#96).

## Caminho de um envio

1. A página é estática. O formulário é a única parte em React e só carrega, com o Turnstile, quando o visitante chega perto dele.
2. O navegador envia para uma rota do Worker em `site/pages/api/`, criada com `formEndpoint()`.
3. A rota confere método, origem, tipo e tamanho do pedido, valida os dados de novo e só então confere o Turnstile.
4. `deliver()`, em `lib/delivery/`, manda ao n8n e espera até 8 segundos, ou 20 quando há anexo.
5. Se o n8n recusar, demorar ou estiver fora, a equipe recebe um e-mail com todos os campos e o anexo. Para o visitante, é sucesso.
6. Se o e-mail também falhar, ele vê o erro com o link do WhatsApp e os campos continuam preenchidos.

**Repetição:** o botão trava durante o envio, o token do Turnstile só vale uma vez e a mesma mensagem não sai duas vezes depois do sucesso. Resta um caso: se o n8n receber e demorar a responder, o Lead chega aos dois lugares. O e-mail avisa disso.

**Logs:** só códigos (`n8n_failed`, `backup_sent`, `backup_failed`, `turnstile_refused`, `config_missing`), nunca dados do visitante. Os logs de invocação ficam desligados porque guardam endereço e cabeçalhos.

## Adicionar um formulário

Crie a rota com `formEndpoint()`: nome do webhook, tipo do corpo, tamanho máximo, leitura, schema e os campos a enviar. Com `attachment`, o envio ao n8n vira `multipart/form-data` e o arquivo vai também no e-mail. Leia o arquivo só depois de validado no schema da rota. Use `<SecurityCheck>` e `<FormError>` no formulário, com os textos de `site/data/form-feedback.data.ts`.

O e-mail sai por `lib/email/`. Para trocar de fornecedor, escreva outro adaptador e mude `lib/email/index.ts`.

## Currículo da Candidatura

- **Só PDF de até 5 MB.** O navegador e a rota conferem o tipo declarado, o tamanho e o começo do conteúdo (`%PDF-`). O pedido inteiro pode ter 5 MB mais 64 KB de campos.
- **Nome do arquivo:** perde caracteres de controle e de caminho, e sempre termina em `.pdf`. O n8n não usa esse nome: o arquivo no Drive leva o nome do candidato.
- **E-mail:** o Cloudflare Email Sending aceita mensagens de [até 25 MiB](https://developers.cloudflare.com/email-service/platform/limits/). Um PDF de 5 MB ocupa cerca de 7 MiB em base64.
- **Espera no navegador:** até 3 minutos, contando o envio do arquivo em uma rede lenta.
- **Texto do aceite:** texto, link e mensagem de erro ficam em `consent`, em `site/data/application-form.data.ts`. A finalidade e os prazos precisam bater com a política de privacidade. Ao mudar, atualize também `e2e/contract/differences.ts`.

## Configuração

| Nome | Tipo | Onde fica |
| --- | --- | --- |
| `N8N_WEBHOOK_URL` | segredo | Worker ou Preview, sem barra no fim |
| `N8N_WEBHOOK_SECRET` | segredo | Worker ou Preview |
| `TURNSTILE_SECRET_KEY` | segredo | Worker ou Preview |
| `TURNSTILE_SITE_KEY` | pública | variável de **build**; só a produção precisa |
| `SITE_ENVIRONMENT`, `BACKUP_EMAIL_FROM`, `BACKUP_EMAIL_TO`, `EMAIL` | no código | `cloudflare.config.ts` |

**Falha fechada:** se faltar qualquer item, a rota responde "Serviço indisponível." com o WhatsApp e não envia nada a ninguém. O Preview só aceita um webhook com `staging` no endereço, e a produção recusa um que tenha. Assim, um valor colado no ambiente errado não vaza nem perde Leads em silêncio.

### Produção

Os três segredos são cadastrados no painel do Worker, e a `TURNSTILE_SITE_KEY` nas variáveis de build do Workers Builds. Um segredo salvo no painel vale na hora e continua nos deploys seguintes.

**Trocar a credencial dos webhooks:** gere um valor (`openssl rand -hex 32`), salve na credencial do n8n e, logo em seguida, em `N8N_WEBHOOK_SECRET` no Worker. Não despublique nem edite o fluxo. Enquanto os dois lados divergirem, os envios chegam pelo e-mail de backup. Confira com um contato e uma Candidatura de teste e apague os dois. Para desfazer, não volte ao valor antigo; gere outro.

### Staging

O destino é um fluxo separado no n8n, "WC Institucional (staging)". Ele confere o segredo e responde; não grava, não avisa ninguém e não guarda as execuções. O fluxo tem só o SHA-256 do segredo, que existe apenas no Preview. Um **nome que contenha `BACKUP`** recebe erro 503, para testar o e-mail sem mexer na configuração.

O Turnstile usa as chaves oficiais de teste. Os segredos são gravados na última publicação do Preview e cada `cf previews deploy` herda os da anterior. Apagar o Preview apaga os segredos.

**Roteiro depois de publicar:**

1. No Preview `staging`, cadastre os três segredos e atualize o SHA-256 no fluxo de staging. Só na primeira vez.
2. Rode `npm run check:staging`.
3. Em `/contato`, envie com o nome `TESTE Staging`, dados fictícios e uma UTM na URL. Esperado: sucesso, sem e-mail e sem linha nas planilhas.
4. Envie com o nome `TESTE BACKUP Staging`. Esperado: sucesso, e um e-mail de "Site WizeCode (staging)" com todos os campos na caixa da equipe.
5. Em `/trabalhe-conosco`, envie com o nome `TESTE Staging`, dados fictícios e um PDF fictício de 5 MB. Esperado: sucesso, sem e-mail, sem linha na planilha e sem arquivo no Drive.
6. Envie com o nome `TESTE BACKUP Staging` e o mesmo PDF. Esperado: sucesso, e um e-mail com todos os campos e o PDF anexado. Baixe o anexo e compare o SHA-256 com o do original.

Um PDF fictício de exatamente 5 MB, com o SHA-256 dele:

```bash
{ printf '%%PDF-1.4\n'; head -c 5242871 /dev/urandom; } > teste-5mb.pdf && sha256sum teste-5mb.pdf
```

### Local

`npm run dev` conta como Preview. Copie `.env.example` para `.dev.vars` (fora do Git) e preencha os três segredos, usando um webhook de staging e o segredo de teste do Turnstile. O e-mail não sai: o texto é gravado em `.cloudflare/tmp/email`.

## E-mail

O Worker envia por `envios.wizecode.com.br`, um subdomínio só para isso no Cloudflare Email Sending, e o binding só aceita `contato@wizecode.com.br` como destino. Responder ao e-mail responde ao visitante.

O e-mail do domínio principal é do Titan. **Não ative o Email Routing** em `wizecode.com.br`: ele troca os registros MX e derruba o e-mail da empresa.
