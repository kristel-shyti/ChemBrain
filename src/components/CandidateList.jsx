function ConfidenceBar({ score }) {
  const color =
    score >= 0.85 ? "#4ade80" : score >= 0.7 ? "#fbbf24" : "#f87171";
  const label =
    score >= 0.85 ? "High Confidence" : score >= 0.7 ? "Moderate Confidence" : "Low Confidence";

  return (
    <div className="confidence-wrap">
      <span className="score-number">{score.toFixed(2)}</span>
      <div>
        <span className="confidence-label" style={{ color }}>{label}</span>
        <div className="bar-track">
          <div className="bar-fill" style={{ width: `${score * 100}%`, background: color }} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className="status-badge approved">{status}</span>;
}

export default function CandidateList({ candidates, selectedId, onSelect }) {
  return (
    <div className="candidate-panel">
      <div className="candidate-header">
        <div>
          <h2 className="candidate-title">Top Repurposing Candidates</h2>
          <span className="candidate-count">{candidates.length} Results</span>
        </div>
        <div className="sort-wrap">
          <span className="sort-label">Sort by:</span>
          <select className="sort-select">
            <option>Overall Score</option>
            <option>Safety</option>
            <option>Evidence</option>
          </select>
        </div>
      </div>

      <div className="candidate-list">
        {candidates.map((drug, idx) => (
          <button
            key={drug.id}
            className={`candidate-item ${selectedId === drug.id ? "selected" : ""}`}
            onClick={() => onSelect(drug)}
          >
            <div className="candidate-rank">{idx + 1}</div>
            <img
              src={drug.pubchemImage}
              alt={drug.drug}
              className="drug-thumb"
              onError={(e) => { e.target.style.display = "none"; }}
            />
            <div className="candidate-info">
              <div className="candidate-name-row">
                <span className="candidate-name">{drug.drug}</span>
                <StatusBadge status={drug.status} />
              </div>
              <p className="candidate-mechanism">{drug.mechanism}</p>
              <ConfidenceBar score={drug.overallScore} />
            </div>
            <span className="candidate-arrow">›</span>
          </button>
        ))}
      </div>

      <button className="view-all-btn">View All Candidates ▾</button>
    </div>
  );
}