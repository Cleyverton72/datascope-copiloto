# DataScope

Copiloto para explorar dados empresariais com perguntas em português.

## Tecnologias

- React para montar a interface.
- HTML para a estrutura da página.
- CSS para o visual e a adaptação a celulares.
- JavaScript para perguntas, respostas e interações.
- Python com Flask para a API de análise.
- SQLite para guardar e consultar as vendas com SQL.

## Rodar a interface

```powershell
npm install
npm run dev
```

## Rodar a API Python

```powershell
cd backend
python -m pip install -r requirements.txt
python app.py
```

A API cria automaticamente `backend/datascope.db` e a tabela `vendas`. Cada registro pode guardar a coluna `data_venda`, usada nos filtros **Este mês**, **Últimos 3 meses** e **Ano atual**. No modo local, o React identifica a API e envia as perguntas para consultas SQL. Em produção, o React usa `VITE_API_URL` para conversar com o backend publicado no Render.

## Endereços de produção

- Interface React: `https://datascope-copiloto-20261126.cleytonbanhos261610.chatgpt.site`
- API Python: `https://datascope-copiloto.onrender.com`

## Conectar uma API de vendas

Sem configuração, o botão **Sincronizar API** carrega dados de demonstração. Para buscar uma API JSON externa antes de iniciar o Python:

```powershell
$env:SALES_API_URL = "https://api.exemplo.com/vendas"
$env:SALES_API_TOKEN = "seu-token-opcional"
python backend/app.py
```

A resposta pode ser uma lista de vendas ou um objeto com a chave `sales`. Cada venda aceita os campos `produto`, `categoria`, `unidades`, `receita` e `data`, além dos nomes equivalentes em inglês. O endpoint `POST /api/sources/sales/sync` busca, organiza e grava os produtos no SQLite.

## Tela Fontes de dados

O item **Fontes de dados** do menu abre a central de conexões. Nela, o usuário pode trocar a planilha CSV, conferir o estado do SQLite e sincronizar a API de vendas. Tokens continuam somente no servidor Python.

## Relatórios

O item **Relatórios** abre o resumo de receita, unidades, categorias e produtos. Quando a API Python está ligada, `GET /api/reports/summary` prepara os totais com SQL. O relatório também pode ser baixado em CSV pelo navegador.

## Perguntar aos dados

O item **Perguntar aos dados** abre uma conversa com histórico de mensagens. O React guarda a conversa e mostra cada resposta. O Python recebe a pergunta em `POST /api/ask`, escolhe a consulta com `if/elif/else` e busca os números no SQLite.
