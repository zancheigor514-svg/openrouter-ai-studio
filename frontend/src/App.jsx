
import { useState } from "react";
import {
  LayoutDashboard, MessageSquare, Layers, GitCompare,
  History, Settings, Sun, Moon, Search, Bell,
  ChevronDown, Zap, Activity, Coins, Cpu,
  ArrowUpRight, ArrowDownRight, Plus, MoreHorizontal,
  Sparkles, Command, Menu, X, Bot, UserRound, Send, FileText, Download
} from "lucide-react";
import "./App.css";
import {
  getModels,
  sendMessage,
  getHistory,
  getPrompts,
  createPrompt,
  updatePrompt,
  deletePrompt,
  getMetrics,
  getDocuments,
  uploadDocument,
  deleteDocument,
  getConversationMessages,
  getGeneratedFileUrl
} from "./services/api";
import { useEffect } from "react";

const navigation = [
  { title: "VISÃO GERAL", items: [
    { label: "Dashboard", icon: LayoutDashboard },
    { label: "Chat", icon: MessageSquare },
    { label: "Documentos jurídicos", icon: Layers },
    { label: "Comparar modelos", icon: GitCompare },
  ]},
  { title: "GERENCIAMENTO", items: [
    { label: "Modelos", icon: Cpu },
    { label: "Prompts", icon: Layers },
    { label: "Histórico", icon: History },
  ]},
  { title: "SISTEMA", items: [
    { label: "Configurações", icon: Settings },
  ]},
];

const metrics = [
  { label: "Requisições", value: "1.284", change: "+12,8%", icon: Activity, positive: true },
  { label: "Tokens utilizados", value: "2,45M", change: "+8,2%", icon: Cpu, positive: true },
  { label: "Custo total", value: "US$ 18,42", change: "-5,4%", icon: Coins, positive: true },
  { label: "Latência média", value: "842 ms", change: "-12,3%", icon: Zap, positive: true },
];

const recentActivity = [
  { model: "GPT-4.1", provider: "OpenAI", task: "Análise de dados", tokens: "2.450", cost: "$0,024", status: "Concluído" },
  { model: "Claude Sonnet 4", provider: "Anthropic", task: "Geração de código", tokens: "4.820", cost: "$0,052", status: "Concluído" },
  { model: "Gemini 2.5 Pro", provider: "Google", task: "Resumo de documentos", tokens: "3.120", cost: "$0,031", status: "Concluído" },
  { model: "DeepSeek V3", provider: "DeepSeek", task: "Pesquisa técnica", tokens: "1.890", cost: "$0,008", status: "Concluído" },
];


function Dashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMetrics() {
    try {
      setLoading(true);
      setError("");

      const result = await getMetrics();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMetrics();
  }, []);

  const summary = data?.summary || {};
  const daily = data?.daily || [];
  const models = data?.models || [];

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("pt-BR");

  const formatCost = (value) =>
    value == null
      ? "Não informado"
      : `US$ ${Number(value).toFixed(6)}`;

  const formatLatency = (value) =>
    value == null
      ? "Não informado"
      : `${Math.round(value).toLocaleString("pt-BR")} ms`;

  const maxTokens = Math.max(
    ...daily.map((item) => item.tokens || 0),
    1
  );

  const totalRequests = summary.total_requests || 0;

  return (
    <div>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> CENTRAL DE INTELIGÊNCIA ARTIFICIAL
          </div>
          <h1>Visão geral</h1>
          <p>
            Acompanhe seu consumo, custos e proteção de dados em tempo real.
          </p>
        </div>

        <button className="primary-button" onClick={loadMetrics}>
          Atualizar dados
        </button>
      </div>

      {loading ? (
        <section className="panel" style={{ padding: 24 }}>
          Carregando métricas reais...
        </section>
      ) : error ? (
        <section className="panel" style={{ padding: 24 }}>
          <p style={{ color: "#ef4444" }}>{error}</p>
          <button className="primary-button" onClick={loadMetrics}>
            Tentar novamente
          </button>
        </section>
      ) : (
        <>
          <div className="metrics-grid">
            {[
              {
                label: "Requisições",
                value: formatNumber(summary.total_requests),
                icon: Activity
              },
              {
                label: "Tokens utilizados",
                value: formatNumber(summary.total_tokens),
                icon: Cpu
              },
              {
                label: "Custo acumulado",
                value: formatCost(summary.total_cost),
                icon: Coins
              },
              {
                label: "Latência média",
                value: formatLatency(summary.avg_latency_ms),
                icon: Zap
              }
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div className="metric-card" key={item.label}>
                  <div className="metric-top">
                    <span>{item.label}</span>
                    <div className="metric-icon">
                      <Icon size={19} />
                    </div>
                  </div>
                  <div className="metric-value">{item.value}</div>
                  <div className="metric-footer">
                    <span>Dados registrados no banco</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="content-grid">
            <section className="panel usage-panel">
              <div className="panel-heading">
                <div>
                  <h3>Consumo diário de tokens</h3>
                  <p>Últimos 30 dias com registros</p>
                </div>
              </div>

              <div className="chart-total">
                <strong>{formatNumber(summary.total_tokens)}</strong>
                <span>tokens acumulados</span>
              </div>

              {daily.length === 0 ? (
                <p>Nenhum consumo registrado ainda.</p>
              ) : (
                <>
                  <div className="chart">
                    {daily.map((item) => (
                      <div
                        className="chart-column"
                        key={item.date}
                        title={`${item.date}: ${formatNumber(item.tokens)} tokens`}
                      >
                        <div
                          style={{
                            height: `${Math.max(
                              (item.tokens / maxTokens) * 100,
                              3
                            )}%`
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="chart-labels">
                    <span>{daily[0].date}</span>
                    <span>{daily[daily.length - 1].date}</span>
                  </div>
                </>
              )}
            </section>

            <section className="panel models-panel">
              <div className="panel-heading">
                <div>
                  <h3>Modelos utilizados</h3>
                  <p>Distribuição das chamadas</p>
                </div>
              </div>

              {models.length === 0 ? (
                <p>Nenhum modelo utilizado ainda.</p>
              ) : (
                models.map((item) => {
                  const percent = totalRequests
                    ? (item.requests / totalRequests) * 100
                    : 0;

                  return (
                    <div className="provider-row" key={item.model}>
                      <div className="provider-info">
                        <span>{item.model}</span>
                        <strong>{percent.toFixed(1)}%</strong>
                      </div>

                      <div className="progress">
                        <div style={{ width: `${percent}%` }} />
                      </div>

                      <small>
                        {formatNumber(item.tokens)} tokens · {formatCost(item.cost)}
                      </small>
                    </div>
                  );
                })
              )}
            </section>
          </div>

          <section className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <h3>Segurança e proteção</h3>
                <p>Indicadores da camada de proteção automática</p>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <span>Dados sensíveis identificados</span>
                <h2>{formatNumber(summary.protected_count)}</h2>
              </div>

              <div className="stat-card">
                <span>Chamadas com custo informado</span>
                <h2>
                  {formatNumber(summary.requests_with_cost)}
                </h2>
              </div>

              <div className="stat-card">
                <span>Tokens de entrada</span>
                <h2>{formatNumber(summary.prompt_tokens)}</h2>
              </div>

              <div className="stat-card">
                <span>Tokens de saída</span>
                <h2>{formatNumber(summary.completion_tokens)}</h2>
              </div>
            </div>

            <button
              className="text-button"
              onClick={() => onNavigate("Histórico")}
              style={{ marginTop: 20 }}
            >
              Consultar histórico <ArrowUpRight size={14} />
            </button>
          </section>
        </>
      )}
    </div>
  );
}

function ModelsPage() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadModels() {
      try {
        setLoading(true);
        setError("");

        const result = await getModels();
        setModels(result.data || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadModels();
  }, []);

  const filteredModels = models.filter((model) =>
    `${model.name} ${model.id}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <Cpu size={14} /> OPENROUTER
          </div>
          <h1>Modelos de IA</h1>
          <p>Explore os modelos disponíveis na API do OpenRouter.</p>
        </div>
      </div>

      <section className="panel" style={{ padding: 24 }}>
        <input
          type="text"
          placeholder="Pesquisar modelo..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: "100%",
            padding: 14,
            borderRadius: 10,
            marginBottom: 20,
            border: "1px solid var(--border)",
            background: "var(--surface)",
            color: "var(--text)",
          }}
        />

        {loading && <p>Carregando modelos do OpenRouter...</p>}

        {error && (
          <p style={{ color: "#ef4444" }}>
            Erro ao carregar modelos: {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <p>
              <strong>{filteredModels.length}</strong> modelos encontrados
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                gap: 16,
                marginTop: 20,
              }}
            >
              {filteredModels.map((model) => (
                <div
                  key={model.id}
                  className="metric-card"
                  style={{ padding: 18 }}
                >
                  <h3 style={{ fontSize: 15, marginBottom: 8 }}>
                    {model.name}
                  </h3>

                  <p
                    style={{
                      fontSize: 12,
                      opacity: 0.7,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {model.id}
                  </p>

                  <p style={{ fontSize: 13, marginTop: 12 }}>
                    Contexto:{" "}
                    {model.context_length?.toLocaleString("pt-BR") || "Não informado"}{" "}
                    tokens
                  </p>

                  <p style={{ fontSize: 12, marginTop: 8 }}>
                    Preço de entrada:{" "}
                    {model.pricing?.prompt ?? "Não informado"}
                  </p>

                  <p style={{ fontSize: 12 }}>
                    Preço de saída:{" "}
                    {model.pricing?.completion ?? "Não informado"}
                  </p>
                </div>
              ))}
            </div>

            {filteredModels.length === 0 && (
              <p>Nenhum modelo encontrado.</p>
            )}
          </>
        )}
      </section>
    </section>
  );
}
function ChatPage() {
  const [models, setModels] = useState([]);
  const [model, setModel] = useState("");
  const [message, setMessage] = useState("");
  const [systemPrompt, setSystemPrompt] = useState(
    "Voc\u00ea \u00e9 um assistente jur\u00eddico de apoio. Seja claro e n\u00e3o invente leis ou precedentes."
  );
  const [temperature, setTemperature] = useState(0.3);
  const [maxTokens, setMaxTokens] = useState(4000);
  const [teamMaxTokens, setTeamMaxTokens] = useState(6000);
  const [loadingModels, setLoadingModels] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState(null);
  const [conversationMessages, setConversationMessages] = useState([]);
  const [autoRoute, setAutoRoute] = useState(true);
  const [mode, setMode] = useState("standard");
  const [task, setTask] = useState("general");
  const [conversationId, setConversationId] = useState(() => {
    const saved = localStorage.getItem("legal-assistant-conversation");
    if (saved) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem("legal-assistant-conversation", id);
    return id;
  });

  useEffect(() => {
    getModels()
      .then((result) => {
        const available = result.data || [];
        setModels(available);
        if (available.length) setModel(available[0].id);
      })
      .catch((err) => setError("N\u00e3o foi poss\u00edvel carregar os modelos: " + err.message))
      .finally(() => setLoadingModels(false));
  }, []);

  useEffect(() => {
    getConversationMessages(conversationId).then(setConversationMessages).catch(() => {});
  }, [conversationId]);

  async function handleSend() {
    const sentMessage = message.trim();
    if (!sentMessage || (mode === "standard" && !autoRoute && !model) || sending) return;
    setSending(true);
    setError("");
    setAnswer(null);
    try {
      const result = await sendMessage({
        model: mode === "standard" && !autoRoute ? model : null,
        auto_route: mode === "standard" && autoRoute,
        mode,
        task,
        conversation_id: conversationId,
        message: sentMessage,
        system_prompt: systemPrompt,
        temperature: Number(temperature),
        max_tokens: Number(mode === "team" ? teamMaxTokens : maxTokens),
      });
      setAnswer(result);
      setConversationMessages((current) => [
        ...current,
        { role: "user", content: sentMessage },
        { role: "assistant", content: result.response, sources: result.sources, team: result.team, files: result.files },
      ]);
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function startNewConversation() {
    const id = crypto.randomUUID();
    localStorage.setItem("legal-assistant-conversation", id);
    setConversationId(id);
    setAnswer(null);
    setConversationMessages([]);
    setError("");
  }

  return (
    <div>
      <div className="welcome">
        <div>
          <div className="eyebrow"><Sparkles size={14} />{"ASSISTENTE JUR\u00cdDICO"}</div>
          <h1>Chat</h1>
          <p>{"Converse com o assistente e consulte seus documentos jur\u00eddicos."}</p>
        </div>
      </div>

      <section className="panel chat-workspace">
        <div className="chat-toolbar">
          <div className="chat-routing">
            <select aria-label="Modo de conversa" value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="standard">Chat individual</option>
              <option value="team">Modo equipe &middot; tarefa complexa</option>
            </select>
            {mode === "team" ? (
              <>
                <span className="team-mode-description">3 analistas + gerente &middot; 1 rodada</span>
                <select aria-label="Tipo de tarefa da equipe" value={task} onChange={(e) => setTask(e.target.value)}>
                  <option value="general">Tarefa geral</option>
                  <option value="analysis">{"An\u00e1lise jur\u00eddica"}</option>
                  <option value="drafting">{"Reda\u00e7\u00e3o e minutas"}</option>
                  <option value="summary">Resumo de documentos</option>
                  <option value="research">{"Pesquisa jur\u00eddica"}</option>
                </select>
              </>
            ) : (
              <>
                <label className="auto-route-toggle">
                  <input type="checkbox" checked={autoRoute} onChange={(e) => setAutoRoute(e.target.checked)} />
                  <span>{"Modelo autom\u00e1tico"}</span>
                </label>
                {autoRoute ? (
                  <select aria-label="Tipo de tarefa" value={task} onChange={(e) => setTask(e.target.value)}>
                    <option value="general">Conversa geral</option>
                    <option value="analysis">{"An\u00e1lise jur\u00eddica"}</option>
                    <option value="drafting">{"Reda\u00e7\u00e3o e minutas"}</option>
                    <option value="summary">Resumo de documentos</option>
                    <option value="research">{"Pesquisa jur\u00eddica"}</option>
                  </select>
                ) : (
                  <select aria-label="Modelo de IA" value={model} onChange={(e) => setModel(e.target.value)} disabled={loadingModels}>
                    {loadingModels && <option>Carregando modelos...</option>}
                    {models.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                )}
              </>
            )}
          </div>
          <button className="new-chat-button" onClick={startNewConversation}><Plus size={16} /> Nova conversa</button>
        </div>

        {mode === "team" && <div className="team-guardrail-note">{"DeepSeek V4.1 Flash, GLM 5.3 Flash e GPT-6 Luna. Os analistas revisam em paralelo; o gerente GPT-6 Luna entrega a s\u00edntese. Limite: 4 chamadas e 1 rodada. Cada parecer usa at\u00e9 800 tokens; a resposta final usa o limite configurado abaixo. O custo depende da entrada processada em cada chamada."}</div>}

        <details className="advanced-options">
          <summary>{"Op\u00e7\u00f5es avan\u00e7adas"}</summary>
          <div className="advanced-grid">
            <label className="system-prompt-field">{"Instru\u00e7\u00e3o do assistente"}
              <textarea value={systemPrompt} onChange={(e) => setSystemPrompt(e.target.value)} rows={3} />
            </label>
            <label>Temperatura: {temperature}
              <input type="range" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} />
            </label>
            {mode === "team" ? (
              <label>Limite de tokens da resposta final
                <input type="number" min="1" max="10000" value={teamMaxTokens} onChange={(e) => setTeamMaxTokens(e.target.value)} />
              </label>
            ) : (
              <label>{"M\u00e1ximo de tokens (modo individual)"}
                <input type="number" min="1" max="10000" value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} />
              </label>
            )}
          </div>
        </details>

        <div className="conversation-stream" aria-live="polite">
          {conversationMessages.length === 0 && !sending ? (
            <div className="chat-empty-state">
              <div className="chat-empty-icon"><Bot size={24} /></div>
              <h3>Como posso ajudar?</h3>
              <p>{"Envie uma pergunta ou consulte seus documentos. Ao pedir uma minuta ou outro documento, o assistente pode anexar um arquivo DOCX na resposta."}</p>
            </div>
          ) : conversationMessages.map((item, index) => (
            <div key={`${index}-${item.role}`} className={`message-row ${item.role === "user" ? "message-user" : "message-assistant"}`}>
              <div className="message-avatar">{item.role === "user" ? <UserRound size={16} /> : <Bot size={17} />}</div>
              <div className="message-content">
                <span className="message-author">{item.role === "user" ? "Voc\u00ea" : "Assistente jur\u00eddico"}</span>
                <div className="message-bubble">{item.content}</div>
                {item.sources?.length > 0 && <small className="message-sources">Fontes: {[...new Set(item.sources.map((source) => source.filename))].join(", ")}</small>}
                {item.team && <small className="message-sources">Equipe: {item.team.reviewers_used} analistas &middot; gerente GPT-6 Luna &middot; {item.team.calls} chamadas &middot; limite total de sa\u00edda {item.team.max_output_tokens} tokens</small>}
                {item.files?.map((file) => (
                  <a key={file.id} className="message-attachment" href={getGeneratedFileUrl(file.id)}>
                    <FileText size={19} />
                    <span><strong>{file.filename}</strong><small>Documento gerado pelo assistente &middot; {Math.max(1, Math.ceil(file.size / 1024))} KB</small></span>
                    <Download size={16} />
                  </a>
                ))}
              </div>
            </div>
          ))}
          {sending && <div className="assistant-typing"><Bot size={16} /> Analisando e preparando a resposta...</div>}
        </div>

        {error && <p className="chat-error" role="alert">{error}</p>}
        <div className="composer">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSend(); }}
            placeholder="Escreva sua mensagem..."
            rows={3}
            aria-label="Mensagem para o assistente"
          />
          <div className="composer-footer">
            <span>Ctrl + Enter para enviar</span>
            <button className="primary-button send-button" onClick={handleSend} disabled={sending || (mode === "standard" && loadingModels) || (mode === "standard" && !autoRoute && !model) || !message.trim()}>
              <Send size={15} /> {sending ? "Enviando..." : "Enviar"}
            </button>
          </div>
        </div>
        {answer && <div className="response-meta">
          <span>{answer.mode === "team" ? <>Gerente: <strong>{answer.manager_model}</strong></> : <>Modelo: <strong>{answer.model}</strong></>}</span>
          <span>{answer.usage?.total_tokens ?? "\u2014"} tokens nesta resposta{answer.mode === "team" ? ` \u00b7 ${answer.team?.calls} chamadas` : ""}</span>
        </div>}
      </section>
    </div>
  );
}
function ComparePage() {
  const [models, setModels] = useState([]);
  const [modelA, setModelA] = useState("");
  const [modelB, setModelB] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadModels() {
      try {
        const result = await getModels();
        const available = result.data || [];

        setModels(available);

        if (available.length > 0) {
          setModelA(available[0].id);
        }

        if (available.length > 1) {
          setModelB(available[1].id);
        }
      } catch (err) {
        setError("Erro ao carregar modelos: " + err.message);
      }
    }

    loadModels();
  }, []);

  async function compareModels() {
    if (!message.trim() || !modelA || !modelB) return;

    if (modelA === modelB) {
      setError("Escolha dois modelos diferentes.");
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    const selectedModels = [modelA, modelB];

    const comparisons = await Promise.all(
      selectedModels.map(async (selectedModel) => {
        const start = performance.now();

        try {
          const result = await sendMessage({
            model: selectedModel,
            message,
            system_prompt: "Você é um assistente útil e profissional.",
            temperature: 0.7,
            max_tokens: 1000,
          });

          return {
            model: selectedModel,
            response: result.response,
            usage: result.usage,
            latency: Math.round(performance.now() - start),
            error: null,
          };
        } catch (err) {
          return {
            model: selectedModel,
            error: err.message,
          };
        }
      })
    );

    setResults(comparisons);
    setLoading(false);
  }

  return (
    <div>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <GitCompare size={14} /> COMPARAÇÃO DE INTELIGÊNCIA ARTIFICIAL
          </div>

          <h1>Comparar modelos</h1>

          <p>
            Envie a mesma pergunta para dois modelos e compare os resultados.
          </p>
        </div>
      </div>

      <section className="panel" style={{ padding: 24 }}>
        <h3>Selecione os modelos</h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 20,
            marginTop: 20,
          }}
        >
          <div>
            <label><strong>Modelo A</strong></label>

            <select
              value={modelA}
              onChange={(e) => setModelA(e.target.value)}
              style={{ width: "100%", padding: 12, marginTop: 8 }}
            >
              {models.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label><strong>Modelo B</strong></label>

            <select
              value={modelB}
              onChange={(e) => setModelB(e.target.value)}
              style={{ width: "100%", padding: 12, marginTop: 8 }}
            >
              {models.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="panel" style={{ padding: 24, marginTop: 20 }}>
        <h3>Pergunta para os modelos</h3>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Digite a pergunta que deseja comparar..."
          rows={5}
          style={{
            width: "100%",
            padding: 14,
            marginTop: 16,
            borderRadius: 8,
            resize: "vertical",
          }}
        />

        <button
          className="primary-button"
          onClick={compareModels}
          disabled={loading || !message.trim() || !modelA || !modelB}
          style={{ marginTop: 14 }}
        >
          {loading ? "Comparando modelos..." : "Comparar respostas"}
        </button>

        {error && (
          <p style={{ color: "#ef4444", marginTop: 15 }}>{error}</p>
        )}
      </section>

      {results.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 20,
            marginTop: 20,
          }}
        >
          {results.map((item, index) => (
            <section
              className="panel"
              key={item.model}
              style={{ padding: 24, minWidth: 0 }}
            >
              <h3>Modelo {index === 0 ? "A" : "B"}</h3>

              <p style={{ fontSize: 13, marginTop: 8, overflowWrap: "anywhere" }}>
                {item.model}
              </p>

              {item.error ? (
                <p style={{ color: "#ef4444", marginTop: 20 }}>
                  Erro: {item.error}
                </p>
              ) : (
                <>
                  <div
                    style={{
                      marginTop: 20,
                      lineHeight: 1.7,
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                    }}
                  >
                    {item.response}
                  </div>

                  <div style={{ marginTop: 20, fontSize: 13 }}>
                    <p>Tempo de resposta: {item.latency} ms</p>

                    <p>
                      Tokens utilizados:{" "}
                      {item.usage?.total_tokens ?? "Não informado"}
                    </p>

                    <p>
                      Tokens de entrada:{" "}
                      {item.usage?.prompt_tokens ?? "Não informado"}
                    </p>

                    <p>
                      Tokens de saída:{" "}
                      {item.usage?.completion_tokens ?? "Não informado"}
                    </p>
                  </div>
                </>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}


function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadHistory() {
    try {
      setLoading(true);
      setError("");

      const result = await getHistory();
      setHistory(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  function formatDate(date) {
    return new Date(date.replace(" ", "T") + "Z")
      .toLocaleString("pt-BR");
  }

  return (
    <div>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <History size={14} /> REGISTRO DE INTERAÇÕES
          </div>
          <h1>Histórico</h1>
          <p>Consulte suas conversas e acompanhe o consumo dos modelos.</p>
        </div>

        <button className="primary-button" onClick={loadHistory}>
          Atualizar histórico
        </button>
      </div>

      {loading ? (
        <section className="panel" style={{ padding: 24 }}>
          Carregando conversas...
        </section>
      ) : error ? (
        <section className="panel" style={{ padding: 24 }}>
          <p style={{ color: "#ef4444" }}>{error}</p>
        </section>
      ) : history.length === 0 ? (
        <section className="panel" style={{ padding: 30 }}>
          <h3>Nenhuma conversa encontrada</h3>
          <p>As próximas interações realizadas no Chat aparecerão aqui.</p>
        </section>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Total de interações</span>
              <h2>{history.length}</h2>
            </div>

            <div className="stat-card">
              <span>Total de tokens</span>
              <h2>
                {history.reduce(
                  (total, item) => total + (item.total_tokens || 0),
                  0
                ).toLocaleString("pt-BR")}
              </h2>
            </div>
          </div>

          <div style={{ display: "grid", gap: 18, marginTop: 24 }}>
            {history.map((item) => (
              <section
                className="panel"
                key={item.id}
                style={{ padding: 24, minWidth: 0 }}
              >
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12
                }}>
                  <div>
                    <span className="eyebrow">MODELO UTILIZADO</span>
                    <h3 style={{ overflowWrap: "anywhere" }}>
                      {item.model}
                    </h3>
                  </div>

                  <span style={{ fontSize: 13, opacity: 0.7 }}>
                    {formatDate(item.created_at)}
                  </span>
                </div>

                <div style={{ marginTop: 22 }}>
                  <strong>Pergunta</strong>
                  <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {item.message}
                  </p>
                </div>

                <div style={{ marginTop: 18 }}>
                  <strong>Resposta</strong>
                  <p style={{
                    whiteSpace: "pre-wrap",
                    lineHeight: 1.7,
                    overflowWrap: "anywhere"
                  }}>
                    {item.response}
                  </p>
                </div>

                <div style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 20,
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border)"
                }}>
                  <span>Entrada: {item.prompt_tokens} tokens</span>
                  <span>Saída: {item.completion_tokens} tokens</span>
                  <strong>Total: {item.total_tokens} tokens</strong>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function PromptsPage() {
  const [prompts, setPrompts] = useState([]);
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadPrompts() {
    try {
      setLoading(true);
      setError("");
      const result = await getPrompts();
      setPrompts(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrompts();
  }, []);

  function openNewForm() {
    setName("");
    setContent("");
    setEditingId(null);
    setError("");
    setShowForm(true);
  }

  function openEditForm(prompt) {
    setName(prompt.name);
    setContent(prompt.content);
    setEditingId(prompt.id);
    setError("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setName("");
    setContent("");
    setEditingId(null);
    setError("");
  }

  async function handleSave() {
    if (!name.trim() || !content.trim()) {
      setError("Preencha o nome e o conteúdo do prompt.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const data = {
        name: name.trim(),
        content: content.trim()
      };

      if (editingId) {
        await updatePrompt(editingId, data);
      } else {
        await createPrompt(data);
      }

      closeForm();
      await loadPrompts();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este prompt?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await deletePrompt(id);
      await loadPrompts();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <Layers size={14} /> BIBLIOTECA DE INSTRUÇÕES
          </div>
          <h1>Biblioteca de Prompts</h1>
          <p>
            Crie, organize e reutilize suas instruções personalizadas
            para os modelos de inteligência artificial.
          </p>
        </div>

        <button className="primary-button" onClick={openNewForm}>
          <Plus size={17} /> Novo prompt
        </button>
      </div>

      {error && (
        <div className="panel" style={{
          padding: 16,
          marginBottom: 18,
          color: "#ef4444"
        }}>
          {error}
        </div>
      )}

      {showForm && (
        <section className="panel" style={{
          padding: 24,
          marginBottom: 24
        }}>
          <h3>{editingId ? "Editar prompt" : "Criar novo prompt"}</h3>

          <label style={{ display: "block", marginTop: 20 }}>
            <strong>Nome do prompt</strong>
          </label>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Especialista em Engenharia de Dados"
            style={{
              width: "100%",
              padding: 13,
              marginTop: 8,
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--text)"
            }}
          />

          <label style={{ display: "block", marginTop: 20 }}>
            <strong>Instruções para a IA</strong>
          </label>

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Descreva como a inteligência artificial deve se comportar..."
            rows={6}
            style={{
              width: "100%",
              padding: 13,
              marginTop: 8,
              borderRadius: 8,
              border: "1px solid var(--border)",
              background: "var(--surface)",
              color: "var(--text)",
              resize: "vertical"
            }}
          />

          <div style={{
            display: "flex",
            gap: 12,
            marginTop: 18,
            flexWrap: "wrap"
          }}>
            <button
              className="primary-button"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Salvando..." : "Salvar prompt"}
            </button>

            <button
              className="icon-button"
              onClick={closeForm}
              disabled={saving}
            >
              Cancelar
            </button>
          </div>
        </section>
      )}

      {loading ? (
        <section className="panel" style={{ padding: 24 }}>
          Carregando biblioteca...
        </section>
      ) : prompts.length === 0 ? (
        <section className="panel" style={{
          padding: 40,
          textAlign: "center"
        }}>
          <Layers size={36} style={{ opacity: 0.5 }} />
          <h3 style={{ marginTop: 16 }}>
            Sua biblioteca está vazia
          </h3>
          <p style={{ opacity: 0.7, marginTop: 8 }}>
            Crie seu primeiro prompt para começar.
          </p>
          <button
            className="primary-button"
            onClick={openNewForm}
            style={{ marginTop: 20 }}
          >
            <Plus size={17} /> Criar primeiro prompt
          </button>
        </section>
      ) : (
        <>
          <p style={{ marginBottom: 16, opacity: 0.7 }}>
            {prompts.length} prompt(s) salvo(s)
          </p>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 18
          }}>
            {prompts.map((prompt) => (
              <section
                className="panel"
                key={prompt.id}
                style={{ padding: 22, minWidth: 0 }}
              >
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center"
                }}>
                  <div className="metric-icon">
                    <Layers size={19} />
                  </div>

                  <span style={{
                    fontSize: 12,
                    opacity: 0.6
                  }}>
                    #{prompt.id}
                  </span>
                </div>

                <h3 style={{ marginTop: 18 }}>
                  {prompt.name}
                </h3>

                <p style={{
                  marginTop: 10,
                  opacity: 0.75,
                  lineHeight: 1.6,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere"
                }}>
                  {prompt.content}
                </p>

                <div style={{
                  display: "flex",
                  gap: 10,
                  marginTop: 22,
                  paddingTop: 16,
                  borderTop: "1px solid var(--border)"
                }}>
                  <button
                    className="text-button"
                    onClick={() => openEditForm(prompt)}
                  >
                    Editar
                  </button>

                  <button
                    className="text-button"
                    onClick={() => handleDelete(prompt.id)}
                    style={{ color: "#ef4444" }}
                  >
                    Excluir
                  </button>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = async () => {
    try { setDocuments(await getDocuments()); } catch (err) { setError(err.message); }
  };
  useEffect(() => { refresh(); }, []);
  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true); setError("");
    try { await uploadDocument(file); await refresh(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); event.target.value = ""; }
  }
  async function handleDelete(id) {
    try { await deleteDocument(id); await refresh(); }
    catch (err) { setError(err.message); }
  }
  return (
    <div>
      <div className="welcome"><div><div className="eyebrow"><Layers size={14} /> BASE DE CONHECIMENTO</div><h1>Documentos jurídicos</h1><p>Arquivos são armazenados localmente e consultados como contexto nas conversas.</p></div>
        <label className="primary-button" style={{ cursor: "pointer" }}>{busy ? "Processando..." : "Enviar documento"}<input type="file" accept=".pdf,.txt,.md" onChange={handleUpload} disabled={busy} hidden /></label>
      </div>
      <section className="panel" style={{ padding: 24 }}>
        <p>Formatos aceitos: PDF com texto, TXT e Markdown. Limite de 25 MB por arquivo e 1.000 páginas por PDF.</p>
        {error && <p style={{ color: "#ef4444" }}>{error}</p>}
        {documents.length === 0 ? <p>Nenhum documento enviado ainda.</p> : <div className="table-wrap"><table><thead><tr><th>DOCUMENTO</th><th>TIPO</th><th>TRECHOS INDEXADOS</th><th>ADICIONADO EM</th><th></th></tr></thead><tbody>
          {documents.map((doc) => <tr key={doc.id}><td><strong>{doc.filename}</strong></td><td>{doc.content_type}</td><td>{doc.chunks}</td><td>{new Date(doc.created_at + "Z").toLocaleString("pt-BR")}</td><td><button className="text-button" onClick={() => handleDelete(doc.id)}>Excluir</button></td></tr>)}
        </tbody></table></div>}
      </section>
    </div>
  );
}

function Placeholder({ page, onNavigate }) {
  const descriptions = {
    Chat: "Configure parâmetros e envie mensagens aos seus modelos de IA.",
    "Comparar modelos": "Execute uma mesma instrução em diferentes modelos e compare as respostas.",
    Modelos: "Explore e selecione os modelos disponíveis no OpenRouter.",
    Prompts: "Crie, organize e reutilize suas instruções personalizadas.",
    Histórico: "Consulte suas execuções, respostas, custos e consumo de tokens.",
    Configurações: "Gerencie suas preferências, roteamento e aparência da aplicação."
  };
  return (
    <div className="empty-state">
      <div className="empty-icon"><Command size={30}/></div>
      <h2>{page}</h2>
      <p>{descriptions[page]}</p>
      <span>Este módulo será desenvolvido na próxima etapa.</span>
      <button className="primary-button" onClick={() => onNavigate("Dashboard")}>Voltar ao dashboard</button>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState("dark");
  const [page, setPage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const navigate = (name) => {
    setPage(name);
    setMobileMenu(false);
  };

  return (
    <div className={`app-shell ${theme}`}>
      {mobileMenu && <div className="mobile-overlay" onClick={() => setMobileMenu(false)}/>}
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon"><Command size={22}/></div>
          <div><strong>OpenRouter</strong><span>AI STUDIO</span></div>
          <button className="mobile-close icon-button" onClick={() => setMobileMenu(false)}><X size={19}/></button>
        </div>
        <div className="workspace">
          <div className="workspace-avatar">AI</div>
          <div><strong>Meu Workspace</strong><span>Plano pessoal</span></div>
          <ChevronDown size={16}/>
        </div>
        <nav>
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <div className="nav-label">{group.title}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => navigate(item.label)}>
                    <Icon size={18}/><span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-title"><Zap size={15}/> OpenRouter API</div>
            <p>Configure sua conexão para começar a executar chamadas.</p>
            <button onClick={() => navigate("Configurações")}>Configurar conexão <ArrowUpRight size={14}/></button>
          </div>
          <div className="profile">
            <div className="profile-avatar">U</div>
            <div><strong>Usuário</strong><span>Workspace local</span></div>
            <MoreHorizontal size={18}/>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mobile-menu icon-button" onClick={() => setMobileMenu(true)}><Menu size={21}/></button>
            <div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="environment"><span/> Ambiente local</div>
            <button className="icon-button" title="Pesquisar"><Search size={19}/></button>
            <button className="icon-button" title="Notificações"><Bell size={19}/></button>
            <button className="theme-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Alternar tema">
              {theme === "dark" ? <Sun size={18}/> : <Moon size={18}/>}
            </button>
          </div>
        </header>
        <div className="page-content">
          
{page === "Dashboard" ? (
  <Dashboard onNavigate={navigate}/>
) : page === "Modelos" ? (
  <ModelsPage />
) : page === "Chat" ? (
  <ChatPage />
) : page === "Documentos jurídicos" ? (
  <DocumentsPage />
) : page === "Comparar modelos" ? (
  <ComparePage />
) : page === "Prompts" ? (
  <PromptsPage />
) : page === "Histórico" ? (
  <HistoryPage />
) : (
  <Placeholder page={page} onNavigate={navigate}/>
)}

          <footer>OpenRouter AI Studio <span>•</span> Interface em desenvolvimento</footer>
        </div>
      </main>
    </div>
  );
}
