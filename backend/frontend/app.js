const input = document.querySelector("#disease-input");
const form = document.querySelector("#search-form");
const options = document.querySelector("#disease-options");
const suggestions = document.querySelector("#suggestions");
const combobox = document.querySelector(".combobox");
const statusText = document.querySelector("#search-status");
const results = document.querySelector("#results");
const liveToggle = document.querySelector("#live-toggle");
const refreshButton = document.querySelector("#refresh-button");

let diseases = [];
let visibleItems = [];
let activeIndex = -1;
let selectedDisease = null;
let currentController = null;

const normalize = (value) => value.trim().toLocaleLowerCase();

const setStatus = (message, tone = "") => {
  statusText.textContent = message;
  statusText.className = `status-text${tone ? ` ${tone}` : ""}`;
};

const setSuggestionsOpen = (open) => {
  suggestions.hidden = !open;
  combobox.setAttribute("aria-expanded", String(open));
};

const candidateCountLabel = (count) => {
  if (count === 1) {
    return "1 candidate";
  }
  return `${count} candidates`;
};

const exactCachedMatch = (query) =>
  diseases.find((item) => normalize(item.disease) === normalize(query));

const filteredDiseases = (query) => {
  const cleanQuery = normalize(query);
  if (!cleanQuery) {
    return diseases.slice(0, 6);
  }

  return diseases
    .filter((item) => normalize(item.disease).includes(cleanQuery))
    .slice(0, 6);
};

const buildVisibleItems = () => {
  const query = input.value.trim();
  const cached = filteredDiseases(query).map((item) => ({
    type: "cached",
    disease: item.disease,
    candidateCount: item.candidate_count,
  }));
  const exactMatch = exactCachedMatch(query);
  const shouldShowLive = query.length >= 2 && !exactMatch;
  const live = shouldShowLive
    ? [
        {
          type: "live",
          disease: query,
          candidateCount: null,
        },
      ]
    : [];

  visibleItems = [...cached, ...live];
};

const renderSuggestions = () => {
  buildVisibleItems();
  options.innerHTML = "";

  if (!visibleItems.length) {
    const item = document.createElement("li");
    item.innerHTML = `<button class="suggestion" type="button" disabled><span class="suggestion-name">No cached matches</span></button>`;
    options.append(item);
    setSuggestionsOpen(true);
    setStatus("No cached matches.", "warning");
    return;
  }

  visibleItems.forEach((item, index) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = `suggestion${item.type === "live" ? " live" : ""}${index === activeIndex ? " active" : ""}`;
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", String(index === activeIndex));
    button.dataset.index = String(index);

    const name = document.createElement("span");
    name.className = "suggestion-name";
    name.textContent =
      item.type === "live" ? `Search live APIs for "${item.disease}"` : item.disease;

    const meta = document.createElement("span");
    meta.className = "suggestion-meta";
    meta.textContent =
      item.type === "live" ? "slower" : candidateCountLabel(item.candidateCount);

    button.append(name, meta);
    button.addEventListener("mousedown", (event) => {
      event.preventDefault();
      chooseItem(index);
    });
    row.append(button);
    options.append(row);
  });

  const hasLive = visibleItems.some((item) => item.type === "live");
  const hasCached = visibleItems.some((item) => item.type === "cached");
  if (hasLive && !hasCached) {
    setStatus("No cached matches. Live search is available.", "warning");
  } else if (hasLive) {
    setStatus("Cached matches shown first. Live search is available.");
  } else {
    setStatus(`${visibleItems.length} cached match${visibleItems.length === 1 ? "" : "es"}.`);
  }
  setSuggestionsOpen(true);
};

const chooseItem = (index) => {
  const item = visibleItems[index];
  if (!item) {
    return;
  }

  input.value = item.disease;
  selectedDisease = item.type === "cached" ? item.disease : null;
  activeIndex = -1;
  setSuggestionsOpen(false);
  runSearch({
    disease: item.disease,
    live: item.type === "live",
    refresh: false,
  });
};

const setLoading = (disease, live) => {
  const label = live ? "Searching live biomedical APIs" : "Searching cached results";
  setStatus(`${label} for ${disease}...`);
  results.innerHTML = `
    <div class="empty-state">
      <p>${label}...</p>
    </div>
  `;
};

const renderResults = (data) => {
  const candidates = data.candidates || [];
  if (!candidates.length) {
    results.innerHTML = `
      <div class="empty-state">
        <p>No candidates returned for ${escapeHtml(data.disease)}.</p>
      </div>
    `;
    setStatus("Empty result.", "warning");
    return;
  }

  const warnings = (data.warnings || [])
    .map((warning) => `<span class="pill">${escapeHtml(warning)}</span>`)
    .join("");

  results.innerHTML = `
    <div class="summary">
      <h2>${escapeHtml(data.disease)}</h2>
      <span class="badge">${escapeHtml(data.source)} result</span>
    </div>
    ${warnings ? `<div class="candidate-meta">${warnings}</div>` : ""}
    <div class="candidate-list">
      ${candidates.map(renderCandidate).join("")}
    </div>
  `;
  setStatus(`${candidates.length} candidate${candidates.length === 1 ? "" : "s"} ranked.`);
};

const renderCandidate = (candidate) => {
  const score = Math.round(Number(candidate.composite_score || 0) * 100);
  const meta = [
    candidate.target,
    candidate.approved_for,
    candidate.safety ? `Safety: ${candidate.safety}` : null,
    candidate.ic50,
  ]
    .filter(Boolean)
    .map((item) => `<span class="pill">${escapeHtml(item)}</span>`)
    .join("");

  return `
    <article class="candidate">
      <div>
        <h3>${escapeHtml(candidate.drug)}</h3>
        <p>${escapeHtml(candidate.rationale || "No rationale supplied.")}</p>
        <div class="candidate-meta">${meta}</div>
      </div>
      <div class="score">
        <strong>${score}</strong>
        <span>score</span>
      </div>
    </article>
  `;
};

const renderError = (message) => {
  results.innerHTML = `
    <div class="error-state">
      <p>${escapeHtml(message)}</p>
    </div>
  `;
  setStatus(message, "error");
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const runSearch = async ({ disease, live, refresh }) => {
  const cleanDisease = disease.trim();
  if (cleanDisease.length < 2) {
    setStatus("Type at least 2 characters.", "warning");
    return;
  }

  currentController?.abort();
  currentController = new AbortController();
  const timeout = window.setTimeout(() => currentController.abort(), 20000);
  const params = new URLSearchParams({ disease: cleanDisease });
  if (live) {
    params.set("live", "true");
  }
  if (refresh) {
    params.set("refresh", "true");
  }

  setLoading(cleanDisease, live);

  try {
    const response = await fetch(`/query?${params.toString()}`, {
      signal: currentController.signal,
    });
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || `Request failed with ${response.status}.`);
    }

    renderResults(data);
  } catch (error) {
    if (error.name === "AbortError") {
      renderError("The request timed out. Try again or use a cached disease.");
    } else {
      renderError(error.message || "Search failed.");
    }
  } finally {
    window.clearTimeout(timeout);
  }
};

const handleSubmit = (event) => {
  event.preventDefault();
  const disease = input.value.trim();
  const exactMatch = exactCachedMatch(disease);
  const live = liveToggle.checked && !exactMatch;

  if (liveToggle.checked && exactMatch) {
    setStatus("Cached disease selected. Choose the live suggestion to call live APIs.", "warning");
  }

  runSearch({
    disease,
    live,
    refresh: false,
  });
};

const loadDiseases = async () => {
  try {
    const response = await fetch("/demo-diseases");
    if (!response.ok) {
      throw new Error(`Could not load diseases (${response.status}).`);
    }
    diseases = await response.json();
    diseases.sort((a, b) => a.disease.localeCompare(b.disease));
    setStatus(`${diseases.length} cached diseases loaded.`);
    renderSuggestions();
    setSuggestionsOpen(false);
  } catch (error) {
    setStatus(error.message || "Could not load diseases.", "error");
  }
};

input.addEventListener("input", () => {
  selectedDisease = null;
  activeIndex = -1;
  renderSuggestions();
});

input.addEventListener("focus", renderSuggestions);

input.addEventListener("keydown", (event) => {
  if (suggestions.hidden && ["ArrowDown", "ArrowUp"].includes(event.key)) {
    renderSuggestions();
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    activeIndex = Math.min(activeIndex + 1, visibleItems.length - 1);
    renderSuggestions();
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    activeIndex = Math.max(activeIndex - 1, 0);
    renderSuggestions();
  }

  if (event.key === "Enter" && activeIndex >= 0) {
    event.preventDefault();
    chooseItem(activeIndex);
  }

  if (event.key === "Escape") {
    setSuggestionsOpen(false);
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".combobox")) {
    setSuggestionsOpen(false);
  }
});

liveToggle.addEventListener("change", () => {
  refreshButton.hidden = !liveToggle.checked;
  if (liveToggle.checked) {
    setStatus("Live APIs are slower and may return sparse results.");
  } else {
    setStatus(`${diseases.length} cached diseases loaded.`);
  }
});

refreshButton.addEventListener("click", () => {
  const disease = input.value.trim();
  if (!disease) {
    setStatus("Choose or type a disease before refreshing.", "warning");
    return;
  }

  const confirmed = window.confirm(
    "Refresh calls live APIs and may overwrite cached demo data. Continue?",
  );
  if (confirmed) {
    runSearch({ disease, live: true, refresh: true });
  }
});

form.addEventListener("submit", handleSubmit);

loadDiseases();
