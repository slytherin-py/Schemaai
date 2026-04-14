import { useState, useRef, useEffect, useCallback } from "react";

// ─────────────────────────────────────────────
// Design Tokens
// ─────────────────────────────────────────────
const C = {
  bg: "#0d1117",
  surface: "#111827",
  surfaceAlt: "#161b22",
  border: "#21262d",
  borderBright: "#30363d",
  accent: "#6366f1",
  accentHover: "#4f46e5",
  accentDim: "rgba(99,102,241,0.12)",
  accentGlow: "rgba(99,102,241,0.25)",
  text: "#f0f6fc",
  textSecondary: "#8b949e",
  textMuted: "#484f58",
  pk: "#f59e0b",
  fk: "#34d399",
  success: "#10b981",
  error: "#f85149",
};

// ─────────────────────────────────────────────
// ER Diagram
// ─────────────────────────────────────────────
const TW = 240;
const RH = 27;
const HH = 40;
const HGAP = 110;
const VGAP = 70;

function ERDiagram({ tables, relationships }) {
  if (!tables?.length) return null;

  const cols = Math.max(1, Math.ceil(Math.sqrt(tables.length)));
  const rows = Math.ceil(tables.length / cols);

  const tableH = (t) => HH + t.columns.length * RH;

  const rowMaxH = Array(rows).fill(0);
  tables.forEach((t, i) => {
    const r = Math.floor(i / cols);
    rowMaxH[r] = Math.max(rowMaxH[r], tableH(t));
  });

  const rowY = [50];
  for (let r = 0; r < rows - 1; r++) rowY.push(rowY[r] + rowMaxH[r] + VGAP);

  const pos = {};
  tables.forEach((t, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    pos[t.name] = { x: c * (TW + HGAP) + 50, y: rowY[r], h: tableH(t) };
  });

  const svgW = cols * (TW + HGAP) + 50;
  const svgH = rowY[rows - 1] + rowMaxH[rows - 1] + 60;

  const getColIdx = (tableName, colName) => {
    const t = tables.find((t) => t.name === tableName);
    return t ? t.columns.findIndex((c) => c.name === colName) : 0;
  };

  return (
    <div style={{ overflowX: "auto", overflowY: "auto", maxHeight: "520px", borderRadius: "8px" }}>
      <svg width={svgW} height={svgH} style={{ display: "block", minWidth: svgW }}>
        <defs>
          <marker id="arr" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill={C.accent} opacity="0.8" />
          </marker>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Relationships */}
        {relationships?.map((rel, i) => {
          const f = pos[rel.from_table];
          const t = pos[rel.to_table];
          if (!f || !t) return null;

          const fi = getColIdx(rel.from_table, rel.from_column);
          const ti = getColIdx(rel.to_table, rel.to_column);

          const fy = f.y + HH + (fi + 0.5) * RH;
          const ty = t.y + HH + (ti + 0.5) * RH;

          let x1, x2;
          if (Math.abs(f.x - t.x) < 10) {
            x1 = f.x + TW / 2;
            x2 = t.x + TW / 2;
          } else if (f.x < t.x) {
            x1 = f.x + TW;
            x2 = t.x;
          } else {
            x1 = f.x;
            x2 = t.x + TW;
          }

          const mx = (x1 + x2) / 2;
          const my = (fy + ty) / 2;
          const d = `M ${x1} ${fy} C ${mx} ${fy} ${mx} ${ty} ${x2} ${ty}`;

          return (
            <g key={i}>
              <path d={d} stroke={C.accent} strokeWidth="1.5" fill="none" strokeDasharray="5 3" opacity="0.6" markerEnd="url(#arr)" />
              <rect x={mx - 36} y={my - 10} width={72} height={16} rx="4" fill={C.bg} stroke={C.border} strokeWidth="1" />
              <text x={mx} y={my + 4} textAnchor="middle" fill={C.accent} fontSize="9" fontFamily="'JetBrains Mono', monospace" opacity="0.9">
                {rel.label}
              </text>
            </g>
          );
        })}

        {/* Tables */}
        {tables.map((table) => {
          const p = pos[table.name];
          const h = tableH(table);

          return (
            <g key={table.name}>
              {/* Drop shadow */}
              <rect x={p.x + 4} y={p.y + 4} width={TW} height={h} rx="8" fill="#000" opacity="0.35" />

              {/* Body */}
              <rect x={p.x} y={p.y} width={TW} height={h} rx="8" fill={C.surface} stroke={C.border} strokeWidth="1" />

              {/* Header bg */}
              <rect x={p.x} y={p.y} width={TW} height={HH} rx="8" fill={C.accent} />
              <rect x={p.x} y={p.y + HH - 8} width={TW} height={8} fill={C.accent} />

              {/* Header text */}
              <text x={p.x + TW / 2} y={p.y + HH / 2 + 5} textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700" fontFamily="'Inter', sans-serif" letterSpacing="0.3">
                {table.name}
              </text>

              {/* Columns */}
              {table.columns.map((col, j) => {
                const isPK = col.constraints?.some((c) => c.includes("PRIMARY KEY"));
                const isFK = col.name.endsWith("_id") && !isPK;
                const cy = p.y + HH + j * RH;
                const isLast = j === table.columns.length - 1;

                return (
                  <g key={col.name}>
                    {j > 0 && <line x1={p.x + 1} y1={cy} x2={p.x + TW - 1} y2={cy} stroke={C.border} strokeWidth="0.8" />}

                    <rect
                      x={p.x + 1}
                      y={cy}
                      width={TW - 2}
                      height={RH}
                      fill={j % 2 === 0 ? C.surface : C.surfaceAlt}
                      rx={isLast ? "6" : "0"}
                    />

                    {/* Icon */}
                    <text x={p.x + 10} y={cy + RH / 2 + 4} fontSize="11" fill={isPK ? C.pk : isFK ? C.fk : "transparent"}>
                      {isPK ? "⚿" : isFK ? "⚷" : "·"}
                    </text>

                    {/* Name */}
                    <text x={p.x + 26} y={cy + RH / 2 + 4} fill={isPK ? C.pk : isFK ? C.fk : C.text} fontSize="11" fontFamily="'JetBrains Mono', monospace">
                      {col.name}
                    </text>

                    {/* Type */}
                    <text x={p.x + TW - 8} y={cy + RH / 2 + 4} textAnchor="end" fill={C.textMuted} fontSize="9" fontFamily="'JetBrains Mono', monospace">
                      {col.type}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────
// SQL View
// ─────────────────────────────────────────────
function SQLView({ sql }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const highlighted = sql
    .replace(/\b(CREATE TABLE|PRIMARY KEY|FOREIGN KEY|REFERENCES|NOT NULL|UNIQUE|DEFAULT|INDEX|ON|AUTOINCREMENT|SERIAL|INTEGER|VARCHAR|TEXT|BOOLEAN|TIMESTAMP|DATE|DECIMAL)\b/g,
      '<span style="color:#79c0ff">$1</span>')
    .replace(/\b(IF NOT EXISTS)\b/g, '<span style="color:#ffa657">$1</span>')
    .replace(/--[^\n]*/g, '<span style="color:#8b949e;font-style:italic">$&</span>');

  return (
    <div style={{ position: "relative" }}>
      <button onClick={copy} style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2, padding: "6px 14px", background: copied ? C.success : C.accentDim, border: `1px solid ${copied ? C.success : C.accent}`, borderRadius: "6px", color: copied ? "#fff" : C.accent, fontSize: "12px", cursor: "pointer", fontFamily: "'Inter', sans-serif", transition: "all 0.2s" }}>
        {copied ? "✓ Copied!" : "Copy SQL"}
      </button>
      <pre
        dangerouslySetInnerHTML={{ __html: highlighted }}
        style={{ background: "#010409", border: `1px solid ${C.border}`, borderRadius: "8px", padding: "20px 20px 20px 20px", overflowX: "auto", overflowY: "auto", maxHeight: "500px", color: "#e6edf3", fontFamily: "'JetBrains Mono', monospace", fontSize: "12.5px", lineHeight: "1.7", whiteSpace: "pre" }}
      />
    </div>
  );
}

// ─────────────────────────────────────────────
// Sample Data View
// ─────────────────────────────────────────────
function SampleDataView({ sampleData, tables }) {
  if (!sampleData || !tables?.length) return <Empty text="No sample data available." />;

  const orderedTables = tables.filter((t) => sampleData[t.name]?.length > 0);
  if (!orderedTables.length) return <Empty text="No sample data available." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {orderedTables.map((table) => {
        const rows = sampleData[table.name];
        const columns = Object.keys(rows[0] || {});

        return (
          <div key={table.name}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
              <span style={{ background: C.accentDim, border: `1px solid ${C.accent}`, borderRadius: "6px", padding: "2px 10px", color: C.accent, fontSize: "12px", fontFamily: "'JetBrains Mono', monospace", fontWeight: "600" }}>
                {table.name}
              </span>
              <span style={{ color: C.textSecondary, fontSize: "12px" }}>{rows.length} rows</span>
            </div>

            <div style={{ overflowX: "auto", borderRadius: "8px", border: `1px solid ${C.border}` }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: C.surfaceAlt }}>
                    {columns.map((col) => (
                      <th key={col} style={{ padding: "10px 14px", textAlign: "left", color: C.textSecondary, fontWeight: "600", fontFamily: "'JetBrains Mono', monospace", fontSize: "11px", borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" }}>
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? C.surface : C.surfaceAlt }}>
                      {columns.map((col) => (
                        <td key={col} style={{ padding: "9px 14px", color: C.text, borderBottom: i < rows.length - 1 ? `1px solid ${C.border}` : "none", fontFamily: "'JetBrains Mono', monospace", fontSize: "12px", whiteSpace: "nowrap" }}>
                          {String(row[col] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────
// Design Decisions View
// ─────────────────────────────────────────────
function DesignView({ text, changeLog }) {
  if (!text) return <Empty text="No design notes available." />;

  const lines = text.split(/\n/).filter(Boolean);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "20px" }}>
        <h3 style={{ color: C.accent, fontSize: "13px", fontWeight: "600", marginBottom: "14px", letterSpacing: "0.05em", textTransform: "uppercase" }}>
          Architect Notes
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {lines.map((line, i) => (
            <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
              <span style={{ color: C.accent, marginTop: "1px", flexShrink: 0 }}>▸</span>
              <p style={{ color: C.textSecondary, fontSize: "14px", lineHeight: "1.65", margin: 0 }}>
                {line.replace(/^[-•*]\s*/, "")}
              </p>
            </div>
          ))}
        </div>
      </div>

      {changeLog?.length > 0 && (
        <div style={{ background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "20px" }}>
          <h3 style={{ color: C.fk, fontSize: "13px", fontWeight: "600", marginBottom: "14px", letterSpacing: "0.05em", textTransform: "uppercase" }}>
            Change History
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {changeLog.map((entry, i) => (
              <div key={i} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <span style={{ color: C.fk, fontSize: "10px" }}>●</span>
                <p style={{ color: C.textSecondary, fontSize: "13px", margin: 0 }}>{entry}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// Misc helpers
// ─────────────────────────────────────────────
function Empty({ text }) {
  return (
    <div style={{ padding: "40px", textAlign: "center", color: C.textMuted, fontSize: "14px" }}>{text}</div>
  );
}

function Spinner() {
  return (
    <span style={{ display: "inline-block", width: "16px", height: "16px", border: `2px solid rgba(255,255,255,0.2)`, borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
  );
}

const EXAMPLES = [
  "A hospital system with patients, doctors, appointments, prescriptions, and billing",
  "E-commerce platform with products, categories, orders, customers, reviews, and inventory",
  "SaaS with organizations, users, roles, subscriptions, feature flags, and audit logs",
  "Ride-sharing with drivers, riders, trips, vehicles, payments, and ratings",
  "Supply chain with suppliers, warehouses, products, purchase orders, and shipments",
];

const TABS = [
  { id: "er", label: "ER Diagram" },
  { id: "sql", label: "SQL" },
  { id: "data", label: "Sample Data" },
  { id: "design", label: "Design Notes" },
];

// ─────────────────────────────────────────────
// Main App
// ─────────────────────────────────────────────
export default function App() {
  const [description, setDescription] = useState("");
  const [schema, setSchema] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("er");
  const [chatMsg, setChatMsg] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [changeLog, setChangeLog] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);
  const chatEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeIn { from { opacity:0; transform:translateY(8px);} to { opacity:1; transform:translateY(0);}} .fade-in { animation: fadeIn 0.35s ease forwards; }`;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, chatLoading]);

  const generate = async () => {
    if (!description.trim() || loading) return;
    setLoading(true);
    setError("");
    setSchema(null);
    setChatHistory([]);
    setChangeLog([]);

    try {
      const res = await fetch("/api/schema/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Generation failed");
      setSchema(data.schema);
      setActiveTab("er");
      setChatOpen(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const sendChat = async () => {
    if (!chatMsg.trim() || chatLoading || !schema) return;
    const msg = chatMsg.trim();
    setChatMsg("");
    setChatLoading(true);

    const newHistory = [...chatHistory, { role: "user", content: msg }];
    setChatHistory(newHistory);

    try {
      const res = await fetch("/api/schema/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, current_schema: schema, history: chatHistory }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Chat failed");

      const result = data.result;
      if (result.action === "update") {
        setSchema({ tables: result.tables, relationships: result.relationships, sql: result.sql, sample_data: result.sample_data, design_decisions: result.design_decisions });
        setChangeLog((prev) => [...prev, result.change_summary]);
      }
      const reply = result.action === "explain" ? result.explanation : result.change_summary;
      setChatHistory([...newHistory, { role: "assistant", content: reply }]);
    } catch (e) {
      setChatHistory([...newHistory, { role: "assistant", content: `Error: ${e.message}` }]);
    } finally {
      setChatLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate();
  };

  const onChatKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendChat();
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", flexDirection: "column" }}>

      {/* ── Navbar ── */}
      <nav style={{ borderBottom: `1px solid ${C.border}`, padding: "0 32px", height: "56px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, background: "rgba(13,17,23,0.92)", backdropFilter: "blur(12px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "20px" }}>⬡</span>
          <span style={{ fontSize: "16px", fontWeight: "700", color: C.text, letterSpacing: "-0.02em" }}>
            Schema<span style={{ color: C.accent }}>AI</span>
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {schema && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: C.success, display: "inline-block", boxShadow: `0 0 6px ${C.success}` }} />
              <span style={{ color: C.textSecondary, fontSize: "12px" }}>{schema.tables?.length} tables generated</span>
            </div>
          )}
          <a href="https://github.com/mohammed-saleeq-sunil" target="_blank" rel="noreferrer" style={{ color: C.textSecondary, fontSize: "12px", textDecoration: "none" }}>
            GitHub ↗
          </a>
        </div>
      </nav>

      <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "40px 24px 120px", width: "100%", flex: 1 }}>

        {/* ── Hero ── */}
        {!schema && (
          <div className="fade-in" style={{ textAlign: "center", marginBottom: "48px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: C.accentDim, border: `1px solid ${C.accent}`, borderRadius: "100px", padding: "5px 14px", marginBottom: "24px" }}>
              <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.accent, display: "inline-block" }} />
              <span style={{ fontSize: "12px", color: C.accent, fontWeight: "500" }}>Powered by Claude AI</span>
            </div>
            <h1 style={{ fontSize: "clamp(32px, 5vw, 54px)", fontWeight: "800", color: C.text, lineHeight: "1.15", letterSpacing: "-0.03em", marginBottom: "16px" }}>
              Describe your business.<br />
              <span style={{ color: C.accent }}>Get a production database.</span>
            </h1>
            <p style={{ fontSize: "17px", color: C.textSecondary, maxWidth: "520px", margin: "0 auto", lineHeight: "1.6" }}>
              Type any system in plain English. SchemaAI architects the schema, writes the SQL, generates sample data, and explains every design decision.
            </p>
          </div>
        )}

        {/* ── Input ── */}
        <div style={{ marginBottom: "32px" }}>
          {schema && (
            <p style={{ fontSize: "12px", color: C.textSecondary, marginBottom: "8px", fontWeight: "500" }}>
              DESCRIBE A NEW SYSTEM
            </p>
          )}
          <div style={{ position: "relative" }}>
            <textarea
              ref={textareaRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="e.g. A hospital system with patients, doctors, appointments, prescriptions, and billing..."
              rows={3}
              style={{ width: "100%", background: C.surface, border: `1.5px solid ${description ? C.accent : C.border}`, borderRadius: "12px", padding: "16px 140px 16px 18px", color: C.text, fontSize: "15px", fontFamily: "'Inter', sans-serif", resize: "none", outline: "none", lineHeight: "1.5", transition: "border-color 0.2s", boxShadow: description ? `0 0 0 3px ${C.accentGlow}` : "none" }}
            />
            <button
              onClick={generate}
              disabled={loading || !description.trim()}
              style={{ position: "absolute", right: "12px", bottom: "12px", padding: "10px 20px", background: loading || !description.trim() ? C.surfaceAlt : C.accent, border: "none", borderRadius: "8px", color: loading || !description.trim() ? C.textMuted : "#fff", fontSize: "14px", fontWeight: "600", cursor: loading || !description.trim() ? "not-allowed" : "pointer", fontFamily: "'Inter', sans-serif", display: "flex", alignItems: "center", gap: "8px", transition: "all 0.2s" }}
            >
              {loading ? <><Spinner /> Architecting…</> : "Generate ⌘↵"}
            </button>
          </div>

          {/* Examples */}
          {!schema && (
            <div style={{ marginTop: "14px", display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => setDescription(ex)} style={{ padding: "5px 12px", background: "transparent", border: `1px solid ${C.border}`, borderRadius: "100px", color: C.textSecondary, fontSize: "12px", cursor: "pointer", fontFamily: "'Inter', sans-serif", transition: "all 0.15s" }}
                  onMouseEnter={(e) => { e.target.style.borderColor = C.accent; e.target.style.color = C.accent; }}
                  onMouseLeave={(e) => { e.target.style.borderColor = C.border; e.target.style.color = C.textSecondary; }}>
                  {ex.slice(0, 40)}…
                </button>
              ))}
            </div>
          )}

          {error && (
            <div style={{ marginTop: "12px", padding: "12px 16px", background: "rgba(248,81,73,0.1)", border: `1px solid ${C.error}`, borderRadius: "8px", color: C.error, fontSize: "13px" }}>
              ⚠ {error}
            </div>
          )}
        </div>

        {/* ── Results ── */}
        {schema && (
          <div className="fade-in">
            {/* Tabs */}
            <div style={{ display: "flex", gap: "2px", marginBottom: "20px", background: C.surface, padding: "4px", borderRadius: "10px", border: `1px solid ${C.border}`, width: "fit-content" }}>
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{ padding: "8px 18px", borderRadius: "7px", border: "none", background: activeTab === tab.id ? C.accent : "transparent", color: activeTab === tab.id ? "#fff" : C.textSecondary, fontSize: "13px", fontWeight: activeTab === tab.id ? "600" : "400", cursor: "pointer", fontFamily: "'Inter', sans-serif", transition: "all 0.15s" }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", padding: "24px" }}>
              {activeTab === "er" && <ERDiagram tables={schema.tables} relationships={schema.relationships} />}
              {activeTab === "sql" && <SQLView sql={schema.sql || ""} />}
              {activeTab === "data" && <SampleDataView sampleData={schema.sample_data} tables={schema.tables} />}
              {activeTab === "design" && <DesignView text={schema.design_decisions} changeLog={changeLog} />}
            </div>

            {/* Legend */}
            {activeTab === "er" && (
              <div style={{ display: "flex", gap: "20px", marginTop: "12px", padding: "0 4px" }}>
                {[["⚿", C.pk, "Primary Key"], ["⚷", C.fk, "Foreign Key"], ["···", C.accent, "Relationship"]].map(([icon, color, label]) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ color, fontSize: "12px", fontFamily: "monospace" }}>{icon}</span>
                    <span style={{ color: C.textMuted, fontSize: "11px" }}>{label}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Chat toggle */}
            <div style={{ marginTop: "20px" }}>
              <button
                onClick={() => setChatOpen((p) => !p)}
                style={{ padding: "10px 20px", background: chatOpen ? C.accentDim : "transparent", border: `1px solid ${chatOpen ? C.accent : C.border}`, borderRadius: "8px", color: chatOpen ? C.accent : C.textSecondary, fontSize: "13px", fontWeight: "500", cursor: "pointer", fontFamily: "'Inter', sans-serif", display: "flex", alignItems: "center", gap: "8px", transition: "all 0.2s" }}
              >
                <span>💬</span>
                {chatOpen ? "Hide Chat" : "Refine Schema with AI Chat"}
                {chatHistory.length > 0 && <span style={{ background: C.accent, color: "#fff", borderRadius: "100px", padding: "0 7px", fontSize: "11px", fontWeight: "700" }}>{chatHistory.filter(h => h.role === "user").length}</span>}
              </button>
            </div>

            {/* Chat panel */}
            {chatOpen && (
              <div className="fade-in" style={{ marginTop: "16px", background: C.surface, border: `1px solid ${C.border}`, borderRadius: "12px", overflow: "hidden" }}>
                {/* Messages */}
                <div style={{ maxHeight: "320px", overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  {chatHistory.length === 0 && (
                    <div style={{ textAlign: "center", color: C.textMuted, fontSize: "13px", padding: "20px 0" }}>
                      Ask anything — "Add a notifications table", "Why did you use TEXT instead of VARCHAR?", "Add soft deletes to all tables"
                    </div>
                  )}
                  {chatHistory.map((msg, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                      <div style={{ maxWidth: "75%", padding: "10px 14px", borderRadius: msg.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px", background: msg.role === "user" ? C.accent : C.surfaceAlt, color: C.text, fontSize: "13px", lineHeight: "1.55" }}>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div style={{ display: "flex" }}>
                      <div style={{ padding: "10px 16px", borderRadius: "12px 12px 12px 2px", background: C.surfaceAlt, display: "flex", gap: "4px", alignItems: "center" }}>
                        {[0, 1, 2].map((j) => (
                          <span key={j} style={{ width: "6px", height: "6px", borderRadius: "50%", background: C.textMuted, display: "inline-block", animation: `spin 1s ${j * 0.2}s infinite` }} />
                        ))}
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "14px 16px", display: "flex", gap: "10px" }}>
                  <input
                    value={chatMsg}
                    onChange={(e) => setChatMsg(e.target.value)}
                    onKeyDown={onChatKeyDown}
                    placeholder="Add a returns table… / Why TEXT not VARCHAR?…"
                    style={{ flex: 1, background: C.surfaceAlt, border: `1px solid ${C.border}`, borderRadius: "8px", padding: "10px 14px", color: C.text, fontSize: "13px", fontFamily: "'Inter', sans-serif", outline: "none" }}
                  />
                  <button
                    onClick={sendChat}
                    disabled={chatLoading || !chatMsg.trim()}
                    style={{ padding: "10px 18px", background: chatLoading || !chatMsg.trim() ? C.surfaceAlt : C.accent, border: "none", borderRadius: "8px", color: chatLoading || !chatMsg.trim() ? C.textMuted : "#fff", fontSize: "13px", fontWeight: "600", cursor: chatLoading || !chatMsg.trim() ? "not-allowed" : "pointer", fontFamily: "'Inter', sans-serif", display: "flex", alignItems: "center", gap: "6px" }}
                  >
                    {chatLoading ? <Spinner /> : "Send ↵"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer style={{ borderTop: `1px solid ${C.border}`, padding: "16px 32px", textAlign: "center", color: C.textMuted, fontSize: "12px" }}>
        Built by Mohammed Saleeq · MS Business Analytics, UMass Amherst ·{" "}
        <a href="https://linkedin.com/in/mohammed-saleeq-sunil" style={{ color: C.accent, textDecoration: "none" }}>LinkedIn ↗</a>
      </footer>
    </div>
  );
}
