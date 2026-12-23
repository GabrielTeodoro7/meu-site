# Consulta de status da KICK (somente servidor)

O módulo consulta [a API oficial de canais](https://docs.kick.com/apis/channels) para
`souoth`. Use Node 22+ e forneça `KICK_CLIENT_ID` e `KICK_CLIENT_SECRET` pelo
gerenciador de segredos do servidor. Não use a chave da transmissão, não grave
segredos no Git e não importe este módulo no navegador.

O retorno contém somente `status` (`live`, `offline` ou `unknown`) e
`checkedAt` (nulo se não houve confirmação). Uma falha nunca vira offline. A
consulta autentica a cada chamada: não exponha o módulo diretamente a requisições
dos visitantes. A integração de produção deve usar cache compartilhado com
validade explícita e exibir status desconhecido quando expirar. Não copie a
resposta original da KICK para o site.

Não há serviço ativado, agendamento, nem mudança no Creator neste PR. O pacote
do GitHub Pages exclui `backend/`. O player, o link da KICK e a agenda continuam
funcionando como antes.

Teste local, sem conta ou chamadas externas:
```sh
node --test backend/kick-status/status.test.mjs
```
