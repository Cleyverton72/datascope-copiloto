"""Testes do histórico de vendas do DataScope."""

import io
import os
import tempfile
import unittest
from datetime import date
from pathlib import Path


PASTA_TEMPORARIA = tempfile.TemporaryDirectory()
os.environ["DATASCOPE_DB"] = str(Path(PASTA_TEMPORARIA.name) / "teste.db")

import app as datascope  # noqa: E402


class HistoricoVendasTest(unittest.TestCase):
    def setUp(self):
        datascope.salvar_produtos(datascope.criar_historico_demo())
        self.client = datascope.app.test_client()

    def test_filtra_mes_trimestre_e_ano(self):
        esperados = {"month": 412, "quarter": 1128, "year": 4380}

        for periodo, unidades in esperados.items():
            resposta = self.client.get(f"/api/sql/products?period={periodo}")
            conteudo = resposta.get_json()
            fone = next(produto for produto in conteudo["products"] if produto["produto"] == "Fone Wave Pro")
            self.assertEqual(fone["unidades"], unidades)
            self.assertTrue(conteudo["history_available"])
            self.assertEqual(conteudo["period"], periodo)

    def test_csv_com_data_libera_filtro(self):
        hoje = date.today().isoformat()
        mes_anterior = datascope.inicio_mes(1).replace(day=15).isoformat()
        csv = (
            "produto;categoria;região;unidades;receita;data\n"
            f"Fone;Áudio;Sudeste;10;1000;{hoje}\n"
            f"Fone;Áudio;Sudeste;20;2000;{mes_anterior}\n"
        )

        resposta = self.client.post(
            "/api/upload",
            data={"file": (io.BytesIO(csv.encode("utf-8")), "vendas.csv")},
            content_type="multipart/form-data",
        )
        conteudo = resposta.get_json()
        self.assertEqual(resposta.status_code, 200)
        self.assertTrue(conteudo["history_available"])
        self.assertEqual(conteudo["products"][0]["unidades"], 10)
        self.assertEqual(conteudo["regions"][0]["regiao"], "Sudeste")

    def test_relatorio_mensal_soma_o_ano(self):
        conteudo = self.client.get("/api/reports/monthly").get_json()

        self.assertTrue(conteudo["history_available"])
        self.assertEqual(len(conteudo["months"]), date.today().month)
        self.assertEqual(conteudo["months"][-1]["units"], 1552)
        self.assertEqual(conteudo["months"][-1]["month"], date.today().strftime("%Y-%m"))

    def test_previsao_usa_os_tres_meses_mais_recentes(self):
        conteudo = self.client.get("/api/reports/monthly").get_json()
        recentes = conteudo["months"][-3:]
        unidades_esperadas = round(sum(mes["units"] for mes in recentes) / len(recentes))

        self.assertEqual(conteudo["forecast"]["based_on_months"], 3)
        self.assertEqual(conteudo["forecast"]["units"], unidades_esperadas)
        self.assertEqual(conteudo["forecast"]["method"], "Média dos últimos meses")

    def test_alerta_explica_a_variacao_mais_recente(self):
        conteudo = self.client.get("/api/reports/monthly").get_json()
        atual, anterior = conteudo["months"][-1], conteudo["months"][-2]
        variacao_esperada = round(((atual["revenue"] - anterior["revenue"]) / anterior["revenue"]) * 100)

        self.assertEqual(conteudo["insight"]["change_percent"], variacao_esperada)
        self.assertEqual(conteudo["insight"]["direction"], "up")
        self.assertIn("mês anterior", conteudo["insight"]["message"])

    def test_saude_informa_ambiente_e_versao_da_api(self):
        conteudo = self.client.get("/api/health").get_json()

        self.assertEqual(conteudo["status"], "ok")
        self.assertEqual(conteudo["version"], "31")
        self.assertEqual(conteudo["version"], datascope.API_VERSION)
        self.assertIn("environment", conteudo)

    def test_banco_cria_a_pasta_configurada_quando_necessario(self):
        caminho_anterior = datascope.DATABASE_PATH
        with tempfile.TemporaryDirectory() as pasta:
            caminho_novo = Path(pasta) / "dados" / "datascope.db"
            try:
                datascope.DATABASE_PATH = caminho_novo
                datascope.preparar_banco()
                self.assertTrue(caminho_novo.exists())
            finally:
                datascope.DATABASE_PATH = caminho_anterior

    def test_meta_mensal_mostra_o_progresso(self):
        conteudo = self.client.get("/api/reports/monthly").get_json()
        receita_atual = conteudo["months"][-1]["revenue"]

        self.assertEqual(conteudo["goal"]["target"], 500_000)
        self.assertEqual(conteudo["goal"]["current"], receita_atual)
        self.assertEqual(conteudo["goal"]["progress_percent"], round((receita_atual / 500_000) * 100))
        self.assertGreater(conteudo["goal"]["days_remaining"], 0)
        self.assertGreater(conteudo["goal"]["daily_required"], 0)

    def test_meta_mensal_aceita_um_valor_escolhido(self):
        conteudo = self.client.get("/api/reports/monthly?goal=600000").get_json()

        self.assertEqual(conteudo["goal"]["target"], 600_000)

    def test_copiloto_responde_pergunta_de_previsao(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual a previsão do próximo mês?", "period": "year"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Previsão calculada em Python")
        self.assertIn("estimativa", conteudo["answer"]["title"].lower())
        self.assertIn("unidades previstas", conteudo["answer"]["highlight"])

    def test_copiloto_responde_pergunta_de_tendencia(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "As vendas estão crescendo?", "period": "year"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Tendência mensal calculada em Python")
        self.assertIn("Receita", conteudo["answer"]["title"])
        self.assertIn("%", conteudo["answer"]["highlight"])

    def test_copiloto_responde_pergunta_sobre_a_meta(self):
        meta = 600_000
        receita_atual = self.client.get("/api/reports/monthly").get_json()["months"][-1]["revenue"]
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Quanto falta para bater a meta?", "period": "year", "goal": meta},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Meta mensal calculada em Python")
        self.assertIn(f"{round((receita_atual / meta) * 100)}%", conteudo["answer"]["title"])
        self.assertIn("Faltam", conteudo["answer"]["highlight"])

    def test_copiloto_calcula_o_ritmo_diario(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Quanto preciso vender por dia?", "period": "year", "goal": 600_000},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Ritmo diário calculado em Python")
        self.assertIn("por dia", conteudo["answer"]["highlight"])

    def test_copiloto_responde_pergunta_sobre_regiao(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual região vendeu mais?", "period": "year"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Consulta SQL por região")
        self.assertIn("região", conteudo["answer"]["title"])

    def test_endpoint_calcula_crescimento_por_regiao(self):
        conteudo = self.client.get("/api/sql/products?period=month").get_json()

        self.assertTrue(conteudo["region_trends"])
        self.assertIn("change_percent", conteudo["region_trends"][0])
        self.assertGreater(conteudo["region_trends"][0]["current"], 0)

    def test_copiloto_responde_qual_regiao_cresceu_mais(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual região cresceu mais?", "period": "year"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Crescimento regional calculado em Python")
        self.assertIn("crescimento", conteudo["answer"]["title"])
        self.assertIn("%", conteudo["answer"]["highlight"])

    def test_copiloto_encontra_regiao_escrita_na_pergunta(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual produto lidera no Sudeste?", "period": "month"},
        ).get_json()

        self.assertEqual(conteudo["region"], "Sudeste")
        self.assertEqual(conteudo["answer"]["eyebrow"], "Consulta SQL filtrada por região")
        self.assertIn("Sudeste", conteudo["answer"]["body"])

    def test_copiloto_aceita_regiao_enviada_pelo_react(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual produto vendeu mais?", "period": "month", "region": "Sul"},
        ).get_json()

        self.assertEqual(conteudo["region"], "Sul")
        self.assertIn("Sul", conteudo["answer"]["body"])

    def test_copiloto_compara_duas_regioes(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Compare Sudeste e Sul", "period": "month"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Comparação regional calculada em Python")
        self.assertIn("Sudeste", conteudo["answer"]["title"])
        self.assertIn("Sul", conteudo["answer"]["body"])
        self.assertGreater(conteudo["region_comparison"]["difference"], 0)

    def test_copiloto_analisa_concentracao_da_receita(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Existe risco de concentração nas vendas?", "period": "month"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Risco de concentração calculado em Python")
        self.assertIn("%", conteudo["answer"]["highlight"])
        self.assertEqual(conteudo["concentration"]["level"], "balanced")

    def test_copiloto_monta_ranking_dos_tres_produtos_lideres(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Quais são os 3 produtos líderes?", "period": "month"},
        ).get_json()

        ranking = conteudo["product_ranking"]
        self.assertEqual(conteudo["answer"]["eyebrow"], "Ranking calculado em Python")
        self.assertEqual([item["position"] for item in ranking], [1, 2, 3])
        self.assertGreaterEqual(ranking[0]["receita"], ranking[1]["receita"])
        self.assertGreaterEqual(ranking[1]["receita"], ranking[2]["receita"])

    def test_copiloto_compara_dois_produtos(self):
        conteudo = self.client.post(
            "/api/ask",
            json={
                "question": "Compare Fone Wave Pro e Smartwatch Pulse",
                "period": "month",
            },
        ).get_json()

        comparacao = conteudo["product_comparison"]
        self.assertEqual(
            conteudo["answer"]["eyebrow"],
            "Comparação de produtos calculada em Python",
        )
        self.assertEqual(comparacao["leader"]["produto"], "Fone Wave Pro")
        self.assertEqual(comparacao["other"]["produto"], "Smartwatch Pulse")
        self.assertGreater(comparacao["difference"], 0)

    def test_copiloto_calcula_receita_por_unidade(self):
        conteudo = self.client.post(
            "/api/ask",
            json={
                "question": "Qual produto tem maior receita por unidade?",
                "period": "month",
            },
        ).get_json()

        lider = conteudo["unit_revenue_leader"]
        self.assertEqual(
            conteudo["answer"]["eyebrow"],
            "Receita por unidade calculada em Python",
        )
        self.assertEqual(lider["produto"], "Fone Wave Pro")
        self.assertGreater(lider["receita_por_unidade"], 0)

    def test_copiloto_encontra_produto_abaixo_da_media(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Qual produto precisa de atenção?", "period": "month"},
        ).get_json()

        analise = conteudo["product_attention"]
        self.assertEqual(
            conteudo["answer"]["eyebrow"],
            "Oportunidade de melhoria calculada em Python",
        )
        self.assertEqual(analise["product"]["produto"], "Mouse Move")
        self.assertGreater(analise["gap_percent"], 0)

    def test_concentracao_alta_quando_um_produto_domina_a_receita(self):
        analise = datascope.analisar_concentracao("Fone", 600, 1000)

        self.assertEqual(analise["level"], "high")
        self.assertEqual(analise["share_percent"], 60)

    def test_copiloto_verifica_qualidade_dos_dados(self):
        conteudo = self.client.post(
            "/api/ask",
            json={"question": "Meus dados têm algum problema?", "period": "month"},
        ).get_json()

        self.assertEqual(conteudo["answer"]["eyebrow"], "Qualidade dos dados calculada em Python")
        self.assertEqual(conteudo["data_quality"]["score"], 100)
        self.assertIn("100", conteudo["answer"]["highlight"])

    def test_qualidade_cai_quando_faltam_campos_importantes(self):
        qualidade = datascope.classificar_qualidade_dados(1, 1, 1, False)

        self.assertEqual(qualidade["score"], 25)
        self.assertEqual(qualidade["status"], "critical")

    def test_csv_sem_data_mantem_todos_os_dados(self):
        csv = "produto;categoria;unidades;receita\nFone;Áudio;10;1000\n"
        self.client.post(
            "/api/upload",
            data={"file": (io.BytesIO(csv.encode("utf-8")), "vendas.csv")},
            content_type="multipart/form-data",
        )

        conteudo = self.client.get("/api/sql/products?period=quarter").get_json()
        self.assertFalse(conteudo["history_available"])
        self.assertEqual(conteudo["period"], "all")
        self.assertEqual(conteudo["products"][0]["unidades"], 10)


def tearDownModule():
    PASTA_TEMPORARIA.cleanup()


if __name__ == "__main__":
    unittest.main()
