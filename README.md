# DataScope

Copiloto para explorar dados empresariais com perguntas em português.

## Tecnologias

- React para montar a interface.
- HTML para a estrutura da página.
- CSS para o visual e a adaptação a celulares.
- JavaScript para perguntas, respostas e interações.
- Python com Flask para a API de análise.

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

A interface publicada também possui respostas demonstrativas no navegador. Isso permite testar o painel mesmo quando a API Python não estiver ligada.
