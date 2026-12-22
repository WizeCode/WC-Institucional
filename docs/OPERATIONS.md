# Operação

O que cuidar no site publicado. A publicação em si está em [`TESTING.md`](TESTING.md#ci-staging-e-produção), e os formulários, em [`FORMS.md`](FORMS.md).

O repositório é público: nada de segredo, URL de webhook ou dado pessoal aqui, em PRs ou em issues.

## Endereço público

Desde 22/12/2026 (#100), o Worker `wizecode-institucional` responde pelo `www`.

| Peça | Onde fica |
| --- | --- |
| Rota `www.wizecode.com.br/*` | `cloudflare.config.ts` |
| `www` | DNS da zona: CNAME para o domínio sem `www`, com proxy |
| Sem `www` | DNS da zona: `AAAA 100::`, com proxy, e uma regra de redirecionamento 301 para o `www`, com caminho e query |
| Rocket Loader e ofuscação de e-mail desligados | regra de configuração da zona, para o `www` e os Previews |

`100::` é um endereço de descarte: **não há servidor atrás do Worker**. Sem a rota ou sem o proxy, o site sai do ar.

A rota fica no repositório para aparecer em revisão e voltar no deploy seguinte, se alguém a apagar no painel. A lista do arquivo é a que vale: uma rota criada só no painel pode ser apagada pelo próximo deploy. [Rotas não servem Previews](https://developers.cloudflare.com/workers/previews/).

O token do Workers Builds precisa de **Workers Routes (edit)** na zona. Sem isso, o código é publicado, a rota existente continua e o build termina com erro.

O MX, o SPF, o DKIM e o DMARC do domínio são do Titan. Não mexa neles ao mudar o site.

## Voltar uma versão

O site antigo não existe mais: a volta é sempre para uma versão do Worker.

1. **Rápido:** em Worker > Deployments, escolha a versão anterior e **Rollback**. Nunca escolha uma de antes de 22/12/2026: é o modelo vazio do painel.
2. **Definitivo:** reverta a mudança por PR, até a `main`. Sem isso, o próximo merge publica o problema de novo.
3. Confira com `npm run check:production` no commit da versão que ficou no ar.

Uma versão pode levar junto os segredos de quando foi criada. Nesse caso, depois de voltar para uma anterior à última troca de credencial, o n8n recusa os envios e eles chegam só pelo e-mail de backup. Cadastre o segredo atual de novo e faça um envio de teste.

## PR de fork

A documentação do Workers Builds não diz se um PR vindo de fork gera build. A trava de branch compara só o nome, e um fork pode ter uma branch chamada `development`. **Teste pendente:**

1. De um fork, abra um PR inofensivo a partir de uma branch chamada `development`.
2. Em Worker > Deployments > Builds, nenhum build do fork deve aparecer, e o staging não deve mudar. Feche o PR.
3. Se aparecer, desligue os builds de prévia. O staging passa a ser publicado por um Deploy Hook, chamado por um workflow de `push` na `development`, com a URL guardada como segredo do GitHub.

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
