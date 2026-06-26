"use client";

import { useState, useEffect } from "react";
import Gauge from "@/components/Gauge";

const ACCENTS = {
  performance: "violet",
  seo: "cyan",
  accessibility: "amber",
};

function scoreClass(val) {
  if (val === null || val === undefined) return "";
  if (val >= 80) return "good";
  if (val >= 50) return "mid";
  return "bad";
}

function bgClass(val) {
  if (val === null || val === undefined) return "";
  if (val >= 80) return "bg-good";
  if (val >= 50) return "bg-mid";
  return "bg-bad";
}

const SEVERITY_ORDER = ["high", "medium", "low"];
const SEVERITY_LABEL = { high: "Critical", medium: "Needs attention", low: "Minor" };

function groupIssues(issues = []) {
  const groups = { high: [], medium: [], low: [] };
  issues.forEach((i) => {
    const sev = groups[i.severity] ? i.severity : "low";
    groups[sev].push(i);
  });
  return groups;
}

export default function Home() {
  const [tab, setTab] = useState("scan");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  async function fetchHistory() {
    try {
      const res = await fetch("/api/audit");
      const data = await res.json();
      if (data.audits) setHistory(data.audits);
    } catch {
      // silent fail on history load, not critical
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setReport(null);
    setLoading(true);

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Audit failed");
      } else {
        setReport(data.report);
        fetchHistory();
      }
    } catch (err) {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  const avgScore = history.length
    ? Math.round(history.reduce((sum, h) => sum + (h.overallHealthScore || 0), 0) / history.length)
    : null;
  const totalIssues = history.reduce((sum, h) => sum + (h.issues?.length || 0), 0);
  const issueGroups = report ? groupIssues(report.issues) : null;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 12h4l2 7 4-14 2 7h6" stroke="#0a0c10" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="brand-name">Pulsecheck</div>
        </div>
        <div className="brand-sub">site diagnostics</div>

        <nav className="nav">
          <button className={`nav-item ${tab === "scan" ? "active" : ""}`} onClick={() => setTab("scan")}>
            <span className="nav-dot" />
            New scan
          </button>
          <button className={`nav-item ${tab === "history" ? "active" : ""}`} onClick={() => setTab("history")}>
            <span className="nav-dot" />
            History
          </button>
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-stat">
            <span>Total scans</span>
            <b>{history.length}</b>
          </div>
          <div className="sidebar-stat">
            <span>Avg health</span>
            <b>{avgScore ?? "--"}</b>
          </div>
        </div>
      </aside>

      <main className="main">
        {tab === "scan" && (
          <>
            <div className="eyebrow">scan_engine_v1</div>
            <h1>Run a website audit</h1>
            <p className="sub">
              Enter a URL to check performance, SEO, accessibility, and SSL health in one pass.
            </p>

            <form className="scan-form" onSubmit={handleSubmit}>
              <input
                type="text"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={loading}
                required
              />
              <button type="submit" disabled={loading}>
                {loading ? "Scanning..." : "Run audit"}
              </button>
            </form>
            <p className="hint">Scan takes 20–60 seconds depending on site size and link count.</p>

            {error && <div className="error-banner">ERROR: {error}</div>}

            {report && (
              <div className="report-card">
                <div className="report-head">
                  <div className="report-url">{report.url}</div>
                  <div className="health-score">
                    <div className={`num ${scoreClass(report.overallHealthScore)}`}>
                      {report.overallHealthScore ?? "--"}
                    </div>
                    <div className="label">Health score</div>
                  </div>
                </div>

                <div className="gauge-grid">
                  <div className="gauge-box">
                    <Gauge value={report.scores?.performance} accent="violet" />
                    <div className="gauge-key">Performance</div>
                  </div>
                  <div className="gauge-box">
                    <Gauge value={report.scores?.seo} accent="cyan" />
                    <div className="gauge-key">SEO</div>
                  </div>
                  <div className="gauge-box">
                    <Gauge value={report.scores?.accessibility} accent="amber" />
                    <div className="gauge-key">Accessibility</div>
                  </div>
                  <div className="gauge-box">
                    <div className="gauge-ring" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span className={`gauge-pill ${report.ssl?.valid ? "bg-good good" : "bg-bad bad"}`}>
                        {report.ssl?.valid ? "Valid" : "Issue"}
                      </span>
                    </div>
                    <div className="gauge-key">SSL</div>
                  </div>
                </div>

                <div className="issues-title">Issues found ({report.issues?.length || 0})</div>
                {report.issues?.length ? (
                  SEVERITY_ORDER.map((sev) =>
                    issueGroups[sev].length ? (
                      <div className="issue-group" key={sev}>
                        {issueGroups[sev].map((issue, i) => (
                          <div className={`issue-row ${sev}`} key={i}>
                            <span className={`severity-tag ${sev}`}>{SEVERITY_LABEL[sev]}</span>
                            <div className="issue-body">
                              <span>{issue.message}</span>
                              {issue.details && issue.details.length > 0 && (
                                <details className="issue-details">
                                  <summary>View {issue.details.length} item(s)</summary>
                                  <ul>
                                    {issue.details.map((d, j) => (
                                      <li key={j}>{d}</li>
                                    ))}
                                  </ul>
                                </details>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null
                  )
                ) : (
                  <div className="no-issues">No major issues detected.</div>
                )}
              </div>
            )}
          </>
        )}

        {tab === "history" && (
          <>
            <div className="eyebrow">scan_log</div>
            <h1>Scan history</h1>
            <p className="sub">All audits run so far, most recent first.</p>

            <div className="stat-row">
              <div className="stat-card">
                <div className="num">{history.length}</div>
                <div className="key">Total scans</div>
              </div>
              <div className="stat-card">
                <div className={`num ${scoreClass(avgScore)}`}>{avgScore ?? "--"}</div>
                <div className="key">Average health score</div>
              </div>
              <div className="stat-card">
                <div className="num">{totalIssues}</div>
                <div className="key">Issues found (all time)</div>
              </div>
            </div>

            {history.length > 0 ? (
              <div className="history-table">
                {history.map((h) => (
                  <div className="history-row" key={h._id}>
                    <span className="history-url">{h.url}</span>
                    <span className="history-meta">
                      <span>{h.issues?.length || 0} issues</span>
                      <span className={`score-chip ${bgClass(h.overallHealthScore)} ${scoreClass(h.overallHealthScore)}`}>
                        {h.overallHealthScore ?? "--"}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="history-table">
                <div className="empty-state">No scans yet — run your first audit from the "New scan" tab.</div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
