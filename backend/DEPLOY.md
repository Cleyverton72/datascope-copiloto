# Backend Python em produção

O backend está preparado para hospedagem com Docker.

## Render

O arquivo `render.yaml`, na raiz do projeto, descreve um serviço gratuito de
teste. Ele usa o `Dockerfile` da pasta `backend` e verifica a rota
`/api/health` durante a publicação.

No plano gratuito, o SQLite fica em armazenamento temporário. Quando o serviço
reiniciar, os dados de demonstração serão criados novamente. Para guardar
arquivos enviados de forma permanente, será necessário usar um disco pago ou
trocar o SQLite por um banco persistente.

## Variáveis necessárias

- `PORT`: porta entregue pelo servidor.
- `DATASCOPE_DB`: caminho do arquivo SQLite.
- `DATASCOPE_ALLOWED_ORIGINS`: endereço do site React.
- `SALES_API_URL`: endereço opcional de uma API de vendas.
- `SALES_API_TOKEN`: token opcional da API de vendas.

Depois que o backend receber um endereço público, copie esse endereço para `VITE_API_URL` no build do React.
