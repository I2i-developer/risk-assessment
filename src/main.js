import "./brand-ui.css";
import {
  createIcons,
  UserRound,
  Wallet,
  CalendarDays,
  ChartNoAxesCombined,
  BookOpen,
  Sprout,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  LockKeyhole,
  ShieldCheck,
  Clock3,
  Check,
  CheckCheck,
  Gauge,
  ListChecks,
  Layers,
  Headphones,
  Info,
  Mail,
  Fingerprint,
  FileSpreadsheet,
  ClipboardList,
  ClipboardCheck,
  HeartHandshake,
  Target,
  TriangleAlert,
  ChevronDown,
  CircleDot,
  Landmark,
  Download,
  Upload,
  MessagesSquare,
  X,
} from "lucide";
import {
  QUESTIONS,
  BANDS,
  VERSION,
  SOURCES,
  RISK_LEVELS,
  evaluate,
  suitability,
  indiaDate,
  shortlist,
  validateCatalogue,
} from "./model.js";
import { downloadAssessment, downloadBlob } from "./export.js";
import { getSheetsStatus, saveAssessmentToSheet } from "./sheets.js";

const icons = {
  UserRound,
  Wallet,
  CalendarDays,
  ChartNoAxesCombined,
  BookOpen,
  Sprout,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  LockKeyhole,
  ShieldCheck,
  Clock3,
  Check,
  CheckCheck,
  Gauge,
  ListChecks,
  Layers,
  Headphones,
  Info,
  Mail,
  Fingerprint,
  FileSpreadsheet,
  ClipboardList,
  ClipboardCheck,
  HeartHandshake,
  Target,
  TriangleAlert,
  ChevronDown,
  CircleDot,
  Landmark,
  Download,
  Upload,
  MessagesSquare,
  X,
};

const state = {
  step: 0,
  q: 0,
  answers: Array(6).fill(null),
  client: { name: "", email: "" },
  consent: false,
  consentAt: null,
  ack: false,
  record: null,
  catalogue: [],
};
const sheetsState = { connection: "checking", save: "idle", message: "", row: null };
let connectionPromise;
const pendingSaves = new Map();
function sheetsPanel() {
  let message = "Checking Google Sheets connection...";
  let retry = false;
  if (sheetsState.save === "saving") message = "Saving your assessment to Google Sheets...";
  else if (sheetsState.save === "saved") message = `Saved to Latest Risk Profiling (row ${sheetsState.row}).`;
  else if (sheetsState.save === "error") { message = sheetsState.message; retry = true; }
  else if (sheetsState.connection === "not_configured") message = "Google Sheets connection setup is pending. Excel download is available.";
  else if (sheetsState.connection === "unavailable") { message = sheetsState.message || "The Google Sheets connection could not be confirmed. You can retry or download Excel."; retry = true; }
  else if (sheetsState.connection === "ready") { message = "Ready to save your confirmed assessment."; retry = true; }
  return `<div class="sheet-save-panel" data-state="${sheetsState.save}"><span role="status" aria-live="polite">${esc(message)}</span>${retry ? button("Retry save", "save-to-sheet", "secondary") : ""}</div>`;
}
function updateSheetsPanel() {
  const panel = document.querySelector("#sheet-save-status");
  if (panel) panel.innerHTML = sheetsPanel();
}
async function checkSheetsConnection() {
  const status = await getSheetsStatus();
  sheetsState.connection = status.status;
  if (status.status === "unavailable") sheetsState.message = status.message;
  updateSheetsPanel();
  return status;
}
async function saveToSheet() {
  const record = state.record;
  if (!record?.acknowledgedAt || !record.consentAt) return;
  if (pendingSaves.has(record.id)) return pendingSaves.get(record.id);
  if (sheetsState.save === "saved") return;
  const operation = (async () => {
    const status = sheetsState.connection === "checking" ? await connectionPromise : await checkSheetsConnection();
    if (state.record?.id !== record.id || status.status !== "ready") return;
    sheetsState.save = "saving"; sheetsState.message = ""; updateSheetsPanel();
    try {
      const saved = await saveAssessmentToSheet(record);
      if (state.record?.id !== record.id) return;
      sheetsState.save = "saved"; sheetsState.row = saved.row;
    } catch (error) {
      if (state.record?.id !== record.id) return;
      sheetsState.save = "error";
      sheetsState.message = error.message || "The save could not be confirmed. Retry this assessment or download Excel.";
    }
    updateSheetsPanel();
  })();
  pendingSaves.set(record.id, operation);
  try { await operation; } finally { pendingSaves.delete(record.id); }
}
const app = document.querySelector("#app");
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (name, cls = "") =>
  `<i data-lucide="${name}" class="${cls}" aria-hidden="true"></i>`;
const button = (text, action, cls = "primary", extra = "") =>
  `<button class="${cls}" data-action="${action}" ${extra}>${text}</button>`;
const dateLabel = (iso) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso + "T00:00:00Z"));
const progress = () =>
  state.step === 0
    ? 0
    : state.step === 1
      ? Math.round(
          ((state.q === 6
            ? 6
            : state.answers.filter((a) => a !== null).length) /
            6) *
            100,
        )
      : 100;
function notify(message) {
  const t = document.querySelector("#toast");
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 4500);
}
function gauge(bandIndex = 1, small = false) {
  const colors = ["#5f9a78", "#9ab269", "#d4b151", "#d6825e"];
  const point = (r, a) => [
    160 + r * Math.cos((a * Math.PI) / 180),
    151 + r * Math.sin((a * Math.PI) / 180),
  ];
  const paths = colors
    .map((c, i) => {
      const a = 180 + i * 45 + 2,
        b = 180 + (i + 1) * 45 - 2,
        p = point(116, a),
        q = point(116, b);
      return `<path d="M${p} A116 116 0 0 1 ${q}" fill="none" stroke="${c}" stroke-width="25"/>`;
    })
    .join("");
  const angle = 202.5 + bandIndex * 45,
    needle = point(90, angle);
  return `<svg class="gauge ${small ? "gauge-small" : ""}" viewBox="0 0 320 190" role="img" aria-label="Client risk profile indicator: ${esc(BANDS[bandIndex].name)}. Four internal profile bands.">${paths}<path d="M160 151 L${needle}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="160" cy="151" r="9" fill="currentColor"/><circle cx="160" cy="151" r="3" fill="white"/><text x="30" y="181" fill="currentColor" font-size="10">Conservative</text><text x="238" y="181" fill="currentColor" font-size="10">Aggressive</text></svg>`;
}
function sidebar() {
  return `<aside class="sidebar" aria-label="Assessment progress"><div class="side-top">
<ol class="steps">${[
    ["user-round", "Details"],
    ["list-checks", "Questions"],
    ["gauge", "Profile"],
    ["layers", "Options"],
  ]
    .map(
      ([ic, title], i) =>
        `<li class="${state.step === i ? "active" : state.step > i ? "done" : ""}" ${state.step === i ? 'aria-current="step"' : ""}><span class="step-icon">${icon(state.step > i ? "check" : ic)}</span><strong>${title}</strong><span class="step-number">0${i + 1}</span></li>`,
    )
    .join("")}</ol>
<div class="side-progress"><div><span>Questions answered</span><strong>${state.answers.filter((a) => a !== null).length} of 6</strong></div><div class="progress-track" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress()}"><span style="width:${progress()}%"></span></div></div>
</div></aside>`;
}
function shell(content) {
  app.innerHTML = `<header class="header"><div class="header-inner"><a class="brand-link" href="https://www.ideas2invest.com" target="_blank" rel="noopener noreferrer" aria-label="Ideas2Invest website"><img src="/ideas2invest-logo.png" alt="Ideas2Invest" class="logo"/></a><div class="header-right"><span class="arn">AMFI-registered Mutual Funds and SIF Distributor <span>ARN - 113588</span></span><a class="help-link" href="mailto:info@ideas2invest.in" aria-label="Contact Ideas2Invest">${icon("headphones")}<span>Contact us</span></a></div></div></header>
<main id="main" class="page" data-step="${state.step}"><div class="intro"><h1>Risk assessment</h1></div>
<div class="workspace">${sidebar()}<section class="content stage-${state.step}" aria-label="Assessment step">${content}</section></div>
<footer><div><strong>AMFI-registered Mutual Funds and SIF Distributor | ARN - 113588</strong><p>Mutual Fund investments are subject to market risks, read all scheme related documents carefully.</p><p class="footer-note">Ideas2Invest acts as a distributor. Regular plans may pay distributor commissions. Direct plans are available without distributor commission.</p></div><div class="footer-links">${button("Methodology & disclosures", "method", "text-button")}${button("Privacy", "privacy", "text-button")}</div></footer></main>`;
  createIcons({ icons });
}
function render(focus = false) {
  if (state.step === 0) details();
  else if (state.step === 1) question();
  else if (state.step === 2) result();
  else schemes();
  if (focus) {
    const h = document.querySelector(".content h2");
    h?.setAttribute("tabindex", "-1");
    h?.focus({ preventScroll: true });
    document
      .querySelector(".workspace")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}
function details() {
  shell(`<div class="panel-header"><span class="section-label">STEP 01 OF 04</span></div><div class="form-body"><h2>Your details</h2>
<form id="details-form"><div class="field"><label for="full-name">Full name <span>*</span></label><div class="input-wrap">${icon("user-round")}<input id="full-name" name="name" autocomplete="name" placeholder="Enter your full name" required minlength="2" maxlength="120" value="${esc(state.client.name)}"/></div></div>
<div class="field"><label for="email">Email address <span>*</span></label><div class="input-wrap">${icon("mail")}<input id="email" type="email" name="email" autocomplete="email" placeholder="you@example.com" required maxlength="254" value="${esc(state.client.email)}"/></div></div>
<div class="consent-box"><label class="check-label"><input name="consent" id="consent" type="checkbox" required ${state.consent ? "checked" : ""}/><span>I consent to this assessment and to saving my details and results in Ideas2Invest's Google Sheet after confirmation. I have read the <button type="button" class="inline-link" data-action="privacy">privacy notice</button>.</span></label></div>
<div class="form-actions"><span class="required-note">* Required fields</span><button class="primary" type="submit">Begin assessment ${icon("arrow-right")}</button></div></form>
<p class="small-muted data-note">Your assessment can be saved to Ideas2Invest and downloaded as Excel.</p></div>`);
}
function question() {
  const q = QUESTIONS[state.q];
  shell(`<div class="panel-header"><span class="section-label">STEP 02 OF 04</span><span class="question-count">Question <strong>${state.q + 1}</strong> of 6</span></div>
<div class="question-body"><div class="question-pips">${QUESTIONS.map((_, i) => `<span class="${i <= state.q ? "filled" : ""}"></span>`).join("")}</div><h2>${q.title}</h2>${state.q === 0 ? '<p class="question-note">At age 45, select 45-60 years. For minors, contact Ideas2Invest for a guardian assessment.</p>' : ""}
<form id="question-form"><fieldset class="options"><legend class="sr-only">${q.title}</legend>${q.options.map((a, i) => `<label class="option ${state.answers[state.q] === i ? "selected" : ""}"><input type="radio" name="answer" value="${i}" ${state.answers[state.q] === i ? "checked" : ""} required/><span class="option-letter">${"ABCD"[i]}</span><span class="option-copy"><strong>${esc(a.label)}</strong>${a.detail ? `<small>${esc(a.detail)}</small>` : ""}</span><span class="radio-mark"></span></label>`).join("")}</fieldset><div class="form-actions"><button type="button" class="back-button" data-action="back">${icon("arrow-left")} Back</button><button type="submit" class="primary">${state.q === 5 ? "See my risk profile" : "Next question"} ${icon("arrow-right")}</button></div></form></div>`);
}
function recordAssessment() {
  sheetsState.save = "idle"; sheetsState.row = null; sheetsState.message = "";
  const e = evaluate(state.answers),
    screen = suitability(state.answers);
  const now = new Date();
  state.record = {
    id: crypto.randomUUID(),
    client: { ...state.client },
    answers: [...state.answers],
    suitability: null,
    score: e.score,
    profile: e.profile.name,
    flags: screen.flags,
    completedAt: now.toISOString(),
    assessedDate: indiaDate(now),
    consentAt: state.consentAt,
    acknowledgedAt: null,
    methodology: VERSION,
  };
}
function result() {
  const r = state.record,
    b = BANDS.find((x) => x.name === r.profile),
    idx = BANDS.indexOf(b);
  shell(`<div class="panel-header"><span class="section-label">STEP 03 OF 04</span><span class="assessment-date">${esc(dateLabel(r.assessedDate))}</span></div><div class="result-body"><h2>Your risk profile</h2>
<div class="profile-card"><div class="gauge-wrap">${gauge(idx)}<span class="gauge-caption">CLIENT RISK PROFILE</span></div><div class="profile-copy"><span class="score-pill">TOTAL SCORE <strong>${r.score}<small>/ 24</small></strong></span><h3>${esc(b.name)}</h3><p>${b.description}</p></div></div>
<div class="bands">${BANDS.map((x, i) => `<div class="${idx === i ? "current" : ""}"><span style="background:${x.color}"></span><strong>${esc(x.name)}</strong><small>${x.min}-${x.max} points</small>${idx === i ? icon("check") : ""}</div>`).join("")}</div>
<p class="distinction">${icon("info")}This client profile indicator is separate from a scheme's official six-level Riskometer.</p>
${r.flags.length ? `<div class="warning-box"><strong>${icon("triangle-alert")}For distributor review</strong><ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>` : ""}
<details class="answers-review"><summary>Review my responses ${icon("chevron-down")}</summary>${QUESTIONS.map((q, i) => `<div><strong>${i + 1}. ${q.heading}</strong><span>${esc(q.options[r.answers[i]].label)}</span><small>${q.options[r.answers[i]].score} points</small></div>`).join("")}<button class="inline-link" data-action="edit">Edit my responses</button></details>
<label class="check-label acknowledgement"><input id="ack" type="checkbox" ${state.ack ? "checked" : ""}/><span>I confirm my responses are accurate. I understand this assessment is indicative, investments may lose value, and scheme suitability requires distributor review.</span></label><div id="ack-error" class="error" role="alert"></div>
<div class="form-actions">${button(`${icon("arrow-left")} Edit responses`, "edit", "back-button")}${button(`View suggested categories ${icon("arrow-right")}`, "show-schemes", "primary")}</div></div>`);
}
function schemes() {
  const r = state.record,
    b = BANDS.find((x) => x.name === r.profile),
    screen = suitability(r.answers);
  const cats =
    r.answers[2] === 0 ? ["Overnight funds", "Liquid funds"] : b.categories;
  shell(`<div class="panel-header"><span class="section-label">STEP 04 OF 04</span></div><div class="result-body"><div class="options-title"><h2>Suggested categories</h2><span class="mini-profile"><span style="background:${b.color}"></span>${esc(b.name)}<small>${r.score}/24</small></span></div>
${screen.blocked ? `<div class="warning-box"><strong>${icon("triangle-alert")}Distributor review required</strong><ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>` : `<p class="small-muted category-note">Indicative categories only. Confirm scheme suitability with Ideas2Invest before investing.</p><div class="category-grid">${cats.map((c, i) => `<article class="category-card"><div class="category-icon">${icon(i === 0 ? "landmark" : "chart-no-axes-combined")}</div><h3>${c}</h3></article>`).join("")}</div>`}
<div class="download-card"><div class="download-icon">${icon("file-spreadsheet")}</div><h3>Assessment report</h3>${button(`${icon("download")} Download Excel`, "download", "primary")}</div>
<div id="sheet-save-status">${sheetsPanel()}</div>
<div class="form-actions">${button(`${icon("arrow-left")} View my profile`, "view-result", "back-button")}${button("Start a new assessment", "restart", "text-button")}</div></div>`);
}
function dialog(title, body) {
  const d = document.querySelector("#info-dialog");
  d.innerHTML = `<div class="dialog-header"><h2 id="dialog-title">${title}</h2><button data-action="close-dialog" aria-label="Close dialog" class="icon-button">${icon("x")}</button></div><div class="dialog-body">${body}</div>`;
  createIcons({ icons });
  d.showModal();
}
function method() {
  dialog(
    "Methodology & disclosures",
    `<p>This is Ideas2Invest’s internal questionnaire methodology based on the supplied workbook’s <strong>Scoring guide</strong>. It is not a SEBI- or AMFI-prescribed or approved scoring model.</p><table><thead><tr><th>Client profile</th><th>Total score</th></tr></thead><tbody>${BANDS.map((b) => `<tr><td>${b.name}</td><td>${b.min}–${b.max}</td></tr>`).join("")}</tbody></table><div class="notice"><strong>Confirmed score bands</strong><p>Ideas2Invest confirmed these score bands on 7 November 2026: Conservative 6–8, Moderate 9–12, Moderate - Aggressive 13–17, and Aggressive 18–24. This resolves the date-converted score cells in the reference workbook. Sample record results do not override the confirmed guide.</p></div><h3>How the assessment works</h3><p>Each of the six questions contributes 1-4 points, without weighting. The total determines the client profile. No additional questions are collected. Indicative categories consider the profile, investment horizon and conflicting responses. Scheme suitability requires a separate distributor review.</p><details><summary>View points for every answer</summary>${QUESTIONS.map((q) => `<h4>${q.heading}</h4><ul>${q.options.map((o) => `<li>${o.label}: <strong>${o.score}</strong></li>`).join("")}</ul>`).join("")}</details><h3>Client profile and scheme risk</h3><p>Client profiles use four bands. Official scheme Riskometers use six levels: ${RISK_LEVELS.join(", ")}. There is no claimed regulatory conversion between the two. Scheme-to-profile mapping must be established by a distributor’s documented suitability review, independently of sales incentives.</p><h3>Distributor disclosures</h3><p>Ideas2Invest acts as a mutual fund distributor, not as a SEBI-registered investment adviser through this tool. Regular plans may pay commissions. Direct plans are available without distributor commissions. No returns or capital protection are promised. An assessment does not complete KYC or constitute an investment order.</p><h3>Review and recordkeeping</h3><p>Reassess after material changes in goals, income, liquidity or ability to bear losses. This application provides an Excel copy and can save acknowledged assessments to the connected Google Sheet. A checkbox acknowledgement is not a verified signature or immutable compliance record. Before rollout, confirm the methodology, catalogue, commission disclosures, privacy practices and operational recordkeeping with your compliance professional.</p><h3>References</h3><ul class="source-list">${SOURCES.map((s) => `<li><a target="_blank" rel="noopener noreferrer" href="${s.url}">${s.title} ${icon("arrow-up-right")}</a></li>`).join("")}</ul><p class="small-muted">Research checked 7 November 2026. Regulatory references inform design; this application is not regulatory certification.</p>`,
  );
}
function privacy() {
  dialog("Privacy", `<p>Your name, email, six answers, score, risk profile and assessment date are used to prepare this assessment.</p><h3>Saving your results</h3><p>After you acknowledge your results and choose to continue, the connected profiler sends your assessment through its server to Ideas2Invest's Google Sheet, in the Latest Risk Profiling tab. Consent and acknowledgement are required. The save status confirms whether Google Sheets acknowledged the row; a pending or failed connection is not a confirmed save.</p><p>The profiler keeps your current responses in this tab's memory. Closing or reloading clears this tab, but does not delete records already saved in the Google Sheet or downloaded files. No automatic email is sent. Store Excel downloads securely.</p><h3>Your choices</h3><p>You can stop before confirming, edit your answers, or download a copy. Starting a new assessment clears this tab's current assessment; it does not remove previously saved Google Sheet rows.</p><p>For access, correction or deletion requests, contact <a href="mailto:info@ideas2invest.in">info@ideas2invest.in</a>. Google processes data used for Sheets and Apps Script. The site host receives normal request information, and Google Fonts receives font requests. The application uses no analytics or marketing trackers.</p>`);
}
const catalogueTemplate = [
  {
    name: "REPLACE WITH VERIFIED SCHEME NAME",
    amc: "AMC name",
    category: "Scheme category",
    productType: "MF",
    plan: "Regular - Growth",
    riskLevel: "Low",
    riskAsOf: "2026-10-31",
    sourceUrl: "https://example.com/replace-with-amc-riskometer",
    sidUrl: "https://example.com/replace-with-sid",
    kimUrl: "https://example.com/replace-with-kim",
    profiles: ["Conservative"],
    minHorizonYears: 0,
    commissionDisclosure:
      "Replace with applicable commissions and conflicts for this scheme.",
    rationale:
      "Document why this scheme is suitable for the mapped profile and horizon.",
    reviewedBy: "Distributor reviewer name",
    reviewedAt: "2026-11-07",
    approved: false,
  },
];
function setup() {
  dialog(
    "Distributor catalogue setup",
    `<p>Import a reviewed JSON shortlist for this tab. This setup does not change the client’s score. No scheme data is persisted after reload.</p><div class="notice"><strong>Before client use</strong><p>Use the confirmed score bands, complete scheme research, verify current AMC Riskometers and documents, and disclose commissions and conflicts. A file marked approved is a reviewer declaration, not independently verified certification.</p></div><p>Each scheme needs a profile mapping, conservative minimum horizon, monthly Riskometer date, official AMC disclosure URL, SID, KIM, reviewer details, suitability rationale and commission disclosure. Only mutual funds are supported.</p><p>The filter requires the latest monthly disclosure due (allowing the first 10 calendar days for the prior month’s disclosure). Future dates, stale Riskometers and schemes above the selected horizon’s lower bound are excluded.</p><p>For “more than 5 years”, the filter uses 5 years conservatively. Ask for a specific goal date before selecting schemes needing a longer horizon. “Less than 1 year” uses 0 years and requires a separate liquidity check.</p><p><strong>Currently loaded:</strong> <span id="catalogue-count">${state.catalogue.length}</span> schemes</p><div class="setup-actions">${button(`${icon("download")} Get JSON template`, "catalogue-template", "secondary")}<label class="primary upload-label">${icon("upload")} Import approved JSON<input type="file" id="catalogue-file" accept=".json,application/json" class="sr-only"/></label></div><p id="import-status" role="status" class="small-muted">The template is intentionally unapproved. Replace every placeholder and set approved to true only after review.</p>`,
  );
}
app.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "details-form") {
    const f = new FormData(e.target),
      name = f.get("name").trim(),
      email = f.get("email").trim();
    if (name.length < 2) {
      document
        .querySelector("#full-name")
        .setCustomValidity("Enter at least two non-space characters.");
      document.querySelector("#full-name").reportValidity();
      return;
    }
    state.client = { name, email };
    state.consent = true;
    state.consentAt = new Date().toISOString();
    state.step = 1;
    render(true);
  } else if (e.target.id === "question-form") {
    const a = new FormData(e.target).get("answer");
    if (a === null) return;
    state.answers[state.q] = Number(a);
    if (state.q === 5) {
      recordAssessment();
      state.ack = false;
      state.step = 2;
    } else {
      state.q++;
    }
    render(true);
  }
});
app.addEventListener("input", (e) => {
  if (e.target.id === "full-name") {
    e.target.setCustomValidity("");
    state.client.name = e.target.value;
  }
  if (e.target.id === "email") state.client.email = e.target.value;
  if (e.target.id === "consent") state.consent = e.target.checked;
  if (e.target.name === "answer") {
    state.answers[state.q] = Number(e.target.value);
    document
      .querySelectorAll(".option")
      .forEach((l) => l.classList.toggle("selected", l.contains(e.target)));
  }
  if (e.target.id === "ack") state.ack = e.target.checked;
});
document.addEventListener("click", async (e) => {
  const action = e.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "method") method();
  if (action === "privacy") privacy();
  if (action === "setup") setup();
  if (action === "close-dialog") document.querySelector("#info-dialog").close();
  if (action === "back") {
    if (state.q > 0) state.q--;
    else state.step = 0;
    render(true);
  }
  if (action === "edit") {
    state.step = 1;
    state.q = 0;
    state.record = null;
    state.ack = false;
    render(true);
  }
  if (action === "show-schemes") {
    if (!state.ack) {
      document.querySelector("#ack-error").textContent =
        "Please acknowledge your responses and the assessment limits to continue.";
      document.querySelector("#ack").focus();
      return;
    }
    state.record.acknowledgedAt ??= new Date().toISOString();
    state.step = 3;
    render(true);
    await saveToSheet();
  }
  if (action === "save-to-sheet") await saveToSheet();
  if (action === "view-result") {
    state.step = 2;
    render(true);
  }
  if (action === "restart")
    dialog(
      "Start a new assessment?",
      `<p>Download your current assessment before clearing it. Starting again removes your name, email and responses from this tab.</p><div class="setup-actions">${button("Keep my assessment", "close-dialog", "secondary")}${button("Clear & start again", "confirm-restart", "primary")}</div>`,
    );
  if (action === "confirm-restart") {
    state.step = 0;
    state.q = 0;
    state.answers = Array(6).fill(null);
    state.client = { name: "", email: "" };
    state.consent = false;
    state.consentAt = null;
    state.record = null;
    state.ack = false;
    sheetsState.save = "idle"; sheetsState.row = null; sheetsState.message = "";
    document.querySelector("#info-dialog").close();
    render(true);
  }
  if (action === "download") {
    const btn = e.target.closest("button");
    btn.disabled = true;
    btn.textContent = "Preparing Excel…";
    try {
      await downloadAssessment(
        state.record,
        shortlist(state.catalogue, state.record),
      );
      notify("Your Excel assessment has been downloaded.");
    } catch (err) {
      notify("The download could not be created. Please try again.");
      console.error("Export failed", err);
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon("download")} Download Excel`;
      createIcons({ icons });
    }
  }
  if (action === "catalogue-template")
    downloadBlob(
      new Blob([JSON.stringify(catalogueTemplate, null, 2)], {
        type: "application/json",
      }),
      "ideas2invest-catalogue-template.json",
    );
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "catalogue-file") return;
  const status = document.querySelector("#import-status");
  try {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 512000)
      throw new Error("The file must be smaller than 500 KB.");
    const raw = JSON.parse(await f.text());
    state.catalogue = validateCatalogue(raw);
    status.textContent = `Imported ${state.catalogue.length} reviewed schemes. Date and horizon checks apply before display.`;
    document.querySelector("#catalogue-count").textContent =
      state.catalogue.length;
    if (state.step === 3) render();
  } catch (err) {
    status.textContent = `Import failed: ${err.message}`;
  }
});
document.querySelector("#info-dialog").addEventListener("click", (e) => {
  if (e.target === e.currentTarget) {
    const rect = e.target.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      e.target.close();
  }
});
render();
connectionPromise = checkSheetsConnection();
