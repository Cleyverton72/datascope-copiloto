import React, { useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Database,
  FileSpreadsheet,
  HelpCircle,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Package,
  Plug,
  Search,
  Send,
  Settings,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
  X,
  Zap,
} from "./icons.jsx";
import "./styles.css";

const products = [
  { name: "Fone Wave Pro", category: "Áudio", units: 412, revenue: 134960, color: "#6c5ce7" },
  { name: "Smartwatch Pulse", category: "Wearables", units: 356, revenue: 106800, color: "#2f80ed" },
  { name: "Caixa Sound Mini", category: "Áudio", units: 298, revenue: 74500, color: "#1dbb8a" },
  { name: "Teclado Flow", category: "Acessórios", units: 265, revenue: 68900, color: "#f2a93b" },
  { name: "Mouse Move", category: "Acessórios", units: 221, revenue: 48620, color: "#e96d8c" },
];

const queryExamples = [
  "Qual produto vendeu mais este mês?",
  "Como está o faturamento?",
  "Compare as categorias",
];

function formatMoney(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function createAnswer(question) {
  const normalized = question.toLocaleLowerCase("pt-BR");

  if (normalized.includes("categoria") || normalized.includes("categorias")) {
    return {
      eyebrow: "Comparativo por categoria",
      title: "Áudio lidera as vendas do período",
      body: "A categoria Áudio representa 43% da receita analisada. Ela ficou R$ 71 mil acima de Acessórios, impulsionada pelo Fone Wave Pro.",
      highlight: "43% da receita",
    };
  }

  if (normalized.includes("fatur") || normalized.includes("receita")) {
    return {
      eyebrow: "Resumo financeiro",
      title: "A receita cresceu 12,4% neste mês",
      body: "O total chegou a R$ 487.240. O crescimento veio principalmente de Áudio e Wearables, que juntos geraram 67% da receita.",
      highlight: "+12,4% no mês",
    };
  }

  if (normalized.includes("região") || normalized.includes("regiao")) {
    return {
      eyebrow: "Análise regional",
      title: "A região Sudeste ficou em primeiro lugar",
      body: "O Sudeste concentrou 46% das vendas. O Sul aparece na segunda posição, com 24%, e teve a maior alta em comparação ao mês anterior.",
      highlight: "46% no Sudeste",
    };
  }

  return {
    eyebrow: "Produto com melhor desempenho",
    title: "Fone Wave Pro foi o campeão de vendas",
    body: "Foram 412 unidades vendidas e R$ 134.960 em receita. Isso representa 28% do faturamento analisado e uma alta de 18% sobre o mês anterior.",
    highlight: "412 unidades",
  };
}

function Logo() {
  return (
    <div className="brand" aria-label="DataScope">
      <span className="brand-mark"><BarChart3 size={22} strokeWidth={2.4} /></span>
      <span>Data<span>Scope</span></span>
    </div>
  );
}

function Sidebar({ open, onClose }) {
  const nav = [
    [LayoutDashboard, "Visão geral", true],
    [MessageSquareText, "Perguntar aos dados"],
    [BarChart3, "Relatórios"],
    [Database, "Fontes de dados"],
  ];

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <div className="sidebar-head">
        <Logo />
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Fechar menu"><X size={21} /></button>
      </div>

      <nav className="nav-list" aria-label="Navegação principal">
        <p className="nav-label">Workspace</p>
        {nav.map(([Icon, label, active]) => (
          <button className={`nav-item ${active ? "active" : ""}`} key={label}>
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="source-panel">
        <div className="source-title">
          <span>Fonte conectada</span>
          <button aria-label="Configurar fonte"><Settings size={16} /></button>
        </div>
        <div className="source-card">
          <span className="source-icon"><FileSpreadsheet size={19} /></span>
          <div>
            <strong>vendas_2026.csv</strong>
            <small><i /> Atualizado agora</small>
          </div>
          <ChevronDown size={16} />
        </div>
      </div>

      <div className="sidebar-bottom">
        <button className="nav-item"><HelpCircle size={19} /><span>Central de ajuda</span></button>
        <div className="user-card">
          <span className="avatar">CB</span>
          <div><strong>Meu workspace</strong><small>Plano de aprendizado</small></div>
          <ChevronDown size={16} />
        </div>
      </div>
    </aside>
  );
}

function MetricCard({ icon: Icon, label, value, change, tone }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={20} /></div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <span className="metric-change"><TrendingUp size={14} /> {change}</span>
    </article>
  );
}

function App() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(() => createAnswer("produto"));
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fileName, setFileName] = useState("vendas_2026.csv");
  const [notice, setNotice] = useState("");
  const inputRef = useRef(null);

  const maxUnits = useMemo(() => Math.max(...products.map((item) => item.units)), []);

  function submitQuestion(event, example) {
    event?.preventDefault();
    const nextQuestion = example || question.trim();
    if (!nextQuestion) {
      inputRef.current?.focus();
      return;
    }

    setQuestion(nextQuestion);
    setLoading(true);
    window.setTimeout(() => {
      setAnswer(createAnswer(nextQuestion));
      setLoading(false);
      setQuestion("");
    }, 650);
  }

  function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setNotice(`${file.name} foi conectado ao painel.`);
    window.setTimeout(() => setNotice(""), 3500);
  }

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <button className="backdrop" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" />}

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={22} /></button>
          <div className="breadcrumb"><span>DataScope</span><b>/</b><strong>Visão geral</strong></div>
          <div className="top-actions">
            <button className="period-button"><Clock3 size={16} /> Este mês <ChevronDown size={15} /></button>
            <label className="upload-button">
              <Upload size={17} /> Conectar arquivo
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFile} />
            </label>
          </div>
        </header>

        <div className="page-wrap">
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow"><Sparkles size={15} /> Copiloto de dados</span>
              <h1>O que seus dados querem <br />contar <em>hoje?</em></h1>
              <p>Faça uma pergunta em português. O DataScope analisa, compara e transforma seus números em respostas claras.</p>
            </div>
            <div className="hero-orbit" aria-hidden="true">
              <span className="orbit orbit-one" />
              <span className="orbit orbit-two" />
              <span className="ai-core"><Bot size={34} /></span>
              <span className="float-chip chip-one"><Database size={15} /> SQL</span>
              <span className="float-chip chip-two"><FileSpreadsheet size={15} /> Planilhas</span>
              <span className="float-chip chip-three"><Zap size={15} /> API</span>
            </div>
          </section>

          <section className="ask-card">
            <form className="ask-form" onSubmit={submitQuestion}>
              <Search size={21} />
              <input
                ref={inputRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Pergunte algo como: qual produto vendeu mais este mês?"
                aria-label="Pergunte aos seus dados"
              />
              <button type="submit" aria-label="Enviar pergunta"><Send size={19} /></button>
            </form>
            <div className="suggestions">
              <span>Experimente:</span>
              {queryExamples.map((example) => (
                <button key={example} onClick={(event) => submitQuestion(event, example)}>{example}</button>
              ))}
            </div>
          </section>

          <section className="metrics-grid" aria-label="Indicadores do mês">
            <MetricCard icon={CircleDollarSign} label="Receita total" value="R$ 487.240" change="12,4%" tone="violet" />
            <MetricCard icon={ShoppingBag} label="Pedidos" value="1.842" change="8,1%" tone="blue" />
            <MetricCard icon={Users} label="Novos clientes" value="326" change="6,8%" tone="green" />
            <MetricCard icon={Package} label="Ticket médio" value="R$ 264,52" change="4,0%" tone="orange" />
          </section>

          <section className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel-head">
                <div><span className="panel-kicker">Desempenho</span><h2>Produtos mais vendidos</h2></div>
                <button>Ver relatório <ArrowUpRight size={16} /></button>
              </div>
              <div className="chart-area">
                {products.map((product) => (
                  <div className="bar-row" key={product.name}>
                    <div className="bar-label"><strong>{product.name}</strong><span>{product.category}</span></div>
                    <div className="bar-track">
                      <span className="bar-fill" style={{ width: `${(product.units / maxUnits) * 100}%`, background: product.color }} />
                    </div>
                    <strong className="bar-value">{product.units}</strong>
                  </div>
                ))}
              </div>
              <div className="chart-note"><span><i /> Unidades vendidas</span><small>Dados de {fileName}</small></div>
            </article>

            <article className="panel insight-panel">
              <div className="insight-head">
                <span className="insight-icon"><Sparkles size={20} /></span>
                <div><span>Resposta do copiloto</span><small>Analisado em 0,8 segundo</small></div>
                <span className="verified"><Check size={13} /> Verificado</span>
              </div>
              {loading ? (
                <div className="answer-loading"><span /><span /><span /><p>Analisando seus dados...</p></div>
              ) : (
                <div className="answer-content">
                  <span className="answer-eyebrow">{answer.eyebrow}</span>
                  <h2>{answer.title}</h2>
                  <p>{answer.body}</p>
                  <div className="answer-highlight">
                    <span><TrendingUp size={18} /></span>
                    <div><small>Principal descoberta</small><strong>{answer.highlight}</strong></div>
                  </div>
                </div>
              )}
              <div className="insight-foot"><span>Com base em 1.842 registros</span><button>Como chegamos nisso?</button></div>
            </article>
          </section>

          <footer className="data-footer">
            <span><i /> Dados sincronizados agora</span>
            <span>Fonte ativa: <strong>{fileName}</strong></span>
          </footer>
        </div>

        {notice && <div className="toast"><Check size={18} /><span>{notice}</span></div>}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
