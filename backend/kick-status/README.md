# Consulta de status da KICK (somente servidor)

O módulo consulta [a API oficial de canais](https://docs.kick.com/apis/channels) para
`souoth`. Use Node 22+ e forneça `KICK_CLIENT_ID` e `KICK_CLIENT_SECRET` pelo
gerenciador de segredos do servidor. Não use a chave da transmissão, não grave
segredos no Git e não importe este módulo no navegador.

O retorno contém somente `status` (`live`, `offline` ou `unknown`) e
`checkedAt` (nulo se não houve confirmação). Uma falha nunca vira offline. A
consulta autentica a cada chamada: não exponha o módulo diretamente a requisições
dos visitantes. Use uma instância de `createKickStatusReader()`, de `cache.mjs`,
por processo. O cache guarda um resultado confirmado por 60 segundos, junta
consultas concorrentes e espera 15 segundos antes de retentar após falha. Não
reaproveita status vencido quando a atualização falha. Para mais de um processo,
a integração precisa de cache compartilhado ou outra forma de limitar as
consultas entre instâncias. Não copie a resposta original da KICK para o site.

O endpoint local é `GET /api/v1/kick/status`:

```sh
node backend/kick-status/server.mjs
curl -i http://127.0.0.1:8787/api/v1/kick/status
```

Retorna HTTP 200 para estados confirmados ou 503 com `Retry-After: 15` quando
não há confirmação. Sem credenciais não há chamadas externas. O servidor abre
somente em loopback e não habilita CORS. Para produção, providencie um runtime
autorizado, TLS, configuração de origem no gateway e uma única instância ou
limitação compartilhada. Valide o início e o fim de uma transmissão real
antes de conectar a interface. Não há serviço público ou mudança no Creator. O pacote
do GitHub Pages exclui `backend/`. O player, o link da KICK e a agenda continuam
funcionando como antes.

Teste local, sem conta ou chamadas externas:
```sh
node --test backend/kick-status/*.test.mjs
```
