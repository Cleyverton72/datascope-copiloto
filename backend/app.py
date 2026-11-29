"""API Python do DataScope, com armazenamento em banco SQLite."""

import csv
import io
import os
import sqlite3
import unicodedata
import json
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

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

VENDAS_API_DEMO = [
    {"produto": "Notebook Air 14", "categoria": "Informática", "unidades": 518, "receita": 181300},
    {"produto": "Monitor View 27", "categoria": "Informática", "unidades": 402, "receita": 128640},
    {"produto": "Câmera Focus", "categoria": "Imagem", "unidades": 337, "receita": 97730},
    {"produto": "Hub Connect", "categoria": "Acessórios", "unidades": 291, "receita": 55290},
    {"produto": "Luminária Beam", "categoria": "Casa", "unidades": 246, "receita": 34440},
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


def normalizar_vendas_api(conteudo):
    """Transforma formatos conhecidos de APIs em produtos do DataScope."""
    vendas = conteudo.get("sales", conteudo.get("vendas", [])) if isinstance(conteudo, dict) else conteudo
    if not isinstance(vendas, list):
        raise ValueError('A resposta deve ser uma lista ou possuir a chave "sales".')

    agrupados = {}
    for venda in vendas:
        if not isinstance(venda, dict):
            continue
        nome = str(venda.get("produto") or venda.get("product") or venda.get("name") or "").strip()
        if not nome:
            continue
        produto = agrupados.setdefault(nome, {
            "produto": nome,
            "categoria": str(venda.get("categoria") or venda.get("category") or "Sem categoria").strip(),
            "unidades": 0,
            "receita": 0,
        })
        produto["unidades"] += numero(venda.get("unidades", venda.get("units", venda.get("quantity", 0))))
        produto["receita"] += numero(venda.get("receita", venda.get("revenue", venda.get("total", 0))))

    produtos = sorted(agrupados.values(), key=lambda produto: produto["unidades"], reverse=True)
    if not produtos:
        raise ValueError("A API não enviou vendas válidas.")
    return produtos


def buscar_vendas_api():
    """Busca uma API configurada ou usa dados de demonstração."""
    endereco = os.environ.get("SALES_API_URL", "").strip()
    if not endereco:
        return normalizar_vendas_api(VENDAS_API_DEMO), "demo"

    cabecalhos = {"Accept": "application/json", "User-Agent": "DataScope/1.0"}
    token = os.environ.get("SALES_API_TOKEN", "").strip()
    if token:
        cabecalhos["Authorization"] = f"Bearer {token}"

    requisicao = Request(endereco, headers=cabecalhos)
    with urlopen(requisicao, timeout=10) as resposta:
        conteudo = json.loads(resposta.read().decode("utf-8"))
    return normalizar_vendas_api(conteudo), "external"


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


@app.get("/api/reports/summary")
def report_summary():
    """Prepara os totais do relatório usando consultas SQL."""
    with conectar() as conexao:
        resumo = conexao.execute(
            "SELECT COUNT(*) AS produtos, SUM(unidades) AS unidades, SUM(receita) AS receita FROM vendas"
        ).fetchone()
        categorias = conexao.execute(
            """
            SELECT categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas
            GROUP BY categoria
            ORDER BY receita DESC
            """
        ).fetchall()
        produtos = conexao.execute(
            """
            SELECT produto, categoria, unidades, receita
            FROM vendas
            ORDER BY receita DESC
            """
        ).fetchall()

    return jsonify({
        "summary": dict(resumo),
        "categories": [dict(categoria) for categoria in categorias],
        "products": [dict(produto) for produto in produtos],
        "generated_by": "Python + SQLite",
    })


@app.get("/api/sources")
def sources():
    """Lista as fontes que podem alimentar o painel."""
    return jsonify({
        "sources": [
            {"id": "sqlite", "name": "SQLite", "status": "connected"},
            {
                "id": "sales-api",
                "name": "API Vendas",
                "status": "configured" if os.environ.get("SALES_API_URL") else "demo",
            },
        ]
    })


@app.post("/api/sources/sales/sync")
def sync_sales_api():
    """Busca vendas por API e substitui os registros do SQLite."""
    try:
        produtos, origem = buscar_vendas_api()
        salvar_produtos(produtos)
        return jsonify({
            "message": "API de vendas sincronizada com o SQLite.",
            "source": origem,
            "products": produtos,
        })
    except (HTTPError, URLError, TimeoutError, json.JSONDecodeError, ValueError) as erro:
        return jsonify({"error": f"Não consegui ler a API de vendas: {erro}"}), 502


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
            "SELECT COUNT(*) AS produtos, SUM(unidades) AS unidades, SUM(receita) AS receita FROM vendas"
        ).fetchone()
        melhor = conexao.execute(
            "SELECT produto, categoria, unidades, receita FROM vendas ORDER BY unidades DESC LIMIT 1"
        ).fetchone()
        menor = conexao.execute(
            "SELECT produto, categoria, unidades, receita FROM vendas ORDER BY unidades ASC LIMIT 1"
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

    if "quantos" in text and "produto" in text:
        answer = {
            "eyebrow": "Contagem SQL de produtos",
            "title": f"O banco possui {total['produtos']} produtos",
            "body": "A contagem foi feita diretamente na tabela vendas do SQLite.",
            "highlight": f"{total['produtos']} produtos",
        }
    elif "menos" in text or "menor" in text:
        answer = {
            "eyebrow": "Consulta SQL de menor volume",
            "title": f"{menor['produto']} teve o menor volume",
            "body": f"O banco encontrou {menor['unidades']:g} unidades e {moeda(menor['receita'])} em receita para esse produto.",
            "highlight": f"{menor['unidades']:g} unidades",
        }
    elif "categoria" in text:
        answer = {
            "eyebrow": "Consulta SQL por categoria",
            "title": f"{categoria['categoria']} lidera a receita",
            "body": f"Essa categoria gerou {moeda(categoria['receita'])} nos dados salvos na tabela vendas.",
            "highlight": moeda(categoria["receita"]),
        }
    elif "fatur" in text or "receita" in text:
        participacao = round((categoria["receita"] / total["receita"]) * 100) if total["receita"] else 0
        answer = {
            "eyebrow": "Consulta SQL de receita",
            "title": f"A receita total foi de {moeda(total['receita'])}",
            "body": f"{categoria['categoria']} liderou a receita e representou {participacao}% do total consultado no banco.",
            "highlight": moeda(total["receita"]),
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
