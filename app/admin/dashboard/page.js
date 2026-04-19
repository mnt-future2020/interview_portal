"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import Header from "../../components/Header";

function scoreClass(pct) {
  if (pct >= 70) return "high";
  if (pct >= 40) return "mid";
  return "low";
}

const SORTS = {
  recent: { label: "Newest first", fn: (a, b) => (a.submittedAt < b.submittedAt ? 1 : -1) },
  oldest: { label: "Oldest first", fn: (a, b) => (a.submittedAt > b.submittedAt ? 1 : -1) },
  scoreDesc: { label: "Score: high → low", fn: (a, b) => b.percentage - a.percentage },
  scoreAsc: { label: "Score: low → high", fn: (a, b) => a.percentage - b.percentage },
  nameAsc: { label: "Name A → Z", fn: (a, b) => (a.candidate?.name || "").localeCompare(b.candidate?.name || "") },
  nameDesc: { label: "Name Z → A", fn: (a, b) => (b.candidate?.name || "").localeCompare(a.candidate?.name || "") },
};

function localDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const FILTERS_KEY = "mnt_admin_filters_v1";
const DEFAULT_FILTERS = { search: "", fromDate: "", toDate: "", band: "all", sortKey: "recent" };

function loadFilters() {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = localStorage.getItem(FILTERS_KEY);
    if (!raw) return DEFAULT_FILTERS;
    return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState([]);
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const [openId, setOpenId] = useState(null);

  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [band, setBand] = useState("all");
  const [sortKey, setSortKey] = useState("recent");
  const [busyId, setBusyId] = useState(null);
  const [filtersReady, setFiltersReady] = useState(false);

  useEffect(() => {
    const f = loadFilters();
    setSearch(f.search);
    setFromDate(f.fromDate);
    setToDate(f.toDate);
    setBand(f.band);
    setSortKey(f.sortKey);
    setFiltersReady(true);
  }, []);

  useEffect(() => {
    if (!filtersReady) return;
    try {
      localStorage.setItem(FILTERS_KEY, JSON.stringify({ search, fromDate, toDate, band, sortKey }));
    } catch {}
  }, [filtersReady, search, fromDate, toDate, band, sortKey]);

  const refresh = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await fetch("/api/results", {
        cache: "no-store",
        headers: { "X-Requested-With": "fetch" },
      });
      if (res.status === 401) { router.replace("/admin/login"); return; }
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (!res.ok) throw new Error(data.error || `Failed to load results (${res.status})`);
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(id);
  }, [notice]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const from = fromDate ? new Date(fromDate + "T00:00:00").getTime() : null;
    const to = toDate ? new Date(toDate + "T23:59:59.999").getTime() : null;

    const list = results.filter((r) => {
      if (s) {
        const hay = [r.candidate?.name, r.candidate?.email, r.candidate?.phone, r.id]
          .filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (from || to) {
        const t = new Date(r.submittedAt).getTime();
        if (from && t < from) return false;
        if (to && t > to) return false;
      }
      if (band === "high" && r.percentage < 70) return false;
      if (band === "mid" && (r.percentage < 40 || r.percentage >= 70)) return false;
      if (band === "low" && r.percentage >= 40) return false;
      return true;
    });

    const sort = SORTS[sortKey] || SORTS.recent;
    return list.slice().sort(sort.fn);
  }, [results, search, fromDate, toDate, band, sortKey]);

  const stats = useMemo(() => {
    const n = filtered.length;
    if (!n) return { total: 0, avg: 0, high: 0, todayCount: 0, autoCount: 0 };
    const avg = Math.round(filtered.reduce((s, r) => s + r.percentage, 0) / n);
    const high = filtered.filter((r) => r.percentage >= 70).length;
    const todayStr = localDateStr();
    const todayCount = filtered.filter((r) => localDateStr(new Date(r.submittedAt)) === todayStr).length;
    const autoCount = filtered.filter((r) => r.autoSubmitted).length;
    return { total: n, avg, high, todayCount, autoCount };
  }, [filtered]);

  const hasFilters = search || fromDate || toDate || band !== "all" || sortKey !== "recent";

  const clearFilters = () => {
    setSearch(""); setFromDate(""); setToDate(""); setBand("all"); setSortKey("recent");
    try { localStorage.removeItem(FILTERS_KEY); } catch {}
  };

  const quickRange = (kind) => {
    const d = new Date();
    const iso = localDateStr;
    if (kind === "today") {
      const t = iso(d); setFromDate(t); setToDate(t);
    } else if (kind === "7d") {
      const from = new Date(d); from.setDate(from.getDate() - 6);
      setFromDate(iso(from)); setToDate(iso(d));
    } else if (kind === "30d") {
      const from = new Date(d); from.setDate(from.getDate() - 29);
      setFromDate(iso(from)); setToDate(iso(d));
    } else if (kind === "month") {
      const from = new Date(d.getFullYear(), d.getMonth(), 1);
      setFromDate(iso(from)); setToDate(iso(d));
    }
  };

  const logout = async () => {
    await fetch("/api/login", { method: "DELETE", headers: { "X-Requested-With": "fetch" } });
    router.replace("/admin/login");
  };

  const exportExcel = () => {
    if (!filtered.length) return;
    const rows = filtered.map((r, i) => ({
      "#": i + 1,
      "Submission ID": r.id,
      "Submitted At": new Date(r.submittedAt).toLocaleString(),
      "Name": r.candidate?.name || "",
      "Email": r.candidate?.email || "",
      "Phone": r.candidate?.phone || "",
      "Score": r.score,
      "Total": r.total,
      "Percentage": r.percentage,
      "Aptitude": `${r.aptitudeScore}/${r.aptitudeTotal}`,
      "AI": `${r.aiScore}/${r.aiTotal}`,
      "Auto-Submitted": r.autoSubmitted ? "Yes" : "No",
      "Email Sent": r.emailSent ? "Yes" : "No",
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [
      { wch: 4 }, { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 28 },
      { wch: 16 }, { wch: 6 }, { wch: 6 }, { wch: 10 }, { wch: 12 },
      { wch: 10 }, { wch: 14 }, { wch: 12 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Results");
    XLSX.writeFile(wb, `mnt-results-${localDateStr()}.xlsx`);
  };

  const safeJson = async (res) => {
    const text = await res.text();
    if (!text) return {};
    try { return JSON.parse(text); } catch { return {}; }
  };

  const onDelete = async (id) => {
    if (!confirm("Delete this submission permanently? This cannot be undone.")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/results/${id}`, {
        method: "DELETE",
        headers: { "X-Requested-With": "fetch" },
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data.error || `Delete failed (${res.status})`);
      setResults((prev) => prev.filter((r) => r.id !== id));
      if (openId === id) setOpenId(null);
      setNotice("Submission deleted.");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusyId(null);
    }
  };

  const onResend = async (id, email) => {
    if (!confirm(`Resend score email to ${email}?`)) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/results/${id}/resend`, {
        method: "POST",
        headers: { "X-Requested-With": "fetch" },
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data.error || `Resend failed (${res.status})`);
      setResults((prev) => prev.map((r) => (r.id === id ? { ...r, emailSent: true, emailError: null } : r)));
      setNotice(`Score email resent to ${email}.`);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Header rightText="Admin Dashboard" />
      <main className="page-container" style={{ maxWidth: 1180 }}>
        <div className="page-header row" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: 1 }}>
            <h1>Interview Results</h1>
            <p>{results.length} total submissions · {filtered.length} shown</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={refresh} disabled={loading}>
              {loading ? "Refreshing…" : "Refresh"}
            </button>
            <button className="btn btn-outline btn-sm" onClick={logout}>Logout</button>
          </div>
        </div>

        {notice && <div className="alert alert-info" style={{ marginBottom: 14 }}>{notice}</div>}
        {err && <div className="alert alert-error" style={{ marginBottom: 14 }}>{err}</div>}

        <div className="stats-grid">
          <div className="stat-card"><div className="label">Shown</div><div className="value">{stats.total}</div></div>
          <div className="stat-card"><div className="label">Today (in filter)</div><div className="value">{stats.todayCount}</div></div>
          <div className="stat-card"><div className="label">Average Score</div><div className="value">{stats.avg}%</div></div>
          <div className="stat-card"><div className="label">High Scorers</div><div className="value">{stats.high}</div></div>
          <div className="stat-card"><div className="label">Auto-Submitted</div><div className="value">{stats.autoCount}</div></div>
        </div>

        <div className="card">
          <div className="filter-grid">
            <div className="filter-field">
              <label>Search</label>
              <input type="text" className="search-input" placeholder="Name, email, phone, ID" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="filter-field">
              <label>From</label>
              <input type="date" className="search-input" value={fromDate} max={toDate || undefined} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="filter-field">
              <label>To</label>
              <input type="date" className="search-input" value={toDate} min={fromDate || undefined} onChange={(e) => setToDate(e.target.value)} />
            </div>
            <div className="filter-field">
              <label>Score Band</label>
              <select className="search-input" value={band} onChange={(e) => setBand(e.target.value)}>
                <option value="all">All</option>
                <option value="high">High (≥70%)</option>
                <option value="mid">Mid (40–69%)</option>
                <option value="low">Low (&lt;40%)</option>
              </select>
            </div>
            <div className="filter-field">
              <label>Sort By</label>
              <select className="search-input" value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="row" style={{ flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            <div className="small muted" style={{ marginRight: 4 }}>Quick:</div>
            <button className="btn btn-ghost btn-sm" onClick={() => quickRange("today")}>Today</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickRange("7d")}>Last 7 days</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickRange("30d")}>Last 30 days</button>
            <button className="btn btn-ghost btn-sm" onClick={() => quickRange("month")}>This month</button>
            <div className="spacer" />
            {hasFilters && (
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button>
            )}
            <button className="btn btn-outline btn-sm" onClick={exportExcel} disabled={!filtered.length}>
              Export Excel ({filtered.length})
            </button>
          </div>
        </div>

        <div className="card">
          {loading ? (
            <div className="empty">Loading results…</div>
          ) : !filtered.length ? (
            <div className="empty">
              {results.length ? "No results match your filters." : "No submissions yet."}
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Candidate</th><th>Contact</th>
                    <th>Score</th><th>Aptitude</th><th>AI</th><th>%</th>
                    <th>Submitted</th><th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <Row
                      key={r.id}
                      r={r}
                      i={i}
                      open={openId === r.id}
                      busy={busyId === r.id}
                      onToggle={() => setOpenId(openId === r.id ? null : r.id)}
                      onDelete={() => onDelete(r.id)}
                      onResend={() => onResend(r.id, r.candidate?.email)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="footer-note">MnT Interview Portal · Confidential</div>
      </main>
    </>
  );
}

function Row({ r, i, open, busy, onToggle, onDelete, onResend }) {
  const cls = scoreClass(r.percentage);
  const submittedAt = new Date(r.submittedAt).toLocaleString();
  return (
    <>
      <tr>
        <td>{i + 1}</td>
        <td>
          <b>{r.candidate?.name}</b>
          <div className="small muted">
            {r.id}
            {r.autoSubmitted && <span className="tag-auto" title="Auto-submitted at timeout"> · auto</span>}
            {r.emailSent === false && <span className="tag-warn" title={r.emailError || ""}> · email failed</span>}
          </div>
        </td>
        <td>
          <div>{r.candidate?.email}</div>
          <div className="small muted">{r.candidate?.phone}</div>
        </td>
        <td>{r.score} / {r.total}</td>
        <td>{r.aptitudeScore}/{r.aptitudeTotal}</td>
        <td>{r.aiScore}/{r.aiTotal}</td>
        <td><span className={`score-pill ${cls}`}>{r.percentage}%</span></td>
        <td className="small">{submittedAt}</td>
        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          <button className="btn btn-ghost btn-sm" onClick={onToggle} disabled={busy} aria-label={open ? "Hide details" : "View details"}>
            {open ? "Hide" : "View"}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onResend} disabled={busy} title="Resend score email" aria-label="Resend score email">
            Resend
          </button>
          <button className="btn btn-ghost btn-sm danger" onClick={onDelete} disabled={busy} title="Delete submission" aria-label="Delete submission">
            Delete
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={9} style={{ background: "#f8fafc" }}>
            <div style={{ padding: "12px 4px" }}>
              <b>Per-question breakdown</b>
              <div className="breakdown-grid">
                {(r.breakdown || []).map((b) => (
                  <div key={b.id} className="breakdown-item">
                    <div className="meta">
                      Q{b.id} · {b.category} ·{" "}
                      <span className={b.correct ? "verdict-ok" : "verdict-bad"}>
                        {b.correct ? "Correct" : "Wrong"}
                      </span>
                    </div>
                    <div style={{ fontSize: 13 }}>{b.question}</div>
                    <div className="small muted" style={{ marginTop: 6 }}>
                      Chose: <b>{b.selected === null ? "—" : String.fromCharCode(65 + b.selected)}</b> ·
                      Correct: <b>{String.fromCharCode(65 + b.correctIndex)}</b>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
