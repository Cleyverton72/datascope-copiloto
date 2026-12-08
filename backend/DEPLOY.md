# Backend Python em produção

O backend está preparado para hospedagem com Docker.

## Variáveis necessárias

- `PORT`: porta entregue pelo servidor.
- `DATASCOPE_DB`: caminho do arquivo SQLite.
- `DATASCOPE_ALLOWED_ORIGINS`: endereço do site React.
- `SALES_API_URL`: endereço opcional de uma API de vendas.
- `SALES_API_TOKEN`: token opcional da API de vendas.

Depois que o backend receber um endereço público, copie esse endereço para `VITE_API_URL` no build do React.
