const GRADES = ["", "Rookie", "Officier", "SLO", "Supervision", "Referent"];
const DECISIONS = ["Decision en cours", "Valide", "Refuse"];
const EXAMS = ["Sport", "Mises en Situation", "Decouverte"];
const NOTE_VALUES = ["0", "0.5", "1", "1.5", "2"];
const BONUS_VALUES = ["0", "0.5", "1", "1.5", "2"];
const MALUS_VALUES = ["0", "-1", "-2"];

const examLabels = {
  sport: "Epreuve Sport",
  situation: "Mises en Situation",
  discovery: "Decouverte",
};

const state = loadState();

function defaultCandidate(index) {
  return {
    id: crypto.randomUUID(),
    matricule: "",
    name: "",
    registre: "",
    grade: "",
    dispatch: "",
    decision: "Decision en cours",
    exams: {
      sport: emptyExam(),
      situation: emptyExam(),
      discovery: emptyExam(),
    },
  };
}

function emptyExam() {
  return {
    respect: 0,
    reactivity: 0,
    technique: 0,
    bonus: 0,
    malus: 0,
    comment: "",
  };
}

function loadState() {
  const saved = localStorage.getItem("pa-sandyshores-state");
  if (saved) return JSON.parse(saved);
  return {
    candidates: Array.from({ length: 12 }, (_, index) => defaultCandidate(index)),
  };
}

function saveState() {
  localStorage.setItem("pa-sandyshores-state", JSON.stringify(state));
}

function optionList(values, selected) {
  return values
    .map((value) => `<option value="${value}" ${String(selected) === value ? "selected" : ""}>${value}</option>`)
    .join("");
}

function numeric(value) {
  return Number(value || 0);
}

function roundHalf(value) {
  return Math.round(value * 2) / 2;
}

function examScore(exam) {
  const base = ((numeric(exam.respect) + numeric(exam.reactivity) + numeric(exam.technique)) / 3) * 10;
  const weightedBonus = numeric(exam.bonus) * 0.5 * ((numeric(exam.respect) + numeric(exam.reactivity) + numeric(exam.technique)) / 6);
  return Math.max(0, Math.min(20, roundHalf(base + weightedBonus + numeric(exam.malus))));
}

function candidateScore(candidate) {
  const scores = Object.values(candidate.exams).map(examScore);
  return roundHalf(scores.reduce((total, score) => total + score, 0) / scores.length);
}

function statusClass(candidate) {
  if (candidate.decision === "Valide") return "valid";
  if (candidate.decision === "Refuse") return "refused";
  return "";
}

function rebalanceDispatch() {
  const counts = {
    Rookie: 0,
    Officier: 0,
    SLO: 0,
  };

  state.candidates.forEach((candidate) => {
    if (!candidate.grade) {
      candidate.dispatch = "";
      return;
    }

    if (candidate.grade === "Supervision" || candidate.grade === "Referent") {
      candidate.dispatch = candidate.grade;
      return;
    }

    counts[candidate.grade] += 1;
    candidate.dispatch = EXAMS[(counts[candidate.grade] - 1) % EXAMS.length];
  });
}

function renderCandidates() {
  const rows = document.querySelector("#candidateRows");
  rows.innerHTML = state.candidates
    .map((candidate, index) => {
      const rowClass = statusClass(candidate);
      return `
        <tr class="${rowClass}">
          <td class="number">${String(index + 1).padStart(3, "0")}</td>
          <td><input data-field="matricule" data-id="${candidate.id}" value="${candidate.matricule}"></td>
          <td><input data-field="name" data-id="${candidate.id}" value="${candidate.name}"></td>
          <td><input data-field="registre" data-id="${candidate.id}" value="${candidate.registre}"></td>
          <td><select data-field="grade" data-id="${candidate.id}">${optionList(GRADES, candidate.grade)}</select></td>
          <td><span class="pill">${candidate.dispatch || "-"}</span></td>
          <td><select data-field="decision" data-id="${candidate.id}">${optionList(DECISIONS, candidate.decision)}</select></td>
          <td class="score">${candidateScore(candidate)}</td>
        </tr>
      `;
    })
    .join("");
}

function renderExam(viewId, examKey) {
  const view = document.querySelector(`#${viewId}`);
  const template = document.querySelector("#examTemplate");
  const node = template.content.cloneNode(true);
  node.querySelector("h3").textContent = examLabels[examKey];
  const body = node.querySelector("tbody");

  body.innerHTML = state.candidates
    .map((candidate, index) => {
      const exam = candidate.exams[examKey];
      const rowClass = statusClass(candidate);
      return `
        <tr class="${rowClass}">
          <td class="number">${String(index + 1).padStart(3, "0")}</td>
          <td>${candidate.name || "-"}</td>
          <td><select data-exam="${examKey}" data-exam-field="respect" data-id="${candidate.id}">${optionList(NOTE_VALUES, exam.respect)}</select></td>
          <td><select data-exam="${examKey}" data-exam-field="reactivity" data-id="${candidate.id}">${optionList(NOTE_VALUES, exam.reactivity)}</select></td>
          <td><select data-exam="${examKey}" data-exam-field="technique" data-id="${candidate.id}">${optionList(NOTE_VALUES, exam.technique)}</select></td>
          <td><select data-exam="${examKey}" data-exam-field="bonus" data-id="${candidate.id}">${optionList(BONUS_VALUES, exam.bonus)}</select></td>
          <td><select data-exam="${examKey}" data-exam-field="malus" data-id="${candidate.id}">${optionList(MALUS_VALUES, exam.malus)}</select></td>
          <td class="score">${examScore(exam)}</td>
          <td><textarea data-exam="${examKey}" data-exam-field="comment" data-id="${candidate.id}">${exam.comment}</textarea></td>
        </tr>
      `;
    })
    .join("");

  view.innerHTML = "";
  view.appendChild(node);
}

function renderRecap() {
  const rows = document.querySelector("#recapRows");
  rows.innerHTML = state.candidates
    .map((candidate, index) => {
      const comments = Object.entries(candidate.exams)
        .filter(([, exam]) => exam.comment.trim())
        .map(([key, exam]) => `${examLabels[key]} : ${exam.comment.trim()}`)
        .join("\n");

      return `
        <tr class="${statusClass(candidate)}">
          <td class="number">${String(index + 1).padStart(3, "0")}</td>
          <td>${candidate.matricule || "-"}</td>
          <td>${candidate.name || "-"}</td>
          <td>${candidate.grade || "-"}</td>
          <td>${candidate.decision}</td>
          <td class="score">${candidateScore(candidate)}</td>
          <td><pre>${comments || "-"}</pre></td>
        </tr>
      `;
    })
    .join("");
}

function renderDashboard() {
  const total = state.candidates.filter((candidate) => candidate.name || candidate.matricule).length;
  const valid = state.candidates.filter((candidate) => candidate.decision === "Valide").length;
  const refused = state.candidates.filter((candidate) => candidate.decision === "Refuse").length;
  const scored = state.candidates.filter((candidate) => candidate.name || candidate.matricule);
  const average = scored.length
    ? roundHalf(scored.reduce((sum, candidate) => sum + candidateScore(candidate), 0) / scored.length)
    : 0;

  document.querySelector("#statTotal").textContent = total;
  document.querySelector("#statValid").textContent = valid;
  document.querySelector("#statRefused").textContent = refused;
  document.querySelector("#statAverage").textContent = average;

  const dispatchStats = {};
  state.candidates.forEach((candidate) => {
    if (!candidate.dispatch) return;
    dispatchStats[candidate.dispatch] = (dispatchStats[candidate.dispatch] || 0) + 1;
  });

  document.querySelector("#dispatchStats").innerHTML = ["Sport", "Mises en Situation", "Decouverte", "Supervision", "Referent"]
    .map((name) => `
      <div class="stat">
        <span>${name}</span>
        <strong>${dispatchStats[name] || 0}</strong>
      </div>
    `)
    .join("");
}

function render() {
  rebalanceDispatch();
  renderDashboard();
  renderCandidates();
  renderExam("sport", "sport");
  renderExam("situation", "situation");
  renderExam("discovery", "discovery");
  renderRecap();
  saveState();
}

function findCandidate(id) {
  return state.candidates.find((candidate) => candidate.id === id);
}

document.addEventListener("input", (event) => {
  const target = event.target;
  const candidate = findCandidate(target.dataset.id);
  if (!candidate) return;

  if (target.dataset.field) {
    candidate[target.dataset.field] = target.value;
  }

  if (target.dataset.exam) {
    candidate.exams[target.dataset.exam][target.dataset.examField] = target.value;
  }

  render();
});

document.addEventListener("change", (event) => {
  const target = event.target;
  const candidate = findCandidate(target.dataset.id);
  if (!candidate) return;

  if (target.dataset.field) {
    candidate[target.dataset.field] = target.value;
  }

  if (target.dataset.exam) {
    candidate.exams[target.dataset.exam][target.dataset.examField] = target.value;
  }

  render();
});

document.querySelectorAll(".nav-link").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".view").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelector(`#${button.dataset.view}`).classList.add("active");
    document.querySelector("#viewTitle").textContent = button.textContent;
  });
});

document.querySelector("#addCandidateBtn").addEventListener("click", () => {
  state.candidates.push(defaultCandidate(state.candidates.length));
  render();
});

document.querySelector("#rebalanceBtn").addEventListener("click", () => {
  rebalanceDispatch();
  render();
});

document.querySelector("#resetBtn").addEventListener("click", () => {
  if (!confirm("Reinitialiser toutes les donnees ?")) return;
  state.candidates = Array.from({ length: 12 }, (_, index) => defaultCandidate(index));
  render();
});

render();
