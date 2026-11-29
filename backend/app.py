"""API Python do DataScope, com armazenamento em banco SQLite."""

import csv
import io
import os
import sqlite3
import unicodedata
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(os.environ.get("DATASCOPE_DB", BASE_DIR / "datascope.db"))

PRODUTOS_INICIAIS = [
    {"produto": "Fone Wave Pro", "categoria": "Áudio", "unidades": 412, "receita": 134960},
    {"produto": "Smartwatch Pulse", "categoria": "Wearables", "unidades": 356, "receita": 106800},
    {"produto": "Caixa Sound Mini", "categoria": "Áudio", "unidades": 298, "receita": 74500},
    {"produto": "Teclado Flow", "categoria": "Acessórios", "unidades": 265, "receita": 68900},
    {"produto": "Mouse Move", "categoria": "Acessórios", "unidades": 221, "receita": 48620},
]


def conectar():
    """Abre o banco e permite acessar cada coluna pelo nome."""
    conexao = sqlite3.connect(DATABASE_PATH)
    conexao.row_factory = sqlite3.Row
    return conexao


def salvar_produtos(produtos, conexao=None):
    """Substitui as vendas do banco pelos produtos recebidos."""
    conexao_propria = conexao is None
    banco = conexao or conectar()
    try:
        banco.execute("DELETE FROM vendas")
        banco.executemany(
            "INSERT INTO vendas (produto, categoria, unidades, receita) VALUES (?, ?, ?, ?)",
            [
                (produto["produto"], produto["categoria"], produto["unidades"], produto["receita"])
                for produto in produtos
            ],
        )
        banco.commit()
    finally:
        if conexao_propria:
            banco.close()


def preparar_banco():
    """Cria a tabela e coloca dados iniciais quando o banco está vazio."""
    with conectar() as conexao:
        conexao.execute(
            """
            CREATE TABLE IF NOT EXISTS vendas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                produto TEXT NOT NULL,
                categoria TEXT NOT NULL,
                unidades REAL NOT NULL DEFAULT 0,
                receita REAL NOT NULL DEFAULT 0
            )
            """
        )
        quantidade = conexao.execute("SELECT COUNT(*) FROM vendas").fetchone()[0]
        if quantidade == 0:
            salvar_produtos(PRODUTOS_INICIAIS, conexao)


def listar_produtos():
    """Consulta todos os produtos usando SQL."""
    with conectar() as conexao:
        linhas = conexao.execute(
            "SELECT produto, categoria, unidades, receita FROM vendas ORDER BY unidades DESC"
        ).fetchall()
    return [dict(linha) for linha in linhas]


def normalizar(texto):
    """Remove acentos e deixa um texto pronto para comparação."""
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


def moeda(valor):
    """Formata um número como moeda brasileira."""
    return f"R$ {valor:,.0f}".replace(",", ".")


@app.get("/api/health")
def health():
    """Confirma que a API e o banco SQL estão funcionando."""
    with conectar() as conexao:
        registros = conexao.execute("SELECT COUNT(*) FROM vendas").fetchone()[0]
    return jsonify({"status": "ok", "servico": "DataScope API", "database": "SQLite", "records": registros})


@app.get("/api/sql/status")
def sql_status():
    """Mostra um resumo do banco conectado."""
    with conectar() as conexao:
        resumo = conexao.execute(
            "SELECT COUNT(*) AS produtos, SUM(unidades) AS unidades, SUM(receita) AS receita FROM vendas"
        ).fetchone()
    return jsonify({"database": "SQLite", "table": "vendas", **dict(resumo)})


@app.get("/api/sql/products")
def sql_products():
    """Devolve os produtos consultados no banco."""
    return jsonify({"products": listar_produtos()})


@app.post("/api/upload")
def upload():
    """Recebe um CSV e grava os dados na tabela vendas."""
    arquivo = request.files.get("file")
    if not arquivo or not arquivo.filename.lower().endswith(".csv"):
        return jsonify({"error": "Envie um arquivo CSV."}), 400

    texto = arquivo.read().decode("utf-8-sig")
    try:
        dialeto = csv.Sniffer().sniff(texto[:2048], delimiters=",;")
    except csv.Error:
        return jsonify({"error": "Não consegui identificar as colunas do CSV."}), 400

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

    produtos = sorted(agrupados.values(), key=lambda produto: produto["unidades"], reverse=True)
    if not produtos:
        return jsonify({"error": "Não encontrei vendas válidas."}), 400

    salvar_produtos(produtos)
    return jsonify({"message": "Planilha gravada no SQLite.", "products": produtos})


@app.post("/api/ask")
def ask():
    """Consulta o SQLite e devolve uma explicação dos resultados."""
    question = request.get_json(silent=True) or {}
    text = normalizar(question.get("question", ""))

    with conectar() as conexao:
        total = conexao.execute(
            "SELECT SUM(unidades) AS unidades, SUM(receita) AS receita FROM vendas"
        ).fetchone()
        melhor = conexao.execute(
            "SELECT produto, categoria, unidades, receita FROM vendas ORDER BY unidades DESC LIMIT 1"
        ).fetchone()
        categoria = conexao.execute(
            """
            SELECT categoria, SUM(receita) AS receita
            FROM vendas
            GROUP BY categoria
            ORDER BY receita DESC
            LIMIT 1
            """
        ).fetchone()

    if "fatur" in text or "receita" in text:
        participacao = round((categoria["receita"] / total["receita"]) * 100) if total["receita"] else 0
        answer = {
            "eyebrow": "Consulta SQL de receita",
            "title": f"A receita total foi de {moeda(total['receita'])}",
            "body": f"{categoria['categoria']} liderou a receita e representou {participacao}% do total consultado no banco.",
            "highlight": moeda(total["receita"]),
        }
    elif "categoria" in text:
        answer = {
            "eyebrow": "Consulta SQL por categoria",
            "title": f"{categoria['categoria']} lidera a receita",
            "body": f"Essa categoria gerou {moeda(categoria['receita'])} nos dados salvos na tabela vendas.",
            "highlight": moeda(categoria["receita"]),
        }
    else:
        answer = {
            "eyebrow": "Consulta SQL de produtos",
            "title": f"{melhor['produto']} foi o campeão de vendas",
            "body": f"O banco encontrou {melhor['unidades']:g} unidades e {moeda(melhor['receita'])} em receita para esse produto.",
            "highlight": f"{melhor['unidades']:g} unidades",
        }

    return jsonify({"answer": answer, "source": "SQLite", "query_executed": True})


preparar_banco()


if __name__ == "__main__":
    app.run(debug=True, port=5000)
