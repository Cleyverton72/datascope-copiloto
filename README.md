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

A API cria automaticamente `backend/datascope.db` e a tabela `vendas`. No modo local, o React identifica a API e envia as perguntas para consultas SQL. A interface publicada mantém o modo do navegador quando a API Python não estiver ligada.
