import { useState } from "react";

function RiskBadge({ level, label }) {
  const colors = {
    red: { bg: "#3b1313", text: "#f87171", border: "#7f1d1d" },
    yellow: { bg: "#2d2006", text: "#fbbf24", border: "#78350f" },
    green: { bg: "#052e16", text: "#4ade80", border: "#14532d" },
  };
  const c = colors[level] || colors.yellow;
  return (
    <span className="risk-badge" style={{ background: c.bg, color: c.text, borderColor: c.border }}>
      {level === "yellow" && "⚠ "}
      {level === "red" && "✕ "}
      {level === "green" && "✓ "}
      {label}
    </span>
  );
}

function EvidenceDots({ score }) {
  return (
    <div className="evidence-dots">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="evidence-dot" style={{ background: i <= score ? "#4ade80" : "#374151" }} />
      ))}
    </div>
  );
}

function OverviewTab({ drug, aiMode }) {
  return (
    <div className="tab-content">
      <div className="overview-grid">
        <div className="card-box">
          <h4 className="box-title">Mechanism Rationale</h4>
          <p className="box-text">{drug.mechanismRationale}</p>
          <div className="metric-row">
            <span className="metric-label">Confidence</span>
            <div className="bar-track wide">
              <div className="bar-fill" style={{ width: `${drug.overallScore * 100}%`, background: "#4ade80" }} />
            </div>
            <span className="metric-val">{drug.overallScore.toFixed(2)}</span>
          </div>
          <div className="metric-row">
            <span className="metric-label">Evidence Strength</span>
            <EvidenceDots score={drug.evidenceStrength} />
          </div>
        </div>

        {aiMode && (
          <div className="card-box ai-box">
            <h4 className="box-title">AI Research Synthesis <span className="ai-badge">AI</span></h4>
            <p className="box-text">{drug.aiSynthesis}</p>
          </div>
        )}

        <div className="card-box">
          <h4 className="box-title">Safety Profile</h4>
          <table className="safety-table">
            <tbody>
              <tr>
                <td className="safety-key">Toxicity</td>
                <td><span className="safety-val" style={{ color: drug.safetyFlags.toxicity === "Low" ? "#4ade80" : "#fbbf24" }}>{drug.safetyFlags.toxicity}</span></td>
              </tr>
              <tr>
                <td className="safety-key">Drug Interactions</td>
                <td><span className="safety-val" style={{ color: drug.safetyFlags.drugInteractions === "Low" ? "#4ade80" : "#fbbf24" }}>{drug.safetyFlags.drugInteractions}</span></td>
              </tr>
              <tr>
                <td className="safety-key">Side Effects</td>
                <td><span className="safety-val orange">{drug.safetyFlags.sideEffects}</span></td>
              </tr>
              <tr>
                <td className="safety-key">Overall Risk</td>
                <td><span className="safety-val" style={{ color: drug.safetyFlags.overallRisk === "Low" ? "#4ade80" : "#fbbf24" }}>{drug.safetyFlags.overallRisk}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SimulationTab({ drug }) {
  const sim = drug.simulation;

  if (sim?.visualization_html) {
    return (
      <div className="tab-content">
        <h4 className="section-title">Molecular Simulation</h4>
        <iframe
          srcDoc={sim.visualization_html}
          style={{ width: "100%", height: "600px", border: "none", borderRadius: "10px", background: "#0a0e14" }}
          title="3D Molecular Viewer"
        />
        {sim.bond_summary && (
          <div className="interaction-strip">
            <h5 className="thermo-heading">Bond Summary</h5>
            <p style={{ color: "var(--text-2)", fontSize: "13px" }}>{sim.bond_summary}</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="tab-content">
      <h4 className="section-title">Molecular Simulation</h4>
      <div className="thermo-section">
        <h5 className="thermo-heading">① Thermodynamic Summary</h5>
        <div className="thermo-grid">
          <div className="thermo-card">
            <div className="thermo-formula">ΔG = RT ln(K_D)</div>
            <div className="thermo-value">ΔG = {sim.deltaG.toFixed(2)}<span className="thermo-unit"> kcal/mol</span></div>
            <div className="thermo-desc">Favorable Binding</div>
          </div>
          <div className="thermo-card">
            <div className="thermo-formula">[{drug.drug}] + [{drug.target}] ⇌ [Complex]</div>
            <div className="thermo-desc">Equilibrium</div>
          </div>
          <div className="thermo-card">
            <div className="thermo-formula">K_d = k_off / k_on</div>
            <div className="thermo-value">{sim.kd}<span className="thermo-unit"> µM</span></div>
            <div className="thermo-desc">Dissociation Constant</div>
          </div>
          <div className="thermo-card">
            <div className="thermo-formula">Effect = E_max × [D] / (IC50 + [D])</div>
            <div className="thermo-desc">Dose Response</div>
          </div>
        </div>
      </div>

      <div className="viewers-row">
        <div className="viewer-panel">
          <div className="viewer-label green-label">Drug ({drug.drug})</div>
          <div className="viewer-formula">{sim.formula}</div>
          <div className="viewer-box">
            <img src={drug.pubchemImage} alt={drug.drug} className="structure-img" onError={(e) => { e.target.style.display = "none"; }} />
          </div>
          <div className="viewer-caption">MW {sim.molecularWeight} · Donors {sim.hBondDonors} · Acceptors {sim.hBondAcceptors} · LogP {sim.logP}</div>
        </div>
        <div className="viewer-panel">
          <div className="viewer-label amber-label">Target ({drug.target})</div>
          <div className="viewer-formula amber">PDB: {sim.pdbId}</div>
          <div className="viewer-box protein-viewer">
            <div className="protein-placeholder">
              <div className="protein-icon">⬡</div>
              <p>PDB: {sim.pdbId}</p>
              <p className="protein-note">Connect backend for 3D view</p>
              {sim.bindingResidues.map((r) => (<span key={r} className="residue-tag">{r}</span>))}
            </div>
          </div>
          <div className="viewer-caption">Binding residues: {sim.bindingResidues.join(", ")}</div>
        </div>
      </div>

      <div className="props-bar">
        <div className="prop-item"><div className="prop-icon">MW</div><div className="prop-val">{sim.molecularWeight}</div><div className="prop-label">g/mol</div></div>
        <div className="prop-item"><div className="prop-icon">HBD</div><div className="prop-val">{sim.hBondDonors}</div><div className="prop-label">Donors</div></div>
        <div className="prop-item"><div className="prop-icon">HBA</div><div className="prop-val">{sim.hBondAcceptors}</div><div className="prop-label">Acceptors</div></div>
        <div className="prop-item"><div className="prop-icon">LogP</div><div className="prop-val">{sim.logP}</div><div className="prop-label">Lipophilicity</div></div>
        <div className="prop-item"><div className="prop-icon">Ro5</div><div className="prop-val" style={{ color: sim.lipinskiPass ? "#4ade80" : "#f87171" }}>{sim.lipinskiPass ? "Yes" : "No"}</div><div className="prop-label">Lipinski</div></div>
      </div>

      <div className="interaction-strip">
        <h5 className="thermo-heading">Interaction Summary</h5>
        <div className="interaction-row">
          <span className="bond-chip blue">🔵 {sim.interactions.hBonds} Hydrogen Bonds</span>
          <span className="bond-chip gray">⚪ {sim.interactions.hydrophobic} Hydrophobic Contacts</span>
          {sim.interactions.piStacking > 0 && <span className="bond-chip purple">🟣 {sim.interactions.piStacking} π-Stacking</span>}
          <span className="bond-chip amber">⭐ {sim.interactions.site} Site</span>
        </div>
        <div className="interaction-row">
          <span className="detail-chip">Pocket Volume · {sim.pocketVolume.toFixed(1)} Å³</span>
          <span className="detail-chip">{sim.selectivity}</span>
        </div>
      </div>
    </div>
  );
}

function ResearchNotesTab({ drug }) {
  return (
    <div className="tab-content">
      <div className="notes-header">
        <h4 className="section-title">Research Synthesis</h4>
        <button className="export-btn">Export PDF ↗</button>
      </div>
      <div className="notes-body">
        <h5 className="notes-drug">{drug.drug}</h5>
        <p className="notes-text">{drug.aiSynthesis}</p>
        <div className="notes-divider" />
        <h6 className="notes-sub">Reaction Brief</h6>
        <p className="notes-text">{drug.reactionBrief}</p>
        <div className="notes-divider" />
        <h6 className="notes-sub">Suggested Next Experiments</h6>
        <p className="notes-text notes-italic">
          Based on the mechanistic evidence above, consider: in vitro binding assay at 1–10 µM
          concentration targeting {drug.simulation.bindingResidues[0]} interaction site (PDB {drug.simulation.pdbId}).
          Validate selectivity against paralog proteins before advancing to in vivo models.
        </p>
      </div>
    </div>
  );
}

export default function DrugCard({ drug, aiMode, onClose }) {
  const [activeTab, setActiveTab] = useState("overview");
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "simulation", label: "Simulation" },
    ...(aiMode ? [{ id: "research", label: "Research Notes" }] : []),
  ];

  return (
    <div className="drugcard-panel">
      <div className="drugcard-header">
        <div className="drugcard-title-row">
          <div>
            <h2 className="drugcard-name">{drug.drug}</h2>
            <p className="drugcard-meta">
              Target: <strong>{drug.target}</strong> &nbsp;|&nbsp; Class: <strong>{drug.drugClass}</strong> &nbsp;|&nbsp; Overall Score: <strong>{drug.overallScore.toFixed(2)}</strong>
            </p>
          </div>
          <div className="drugcard-header-right">
            <RiskBadge
              level={drug.safetyFlags.riskLevel}
              label={drug.safetyFlags.riskLevel === "green" ? "Low Risk" : drug.safetyFlags.riskLevel === "yellow" ? "Moderate Risk" : "High Risk"}
            />
            <button className="close-btn" onClick={onClose}>✕</button>
          </div>
        </div>
        <div className="tab-bar">
          {tabs.map((t) => (
            <button key={t.id} className={`tab-btn ${activeTab === t.id ? "active" : ""}`} onClick={() => setActiveTab(t.id)}>
              {t.label}
              {t.id === "research" && <span className="ai-badge small">AI</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="drugcard-body">
        {activeTab === "overview" && <OverviewTab drug={drug} aiMode={aiMode} />}
        {activeTab === "simulation" && <SimulationTab drug={drug} />}
        {activeTab === "research" && <ResearchNotesTab drug={drug} />}
      </div>
    </div>
  );
}