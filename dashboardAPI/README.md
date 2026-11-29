# Dashboard API

## Deploy com empresas e níveis de acesso

Configure `MONGO_URI` e `JWT_SECRET` no ambiente da API. Para criar o primeiro administrador, configure também `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA` (mínimo de 8 caracteres).

Use `.env.example` como referência para o ambiente local; não copie credenciais reais para esse arquivo. Configure `CORS_ORIGINS` como uma lista separada por vírgulas dos domínios permitidos do front-end. Em produção, a API não libera origens por padrão. No Render, configure `TRUST_PROXY_HOPS=1` para que `req.ip` use o IP encaminhado pelo único proxy confiável; ajuste somente se a topologia de proxies mudar.

Os registros de ações aceitam contagens inteiras de 0 a 1.000.000 e datas no formato `YYYY-MM-DD`. Para executar a suíte mínima: `npm test`.

Antes de subir a nova versão da API:

1. Faça backup do banco.
2. Se ainda houver usuários antigos sem empresa, no diretório `dashboardAPI`, execute `npm run migrar:empresas` usando a URI do banco. O script preserva os IDs usados por pontos e ações; CNPJs informados precisam ter 14 caracteres após normalização.
3. Execute `npm run migrar:cnpj-empresa` para remover o índice único antigo de CNPJ. Essa migração não altera os registros existentes; ela permite que empresas diferentes compartilhem o mesmo CNPJ.
4. Implante a API e o front-end atualizados.
5. Se necessário, crie o administrador uma única vez com `npm run criar:admin`; depois, remova as variáveis `ADMIN_*` do ambiente.

O cadastro público está desativado. Empresas e seus primeiros gestores são provisionados por scripts administrativos; gestores podem criar usuários internos pela API. CNPJs podem se repetir entre empresas, mas e-mails de usuários continuam únicos. Os administradores não são criados por rotas da API.
