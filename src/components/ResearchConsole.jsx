export default function ResearchConsole({ query, setQuery, onRun, onDemo, loading }) {
  const update = (field, value) => setQuery((q) => ({ ...q, [field]: value }));

  return (
    <div className="console-panel">
      {/* ── ROW 1: main inputs ── */}
      <div className="console-row">
        {/* Disease field */}
        <div className="console-field primary-field">
          <label className="field-label">Disease / Pathogen</label>
          <div className="input-wrap">
            <span className="input-icon">⊙</span>
            <input
              type="text"
              className="console-input"
              placeholder="e.g. COVID-19, Tuberculosis, KRAS-driven NSCLC"
              value={query.disease}
              onChange={(e) => update("disease", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onRun()}
            />
          </div>
        </div>

        {/* Target override */}
        <div className="console-field">
          <label className="field-label">
            Target Override <span className="optional">(Optional)</span>
          </label>
          <input
            type="text"
            className="console-input"
            placeholder="e.g. ACE2, TMPRSS2, KRAS"
            value={query.targetOverride}
            onChange={(e) => update("targetOverride", e.target.value)}
          />
        </div>

        {/* Compound class */}
        <div className="console-field">
          <label className="field-label">Compound Class</label>
          <select
            className="console-select"
            value={query.compoundClass}
            onChange={(e) => update("compoundClass", e.target.value)}
          >
            <option>All Classes</option>
            <option>Kinase Inhibitors</option>
            <option>Biguanides</option>
            <option>NSAIDs</option>
            <option>SSRIs</option>
            <option>Statins</option>
            <option>Antiparasitics</option>
            <option>Antivirals</option>
          </select>
        </div>

        {/* Binding affinity */}
        <div className="console-field affinity-field">
          <label className="field-label">
            Binding Affinity (IC50){" "}
            <span className="slider-val">{"< " + query.bindingAffinity + " µM"}</span>
          </label>
          <div className="slider-wrap">
            <span className="slider-tick">1 nM</span>
            <input
              type="range"
              min={0.001}
              max={100}
              step={0.1}
              value={query.bindingAffinity}
              className="affinity-slider"
              onChange={(e) => update("bindingAffinity", parseFloat(e.target.value))}
            />
            <span className="slider-tick">100 µM</span>
          </div>
        </div>

        {/* Max phase */}
        <div className="console-field">
          <label className="field-label">Max Phase</label>
          <select
            className="console-select"
            value={query.maxPhase}
            onChange={(e) => update("maxPhase", e.target.value)}
          >
            <option>Phase 4 (Approved)</option>
            <option>Include Phase 2/3</option>
            <option>Include Phase 1</option>
            <option>All Phases</option>
          </select>
        </div>
      </div>

      {/* ── ROW 2: emerging mode + run button ── */}
      <div className="console-row console-row-2">
        <button
          className={`emerging-toggle ${query.emergingMode ? "active" : ""}`}
          onClick={() => update("emergingMode", !query.emergingMode)}
        >
          <span className="emerging-icon">⟁</span>
          <div>
            <span className="emerging-title">Emerging Disease Mode</span>{" "}
            <span className={`emerging-state ${query.emergingMode ? "on" : "off"}`}>
              {query.emergingMode ? "On" : "Off"}
            </span>
            <p className="emerging-desc">
              Use for novel or newly emerging diseases with limited data
            </p>
          </div>
        </button>

        <div className="console-actions">
          <button className="demo-btn" onClick={onDemo} disabled={loading}>
            Load Demo
          </button>
          <button className="run-btn" onClick={onRun} disabled={loading}>
            {loading ? "Analyzing..." : "Run Analysis →"}
          </button>
        </div>
      </div>
    </div>
  );
}
