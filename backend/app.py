"""API em Python para receber planilhas e responder perguntas de vendas."""

import csv
import io
import unicodedata

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

PRODUTOS_INICIAIS = [
    {"produto": "Fone Wave Pro", "categoria": "Áudio", "unidades": 412, "receita": 134960},
    {"produto": "Smartwatch Pulse", "categoria": "Wearables", "unidades": 356, "receita": 106800},
    {"produto": "Caixa Sound Mini", "categoria": "Áudio", "unidades": 298, "receita": 74500},
    {"produto": "Teclado Flow", "categoria": "Acessórios", "unidades": 265, "receita": 68900},
    {"produto": "Mouse Move", "categoria": "Acessórios", "unidades": 221, "receita": 48620},
]

produtos_ativos = PRODUTOS_INICIAIS.copy()


def normalizar(texto):
    """Remove acentos e deixa um cabeçalho pronto para comparação."""
    sem_acentos = unicodedata.normalize("NFD", texto or "")
    return "".join(letra for letra in sem_acentos if unicodedata.category(letra) != "Mn").strip().lower()


def numero(valor):
    """Converte números escritos no formato brasileiro ou internacional."""
    limpo = "".join(caractere for caractere in str(valor or "") if caractere in "0123456789,.-")
    if "," in limpo and "." in limpo:
        limpo = limpo.replace(".", "").replace(",", ".") if limpo.rfind(",") > limpo.rfind(".") else limpo.replace(",", "")
    elif "," in limpo:
        limpo = limpo.replace(".", "").replace(",", ".")
    try:
        return float(limpo)
    except ValueError:
        return 0


def encontrar_coluna(cabecalhos, opcoes):
    """Encontra uma coluna mesmo quando ela possui outro nome conhecido."""
    return next((cabecalho for cabecalho in cabecalhos if normalizar(cabecalho) in opcoes), None)


@app.get("/api/health")
def health():
    """Confirma que a API está funcionando."""
    return jsonify({"status": "ok", "servico": "DataScope API"})


@app.post("/api/upload")
def upload():
    """Recebe um CSV e transforma as linhas em produtos analisáveis."""
    global produtos_ativos
    arquivo = request.files.get("file")
    if not arquivo or not arquivo.filename.lower().endswith(".csv"):
        return jsonify({"error": "Envie um arquivo CSV."}), 400

    texto = arquivo.read().decode("utf-8-sig")
    amostra = texto[:2048]
    dialeto = csv.Sniffer().sniff(amostra, delimiters=",;")
    linhas = list(csv.DictReader(io.StringIO(texto), dialect=dialeto))
    if not linhas:
        return jsonify({"error": "O arquivo não possui vendas."}), 400

    cabecalhos = linhas[0].keys()
    coluna_produto = encontrar_coluna(cabecalhos, {"produto", "product", "nome", "item"})
    coluna_categoria = encontrar_coluna(cabecalhos, {"categoria", "category", "grupo"})
    coluna_unidades = encontrar_coluna(cabecalhos, {"unidades", "quantidade", "vendas", "units", "qtd"})
    coluna_receita = encontrar_coluna(cabecalhos, {"receita", "faturamento", "valor", "revenue", "total"})
    if not coluna_produto or not coluna_unidades:
        return jsonify({"error": 'Use as colunas "produto" e "unidades".'}), 400

    agrupados = {}
    for linha in linhas:
        nome = (linha.get(coluna_produto) or "").strip()
        if not nome:
            continue
        produto = agrupados.setdefault(nome, {
            "produto": nome,
            "categoria": (linha.get(coluna_categoria) or "Sem categoria").strip() if coluna_categoria else "Sem categoria",
            "unidades": 0,
            "receita": 0,
        })
        produto["unidades"] += numero(linha.get(coluna_unidades))
        produto["receita"] += numero(linha.get(coluna_receita)) if coluna_receita else 0

    produtos_ativos = sorted(agrupados.values(), key=lambda produto: produto["unidades"], reverse=True)
    return jsonify({"message": "Planilha conectada.", "products": produtos_ativos})


@app.post("/api/ask")
def ask():
    """Analisa uma pergunta e devolve uma resposta baseada nos dados."""
    question = request.get_json(silent=True) or {}
    text = question.get("question", "").lower()
    best_product = max(produtos_ativos, key=lambda product: product["unidades"])
    total_revenue = sum(product["receita"] for product in produtos_ativos)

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
