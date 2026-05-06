import { useState } from "react";
import ResearchConsole from "./components/ResearchConsole";
import CandidateList from "./components/CandidateList";
import DrugCard from "./components/DrugCard";
import { demoResults } from "./demoData";
import "./App.css";

export default function App() {
  const [query, setQuery] = useState({
    disease: "",
    targetOverride: "",
    compoundClass: "All Classes",
    bindingAffinity: 10,
    maxPhase: "Phase 4 (Approved)",
    emergingMode: false,
    aiMode: true,
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedDrug, setSelectedDrug] = useState(null);

  const loadDemo = () => {
    setLoading(true);
    setError(null);
    setTimeout(() => {
      setResults(demoResults);
      setSelectedDrug(demoResults.candidates[0]);
      setLoading(false);
    }, 800);
  };

  const runAnalysis = async () => {
    if (!query.disease.trim()) {
      setError("Please enter a disease or pathogen name.");
      return;
    }
    setLoading(true);
    setError(null);
    setResults(null);
    setSelectedDrug(null);
    try {
      const BACKEND_URL = "http://localhost:8000/api/analyze";
      const response = await fetch(BACKEND_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(query),
      });
      if (!response.ok) throw new Error(`Server error: ${response.status}`);
      const data = await response.json();
      setResults(data);
      if (data.candidates?.length > 0) setSelectedDrug(data.candidates[0]);
    } catch (err) {
      console.warn("Backend not available, loading demo data:", err.message);
      setResults(demoResults);
      setSelectedDrug(demoResults.candidates[0]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-root">
      <nav className="topnav">
        <div className="topnav-brand">
          <div className="brand-icon">⬡</div>
          <div>
            <div className="brand-name">Chem<span>Brain</span></div>
            <div className="brand-sub">AI-Powered Drug Repurposing</div>
          </div>
        </div>
        <div className="topnav-links">
          <a href="#" className="nav-link active">Dashboard</a>
          <a href="#" className="nav-link">Research Console</a>
          <a href="#" className="nav-link">Candidates</a>
          <a href="#" className="nav-link">Simulation</a>
          <a href="#" className="nav-link">Research Notes</a>
          <a href="#" className="nav-link">Saved Analyses</a>
          <a href="#" className="nav-link">Alerts</a>
          <a href="#" className="nav-link">Settings</a>
        </div>
        <div className="topnav-right">
          <div className="ai-toggle-wrap">
            <span className="ai-toggle-label">AI Mode</span>
            <button
              className={`ai-toggle ${query.aiMode ? "on" : "off"}`}
              onClick={() => setQuery((q) => ({ ...q, aiMode: !q.aiMode }))}
            >
              <span className="ai-toggle-thumb" />
            </button>
          </div>
          <div className="user-avatar">
            <div className="avatar-info">
              <span className="avatar-name">Dr. Ananya</span>
              <span className="avatar-role">Researcher</span>
            </div>
            <div className="avatar-circle">A</div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <div className="page-header">
          <h1>Research Console</h1>
          <p>AI-driven discovery of new therapeutic uses for existing drugs</p>
        </div>

        <ResearchConsole
          query={query}
          setQuery={setQuery}
          onRun={runAnalysis}
          onDemo={loadDemo}
          loading={loading}
        />

        {error && (
          <div className="error-banner"><span>⚠</span> {error}</div>
        )}

        {loading && (
          <div className="loading-panel">
            <div className="loading-spinner" />
            <div>
              <p className="loading-title">
                {query.aiMode ? "Running AI Analysis..." : "Running Pipeline..."}
              </p>
              <p className="loading-sub">
                {query.aiMode
                  ? "Fetching targets · Computing binding · Synthesizing research"
                  : "Fetching targets · Scoring candidates"}
              </p>
            </div>
          </div>
        )}

        {!loading && !results && !error && (
          <div className="empty-state">
            <div className="empty-icon">⬡</div>
            <h2>Enter a disease to begin</h2>
            <p>
              Type a disease or pathogen name above and click Run Analysis.
              <br />
              Or try the{" "}
              <button className="demo-link" onClick={loadDemo}>
                demo mode
              </button>{" "}
              to explore with COVID-19 example data.
            </p>
          </div>
        )}

        {!loading && results && (
          <div className="results-panel">
            <CandidateList
              candidates={results.candidates}
              selectedId={selectedDrug?.id}
              onSelect={setSelectedDrug}
            />
            {selectedDrug && (
              <DrugCard
                drug={selectedDrug}
                aiMode={query.aiMode}
                onClose={() => setSelectedDrug(null)}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}