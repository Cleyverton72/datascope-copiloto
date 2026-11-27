"""API em Python para responder perguntas sobre dados de vendas."""

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

PRODUTOS = [
    {"produto": "Fone Wave Pro", "categoria": "Áudio", "unidades": 412, "receita": 134960},
    {"produto": "Smartwatch Pulse", "categoria": "Wearables", "unidades": 356, "receita": 106800},
    {"produto": "Caixa Sound Mini", "categoria": "Áudio", "unidades": 298, "receita": 74500},
    {"produto": "Teclado Flow", "categoria": "Acessórios", "unidades": 265, "receita": 68900},
    {"produto": "Mouse Move", "categoria": "Acessórios", "unidades": 221, "receita": 48620},
]


@app.get("/api/health")
def health():
    """Confirma que a API está funcionando."""
    return jsonify({"status": "ok", "servico": "DataScope API"})


@app.post("/api/ask")
def ask():
    """Analisa uma pergunta e devolve uma resposta baseada nos dados."""
    question = request.get_json(silent=True) or {}
    text = question.get("question", "").lower()
    best_product = max(PRODUTOS, key=lambda product: product["unidades"])
    total_revenue = sum(product["receita"] for product in PRODUTOS)

    if "fatur" in text or "receita" in text:
        return jsonify({
            "title": "Resumo do faturamento",
            "answer": f"A receita analisada foi de R$ {total_revenue:,.2f}.",
            "value": total_revenue,
        })

    return jsonify({
        "title": "Produto com melhor desempenho",
        "answer": f"{best_product['produto']} liderou com {best_product['unidades']} unidades.",
        "product": best_product,
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
