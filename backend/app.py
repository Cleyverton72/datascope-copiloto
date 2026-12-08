"""API Python do DataScope, com armazenamento em banco SQLite."""

import csv
import io
import os
import sqlite3
import unicodedata
import json
from calendar import monthrange
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
ORIGENS_PERMITIDAS = [
    origem.strip()
    for origem in os.environ.get("DATASCOPE_ALLOWED_ORIGINS", "*").split(",")
    if origem.strip()
]
CORS(app, resources={r"/api/*": {"origins": ORIGENS_PERMITIDAS or ["*"]}})

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(os.environ.get("DATASCOPE_DB", BASE_DIR / "datascope.db"))
META_RECEITA_MENSAL = 500_000
API_VERSION = "31"

TOTAIS_DEMO = [
    {"produto": "Fone Wave Pro", "categoria": "Áudio", "regiao": "Sudeste", "mes": (412, 134960), "anterior": (366, 120000), "retrasado": (350, 116080), "ano": (4380, 1436640)},
    {"produto": "Smartwatch Pulse", "categoria": "Wearables", "regiao": "Sul", "mes": (356, 106800), "anterior": (318, 95200), "retrasado": (300, 90200), "ano": (3740, 1122000)},
    {"produto": "Caixa Sound Mini", "categoria": "Áudio", "regiao": "Nordeste", "mes": (298, 74500), "anterior": (270, 67500), "retrasado": (253, 63250), "ano": (3160, 790000)},
    {"produto": "Teclado Flow", "categoria": "Acessórios", "regiao": "Centro-Oeste", "mes": (265, 68900), "anterior": (242, 63200), "retrasado": (228, 59000), "ano": (2840, 738400)},
    {"produto": "Mouse Move", "categoria": "Acessórios", "regiao": "Norte", "mes": (221, 48620), "anterior": (201, 44000), "retrasado": (190, 42020), "ano": (2410, 530200)},
]

VENDAS_API_DEMO = [
    {"produto": "Notebook Air 14", "categoria": "Informática", "regiao": "Sudeste", "unidades": 518, "receita": 181300, "data": date.today().isoformat()},
    {"produto": "Monitor View 27", "categoria": "Informática", "regiao": "Sul", "unidades": 402, "receita": 128640, "data": date.today().isoformat()},
    {"produto": "Câmera Focus", "categoria": "Imagem", "regiao": "Nordeste", "unidades": 337, "receita": 97730, "data": date.today().isoformat()},
    {"produto": "Hub Connect", "categoria": "Acessórios", "regiao": "Centro-Oeste", "unidades": 291, "receita": 55290, "data": date.today().isoformat()},
    {"produto": "Luminária Beam", "categoria": "Casa", "regiao": "Norte", "unidades": 246, "receita": 34440, "data": date.today().isoformat()},
]


class ConexaoSQLite(sqlite3.Connection):
    """Fecha o arquivo do banco ao sair de um bloco with."""

    def __exit__(self, tipo_erro, erro, rastreamento):
        try:
            return super().__exit__(tipo_erro, erro, rastreamento)
        finally:
            self.close()


def inicio_mes(meses_atras=0):
    """Calcula o primeiro dia de um mês anterior ao atual."""
    hoje = date.today()
    indice = hoje.year * 12 + hoje.month - 1 - meses_atras
    return date(indice // 12, indice % 12 + 1, 1)


def dividir_total(total, partes):
    """Divide um total inteiro sem perder unidades no arredondamento."""
    if partes <= 0:
        return []
    base, resto = divmod(int(total), partes)
    return [base + (1 if indice < resto else 0) for indice in range(partes)]


def criar_historico_demo():
    """Cria registros mensais datados para a demonstração do SQLite."""
    hoje = date.today()
    meses_antigos = list(range(1, max(hoje.month - 2, 1)))
    vendas = []
    for produto in TOTAIS_DEMO:
        trimestre_unidades = produto["mes"][0] + produto["anterior"][0] + produto["retrasado"][0]
        trimestre_receita = produto["mes"][1] + produto["anterior"][1] + produto["retrasado"][1]
        unidades_antigas = dividir_total(produto["ano"][0] - trimestre_unidades, len(meses_antigos))
        receitas_antigas = dividir_total(produto["ano"][1] - trimestre_receita, len(meses_antigos))

        for indice, mes in enumerate(meses_antigos):
            vendas.append({
                "produto": produto["produto"],
                "categoria": produto["categoria"],
                "regiao": produto["regiao"],
                "unidades": unidades_antigas[indice],
                "receita": receitas_antigas[indice],
                "data_venda": date(hoje.year, mes, 15).isoformat(),
            })

        for meses_atras, chave in ((2, "retrasado"), (1, "anterior"), (0, "mes")):
            dia = min(15, hoje.day) if meses_atras == 0 else 15
            data_venda = inicio_mes(meses_atras).replace(day=dia).isoformat()
            vendas.append({
                "produto": produto["produto"],
                "categoria": produto["categoria"],
                "regiao": produto["regiao"],
                "unidades": produto[chave][0],
                "receita": produto[chave][1],
                "data_venda": data_venda,
            })
    return vendas


def conectar():
    """Abre o banco e permite acessar cada coluna pelo nome."""
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    conexao = sqlite3.connect(DATABASE_PATH, factory=ConexaoSQLite)
    conexao.row_factory = sqlite3.Row
    return conexao


def salvar_produtos(produtos, conexao=None):
    """Substitui as vendas do banco pelos produtos recebidos."""
    conexao_propria = conexao is None
    banco = conexao or conectar()
    try:
        banco.execute("DELETE FROM vendas")
        banco.executemany(
            "INSERT INTO vendas (produto, categoria, regiao, unidades, receita, data_venda) VALUES (?, ?, ?, ?, ?, ?)",
            [
                (
                    produto["produto"],
                    produto["categoria"],
                    produto.get("regiao", "Não informada"),
                    produto["unidades"],
                    produto["receita"],
                    produto.get("data_venda"),
                )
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
                regiao TEXT NOT NULL DEFAULT 'Não informada',
                unidades REAL NOT NULL DEFAULT 0,
                receita REAL NOT NULL DEFAULT 0,
                data_venda TEXT
            )
            """
        )
        colunas = {linha["name"] for linha in conexao.execute("PRAGMA table_info(vendas)").fetchall()}
        if "data_venda" not in colunas:
            conexao.execute("ALTER TABLE vendas ADD COLUMN data_venda TEXT")
        if "regiao" not in colunas:
            conexao.execute("ALTER TABLE vendas ADD COLUMN regiao TEXT NOT NULL DEFAULT 'Não informada'")
        conexao.execute("CREATE INDEX IF NOT EXISTS idx_vendas_data ON vendas(data_venda)")
        quantidade = conexao.execute("SELECT COUNT(*) FROM vendas").fetchone()[0]
        if quantidade == 0:
            salvar_produtos(criar_historico_demo(), conexao)
        else:
            linhas = conexao.execute(
                "SELECT produto, unidades, receita, data_venda FROM vendas ORDER BY produto"
            ).fetchall()
            esperado = sorted(
                (produto["produto"], produto["mes"][0], produto["mes"][1])
                for produto in TOTAIS_DEMO
            )
            atual = [(linha["produto"], linha["unidades"], linha["receita"]) for linha in linhas]
            if all(not linha["data_venda"] for linha in linhas) and atual == esperado:
                salvar_produtos(criar_historico_demo(), conexao)


def historico_disponivel(conexao):
    """Confirma que todos os registros possuem uma data válida."""
    resumo = conexao.execute(
        "SELECT COUNT(*) AS total, COUNT(data_venda) AS datados FROM vendas"
    ).fetchone()
    return resumo["total"] > 0 and resumo["total"] == resumo["datados"]


def filtro_periodo(conexao, periodo):
    """Monta o trecho SQL e os valores usados no filtro de datas."""
    periodo = periodo if periodo in {"month", "quarter", "year", "all"} else "all"
    possui_historico = historico_disponivel(conexao)
    if periodo == "all" or not possui_historico:
        return "", [], "all", possui_historico

    inicios = {
        "month": inicio_mes(0),
        "quarter": inicio_mes(2),
        "year": date(date.today().year, 1, 1),
    }
    return (
        " WHERE date(data_venda) BETWEEN date(?) AND date(?)",
        [inicios[periodo].isoformat(), date.today().isoformat()],
        periodo,
        possui_historico,
    )


def listar_nomes_regioes(conexao):
    """Lista os nomes das regiões disponíveis no banco."""
    return [
        linha["regiao"]
        for linha in conexao.execute(
            "SELECT DISTINCT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao FROM vendas"
        ).fetchall()
    ]


def encontrar_regioes_mencionadas(conexao, texto):
    """Encontra todas as regiões escritas em uma pergunta."""
    return [regiao for regiao in listar_nomes_regioes(conexao) if normalizar(regiao) in texto]


def encontrar_regiao_consultada(conexao, texto, regiao_solicitada=None):
    """Encontra uma região enviada pelo filtro ou escrita na pergunta."""
    regioes = listar_nomes_regioes(conexao)
    solicitada = normalizar(regiao_solicitada)
    if solicitada and solicitada != "all":
        return next((regiao for regiao in regioes if normalizar(regiao) == solicitada), None)
    return next((regiao for regiao in regioes if normalizar(regiao) in texto), None)


def aplicar_filtro_regiao(onde, valores, regiao):
    """Acrescenta uma região ao filtro SQL já existente."""
    if not regiao:
        return onde, valores
    conector = " AND" if onde else " WHERE"
    return f"{onde}{conector} COALESCE(NULLIF(regiao, ''), 'Não informada') = ?", [*valores, regiao]


def comparar_regioes(conexao, onde, valores, regioes):
    """Compara a receita de duas regiões dentro do período escolhido."""
    if len(regioes) < 2:
        return None
    escolhidas = regioes[:2]
    conector = " AND" if onde else " WHERE"
    linhas = conexao.execute(
        f"""
        SELECT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao,
               SUM(unidades) AS unidades,
               SUM(receita) AS receita
        FROM vendas{onde}{conector} COALESCE(NULLIF(regiao, ''), 'Não informada') IN (?, ?)
        GROUP BY COALESCE(NULLIF(regiao, ''), 'Não informada')
        """,
        [*valores, *escolhidas],
    ).fetchall()
    resultados = {linha["regiao"]: dict(linha) for linha in linhas}
    itens = [resultados[regiao] for regiao in escolhidas if regiao in resultados]
    if len(itens) < 2:
        return None
    lider, outra = sorted(itens, key=lambda item: item["receita"], reverse=True)
    diferenca = lider["receita"] - outra["receita"]
    percentual = round((diferenca / outra["receita"]) * 100) if outra["receita"] else (100 if diferenca else 0)
    return {
        "leader": lider,
        "other": outra,
        "difference": diferenca,
        "difference_percent": percentual,
    }


def listar_ranking_produtos(conexao, onde, valores, limite=3):
    """Organiza os produtos pela receita e acrescenta a posição de cada um."""
    linhas = conexao.execute(
        f"""
        SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
        FROM vendas{onde}
        GROUP BY produto, categoria
        ORDER BY receita DESC
        LIMIT ?
        """,
        [*valores, limite],
    ).fetchall()
    return [dict(linha) | {"position": indice} for indice, linha in enumerate(linhas, 1)]


def comparar_produtos(conexao, onde, valores, texto):
    """Compara os dois produtos citados na pergunta."""
    linhas = conexao.execute(
        f"""
        SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
        FROM vendas{onde}
        GROUP BY produto, categoria
        """,
        valores,
    ).fetchall()
    mencionados = [dict(linha) for linha in linhas if normalizar(linha["produto"]) in texto]
    if len(mencionados) < 2:
        return None

    lider, outro = sorted(mencionados, key=lambda item: item["receita"], reverse=True)[:2]
    diferenca = lider["receita"] - outro["receita"]
    percentual = round((diferenca / outro["receita"]) * 100) if outro["receita"] else 0
    return {
        "leader": lider,
        "other": outro,
        "difference": diferenca,
        "difference_percent": percentual,
    }


def encontrar_lider_receita_por_unidade(conexao, onde, valores):
    """Encontra o produto com maior receita média por unidade vendida."""
    linha = conexao.execute(
        f"""
        SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita,
               SUM(receita) / NULLIF(SUM(unidades), 0) AS receita_por_unidade
        FROM vendas{onde}
        GROUP BY produto, categoria
        HAVING SUM(unidades) > 0
        ORDER BY receita_por_unidade DESC
        LIMIT 1
        """,
        valores,
    ).fetchone()
    return dict(linha) if linha else None


def analisar_produto_atencao(conexao, onde, valores):
    """Encontra o produto com menor receita e compara com a média."""
    linhas = conexao.execute(
        f"""
        SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
        FROM vendas{onde}
        GROUP BY produto, categoria
        ORDER BY receita ASC
        """,
        valores,
    ).fetchall()
    if not linhas:
        return None

    produtos = [dict(linha) for linha in linhas]
    media = sum(produto["receita"] for produto in produtos) / len(produtos)
    produto = produtos[0]
    diferenca = max(media - produto["receita"], 0)
    return {
        "product": produto,
        "average_revenue": media,
        "gap": diferenca,
        "gap_percent": round((diferenca / media) * 100) if media else 0,
    }


def analisar_concentracao(produto, receita_produto, receita_total):
    """Classifica quanto a receita depende do produto líder."""
    participacao = round((receita_produto / receita_total) * 100) if receita_total else 0
    if participacao > 50:
        nivel = "high"
        titulo = "Concentração alta de receita"
        mensagem = "Mais da metade da receita depende de um único produto. Vale acompanhar alternativas para reduzir esse risco."
    elif participacao > 35:
        nivel = "attention"
        titulo = "Atenção à concentração de receita"
        mensagem = "O produto líder tem uma participação importante. Acompanhe os demais produtos para manter a receita equilibrada."
    else:
        nivel = "balanced"
        titulo = "Receita bem distribuída"
        mensagem = "Nenhum produto concentra mais de 35% da receita. O resultado está distribuído entre diferentes produtos."
    return {
        "level": nivel,
        "title": titulo,
        "message": mensagem,
        "product": produto,
        "share_percent": participacao,
    }


def classificar_qualidade_dados(total_produtos, sem_receita, sem_regiao, possui_historico):
    """Calcula uma nota para a qualidade dos dados conectados."""
    nota = 100 if total_produtos else 0
    if sem_receita:
        nota -= 30
    if sem_regiao:
        nota -= 25
    if not possui_historico:
        nota -= 20
    nota = max(nota, 0)

    if nota >= 90:
        status, titulo = "great", "Dados prontos para análise"
    elif nota >= 60:
        status, titulo = "attention", "Alguns dados precisam de atenção"
    else:
        status, titulo = "critical", "A fonte precisa de correções"

    return {
        "score": nota,
        "status": status,
        "title": titulo,
        "zero_revenue_products": sem_receita,
        "missing_region_products": sem_regiao,
        "history_available": possui_historico,
    }


def analisar_qualidade_banco(conexao):
    """Inspeciona receita, região e datas na tabela de vendas."""
    linhas = conexao.execute(
        """
        SELECT produto,
               SUM(receita) AS receita,
               MAX(CASE WHEN regiao IS NULL OR TRIM(regiao) = '' THEN 1 ELSE 0 END) AS sem_regiao
        FROM vendas
        GROUP BY produto
        """
    ).fetchall()
    sem_receita = sum(1 for linha in linhas if not linha["receita"] or linha["receita"] <= 0)
    sem_regiao = sum(1 for linha in linhas if linha["sem_regiao"])
    return classificar_qualidade_dados(
        len(linhas), sem_receita, sem_regiao, historico_disponivel(conexao)
    )


def listar_produtos(periodo="all"):
    """Agrupa produtos no período escolhido usando SQL."""
    with conectar() as conexao:
        onde, valores, periodo_aplicado, possui_historico = filtro_periodo(conexao, periodo)
        linhas = conexao.execute(
            f"""
            SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY produto, categoria
            ORDER BY unidades DESC
            """,
            valores,
        ).fetchall()
    return [dict(linha) for linha in linhas], possui_historico, periodo_aplicado


def listar_regioes(periodo="all"):
    """Agrupa unidades e receita por região no período escolhido."""
    with conectar() as conexao:
        onde, valores, periodo_aplicado, possui_historico = filtro_periodo(conexao, periodo)
        linhas = conexao.execute(
            f"""
            SELECT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao,
                   SUM(unidades) AS unidades,
                   SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY COALESCE(NULLIF(regiao, ''), 'Não informada')
            ORDER BY receita DESC
            """,
            valores,
        ).fetchall()
    return [dict(linha) for linha in linhas], possui_historico, periodo_aplicado


def calcular_tendencias_regioes(conexao):
    """Compara a receita regional do mês atual com o mês anterior."""
    inicio_atual = inicio_mes(0)
    inicio_anterior = inicio_mes(1)
    fim_anterior = inicio_atual - timedelta(days=1)
    linhas = conexao.execute(
        """
        SELECT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao,
               SUM(CASE WHEN date(data_venda) BETWEEN date(?) AND date(?) THEN receita ELSE 0 END) AS atual,
               SUM(CASE WHEN date(data_venda) BETWEEN date(?) AND date(?) THEN receita ELSE 0 END) AS anterior
        FROM vendas
        WHERE date(data_venda) BETWEEN date(?) AND date(?)
        GROUP BY COALESCE(NULLIF(regiao, ''), 'Não informada')
        """,
        (
            inicio_atual.isoformat(), date.today().isoformat(),
            inicio_anterior.isoformat(), fim_anterior.isoformat(),
            inicio_anterior.isoformat(), date.today().isoformat(),
        ),
    ).fetchall()

    tendencias = []
    for linha in linhas:
        atual = linha["atual"] or 0
        anterior = linha["anterior"] or 0
        variacao = round(((atual - anterior) / anterior) * 100) if anterior else (100 if atual else 0)
        tendencias.append({
            "region": linha["regiao"],
            "current": atual,
            "previous": anterior,
            "change_percent": variacao,
            "direction": "up" if variacao > 0 else "down" if variacao < 0 else "stable",
        })
    return sorted(tendencias, key=lambda item: item["change_percent"], reverse=True)


def listar_tendencias_regioes():
    """Abre o banco e reaproveita o cálculo de crescimento regional."""
    with conectar() as conexao:
        return calcular_tendencias_regioes(conexao)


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


def normalizar_data(valor):
    """Converte datas conhecidas para o formato AAAA-MM-DD."""
    texto = str(valor or "").strip()
    if not texto:
        return None
    try:
        return datetime.fromisoformat(texto.replace("Z", "+00:00")).date().isoformat()
    except ValueError:
        pass
    for formato in ("%d/%m/%Y", "%d-%m-%Y"):
        try:
            return datetime.strptime(texto, formato).date().isoformat()
        except ValueError:
            continue
    return None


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
        data_venda = normalizar_data(
            venda.get("data_venda") or venda.get("data") or venda.get("date") or venda.get("sale_date")
        )
        regiao = str(venda.get("regiao") or venda.get("region") or "Não informada").strip()
        chave = (nome, regiao, data_venda)
        produto = agrupados.setdefault(chave, {
            "produto": nome,
            "categoria": str(venda.get("categoria") or venda.get("category") or "Sem categoria").strip(),
            "regiao": regiao,
            "unidades": 0,
            "receita": 0,
            "data_venda": data_venda,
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
    return jsonify({
        "status": "ok",
        "servico": "DataScope API",
        "database": "SQLite",
        "records": registros,
        "environment": os.environ.get("DATASCOPE_ENV", "development"),
        "version": API_VERSION,
    })


@app.get("/api/sql/status")
def sql_status():
    """Mostra um resumo do banco conectado."""
    with conectar() as conexao:
        resumo = conexao.execute(
            "SELECT COUNT(DISTINCT produto) AS produtos, SUM(unidades) AS unidades, SUM(receita) AS receita FROM vendas"
        ).fetchone()
        possui_historico = historico_disponivel(conexao)
    return jsonify({
        "database": "SQLite",
        "table": "vendas",
        "history_available": possui_historico,
        **dict(resumo),
    })


@app.get("/api/sql/products")
def sql_products():
    """Devolve os produtos consultados no banco."""
    periodo_solicitado = request.args.get("period", "all")
    produtos, possui_historico, periodo = listar_produtos(periodo_solicitado)
    regioes, _, _ = listar_regioes(periodo_solicitado)
    tendencias_regioes = listar_tendencias_regioes()
    return jsonify({
        "products": produtos,
        "regions": regioes,
        "region_trends": tendencias_regioes,
        "history_available": possui_historico,
        "period": periodo,
    })


@app.get("/api/sql/quality")
def sql_quality():
    """Devolve a nota de qualidade da fonte conectada."""
    with conectar() as conexao:
        qualidade = analisar_qualidade_banco(conexao)
    return jsonify(qualidade)


@app.get("/api/reports/summary")
def report_summary():
    """Prepara os totais do relatório usando consultas SQL."""
    with conectar() as conexao:
        onde, valores, periodo, possui_historico = filtro_periodo(conexao, request.args.get("period", "all"))
        resumo = conexao.execute(
            f"""
            SELECT COUNT(DISTINCT produto) AS produtos,
                   COALESCE(SUM(unidades), 0) AS unidades,
                   COALESCE(SUM(receita), 0) AS receita
            FROM vendas{onde}
            """,
            valores,
        ).fetchone()
        categorias = conexao.execute(
            f"""
            SELECT categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY categoria
            ORDER BY receita DESC
            """,
            valores,
        ).fetchall()
        produtos = conexao.execute(
            f"""
            SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY produto, categoria
            ORDER BY receita DESC
            """,
            valores,
        ).fetchall()
        regioes = conexao.execute(
            f"""
            SELECT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao,
                   SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY COALESCE(NULLIF(regiao, ''), 'Não informada')
            ORDER BY receita DESC
            """,
            valores,
        ).fetchall()
        tendencias_regioes = calcular_tendencias_regioes(conexao)

    return jsonify({
        "summary": dict(resumo),
        "categories": [dict(categoria) for categoria in categorias],
        "products": [dict(produto) for produto in produtos],
        "regions": [dict(regiao) for regiao in regioes],
        "region_trends": tendencias_regioes,
        "generated_by": "Python + SQLite",
        "history_available": possui_historico,
        "period": periodo,
    })


def listar_meses_ano_atual(conexao, regiao=None):
    """Agrupa unidades e receita por mês do ano atual."""
    filtro_regiao = " AND COALESCE(NULLIF(regiao, ''), 'Não informada') = ?" if regiao else ""
    valores = [date(date.today().year, 1, 1).isoformat(), date.today().isoformat()]
    if regiao:
        valores.append(regiao)
    linhas = conexao.execute(
        f"""
        SELECT strftime('%Y-%m', data_venda) AS month,
               SUM(unidades) AS units,
               SUM(receita) AS revenue
        FROM vendas
        WHERE date(data_venda) BETWEEN date(?) AND date(?){filtro_regiao}
        GROUP BY strftime('%Y-%m', data_venda)
        ORDER BY month
        """,
        valores,
    ).fetchall()
    return [dict(linha) for linha in linhas]


def calcular_previsao_mensal(meses):
    """Estima o próximo mês usando a média dos três meses mais recentes."""
    recentes = meses[-3:]
    if not recentes:
        return None

    ano, mes = map(int, recentes[-1]["month"].split("-"))
    proximo_ano, proximo_mes = (ano + 1, 1) if mes == 12 else (ano, mes + 1)
    return {
        "month": f"{proximo_ano:04d}-{proximo_mes:02d}",
        "units": round(sum(item["units"] for item in recentes) / len(recentes)),
        "revenue": round(sum(item["revenue"] for item in recentes) / len(recentes), 2),
        "based_on_months": len(recentes),
        "method": "Média dos últimos meses",
    }


def detectar_variacao_mensal(meses):
    """Explica a mudança de receita entre os dois meses mais recentes."""
    if len(meses) < 2 or not meses[-2]["revenue"]:
        return None

    atual, anterior = meses[-1], meses[-2]
    variacao = round(((atual["revenue"] - anterior["revenue"]) / anterior["revenue"]) * 100)
    if variacao >= 10:
        direcao, nivel, titulo = "up", "positive", "Receita em alta"
    elif variacao <= -10:
        direcao, nivel, titulo = "down", "warning", "Queda de receita detectada"
    else:
        direcao, nivel, titulo = "stable", "neutral", "Receita estável"

    return {
        "direction": direcao,
        "level": nivel,
        "title": titulo,
        "change_percent": variacao,
        "message": f"O último mês ficou {abs(variacao)}% {'acima' if variacao >= 0 else 'abaixo'} do mês anterior.",
    }


def calcular_meta_mensal(meses, meta=META_RECEITA_MENSAL):
    """Calcula quanto da meta de receita foi alcançado no mês atual."""
    if not meses:
        return None

    try:
        meta = float(meta)
    except (TypeError, ValueError):
        meta = META_RECEITA_MENSAL
    if meta <= 0:
        meta = META_RECEITA_MENSAL

    receita_atual = meses[-1]["revenue"]
    restante = max(meta - receita_atual, 0)
    hoje = date.today()
    dias_restantes = monthrange(hoje.year, hoje.month)[1] - hoje.day + 1
    return {
        "target": meta,
        "current": receita_atual,
        "remaining": restante,
        "progress_percent": round((receita_atual / meta) * 100),
        "achieved": receita_atual >= meta,
        "days_remaining": dias_restantes,
        "daily_required": round(restante / dias_restantes, 2) if restante else 0,
    }


@app.get("/api/reports/monthly")
def report_monthly():
    """Soma unidades e receita de cada mês do ano atual."""
    with conectar() as conexao:
        possui_historico = historico_disponivel(conexao)
        if not possui_historico:
            return jsonify({
                "months": [],
                "forecast": None,
                "insight": None,
                "history_available": False,
                "year": date.today().year,
            })

        meses = listar_meses_ano_atual(conexao)

    return jsonify({
        "months": meses,
        "forecast": calcular_previsao_mensal(meses),
        "insight": detectar_variacao_mensal(meses),
        "goal": calcular_meta_mensal(meses, request.args.get("goal")),
        "history_available": True,
        "year": date.today().year,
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
        produtos_agrupados, possui_historico, periodo = listar_produtos("month")
        regioes, _, _ = listar_regioes(periodo)
        tendencias_regioes = listar_tendencias_regioes()
        return jsonify({
            "message": "API de vendas sincronizada com o SQLite.",
            "source": origem,
            "products": produtos_agrupados,
            "regions": regioes,
            "region_trends": tendencias_regioes,
            "history_available": possui_historico,
            "period": periodo,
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
    coluna_regiao = encontrar_coluna(cabecalhos, {"regiao", "region", "estado", "area"})
    coluna_unidades = encontrar_coluna(cabecalhos, {"unidades", "quantidade", "vendas", "units", "qtd"})
    coluna_receita = encontrar_coluna(cabecalhos, {"receita", "faturamento", "valor", "revenue", "total"})
    coluna_data = encontrar_coluna(cabecalhos, {"data", "date", "data_venda", "sale_date", "dt_venda"})
    if not coluna_produto or not coluna_unidades:
        return jsonify({"error": 'Use as colunas "produto" e "unidades".'}), 400

    agrupados = {}
    for linha in linhas:
        nome = (linha.get(coluna_produto) or "").strip()
        if not nome:
            continue
        data_venda = normalizar_data(linha.get(coluna_data)) if coluna_data else None
        if coluna_data and linha.get(coluna_data) and not data_venda:
            return jsonify({"error": f'A data "{linha.get(coluna_data)}" não foi reconhecida.'}), 400
        regiao = (linha.get(coluna_regiao) or "Não informada").strip() if coluna_regiao else "Não informada"
        chave = (nome, regiao, data_venda)
        produto = agrupados.setdefault(chave, {
            "produto": nome,
            "categoria": (linha.get(coluna_categoria) or "Sem categoria").strip() if coluna_categoria else "Sem categoria",
            "regiao": regiao,
            "unidades": 0,
            "receita": 0,
            "data_venda": data_venda,
        })
        produto["unidades"] += numero(linha.get(coluna_unidades))
        produto["receita"] += numero(linha.get(coluna_receita)) if coluna_receita else 0

    produtos = sorted(agrupados.values(), key=lambda produto: produto["unidades"], reverse=True)
    if not produtos:
        return jsonify({"error": "Não encontrei vendas válidas."}), 400

    salvar_produtos(produtos)
    produtos_agrupados, possui_historico, periodo = listar_produtos("month")
    regioes, _, _ = listar_regioes(periodo)
    tendencias_regioes = listar_tendencias_regioes()
    return jsonify({
        "message": "Planilha gravada no SQLite.",
        "products": produtos_agrupados,
        "regions": regioes,
        "region_trends": tendencias_regioes,
        "history_available": possui_historico,
        "period": periodo,
    })


@app.post("/api/ask")
def ask():
    """Consulta o SQLite e devolve uma explicação dos resultados."""
    question = request.get_json(silent=True) or {}
    text = normalizar(question.get("question", ""))

    with conectar() as conexao:
        onde, valores, periodo, possui_historico = filtro_periodo(conexao, question.get("period", "all"))
        regioes_mencionadas = encontrar_regioes_mencionadas(conexao, text)
        comparar_regional = len(regioes_mencionadas) >= 2 and any(
            palavra in text for palavra in ("compare", "comparar", "comparacao", "versus")
        )
        comparacao_regional = comparar_regioes(conexao, onde, valores, regioes_mencionadas) if comparar_regional else None
        regiao_consultada = None if comparar_regional else encontrar_regiao_consultada(conexao, text, question.get("region"))
        onde, valores = aplicar_filtro_regiao(onde, valores, regiao_consultada)
        total = conexao.execute(
            f"""
            SELECT COUNT(DISTINCT produto) AS produtos,
                   COALESCE(SUM(unidades), 0) AS unidades,
                   COALESCE(SUM(receita), 0) AS receita
            FROM vendas{onde}
            """,
            valores,
        ).fetchone()
        melhor = conexao.execute(
            f"""
            SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY produto, categoria
            ORDER BY unidades DESC LIMIT 1
            """,
            valores,
        ).fetchone()
        lider_receita = conexao.execute(
            f"""
            SELECT produto, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY produto
            ORDER BY receita DESC LIMIT 1
            """,
            valores,
        ).fetchone()
        menor = conexao.execute(
            f"""
            SELECT produto, categoria, SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY produto, categoria
            ORDER BY unidades ASC LIMIT 1
            """,
            valores,
        ).fetchone()
        categoria = conexao.execute(
            f"""
            SELECT categoria, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY categoria
            ORDER BY receita DESC
            LIMIT 1
            """,
            valores,
        ).fetchone()
        regiao = conexao.execute(
            f"""
            SELECT COALESCE(NULLIF(regiao, ''), 'Não informada') AS regiao,
                   SUM(unidades) AS unidades, SUM(receita) AS receita
            FROM vendas{onde}
            GROUP BY COALESCE(NULLIF(regiao, ''), 'Não informada')
            ORDER BY receita DESC
            LIMIT 1
            """,
            valores,
        ).fetchone()
        tendencias_regioes = calcular_tendencias_regioes(conexao)
        meses = listar_meses_ano_atual(conexao, regiao_consultada)
        qualidade = analisar_qualidade_banco(conexao)
        ranking_produtos = listar_ranking_produtos(conexao, onde, valores)
        quer_comparar = any(
            palavra in text for palavra in ("compare", "comparar", "comparacao", "versus")
        )
        comparacao_produtos = comparar_produtos(conexao, onde, valores, text) if quer_comparar else None
        lider_receita_unidade = encontrar_lider_receita_por_unidade(conexao, onde, valores)
        produto_atencao = analisar_produto_atencao(conexao, onde, valores)

    previsao = calcular_previsao_mensal(meses)
    tendencia = detectar_variacao_mensal(meses)
    meta = calcular_meta_mensal(meses, question.get("goal"))
    concentracao = analisar_concentracao(
        lider_receita["produto"], lider_receita["receita"], total["receita"]
    ) if lider_receita else None

    if not melhor:
        return jsonify({
            "answer": {
                "eyebrow": "Período sem vendas",
                "title": "Não encontrei vendas nesse período",
                "body": "Escolha outro período ou conecte uma fonte com datas diferentes.",
                "highlight": "0 vendas",
            },
            "source": "SQLite",
            "query_executed": True,
            "history_available": possui_historico,
            "period": periodo,
        })

    if comparacao_produtos:
        lider = comparacao_produtos["leader"]
        outro = comparacao_produtos["other"]
        answer = {
            "eyebrow": "Comparação de produtos calculada em Python",
            "title": f"{lider['produto']} lidera a comparação",
            "body": f"{lider['produto']} gerou {moeda(lider['receita'])}, contra {moeda(outro['receita'])} de {outro['produto']}. A diferença foi de {moeda(comparacao_produtos['difference'])}.",
            "highlight": f"{comparacao_produtos['difference_percent']}% a mais",
        }
    elif comparacao_regional:
        lider = comparacao_regional["leader"]
        outra = comparacao_regional["other"]
        answer = {
            "eyebrow": "Comparação regional calculada em Python",
            "title": f"{lider['regiao']} lidera a comparação",
            "body": f"{lider['regiao']} gerou {moeda(lider['receita'])}, contra {moeda(outra['receita'])} de {outra['regiao']}. A diferença foi de {moeda(comparacao_regional['difference'])}.",
            "highlight": f"{comparacao_regional['difference_percent']}% a mais",
        }
    elif "concentr" in text or "dependen" in text or ("risco" in text and "venda" in text):
        answer = {
            "eyebrow": "Risco de concentração calculado em Python",
            "title": concentracao["title"],
            "body": f"{concentracao['product']} representa {concentracao['share_percent']}% da receita. {concentracao['message']}",
            "highlight": f"{concentracao['share_percent']}% da receita",
        }
    elif "qualidade" in text or "problema" in text or "corrigir" in text:
        detalhes = []
        if qualidade["zero_revenue_products"]:
            detalhes.append(f"{qualidade['zero_revenue_products']} produto(s) com receita zerada")
        if qualidade["missing_region_products"]:
            detalhes.append(f"{qualidade['missing_region_products']} produto(s) sem região")
        if not qualidade["history_available"]:
            detalhes.append("histórico sem datas completas")
        answer = {
            "eyebrow": "Qualidade dos dados calculada em Python",
            "title": qualidade["title"],
            "body": f"A nota da fonte é {qualidade['score']} de 100. " + ("Encontrei: " + "; ".join(detalhes) + "." if detalhes else "Receita, região e datas passaram na verificação."),
            "highlight": f"Nota {qualidade['score']}/100",
        }
    elif "regiao" in text and any(palavra in text for palavra in ("cresceu", "crescimento", "alta", "subiu")):
        destaque = tendencias_regioes[0] if tendencias_regioes else None
        answer = {
            "eyebrow": "Crescimento regional calculado em Python",
            "title": f"{destaque['region']} teve o maior crescimento" if destaque else "Ainda não há dois meses para comparar",
            "body": f"A receita passou de {moeda(destaque['previous'])} para {moeda(destaque['current'])}." if destaque else "Conecte vendas com datas do mês atual e do mês anterior.",
            "highlight": f"{destaque['change_percent']:+d}% no mês" if destaque else "Histórico necessário",
        }
    elif "por dia" in text or "diari" in text:
        answer = {
            "eyebrow": "Ritmo diário calculado em Python",
            "title": f"O ritmo necessário é {moeda(meta['daily_required'])} por dia" if meta else "Ainda não há dados para calcular o ritmo diário",
            "body": f"Faltam {meta['days_remaining']} dias no mês e {moeda(meta['remaining'])} para atingir a meta." if meta and not meta["achieved"] else "A meta do mês já foi atingida." if meta else "Conecte uma fonte com datas para calcular o ritmo diário.",
            "highlight": f"{moeda(meta['daily_required'])} por dia" if meta else "Histórico necessário",
        }
    elif "meta" in text:
        detalhe_meta = (
            "A meta já foi atingida."
            if meta and meta["achieved"]
            else f"Faltam {moeda(meta['remaining'])} para chegar a {moeda(meta['target'])}."
            if meta
            else "Conecte uma fonte com datas para acompanhar o progresso mensal."
        )
        answer = {
            "eyebrow": "Meta mensal calculada em Python",
            "title": f"A meta está {meta['progress_percent']}% concluída" if meta else "Ainda não há dados para calcular a meta",
            "body": f"A receita atual é {moeda(meta['current'])}. {detalhe_meta}" if meta else detalhe_meta,
            "highlight": "Meta atingida" if meta and meta["achieved"] else f"Faltam {moeda(meta['remaining'])}" if meta else "Histórico necessário",
        }
    elif "previs" in text or ("proximo" in text and "mes" in text):
        answer = {
            "eyebrow": "Previsão calculada em Python",
            "title": f"A estimativa é de {moeda(previsao['revenue'])} no próximo mês" if previsao else "Ainda não há meses suficientes para prever",
            "body": f"A conta usa a média dos últimos {previsao['based_on_months']} meses e estima {previsao['units']} unidades. É uma estimativa, não uma garantia." if previsao else "Conecte uma fonte com datas para o DataScope calcular a média mensal.",
            "highlight": f"{previsao['units']} unidades previstas" if previsao else "Histórico necessário",
        }
    elif any(palavra in text for palavra in ("crescendo", "crescimento", "tendencia", "queda", "caiu", "subiu")):
        answer = {
            "eyebrow": "Tendência mensal calculada em Python",
            "title": tendencia["title"] if tendencia else "Ainda não há meses suficientes para comparar",
            "body": f"{tendencia['message']} A comparação usa os dois meses mais recentes." if tendencia else "Conecte uma fonte com pelo menos dois meses de vendas.",
            "highlight": f"{tendencia['change_percent']:+d}% no último mês" if tendencia else "Histórico necessário",
        }
    elif "top 3" in text or "ranking" in text or ("3" in text and "lider" in text):
        primeiro = ranking_produtos[0]
        itens = "; ".join(
            f"{item['position']}º {item['produto']} ({moeda(item['receita'])})"
            for item in ranking_produtos
        )
        answer = {
            "eyebrow": "Ranking calculado em Python",
            "title": f"{primeiro['produto']} lidera o top 3",
            "body": itens + ".",
            "highlight": f"{moeda(primeiro['receita'])} do líder",
        }
    elif "por unidade" in text or "ticket medio" in text or "valor medio" in text:
        answer = {
            "eyebrow": "Receita por unidade calculada em Python",
            "title": f"{lider_receita_unidade['produto']} tem o maior valor por unidade" if lider_receita_unidade else "Ainda não há unidades para calcular",
            "body": f"A conta divide {moeda(lider_receita_unidade['receita'])} por {lider_receita_unidade['unidades']:g} unidades vendidas." if lider_receita_unidade else "Conecte uma fonte que informe unidades vendidas.",
            "highlight": f"{moeda(lider_receita_unidade['receita_por_unidade'])} por unidade" if lider_receita_unidade else "Unidades necessárias",
        }
    elif "precisa de atencao" in text or "abaixo da media" in text or "pior desempenho" in text:
        answer = {
            "eyebrow": "Oportunidade de melhoria calculada em Python",
            "title": f"{produto_atencao['product']['produto']} precisa de atenção" if produto_atencao else "Ainda não há produtos para analisar",
            "body": f"O produto gerou {moeda(produto_atencao['product']['receita'])}. A média dos produtos foi {moeda(produto_atencao['average_revenue'])}." if produto_atencao else "Conecte uma fonte de vendas para calcular a média.",
            "highlight": f"{produto_atencao['gap_percent']}% abaixo da média" if produto_atencao else "Dados necessários",
        }
    elif "quantos" in text and "produto" in text:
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
    elif "regiao" in text:
        answer = {
            "eyebrow": "Consulta SQL por região",
            "title": f"{regiao['regiao']} lidera as vendas por região",
            "body": f"A região gerou {moeda(regiao['receita'])} e vendeu {regiao['unidades']:g} unidades no período.",
            "highlight": moeda(regiao["receita"]),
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
        escopo = f" na região {regiao_consultada}" if regiao_consultada else ""
        answer = {
            "eyebrow": "Consulta SQL filtrada por região" if regiao_consultada else "Consulta SQL de produtos",
            "title": f"{melhor['produto']} foi o campeão de vendas",
            "body": f"O banco encontrou {melhor['unidades']:g} unidades e {moeda(melhor['receita'])} em receita para esse produto{escopo}.",
            "highlight": f"{melhor['unidades']:g} unidades",
        }

    return jsonify({
        "answer": answer,
        "source": "SQLite",
        "query_executed": True,
        "history_available": possui_historico,
        "period": periodo,
        "region": regiao_consultada,
        "region_comparison": comparacao_regional,
        "concentration": concentracao,
        "data_quality": qualidade,
        "product_ranking": ranking_produtos,
        "product_comparison": comparacao_produtos,
        "unit_revenue_leader": lider_receita_unidade,
        "product_attention": produto_atencao,
    })


preparar_banco()


if __name__ == "__main__":
    porta = int(os.environ.get("PORT", "5000"))
    app.run(debug=os.environ.get("DATASCOPE_ENV") != "production", host="0.0.0.0", port=porta)
