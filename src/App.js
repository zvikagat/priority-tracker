import { useState, useMemo, useEffect } from "react";

function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch { return fallback; }
}

function saveToStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

const CATEGORIES = ["Work", "Personal", "Home", "Side Project"];
const STATUSES = ["Not Started", "In Progress", "Stalled", "Done"];
const STATUS_COLORS = {
  "Not Started": "#6b7280",
  "In Progress": "#f59e0b",
  "Stalled": "#ef4444",
  "Done": "#10b981",
};

const SAMPLE_PROJECTS = [
  { id: 1, name: "Q2 Client Report", category: "Work", urgency: 5, importance: 5, status: "In Progress", nextAction: "Draft executive summary", timeEst: 3 },
  { id: 2, name: "Fix leaky faucet", category: "Home", urgency: 3, importance: 2, status: "Not Started", nextAction: "Buy replacement washer", timeEst: 1 },
  { id: 3, name: "Learn Spanish", category: "Personal", urgency: 1, importance: 4, status: "Stalled", nextAction: "Book 30 min on Sunday", timeEst: 5 },
  { id: 4, name: "Side app MVP", category: "Side Project", urgency: 2, importance: 4, status: "In Progress", nextAction: "Finish login screen", timeEst: 8 },
];

const CAT_COLORS = {
  "Work": "#3b82f6",
  "Personal": "#a78bfa",
  "Home": "#fb923c",
  "Side Project": "#34d399",
};

function ScoreDot({ value, max = 5, color }) {
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {Array.from({ length: max }).map((_, i) => (
        <div key={i} style={{
          width: 7, height: 7, borderRadius: "50%",
          background: i < value ? color : "rgba(255,255,255,0.1)"
        }} />
      ))}
    </div>
  );
}

function priorityScore(p) {
  return p.urgency * 0.4 + p.importance * 0.6;
}

export default function App() {
  const [projects, setProjects] = useState(() => loadFromStorage("cc_projects", SAMPLE_PROJECTS));
  const [view, setView] = useState("dashboard");
  const [filterCat, setFilterCat] = useState("All");
  const [form, setForm] = useState({ name: "", category: "Work", urgency: 3, importance: 3, status: "Not Started", nextAction: "", timeEst: 1 });
  const [editId, setEditId] = useState(null);
  const [weekBlocks, setWeekBlocks] = useState(() => loadFromStorage("cc_weekblocks", {
    Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: []
  }));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    saveToStorage("cc_projects", projects);
    setSaved(true);
    const t = setTimeout(() => setSaved(false), 1500);
    return () => clearTimeout(t);
  }, [projects]);

  useEffect(() => {
    saveToStorage("cc_weekblocks", weekBlocks);
  }, [weekBlocks]);

  const sorted = useMemo(() => {
    const active = projects.filter(p => p.status !== "Done");
    const filtered = filterCat === "All" ? active : active.filter(p => p.category === filterCat);
    return [...filtered].sort((a, b) => priorityScore(b) - priorityScore(a));
  }, [projects, filterCat]);

  const done = projects.filter(p => p.status === "Done");

  function saveProject() {
    if (!form.name.trim()) return;
    if (editId !== null) {
      setProjects(prev => prev.map(p => p.id === editId ? { ...form, id: editId } : p));
      setEditId(null);
    } else {
      setProjects(prev => [...prev, { ...form, id: Date.now() }]);
    }
    setForm({ name: "", category: "Work", urgency: 3, importance: 3, status: "Not Started", nextAction: "", timeEst: 1 });
    setView("dashboard");
  }

  function deleteProject(id) {
    setProjects(prev => prev.filter(p => p.id !== id));
  }

  function markDone(id) {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, status: "Done" } : p));
  }

  function startEdit(p) {
    setForm({ ...p });
    setEditId(p.id);
    setView("add");
  }

  function assignToDay(day, projectId) {
    setWeekBlocks(prev => {
      const current = prev[day];
      if (current.includes(projectId)) return { ...prev, [day]: current.filter(i => i !== projectId) };
      return { ...prev, [day]: [...current, projectId] };
    });
  }

  const top3 = sorted.slice(0, 3);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0f0f13",
      color: "#e8e6e1",
      fontFamily: "'Georgia', serif",
      padding: "0 0 60px",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        padding: "24px 28px 0",
      }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 4 }}>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-0.5px", color: "#f5f0e8" }}>
            Command Center
          </h1>
          <span style={{ fontSize: 12, color: "#6b7280", letterSpacing: 2, textTransform: "uppercase" }}>
            {projects.filter(p => p.status !== "Done").length} active · {done.length} done
          </span>
          {saved && (
            <span style={{ fontSize: 11, color: "#10b981", marginLeft: "auto", transition: "opacity 0.3s" }}>
              ✓ saved
            </span>
          )}
          <button onClick={() => {
            if (window.confirm("Clear all data and reset to sample projects?")) {
              localStorage.removeItem("cc_projects");
              localStorage.removeItem("cc_weekblocks");
              setProjects(SAMPLE_PROJECTS);
              setWeekBlocks({ Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] });
            }
          }} style={{
            marginLeft: saved ? 0 : "auto", background: "none", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 6, padding: "3px 10px", fontSize: 11, color: "#4b5563",
            cursor: "pointer", fontFamily: "'Georgia', serif",
          }}>reset</button>
        </div>
        <p style={{ margin: "0 0 20px", fontSize: 13, color: "#6b7280", fontStyle: "italic" }}>
          "Focused on fewer things, done better."
        </p>

        {/* Nav */}
        <div style={{ display: "flex", gap: 0 }}>
          {[["dashboard", "Priorities"], ["weekly", "Week Plan"], ["add", editId !== null ? "Edit" : "+ Add"]].map(([v, label]) => (
            <button key={v} onClick={() => { setView(v); if (v !== "add") setEditId(null); }} style={{
              background: "none", border: "none", cursor: "pointer",
              padding: "8px 20px", fontSize: 13,
              color: view === v ? "#f5c842" : "#9ca3af",
              borderBottom: view === v ? "2px solid #f5c842" : "2px solid transparent",
              fontFamily: "'Georgia', serif",
              transition: "color 0.2s",
            }}>{label}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: "28px 28px 0" }}>

        {/* DASHBOARD */}
        {view === "dashboard" && (
          <div>
            {/* Top 3 Focus */}
            <div style={{
              background: "linear-gradient(135deg, rgba(245,200,66,0.08), rgba(245,200,66,0.03))",
              border: "1px solid rgba(245,200,66,0.2)",
              borderRadius: 12, padding: "18px 20px", marginBottom: 28
            }}>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#f5c842", marginBottom: 14 }}>
                ★ Your Top 3 Focus Areas
              </div>
              {top3.length === 0 && <p style={{ color: "#6b7280", fontSize: 13 }}>No active projects. Add some!</p>}
              {top3.map((p, i) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: i < 2 ? 12 : 0 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%",
                    background: i === 0 ? "#f5c842" : i === 1 ? "rgba(245,200,66,0.4)" : "rgba(245,200,66,0.2)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 12, fontWeight: 700, color: i === 0 ? "#0f0f13" : "#f5c842",
                    flexShrink: 0
                  }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#f5f0e8" }}>{p.name}</div>
                    {p.nextAction && (
                      <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 2 }}>
                        → {p.nextAction}
                      </div>
                    )}
                  </div>
                  <div style={{
                    fontSize: 11, padding: "3px 8px", borderRadius: 20,
                    background: `${CAT_COLORS[p.category]}22`,
                    color: CAT_COLORS[p.category],
                    border: `1px solid ${CAT_COLORS[p.category]}44`
                  }}>{p.category}</div>
                </div>
              ))}
            </div>

            {/* Filter */}
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {["All", ...CATEGORIES].map(c => (
                <button key={c} onClick={() => setFilterCat(c)} style={{
                  background: filterCat === c ? CAT_COLORS[c] || "#f5c842" : "rgba(255,255,255,0.05)",
                  border: "none", borderRadius: 20, padding: "5px 14px",
                  fontSize: 12, color: filterCat === c ? "#0f0f13" : "#9ca3af",
                  cursor: "pointer", fontFamily: "'Georgia', serif",
                  fontWeight: filterCat === c ? 700 : 400,
                }}>{c}</button>
              ))}
            </div>

            {/* Project List */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {sorted.map((p, i) => (
                <div key={p.id} style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderLeft: `3px solid ${CAT_COLORS[p.category]}`,
                  borderRadius: 10, padding: "14px 16px",
                  display: "flex", alignItems: "center", gap: 14,
                }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 6,
                    background: "rgba(255,255,255,0.05)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, color: "#6b7280", flexShrink: 0
                  }}>#{i + 1}</div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#f5f0e8" }}>{p.name}</span>
                      <span style={{
                        fontSize: 10, padding: "2px 7px", borderRadius: 20,
                        background: `${STATUS_COLORS[p.status]}22`,
                        color: STATUS_COLORS[p.status],
                        border: `1px solid ${STATUS_COLORS[p.status]}44`
                      }}>{p.status}</span>
                    </div>
                    <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 10, color: "#6b7280" }}>Urgency</span>
                        <ScoreDot value={p.urgency} color="#ef4444" />
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 10, color: "#6b7280" }}>Impact</span>
                        <ScoreDot value={p.importance} color="#3b82f6" />
                      </div>
                      <span style={{ fontSize: 10, color: "#6b7280" }}>~{p.timeEst}h</span>
                    </div>
                    {p.nextAction && (
                      <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 5 }}>
                        Next: {p.nextAction}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => startEdit(p)} style={{
                      background: "rgba(255,255,255,0.06)", border: "none",
                      borderRadius: 6, padding: "5px 10px", fontSize: 11,
                      color: "#9ca3af", cursor: "pointer",
                    }}>Edit</button>
                    <button onClick={() => markDone(p.id)} style={{
                      background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)",
                      borderRadius: 6, padding: "5px 10px", fontSize: 11,
                      color: "#10b981", cursor: "pointer",
                    }}>✓ Done</button>
                    <button onClick={() => deleteProject(p.id)} style={{
                      background: "rgba(239,68,68,0.08)", border: "none",
                      borderRadius: 6, padding: "5px 10px", fontSize: 11,
                      color: "#ef4444", cursor: "pointer",
                    }}>✕</button>
                  </div>
                </div>
              ))}
              {sorted.length === 0 && (
                <div style={{ textAlign: "center", color: "#6b7280", padding: "40px 0", fontSize: 13 }}>
                  No active projects in this category.
                </div>
              )}
            </div>

            {/* Done section */}
            {done.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#10b981", marginBottom: 12 }}>
                  ✓ Completed ({done.length})
                </div>
                {done.map(p => (
                  <div key={p.id} style={{
                    padding: "10px 14px", marginBottom: 6,
                    background: "rgba(16,185,129,0.04)",
                    border: "1px solid rgba(16,185,129,0.1)",
                    borderRadius: 8, display: "flex", alignItems: "center",
                    justifyContent: "space-between",
                  }}>
                    <span style={{ fontSize: 13, color: "#6b7280", textDecoration: "line-through" }}>{p.name}</span>
                    <button onClick={() => deleteProject(p.id)} style={{
                      background: "none", border: "none", color: "#4b5563", cursor: "pointer", fontSize: 12
                    }}>remove</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WEEKLY PLAN */}
        {view === "weekly" && (
          <div>
            <p style={{ color: "#9ca3af", fontSize: 13, marginTop: 0, marginBottom: 20 }}>
              Click a day to assign your top projects to it. Time-block your week intentionally.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
              {Object.keys(weekBlocks).map(day => (
                <div key={day} style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 10, padding: "12px 10px", minHeight: 160,
                }}>
                  <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#f5c842", marginBottom: 10, textAlign: "center" }}>
                    {day}
                  </div>
                  {weekBlocks[day].map(pid => {
                    const p = projects.find(x => x.id === pid);
                    return p ? (
                      <div key={pid} onClick={() => assignToDay(day, pid)} style={{
                        fontSize: 10, padding: "4px 7px", marginBottom: 5,
                        background: `${CAT_COLORS[p.category]}22`,
                        borderLeft: `2px solid ${CAT_COLORS[p.category]}`,
                        borderRadius: 4, color: "#e8e6e1", cursor: "pointer",
                      }}>{p.name}</div>
                    ) : null;
                  })}
                  <div style={{ marginTop: 6 }}>
                    {projects.filter(p => p.status !== "Done" && !weekBlocks[day].includes(p.id)).map(p => (
                      <div key={p.id} onClick={() => assignToDay(day, p.id)} style={{
                        fontSize: 10, padding: "3px 6px", marginBottom: 3,
                        background: "rgba(255,255,255,0.04)",
                        borderRadius: 4, color: "#6b7280", cursor: "pointer",
                        border: "1px dashed rgba(255,255,255,0.08)",
                      }}>+ {p.name}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, fontSize: 12, color: "#6b7280", fontStyle: "italic" }}>
              Tip: Aim to assign no more than 2–3 projects per day. Click any assigned project to remove it from that day.
            </div>
          </div>
        )}

        {/* ADD / EDIT */}
        {view === "add" && (
          <div style={{ maxWidth: 500 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: "#f5f0e8", marginTop: 0, marginBottom: 20 }}>
              {editId !== null ? "Edit Project" : "Add New Project"}
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={labelStyle}>Project Name</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Fix landing page" style={inputStyle} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={labelStyle}>Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} style={inputStyle}>
                    {STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <div>
                  <label style={labelStyle}>Urgency (1–5)</label>
                  <input type="number" min={1} max={5} value={form.urgency}
                    onChange={e => setForm(f => ({ ...f, urgency: Number(e.target.value) }))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Importance (1–5)</label>
                  <input type="number" min={1} max={5} value={form.importance}
                    onChange={e => setForm(f => ({ ...f, importance: Number(e.target.value) }))} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Est. Hours</label>
                  <input type="number" min={0.5} step={0.5} value={form.timeEst}
                    onChange={e => setForm(f => ({ ...f, timeEst: Number(e.target.value) }))} style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Next Physical Action</label>
                <input value={form.nextAction} onChange={e => setForm(f => ({ ...f, nextAction: e.target.value }))}
                  placeholder="e.g. Open doc and write intro paragraph" style={inputStyle} />
                <p style={{ margin: "6px 0 0", fontSize: 11, color: "#6b7280", fontStyle: "italic" }}>
                  The one concrete step that moves this forward. Be specific.
                </p>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={saveProject} style={{
                  background: "#f5c842", border: "none", borderRadius: 8,
                  padding: "10px 24px", fontSize: 13, fontWeight: 700,
                  color: "#0f0f13", cursor: "pointer", fontFamily: "'Georgia', serif",
                }}>
                  {editId !== null ? "Save Changes" : "Add Project"}
                </button>
                <button onClick={() => { setView("dashboard"); setEditId(null); }} style={{
                  background: "rgba(255,255,255,0.06)", border: "none",
                  borderRadius: 8, padding: "10px 20px", fontSize: 13,
                  color: "#9ca3af", cursor: "pointer", fontFamily: "'Georgia', serif",
                }}>Cancel</button>
              </div>
            </div>

            <div style={{
              marginTop: 28, padding: "14px 16px",
              background: "rgba(245,200,66,0.06)",
              border: "1px solid rgba(245,200,66,0.15)",
              borderRadius: 10,
            }}>
              <div style={{ fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "#f5c842", marginBottom: 8 }}>
                Scoring Guide
              </div>
              <div style={{ fontSize: 12, color: "#9ca3af", lineHeight: 1.7 }}>
                <strong style={{ color: "#e8e6e1" }}>Urgency:</strong> How time-sensitive is this? (1 = anytime, 5 = this week)<br />
                <strong style={{ color: "#e8e6e1" }}>Importance:</strong> How much does this move the needle? (1 = minor, 5 = life-changing)<br />
                Priority score = Urgency × 40% + Importance × 60%
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const labelStyle = {
  display: "block", fontSize: 11, letterSpacing: 1,
  textTransform: "uppercase", color: "#6b7280", marginBottom: 6,
};

const inputStyle = {
  width: "100%", background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8,
  padding: "9px 12px", fontSize: 13, color: "#e8e6e1",
  fontFamily: "'Georgia', serif", outline: "none",
  boxSizing: "border-box",
};
