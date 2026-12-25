import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

/* ============================================================
   AI CONTEXT — Shared between Topbar Symbol, Popup & AI Page
   ============================================================ */
const AICtx = createContext(null);

export function useAI() {
  return useContext(AICtx);
}

const WELCOME_MSG = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I am TransitOps AI. I only assist Admins and Fleet Managers with live TransitOps fleet data, drivers, trips, maintenance, finance/reports, clickable links, and custom dashboard images.\n\nTry asking: \"Give me all available driver list\" or \"Design a fleet & cost dashboard image\".",
  links: [
    { label: "Operations Dashboard", url: "#/dashboard", badge: "KPIs" },
    { label: "Drivers List", url: "#/drivers", badge: "Drivers" },
    { label: "Fleet Registry", url: "#/fleet", badge: "Vehicles" },
  ],
  charts: [],
};

const QUICK_PROMPTS = [
  { label: "👤 Available Drivers", text: "Give me all available driver list with links" },
  { label: "🚛 Available Vehicles", text: "Show all available vehicles with links" },
  { label: "🗺️ Active Trips", text: "Show active and pending trips" },
  { label: "📊 Fleet Overview Image", text: "Design a fleet overview dashboard image" },
  { label: "💰 Cost Chart Image", text: "Design a vehicle cost comparison dashboard image" },
  { label: "🛡️ Driver Safety Image", text: "Design a driver safety and compliance dashboard image" },
];

export function AIProvider({ user, apiFetch, navigate, children }) {
  const canUseAI = Boolean(user?.is_superuser || user?.role === "Fleet Manager");

  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [status, setStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [popupState, setPopupState] = useState("closed"); // "closed" | "open" | "minimized"
  const [expanded, setExpanded] = useState(false);
  const [popupSize, setPopupSize] = useState({ width: 430, height: 560 });

  const refreshStatus = useCallback(async () => {
    if (!canUseAI) return;
    try {
      const s = await apiFetch("/ai/status/");
      setStatus(s);
    } catch {
      setStatus(null);
    }
  }, [apiFetch, canUseAI]);

  useEffect(() => {
    if (canUseAI) {
      refreshStatus();
    } else {
      setPopupState("closed");
      setStatus(null);
    }
  }, [canUseAI, refreshStatus]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = (rawText || "").trim();
      if (!text || sending || !canUseAI) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: "user",
        content: text,
      };

      const historyPayload = messages
        .filter((m) => m.id !== "welcome")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const res = await apiFetch("/ai/chat/", {
          method: "POST",
          body: JSON.stringify({ message: text, history: historyPayload }),
        });

        if (typeof res.ollama_online === "boolean") {
          setStatus((prev) => ({
            ...(prev || {}),
            online: res.ollama_online,
            configured_model: res.model || prev?.configured_model || "qwen2.5:3b",
            model_installed:
              typeof res.model_installed === "boolean"
                ? res.model_installed
                : prev?.model_installed,
          }));
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: res.reply,
            links: res.links || [],
            charts: res.charts || [],
            refused: Boolean(res.refused),
            ollama_online: res.ollama_online,
            model: res.model,
          },
        ]);
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            content: `Unable to reach TransitOps AI: ${err.message}`,
            links: [],
            charts: [],
            refused: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [apiFetch, canUseAI, messages, sending]
  );

  const openPopup = useCallback(() => setPopupState("open"), []);
  const minimizePopup = useCallback(() => setPopupState("minimized"), []);
  const closePopup = useCallback(() => setPopupState("closed"), []);
  const togglePopup = useCallback(() => {
    setPopupState((prev) => (prev === "open" ? "minimized" : "open"));
  }, []);
  const clearMessages = useCallback(() => setMessages([WELCOME_MSG]), []);

  const openFullPage = useCallback(() => {
    setPopupState("closed");
    navigate("/ai");
  }, [navigate]);

  const value = {
    canUseAI,
    messages,
    status,
    sending,
    popupState,
    expanded,
    popupSize,
    setExpanded,
    setPopupSize,
    sendMessage,
    openPopup,
    minimizePopup,
    closePopup,
    togglePopup,
    clearMessages,
    refreshStatus,
    openFullPage,
    navigate,
  };

  return <AICtx.Provider value={value}>{children}</AICtx.Provider>;
}

/* ============================================================
   TOPBAR RIGHT-SIDE AI SYMBOL BUTTON
   ============================================================ */
export function TopbarAIButton() {
  const ai = useAI();
  if (!ai?.canUseAI) return null;

  const isOnline = ai.status?.online && ai.status?.model_installed !== false;

  return (
    <button
      type="button"
      className={`ai-topbar-btn${ai.popupState === "open" ? " active" : ""}`}
      onClick={ai.togglePopup}
      title="Open TransitOps AI Assistant (Admin & Fleet Manager)"
      aria-label="Open TransitOps AI Assistant"
    >
      <span className="ai-sparkle" aria-hidden="true">✨</span>
      <span className="ai-btn-label">AI</span>
      <span
        className={`ai-dot ${isOnline ? "online" : "offline"}`}
        title={isOnline ? "Ollama connected" : "Ollama offline / waiting"}
      />
    </button>
  );
}

/* ============================================================
   FLOATING RESIZABLE / MINIMIZABLE AI POPUP
   ============================================================ */
export function AIPopup({ theme }) {
  const ai = useAI();
  const dragRef = useRef(null);

  if (!ai?.canUseAI || ai.popupState === "closed") return null;

  if (ai.popupState === "minimized") {
    return (
      <div className="ai-minimized-pill" role="region" aria-label="Minimized AI Assistant">
        <button
          type="button"
          className="ai-minimized-restore"
          onClick={ai.openPopup}
          title="Restore AI Chat"
        >
          <span>✨</span>
          <span>TransitOps AI</span>
          <span className={`ai-dot ${ai.status?.online ? "online" : "offline"}`} />
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon ai-pill-action"
          onClick={ai.openFullPage}
          title="Go to AI Page"
          aria-label="Go to AI Page"
        >
          ↗
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon ai-pill-action"
          onClick={ai.closePopup}
          title="Close AI"
          aria-label="Close AI"
        >
          ✕
        </button>
      </div>
    );
  }

  function startResize(e) {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = ai.popupSize.width;
    const startH = ai.popupSize.height;

    function onMove(ev) {
      const dx = startX - ev.clientX;
      const dy = startY - ev.clientY;
      const maxW = Math.min(820, window.innerWidth - 28);
      const maxH = Math.min(820, window.innerHeight - 84);
      ai.setExpanded(false);
      ai.setPopupSize({
        width: Math.max(320, Math.min(maxW, startW + dx)),
        height: Math.max(360, Math.min(maxH, startH + dy)),
      });
    }

    function onUp() {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    }

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }

  const style = ai.expanded
    ? { width: "min(740px, calc(100vw - 24px))", height: "min(720px, calc(100vh - 84px))" }
    : {
        width: `min(${ai.popupSize.width}px, calc(100vw - 24px))`,
        height: `min(${ai.popupSize.height}px, calc(100vh - 84px))`,
      };

  return (
    <div
      ref={dragRef}
      className={`ai-popup${ai.expanded ? " expanded" : ""}`}
      style={style}
      role="dialog"
      aria-label="TransitOps AI Assistant"
    >
      {/* Top-left resize handle */}
      <div
        className="ai-resize-handle"
        onMouseDown={startResize}
        title="Drag to resize"
        aria-label="Resize AI window"
      />

      {/* Popup Top Bar ("up side") */}
      <div className="ai-popup-header">
        <div className="ai-popup-title-wrap">
          <span className="ai-sparkle">✨</span>
          <div>
            <div className="ai-popup-title">TransitOps AI</div>
            <div className="ai-popup-sub">
              <span className={`ai-dot ${ai.status?.online ? "online" : "offline"}`} />
              {ai.status?.configured_model || "qwen2.5:3b"} · Data &amp; Ops Only
            </div>
          </div>
        </div>

        <div className="ai-popup-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm ai-go-page-btn"
            onClick={ai.openFullPage}
            title="Open Full AI Page"
          >
            ↗ AI Page
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon ai-ctrl-btn"
            onClick={() => ai.setExpanded((v) => !v)}
            title={ai.expanded ? "Restore Size" : "Expand Size"}
            aria-label={ai.expanded ? "Restore Size" : "Expand Size"}
          >
            {ai.expanded ? "⤡" : "⤢"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon ai-ctrl-btn"
            onClick={ai.minimizePopup}
            title="Minimize"
            aria-label="Minimize"
          >
            —
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon ai-ctrl-btn"
            onClick={ai.closePopup}
            title="Close"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </div>

      <AIChatBody compact theme={theme} />
    </div>
  );
}

/* ============================================================
   DEDICATED AI PAGE (#/ai)
   ============================================================ */
export function AIPage({ theme }) {
  const ai = useAI();

  if (!ai?.canUseAI) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: "40px auto", textAlign: "center" }}>
        <div style={{ fontSize: 44, marginBottom: 12 }}>🔒</div>
        <h2 style={{ marginBottom: 8 }}>Access Restricted</h2>
        <p className="text-muted" style={{ marginBottom: 20 }}>
          TransitOps AI Assistant is restricted strictly to Administrators and Fleet Managers.
        </p>
        <a href="#/dashboard" className="btn btn-primary">
          ← Back to Dashboard
        </a>
      </div>
    );
  }

  const online = ai.status?.online;
  const modelReady = ai.status?.model_installed;
  const modelName = ai.status?.configured_model || "qwen2.5:3b";

  return (
    <div className="ai-page">
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1>✨ TransitOps AI Operations Assistant</h1>
          <p className="text-muted" style={{ marginTop: 4, fontSize: 14 }}>
            Local Ollama assistant · Live fleet queries with links &amp; AI-designed dashboard images
          </p>
        </div>
        <div className="action-row">
          <span className={`badge ${online && modelReady ? "badge-green" : "badge-yellow"}`}>
            {online
              ? modelReady
                ? `Ollama Ready · ${modelName}`
                : `Pull model: ${modelName}`
              : "Ollama Offline"}
          </span>
          <span className="badge badge-blue">🔒 Ops &amp; Data Only</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={ai.refreshStatus}>
            🔄 Check Ollama
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={ai.clearMessages}>
            🗑️ Clear
          </button>
        </div>
      </div>

      {(!online || modelReady === false) && (
        <div className="ai-setup-banner">
          <div>
            <strong>Local Ollama Setup:</strong>{" "}
            {!online
              ? `Start Ollama locally (${ai.status?.base_url || "http://127.0.0.1:11434"}) and run `
              : "Ollama is running. Pull the recommended fast model: "}
            <code>ollama pull {modelName}</code>
          </div>
          <span className="text-muted" style={{ fontSize: 12 }}>
            Live DB links &amp; dashboard images still preview even while Ollama starts.
          </span>
        </div>
      )}

      <div className="card ai-page-card">
        <AIChatBody compact={false} theme={theme} />
      </div>
    </div>
  );
}

/* ============================================================
   SHARED CHAT BODY (used by Popup & AI Page)
   ============================================================ */
function AIChatBody({ compact, theme }) {
  const ai = useAI();
  const [input, setInput] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ai.messages, ai.sending]);

  function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim() || ai.sending) return;
    ai.sendMessage(input);
    setInput("");
  }

  function handleLinkClick(url) {
    const target = url.replace(/^#/, "");
    ai.navigate(target);
    if (compact && window.innerWidth <= 768) {
      ai.minimizePopup();
    }
  }

  return (
    <div className={`ai-chat-body${compact ? " compact" : ""}`}>
      {/* Quick prompt chips */}
      <div className="ai-quick-bar">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q.label}
            type="button"
            className="ai-quick-chip"
            disabled={ai.sending}
            onClick={() => ai.sendMessage(q.text)}
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* Messages feed */}
      <div className="ai-messages">
        {ai.messages.map((m) => (
          <div
            key={m.id}
            className={`ai-msg ${m.role}${m.refused ? " refused" : ""}`}
          >
            <div className="ai-msg-meta">
              {m.role === "user" ? "You" : "✨ TransitOps AI"}
            </div>
            <div className="ai-msg-bubble">
              <FormattedMessageText text={m.content} onLinkClick={handleLinkClick} />

              {/* Verified clickable links */}
              {m.links?.length > 0 && (
                <div className="ai-links-grid">
                  {m.links.map((lk) => (
                    <button
                      key={`${lk.url}-${lk.label}`}
                      type="button"
                      className="ai-link-chip"
                      onClick={() => handleLinkClick(lk.url)}
                    >
                      <span className="ai-link-label">🔗 {lk.label}</span>
                      {lk.badge && <span className="badge badge-green">{lk.badge}</span>}
                    </button>
                  ))}
                </div>
              )}

              {/* AI-designed Dashboard Images */}
              {m.charts?.length > 0 && (
                <div className="ai-charts-stack">
                  {m.charts.map((chart, idx) => (
                    <DashboardVisualCard
                      key={`${m.id}-chart-${idx}`}
                      chart={chart}
                      theme={theme}
                      onNavigate={handleLinkClick}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {ai.sending && (
          <div className="ai-msg assistant">
            <div className="ai-msg-meta">✨ TransitOps AI</div>
            <div className="ai-msg-bubble ai-typing">
              <span className="spin" style={{ width: 14, height: 14 }} />
              <span>Analyzing live TransitOps data…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input form */}
      <form className="ai-input-row" onSubmit={handleSubmit}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about drivers, vehicles, trips, or design a dashboard image…"
          disabled={ai.sending}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={ai.sending || !input.trim()}
        >
          Send →
        </button>
      </form>
    </div>
  );
}

/* Render text lines and convert #/path links into clickable buttons */
function FormattedMessageText({ text, onLinkClick }) {
  const parts = String(text || "").split(/(#\/[a-zA-Z0-9_\-/?=&]+)/g);
  return (
    <div className="ai-text-content">
      {parts.map((part, i) => {
        if (part.startsWith("#/")) {
          return (
            <button
              key={i}
              type="button"
              className="ai-inline-link"
              onClick={() => onLinkClick(part)}
            >
              {part}
            </button>
          );
        }
        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </div>
  );
}

/* ============================================================
   AI-DESIGNED DASHBOARD IMAGES (SVG + PNG Download)
   ============================================================ */
function DashboardVisualCard({ chart, theme, onNavigate }) {
  const svgRef = useRef(null);
  const isLight = theme === "light";

  const palette = isLight
    ? {
        bg: "#f8fafc",
        card: "#ffffff",
        border: "#cbd5e1",
        text: "#0f172a",
        muted: "#475569",
        track: "#e2e8f0",
      }
    : {
        bg: "#0b1220",
        card: "#111a2e",
        border: "#23314d",
        text: "#f1f5f9",
        muted: "#94a3b8",
        track: "#1e293b",
      };

  function downloadSVG() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transitops-${chart.type}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadPNG() {
    if (!svgRef.current) return;
    const xml = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const vb = svgRef.current.viewBox.baseVal;
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = (vb?.width || 720) * scale;
      canvas.height = (vb?.height || 360) * scale;
      const ctx = canvas.getContext("2d");
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `transitops-${chart.type}.png`;
        a.click();
        URL.revokeObjectURL(pngUrl);
      }, "image/png");
    };
    img.src = url;
  }

  return (
    <div className="ai-visual-card">
      <div className="ai-visual-toolbar">
        <div>
          <div className="ai-visual-title">{chart.title}</div>
          <div className="ai-visual-sub">{chart.subtitle}</div>
        </div>
        <div className="ai-visual-btns">
          <button type="button" className="btn btn-secondary btn-sm" onClick={downloadPNG}>
            ⬇ PNG
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={downloadSVG}>
            ⬇ SVG
          </button>
          {chart.link && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigate(chart.link)}
            >
              ↗ Page
            </button>
          )}
        </div>
      </div>

      <div className="ai-svg-wrap">
        {chart.type === "kpi_overview" && (
          <KpiOverviewSVG refEl={svgRef} chart={chart} p={palette} />
        )}
        {chart.type === "fleet_donut" && (
          <FleetDonutSVG refEl={svgRef} chart={chart} p={palette} />
        )}
        {chart.type === "vehicle_costs" && (
          <VehicleCostsSVG refEl={svgRef} chart={chart} p={palette} />
        )}
        {chart.type === "driver_compliance" && (
          <DriverComplianceSVG refEl={svgRef} chart={chart} p={palette} />
        )}
      </div>
    </div>
  );
}

/* 1) Executive KPI Overview SVG Image */
function KpiOverviewSVG({ refEl, chart, p }) {
  const pct = Math.max(0, Math.min(100, Number(chart.utilization || 0)));
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const toneColor = { green: "#10b981", blue: "#3b82f6", yellow: "#f59e0b" };

  return (
    <svg ref={refEl} viewBox="0 0 720 340" width="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="720" height="340" rx="16" fill={p.bg} />
      <rect x="16" y="16" width="688" height="44" rx="10" fill={p.card} stroke={p.border} />
      <text x="32" y="43" fill={p.text} fontSize="15" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        {chart.title}
      </text>
      <text x="688" y="43" textAnchor="end" fill="#10b981" fontSize="12" fontWeight="600" fontFamily="Inter, system-ui, sans-serif">
        LIVE DATA
      </text>

      {/* Left Utilization Ring Card */}
      <rect x="16" y="74" width="210" height="250" rx="12" fill={p.card} stroke={p.border} />
      <text x="121" y="102" textAnchor="middle" fill={p.muted} fontSize="12" fontWeight="600" fontFamily="Inter, system-ui, sans-serif">
        FLEET UTILIZATION
      </text>
      <circle cx="121" cy="186" r={r} fill="none" stroke={p.track} strokeWidth="14" />
      <circle
        cx="121" cy="186" r={r} fill="none" stroke="#10b981" strokeWidth="14"
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        transform="rotate(-90 121 186)"
      />
      <text x="121" y="192" textAnchor="middle" fill={p.text} fontSize="24" fontWeight="800" fontFamily="Inter, system-ui, sans-serif">
        {pct}%
      </text>
      <text x="121" y="286" textAnchor="middle" fill={p.muted} fontSize="11" fontFamily="Inter, system-ui, sans-serif">
        Active / Non-Retired Fleet
      </text>

      {/* 6 KPI Cards */}
      {(chart.metrics || []).slice(0, 6).map((m, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 242 + col * 234;
        const y = 74 + row * 86;
        const color = toneColor[m.tone] || "#10b981";
        return (
          <g key={m.label}>
            <rect x={x} y={y} width="222" height="76" rx="12" fill={p.card} stroke={p.border} />
            <rect x={x} y={y} width="5" height="76" rx="3" fill={color} />
            <text x={x + 18} y={y + 26} fill={p.muted} fontSize="12" fontWeight="600" fontFamily="Inter, system-ui, sans-serif">
              {m.label}
            </text>
            <text x={x + 18} y={y + 56} fill={color} fontSize="26" fontWeight="800" fontFamily="Inter, system-ui, sans-serif">
              {m.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* 2) Fleet Donut + Trip Status Bar SVG Image */
function FleetDonutSVG({ refEl, chart, p }) {
  const vSeries = chart.vehicle_series || [];
  const totalV = vSeries.reduce((s, d) => s + Number(d.value || 0), 0);
  const tSeries = chart.trip_series || [];
  const maxT = Math.max(1, ...tSeries.map((d) => Number(d.value || 0)));

  const r = 56;
  const circ = 2 * Math.PI * r;
  let acc = 0;

  return (
    <svg ref={refEl} viewBox="0 0 720 340" width="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="720" height="340" rx="16" fill={p.bg} />
      <rect x="16" y="16" width="688" height="44" rx="10" fill={p.card} stroke={p.border} />
      <text x="32" y="43" fill={p.text} fontSize="15" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        {chart.title}
      </text>

      {/* Left: Vehicle Donut */}
      <rect x="16" y="74" width="336" height="250" rx="12" fill={p.card} stroke={p.border} />
      <text x="34" y="100" fill={p.text} fontSize="13" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        Vehicle Status ({totalV})
      </text>

      {totalV === 0 ? (
        <circle cx="110" cy="196" r={r} fill="none" stroke={p.track} strokeWidth="20" />
      ) : (
        vSeries.map((d) => {
          const val = Number(d.value || 0);
          if (!val) return null;
          const len = (val / totalV) * circ;
          const dashOffset = -acc;
          acc += len;
          return (
            <circle
              key={d.label}
              cx="110" cy="196" r={r} fill="none" stroke={d.color} strokeWidth="20"
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 110 196)"
            />
          );
        })
      )}
      <text x="110" y="202" textAnchor="middle" fill={p.text} fontSize="22" fontWeight="800" fontFamily="Inter, system-ui, sans-serif">
        {totalV}
      </text>

      {vSeries.map((d, i) => (
        <g key={d.label} transform={`translate(198, ${138 + i * 34})`}>
          <rect width="12" height="12" rx="3" fill={d.color} />
          <text x="20" y="10" fill={p.muted} fontSize="12" fontFamily="Inter, system-ui, sans-serif">
            {d.label}
          </text>
          <text x="134" y="10" textAnchor="end" fill={p.text} fontSize="13" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
            {d.value}
          </text>
        </g>
      ))}

      {/* Right: Trip Bars */}
      <rect x="368" y="74" width="336" height="250" rx="12" fill={p.card} stroke={p.border} />
      <text x="386" y="100" fill={p.text} fontSize="13" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        Trip Lifecycle Breakdown
      </text>
      {tSeries.map((d, i) => {
        const y = 128 + i * 46;
        const barW = Math.round((Number(d.value || 0) / maxT) * 210);
        return (
          <g key={d.label}>
            <text x="386" y={y + 12} fill={p.muted} fontSize="12" fontFamily="Inter, system-ui, sans-serif">
              {d.label}
            </text>
            <text x="684" y={y + 12} textAnchor="end" fill={p.text} fontSize="12" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
              {d.value}
            </text>
            <rect x="386" y={y + 18} width="298" height="10" rx="5" fill={p.track} />
            <rect x="386" y={y + 18} width={Math.max(4, barW)} height="10" rx="5" fill={d.color} />
          </g>
        );
      })}
    </svg>
  );
}

/* 3) Vehicle Operational Cost Breakdown SVG Image */
function VehicleCostsSVG({ refEl, chart, p }) {
  const items = chart.items || [];
  const maxCost = Math.max(1, ...items.map((x) => Number(x.total || 0)));
  const h = Math.max(240, 120 + items.length * 36);

  return (
    <svg ref={refEl} viewBox={`0 0 720 ${h}`} width="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="720" height={h} rx="16" fill={p.bg} />
      <rect x="16" y="16" width="688" height="44" rx="10" fill={p.card} stroke={p.border} />
      <text x="32" y="43" fill={p.text} fontSize="15" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        {chart.title}
      </text>

      {/* Legend */}
      <g transform="translate(32, 74)">
        <rect width="12" height="12" rx="3" fill="#f59e0b" />
        <text x="18" y="10" fill={p.muted} fontSize="11" fontFamily="Inter, system-ui, sans-serif">Fuel</text>
        <rect x="70" width="12" height="12" rx="3" fill="#3b82f6" />
        <text x="88" y="10" fill={p.muted} fontSize="11" fontFamily="Inter, system-ui, sans-serif">Maintenance</text>
        <rect x="180" width="12" height="12" rx="3" fill="#ef4444" />
        <text x="198" y="10" fill={p.muted} fontSize="11" fontFamily="Inter, system-ui, sans-serif">Other Expenses</text>
      </g>

      {items.length === 0 ? (
        <text x="360" y="150" textAnchor="middle" fill={p.muted} fontSize="13" fontFamily="Inter, system-ui, sans-serif">
          No vehicle cost records yet.
        </text>
      ) : (
        items.map((item, i) => {
          const y = 104 + i * 36;
          const totalW = 360;
          const wFuel = (Number(item.fuel || 0) / maxCost) * totalW;
          const wMaint = (Number(item.maintenance || 0) / maxCost) * totalW;
          const wExp = (Number(item.expense || 0) / maxCost) * totalW;
          return (
            <g key={item.label}>
              <text x="24" y={y + 15} fill={p.text} fontSize="12" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
                {item.label}
              </text>
              <rect x="140" y={y + 4} width={totalW} height="14" rx="7" fill={p.track} />
              {wFuel > 0 && <rect x="140" y={y + 4} width={wFuel} height="14" rx="4" fill="#f59e0b" />}
              {wMaint > 0 && <rect x={140 + wFuel} y={y + 4} width={wMaint} height="14" rx="2" fill="#3b82f6" />}
              {wExp > 0 && <rect x={140 + wFuel + wMaint} y={y + 4} width={wExp} height="14" rx="4" fill="#ef4444" />}
              <text x="516" y={y + 15} fill={p.text} fontSize="12" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
                ₹{Number(item.total || 0).toLocaleString()}
              </text>
              <text x="696" y={y + 15} textAnchor="end" fill="#10b981" fontSize="11" fontFamily="Inter, system-ui, sans-serif">
                {item.efficiency ? `${Number(item.efficiency).toFixed(1)} km/L` : "—"}
              </text>
            </g>
          );
        })
      )}
    </svg>
  );
}

/* 4) Driver Safety & Compliance SVG Image */
function DriverComplianceSVG({ refEl, chart, p }) {
  const drivers = chart.drivers || [];
  const summary = chart.summary || {};
  const h = Math.max(240, 140 + drivers.length * 36);

  return (
    <svg ref={refEl} viewBox={`0 0 720 ${h}`} width="100%" xmlns="http://www.w3.org/2000/svg">
      <rect width="720" height={h} rx="16" fill={p.bg} />
      <rect x="16" y="16" width="688" height="44" rx="10" fill={p.card} stroke={p.border} />
      <text x="32" y="43" fill={p.text} fontSize="15" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
        {chart.title}
      </text>

      {/* Top status chips */}
      {[
        ["Eligible", summary.eligible ?? 0, "#10b981", 24],
        ["On Trip", summary.on_trip ?? 0, "#3b82f6", 190],
        ["Suspended", summary.suspended ?? 0, "#ef4444", 356],
        ["Expired Lic.", summary.expired ?? 0, "#f59e0b", 522],
      ].map(([lbl, val, col, x]) => (
        <g key={lbl}>
          <rect x={x} y="72" width="154" height="36" rx="8" fill={p.card} stroke={p.border} />
          <text x={x + 12} y="94" fill={p.muted} fontSize="11" fontFamily="Inter, system-ui, sans-serif">{lbl}</text>
          <text x={x + 142} y="95" textAnchor="end" fill={col} fontSize="15" fontWeight="800" fontFamily="Inter, system-ui, sans-serif">{val}</text>
        </g>
      ))}

      {drivers.length === 0 ? (
        <text x="360" y="160" textAnchor="middle" fill={p.muted} fontSize="13" fontFamily="Inter, system-ui, sans-serif">
          No driver records found.
        </text>
      ) : (
        drivers.map((d, i) => {
          const y = 126 + i * 36;
          const score = Math.max(0, Math.min(100, Number(d.score || 0)));
          const color = d.eligible ? "#10b981" : d.status === "on_trip" ? "#3b82f6" : "#ef4444";
          return (
            <g key={`${d.license}-${i}`}>
              <text x="24" y={y + 15} fill={p.text} fontSize="12" fontWeight="600" fontFamily="Inter, system-ui, sans-serif">
                {d.name}
              </text>
              <rect x="210" y={y + 4} width="320" height="12" rx="6" fill={p.track} />
              <rect x="210" y={y + 4} width={Math.max(6, (score / 100) * 320)} height="12" rx="6" fill={color} />
              <text x="546" y={y + 15} fill={p.text} fontSize="12" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
                {score}/100
              </text>
              <text x="696" y={y + 15} textAnchor="end" fill={color} fontSize="11" fontWeight="700" fontFamily="Inter, system-ui, sans-serif">
                {d.eligible ? "ELIGIBLE" : String(d.status).toUpperCase()}
              </text>
            </g>
          );
        })
      )}
    </svg>
  );
}
