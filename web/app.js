"use strict";

const STORAGE_KEY = "fde-quest-v1";
const PLATFORM_KEY = "fde-quest-study-platform";
const routeNames = {today: "Today", map: "Level map", progress: "Progress", library: "Resources", settings: "Settings"};
const main = document.querySelector("#main");
const toastElement = document.querySelector("#toast");
let course;
let reviewEnabled = false;
let model = "";
let state = {records: {}};
let filter = "all";
let focusMode = false;
let selectedStage;
let platformPreference = "auto";
let toastTimer;
let savingAvailable = true;
const pending = new Set();
const reviewErrors = new Map();

function escape(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function detectPlatform() {
  const platform = navigator.userAgentData?.platform || navigator.platform || "";
  if (/Android|iPhone|iPad/i.test(navigator.userAgent) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1)) return null;
  if (/Win/i.test(platform)) return "windows";
  if (/Mac/i.test(platform)) return "macos";
  if (/Linux/i.test(platform)) return "linux";
  return null;
}

function platformId() {
  return platformPreference === "auto" ? detectPlatform() ?? "windows" : platformPreference;
}

function readPlatform(value) {
  return Object.hasOwn(course.environments, value) ? value : "auto";
}

function lessonText(text) {
  const environment = course.environments[platformId()];
  return escape(text.replace(/\{\{([a-z_]+)\}\}/g, (token, name) => name === "shell" ? environment.shell : environment.commands[name] ?? token));
}

function notice(message) {
  clearTimeout(toastTimer);
  toastElement.textContent = message;
  toastTimer = setTimeout(() => { toastElement.textContent = ""; }, 4400);
}

function store() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    savingAvailable = true;
  } catch {
    if (savingAvailable) notice("Browser storage is unavailable. Export a backup before closing.");
    savingAvailable = false;
  }
}

function validateFeedback(value) {
  return value && Number.isInteger(value.score) && value.score >= 0 && value.score <= 100 &&
    typeof value.summary === "string" && typeof value.next_step === "string" &&
    ["strengths", "gaps"].every(key => Array.isArray(value[key]) && value[key].every(item => typeof item === "string"));
}

function cleanRecord(value, day) {
  if (!value || typeof value.answer !== "string" || !Array.isArray(value.checks)) return null;
  const answer = value.answer.slice(0, 12000);
  const checks = day.criteria.map((_, index) => value.checks[index] === true);
  const completed = typeof value.completed === "string" && Number.isFinite(Date.parse(value.completed)) &&
    answer.trim().length >= 20 && checks.every(Boolean) ? value.completed : null;
  return {answer, checks, completed, feedback: validateFeedback(value.feedback) ? value.feedback : null};
}

function cleanBackup(value) {
  if (value?.version !== 1 || !value.records || typeof value.records !== "object" || Array.isArray(value.records)) {
    throw new Error("Choose a FDE Quest progress backup.");
  }
  return Object.fromEntries(course.days.flatMap(day => {
    const record = cleanRecord(value.records[day.id], day);
    return record ? [[day.id, record]] : [];
  }));
}

function recordFor(day) {
  return state.records[day.id] ?? {answer: "", checks: day.criteria.map(() => false), completed: null, feedback: null};
}

function currentDay() {
  return course.days.find(day => !recordFor(day).completed);
}

function accessible(day) {
  return !!day && (day.id <= (currentDay()?.id ?? course.days.length));
}

function goToDay(id) {
  const day = course.days[id - 1];
  if (!accessible(day)) return;
  const hash = "#day-" + id;
  if (location.hash === hash) render(true);
  else location.hash = hash;
}

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, {dateStyle: "medium"}).format(new Date(value));
}

function timeLabel(day) {
  return day.minutes === 60 ? "1 hour" : "6 hours";
}

function summary(days) {
  const done = days.filter(day => recordFor(day).completed);
  const xp = done.reduce((total, day) => total + day.units, 0);
  return {count: done.length, xp, hours: done.reduce((total, day) => total + day.minutes / 60, 0)};
}

function linkRows(resources) {
  return `<ul class="link-list">${resources.filter(resource => !resource.platform || resource.platform === platformId()).map(resource => `<li class="link-row study-link">
    <a href="${escape(resource.url)}" target="_blank" rel="noopener noreferrer"><span class="pill">${escape(resource.kind)}</span>${escape(resource.label)}</a>
    ${resource.direction ? `<p class="hint">${lessonText(resource.direction)}</p>` : ""}
  </li>`).join("")}</ul>`;
}

function sessionRows(days, selected) {
  return `<ul class="session-list">${days.map(day => {
    const done = recordFor(day).completed;
    const locked = !accessible(day);
    const active = selected?.id === day.id;
    const status = done ? "Completed" : locked ? "Locked" : "Available";
    const rowTitle = locked ? "Locked until the previous session is complete" : status;
    return `<li class="session-row"><button type="button" class="session-button ${done ? "done" : ""} ${active ? "active" : ""}" ${locked ? "disabled" : ""} data-day="${day.id}" title="${rowTitle}" ${active ? 'aria-current="step"' : ""}><span class="day-mark" aria-hidden="true">${done ? "✓" : locked ? "·" : day.id % 7 || 7}</span><span class="title">${escape(day.title)}</span><small>${locked ? "Locked" : timeLabel(day)}</small></button></li>`;
  }).join("")}</ul>`;
}

function summaryCards(day) {
  const totals = summary(course.days);
  const week = day?.week ?? 52;
  const thisWeek = summary(course.days.filter(item => item.week === week));
  return `<dl class="metrics">
    <div class="metric"><dt>Course progress</dt><dd>${totals.count} <span>/ ${course.days.length} days</span></dd><progress aria-label="Course progress" max="${course.days.length}" value="${totals.count}"></progress></div>
    <div class="metric"><dt>Experience</dt><dd>${totals.xp.toLocaleString()} <span>XP earned</span></dd></div>
    <div class="metric"><dt>Week ${week} effort</dt><dd>${thisWeek.hours} <span>/ 17 hours</span></dd></div>
  </dl>`;
}

function feedbackMarkup(value) {
  if (!value) return "";
  const list = (label, items) => items.length ? `<strong>${label}</strong><ul>${items.map(item => `<li>${escape(item)}</li>`).join("")}</ul>` : "";
  return `<strong>Groq feedback · ${value.score}/100</strong><p>${escape(value.summary)}</p>${list("What worked", value.strengths)}${list("What to improve", value.gaps)}<p><strong>Next step</strong> ${escape(value.next_step)}</p>`;
}

function studyGuide(day) {
  const guide = day.guide;
  const shell = course.environments[platformId()].shell;
  return `<button class="btn text study-jump" type="button" data-action="resources">Go to focused resources</button>
    ${guide.setupCode ? `<details class="lesson-note" open><summary>Set up your practice folder</summary>
      <p>${lessonText(guide.setupNote)}</p>${codeBlock(guide.setupCode, shell)}</details>` : ""}
    <h3>What to understand</h3>
    <p>${lessonText(guide.concept)}</p>
    <div class="lesson-example"><h3>${day.kind === "lesson" ? "Worked example" : "What to aim for"}</h3>
      <p>${lessonText(guide.example)}</p>
      ${guide.terminalCode ? codeBlock(guide.terminalCode, shell) : ""}
      ${guide.exampleCode ? codeBlock(guide.exampleCode, guide.exampleLanguage ?? "Python") : ""}
      ${guide.expected ? codeBlock(guide.expected, "Expected output") : ""}
      ${guide.notes?.length ? `<ul class="lesson-list">${guide.notes.map(note => `<li>${lessonText(note)}</li>`).join("")}</ul>` : ""}
    </div>
    <h3 id="focused-resources" tabindex="-1">${day.kind === "review" || day.kind === "checkpoint" ? "Resources for after your first attempt" : "Focused resources"}</h3>
    ${day.kind === "lesson" ? '<p class="hint">Use the reading or the video to fill gaps in the worked example. Aim for about 15 minutes on the concept.</p>' : ""}
    ${linkRows(day.resources.filter((item, index, list) => list.findIndex(resource => resource.url === item.url) === index))}`;
}

function codeBlock(text, label) {
  return `<figure class="lesson-code"><figcaption>${escape(label)}</figcaption><pre><code>${lessonText(text)}</code></pre></figure>`;
}

function practiceGuide(day) {
  const guide = day.guide;
  const timedSteps = day.kind === "lesson" ? day.steps.filter(([label]) => label === "Practice" || label === "Prove") : day.steps;
  return `<h3>Your task</h3>${guide.practice ? `<p>${escape(day.goal)}</p>` : ""}
    ${guide.practice ? `<ol class="lesson-list">${guide.practice.map(item => `<li>${lessonText(item)}</li>`).join("")}</ol>` : ""}
    <ol class="steps">${timedSteps.map(([label, description, minutes]) => `<li class="step"><strong>${escape(label)}</strong><span>${minutes} min</span><p>${lessonText(description)}</p></li>`).join("")}</ol>
    ${guide.hint ? `<details class="lesson-note"><summary>Get a hint</summary><p>${lessonText(guide.hint)}</p></details>` : ""}`;
}

function lesson(day) {
  const record = recordFor(day);
  const done = Boolean(record.completed);
  const stage = selectedStage?.day === day.id ? selectedStage.value : record.answer ? "evidence" : "learn";
  const stages = [["learn", day.kind === "review" || day.kind === "checkpoint" ? "Prepare" : "Learn"], ["practice", "Practice"], ["evidence", "Submit evidence"]];
  return `<section class="panel" id="lesson" aria-labelledby="lesson-heading" data-lesson="${day.id}">
    <div class="panel-header"><div><div class="eyebrow">${escape(day.track)}</div><h2 id="lesson-heading" tabindex="-1">Guided session</h2></div><div class="lesson-meta"><span class="pill">${timeLabel(day)}</span><a class="pill platform-link" href="#settings" aria-label="Study environment: ${escape(course.environments[platformId()].label)}. Change in Settings">${escape(course.environments[platformId()].label)}</a></div></div>
    <p class="encouragement">${escape(day.encouragement)}</p>
    <div class="lesson-stages" role="group" aria-label="Session steps">${stages.map(([id, label]) =>
      `<button type="button" class="btn" data-stage="${id}" aria-controls="stage-${id}" ${id === stage ? 'aria-current="step"' : ""}>${label}</button>`).join("")}</div>
    <section id="stage-learn" class="study-stage" data-stage-panel="learn" aria-label="Lesson and resources" ${stage === "learn" ? "" : "hidden"}>
      ${studyGuide(day)}
      <button class="btn primary stage-next" type="button" data-stage="practice">Continue to practice</button>
    </section>
    <section id="stage-practice" class="study-stage" data-stage-panel="practice" aria-label="Practice task" ${stage === "practice" ? "" : "hidden"}>
      ${practiceGuide(day)}
      <button class="btn primary stage-next" type="button" data-stage="evidence">Continue to evidence</button>
    </section>
    <section id="stage-evidence" class="study-stage" data-stage-panel="evidence" aria-labelledby="assess-heading" ${stage === "evidence" ? "" : "hidden"}>
      <h3 id="assess-heading">Show your work</h3>
      <form id="evidence-form">
        <label for="answer" class="form-label">Your evidence</label>
        <textarea id="answer" minlength="20" maxlength="12000" aria-describedby="answer-hint" placeholder="Code, observed results, and what you learned…" ${done ? "readonly" : ""}>${escape(record.answer)}</textarea>
        <p class="hint" id="answer-hint">${escape(day.guide.evidence ?? day.answerHint)} Your draft saves in this browser.</p>
        ${done ? "" : `<button class="btn" id="review" type="button" ${canReview(day, record) ? "" : "disabled"}>${pending.has(day.id) ? "Reviewing…" : "Get optional Groq feedback"}</button>
          <p class="hint" id="review-hint">${reviewEnabled ? "Groq reviews the evidence and rubric you send and suggests improvements. Use synthetic examples and remove keys or private data." : "Set GROQ_API_KEY in your environment or in .env to enable optional feedback."}</p>`}
        <div class="feedback" id="feedback" role="status" aria-live="polite">${reviewErrors.has(day.id) ? `<p class="error">${escape(reviewErrors.get(day.id))}</p>` : feedbackMarkup(record.feedback)}</div>
        <fieldset class="self-check">
          <legend>Your self-check</legend>
          <p class="hint">Tick a box when your evidence above shows it. After you add at least 20 characters of evidence and tick each box, choose Complete session to unlock the next day.</p>
          <div class="criteria">
          ${day.criteria.map((criterion, index) => `<label class="check"><input type="checkbox" data-check="${index}" ${record.checks[index] ? "checked" : ""} ${done ? "disabled" : ""}><span>${escape(criterion)}</span></label>`).join("")}
          </div>
        </fieldset>
        ${done ? `<p class="info">✓ Completed · +${day.units} XP</p>
          ${currentDay() ? `<button type="button" class="btn primary" data-day="${currentDay().id}">Continue current session</button>` : '<a class="btn primary" href="#progress">View course progress</a>'}` : `<div class="actions">
          <button class="btn primary" id="complete" type="submit" ${readyToComplete(record) ? "" : "disabled"}>Complete session · +${day.units} XP</button>
        </div>`}
      </form>
    </section>
  </section>`;
}

function todayView(day) {
  if (!day) {
    return `<div class="page-intro"><p class="eyebrow">Course complete</p><h1>Quest complete</h1><p class="subtext">You finished the curriculum and the capstone defense.</p></div>${summaryCards()}<a class="btn primary" href="#progress">View your evidence</a>`;
  }
  const level = course.levels[day.level - 1];
  const thisWeek = course.weeks[day.week - 1];
  const days = course.days.filter(item => item.week === day.week);
  const checkpoint = days.at(-1);
  const selectedDone = Boolean(recordFor(day).completed);
  return `<div class="page-intro"><p class="eyebrow">Training dashboard</p><h1>${selectedDone ? "Session review" : "Your next move"}</h1><p class="subtext">Forward Deployed Engineering, one session at a time.</p></div>
      <section class="hero" aria-labelledby="focus-title">
        <div class="hero-body"><span class="pill">Level ${day.level} · Week ${day.week} · Day ${day.id}</span>
        <h2 id="focus-title">${escape(day.title)}</h2><p>${escape(day.goal)}</p>
        <div class="hero-actions"><button class="btn primary" type="button" data-action="start">${selectedDone ? "Review evidence" : recordFor(day).answer ? "Resume session" : "Start session"}</button><button class="btn text" type="button" data-action="focus" aria-pressed="false">Focus mode</button></div></div>
        <div class="hero-art" aria-hidden="true"><div class="hero-emblem">&lt;/&gt;</div></div>
      </section>
      ${summaryCards(day)}
      <div class="dashboard">
        ${lesson(day)}
        <aside aria-label="Weekly plan">
          <section class="panel"><div class="panel-header"><div><p class="eyebrow">Week ${day.week} · ${escape(level.title)}</p><h2>${escape(thisWeek.title)}</h2></div></div>${sessionRows(days, day)}</section>
          <section class="panel"><div class="panel-header"><div><p class="eyebrow">End of week</p><h2>Assessment</h2></div></div><p class="subtext">${escape(checkpoint.title)}</p><p class="hint">${escape(day.acceptanceTarget)}</p></section>
        </aside>
      </div>`;
}

function mapView() {
  const active = currentDay();
  const levels = course.levels.filter(level => filter === "all" || level.number === active?.level ||
    (filter === "done" && course.days.filter(day => day.level === level.number).every(day => recordFor(day).completed))
  ).filter(level => filter !== "done" || course.days.filter(day => day.level === level.number).every(day => recordFor(day).completed));
  return `<div class="page-intro"><p class="eyebrow">52 weeks · 17 hours per week</p><h1>Level map</h1><p class="subtext">Preview the full year. Complete the current assessment to unlock the next session.</p></div>
    <div class="filters" aria-label="Filter levels">${[["all", "All levels"], ["active", "Current level"], ["done", "Completed"]].map(([value, label]) => `<button type="button" class="btn" data-filter="${value}" aria-pressed="${filter === value}">${label}</button>`).join("")}</div>
    <div class="cards">${levels.map(level => {
      const days = course.days.filter(day => day.level === level.number);
      const weeks = course.weeks.filter(week => week.level === level.number);
      const numberDone = summary(days).count;
      const current = active?.level === level.number;
      const status = numberDone === days.length ? "Completed" : current ? "In progress" : "Locked";
      return `<article class="card ${current ? "active" : ""}"><span class="pill">Level ${level.number} · ${status}</span><h2>${escape(level.title)}</h2><p>${escape(level.description)}</p><details><summary>Weeks ${weeks[0].number}–${weeks.at(-1).number} · ${numberDone}/${days.length} complete</summary>
        ${weeks.map(week => `<details class="week-details"><summary>Week ${week.number} · ${escape(week.title)}</summary>${sessionRows(days.filter(day => day.week === week.number), active)}</details>`).join("")}
      </details></article>`;
    }).join("")}</div>${levels.length ? "" : '<p class="subtext">No levels match this filter.</p>'}`;
}

function progressView() {
  const done = course.days.filter(day => recordFor(day).completed).reverse();
  return `<div class="page-intro"><p class="eyebrow">Your work</p><h1>Progress</h1><p class="subtext">Review what you proved and back up your browser progress.</p></div>
    ${summaryCards(currentDay())}
    <div class="stack">
      <section class="panel"><div class="panel-header"><h2>Completed sessions</h2></div>
      ${done.length ? `<ul class="progress-list">${done.map(day => `<li class="progress-item"><a href="#day-${day.id}">${escape(day.title)}</a><time datetime="${escape(recordFor(day).completed)}">${dateLabel(recordFor(day).completed)}</time></li>`).join("")}</ul>` : '<p class="subtext">Your completed sessions will appear here.</p>'}</section>
      <div><section class="panel"><div class="panel-header"><h2>Project milestones</h2></div><ul class="progress-list">${course.semesters.map(semester => {
        const days = course.days.filter(day => day.semester === semester.number);
        return `<li class="progress-item"><span>${escape(semester.project)}</span><small>${recordFor(days.at(-1)).completed ? "Earned" : "Pending"}</small></li>`;
      }).join("")}</ul></section>
      <section class="panel"><div class="panel-header"><h2>Progress backup</h2></div><p class="hint">Progress and evidence are stored in this browser. Import adds missing progress and preserves saved work.</p><div class="actions"><button type="button" class="btn" data-action="export">Export backup</button><button type="button" class="btn" data-action="import">Import backup</button></div><input hidden type="file" accept=".json,application/json" aria-label="Import progress backup" id="import-file"></section></div>
    </div>`;
}

function libraryView() {
  return `<div class="page-intro"><p class="eyebrow">Course references</p><h1>Resources</h1><p class="subtext">Find the original reference for a skill or tool.</p></div>
    <section class="panel"><label class="form-label" for="resource-search">Search resources</label><input id="resource-search" class="search" type="search" autocomplete="off" placeholder="Try Python, SQL, or testing"><div id="resources-results">${linkRows(course.library)}</div></section>`;
}

function environmentSummary() {
  const profile = course.environments[platformId()];
  return `Showing ${profile.label} commands for ${profile.shell}.`;
}

function settingsView() {
  const detected = detectPlatform();
  const automatic = detected ? `Browser detected ${course.environments[detected].label}` : "No desktop OS detected. Defaults to Windows.";
  const options = [["auto", "Automatic", automatic], ...Object.entries(course.environments).map(([key, profile]) => [key, profile.label, profile.shell])];
  return `<div class="page-intro"><h1>Settings</h1><p class="subtext">Choose the operating system where you run the exercises.</p></div>
    <section class="panel settings-panel"><fieldset class="environment-options"><legend>Study environment</legend>
      ${options.map(([key, label, description]) => `<label class="environment-option"><input type="radio" name="study-platform" value="${key}" ${key === platformPreference ? "checked" : ""}><span><strong>${escape(label)}</strong><small>${escape(description)}</small></span></label>`).join("")}
      </fieldset><p class="hint" id="environment-summary" role="status">${escape(environmentSummary())}</p><a class="btn" href="#today">Back to today</a></section>`;
}

function render(scroll = false) {
  const route = location.hash.slice(1);
  const dayMatch = /^day-(\d+)$/.exec(route);
  const requested = dayMatch ? course.days[Number(dayMatch[1]) - 1] : null;
  const name = Object.hasOwn(routeNames, route) ? route : "today";
  const active = currentDay();
  const selected = accessible(requested) ? requested : active;
  if (dayMatch && !accessible(requested)) {
    history.replaceState(null, "", "#today");
    notice("Complete the previous sessions to unlock that day.");
  }
  if (name !== "today") focusMode = false;
  document.body.classList.toggle("focus-mode", focusMode);
  document.querySelector("#crumb").textContent = routeNames[name];
  document.querySelector("#groq-status").textContent = reviewEnabled ? "Groq feedback ready" : "Local workspace";
  document.querySelector("#groq-status").classList.toggle("ready", reviewEnabled);
  const track = course.semesters[(active?.semester ?? 4) - 1];
  document.querySelector("#side-track").textContent = track.title;
  document.querySelector("#side-track-detail").textContent = track.project;
  document.querySelectorAll("[data-nav]").forEach(link => {
    if (link.dataset.nav === name) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  const view = {today: () => todayView(selected), map: mapView, progress: progressView, library: libraryView, settings: settingsView}[name];
  main.innerHTML = view();
  const focusButton = main.querySelector('[data-action="focus"]');
  if (focusButton && focusMode) {
    focusButton.setAttribute("aria-pressed", "true");
    focusButton.textContent = "Exit focus mode";
  }
  if (scroll) {
    main.focus({preventScroll: true});
    window.scrollTo({top: 0});
  }
}

function readyToComplete(record) {
  return record.answer.trim().length >= 20 && record.checks.every(Boolean);
}

function canReview(day, record) {
  return reviewEnabled && !pending.has(day.id) && record.answer.trim().length >= 20;
}

function updateButtons(day) {
  const completeButton = main.querySelector("#complete");
  const reviewButton = main.querySelector("#review");
  if (completeButton) completeButton.disabled = !readyToComplete(recordFor(day));
  if (reviewButton) {
    reviewButton.disabled = !canReview(day, recordFor(day));
    reviewButton.textContent = pending.has(day.id) ? "Reviewing…" : "Get optional Groq feedback";
  }
}

function visibleDay() {
  const id = Number(main.querySelector("[data-lesson]")?.dataset.lesson);
  return course.days[id - 1];
}

function jumpToLesson() {
  const heading = main.querySelector("#lesson-heading");
  heading?.focus({preventScroll: true});
  main.querySelector("#lesson")?.scrollIntoView({block: "start"});
}

function showStage(value) {
  const day = visibleDay();
  if (!day) return;
  selectedStage = {day: day.id, value};
  main.querySelectorAll("[data-stage-panel]").forEach(panel => { panel.hidden = panel.dataset.stagePanel !== value; });
  main.querySelectorAll(".lesson-stages [data-stage]").forEach(button => {
    if (button.dataset.stage === value) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  jumpToLesson();
}

async function requestReview(day) {
  const record = recordFor(day);
  if (!canReview(day, record)) return;
  const answer = record.answer;
  pending.add(day.id);
  reviewErrors.delete(day.id);
  updateButtons(day);
  const feedback = main.querySelector("#feedback");
  if (feedback) feedback.textContent = "Reviewing your evidence…";
  try {
    const response = await fetch("/api/review", {
      method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({day: day.id, answer}),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    if (!validateFeedback(result)) throw new Error("The review did not return valid feedback.");
    if (recordFor(day).answer === answer) {
      state.records[day.id] = {...recordFor(day), feedback: result};
      store();
    }
  } catch (error) {
    if (recordFor(day).answer === answer) reviewErrors.set(day.id, error.message || "Could not get feedback.");
  } finally {
    pending.delete(day.id);
    if (visibleDay()?.id === day.id) {
      updateButtons(day);
      main.querySelector("#feedback").innerHTML = reviewErrors.has(day.id)
        ? `<p class="error">${escape(reviewErrors.get(day.id))}</p>` : feedbackMarkup(recordFor(day).feedback);
    }
  }
}

function exportBackup() {
  const file = new Blob([JSON.stringify({version: 1, records: state.records}, null, 2)], {type: "application/json"});
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "fde-quest-progress.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  notice("Progress backup exported.");
}

async function importBackup(file) {
  if (!file) return;
  try {
    if (file.size > 40_000_000) throw new Error("This backup file is too large.");
    const incoming = cleanBackup(JSON.parse(await file.text()));
    for (const day of course.days) {
      const entry = incoming[day.id];
      if (!entry) continue;
      const existing = state.records[day.id];
      if (!existing || (!existing.completed && entry.completed) || (!existing.completed && !existing.answer.trim())) {
        state.records[day.id] = entry;
      }
    }
    store();
    render();
    if (savingAvailable) notice("Progress backup imported.");
  } catch (error) {
    notice(error.message || "This backup could not be imported.");
  }
}

main.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled || !course) return;
  if (button.dataset.day) goToDay(Number(button.dataset.day));
  if (button.dataset.filter) {
    filter = button.dataset.filter;
    render();
    main.querySelector(`[data-filter="${filter}"]`).focus();
  }
  if (button.dataset.action === "start") jumpToLesson();
  if (button.dataset.action === "resources") {
    const heading = main.querySelector("#focused-resources");
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: "start"});
  }
  if (button.dataset.stage) showStage(button.dataset.stage);
  if (button.dataset.action === "focus") {
    focusMode = !focusMode;
    render();
    if (focusMode) jumpToLesson();
    else main.querySelector('[data-action="focus"]').focus();
  }
  if (button.id === "review") requestReview(visibleDay());
  if (button.dataset.action === "export") exportBackup();
  if (button.dataset.action === "import") main.querySelector("#import-file").click();
});

main.addEventListener("input", event => {
  const input = event.target;
  if (input.id === "resource-search") {
    const query = input.value.toLowerCase().trim();
    const results = course.library.filter(resource => (!resource.platform || resource.platform === platformId()) && resource.label.toLowerCase().includes(query));
    main.querySelector("#resources-results").innerHTML = results.length ? linkRows(results) : '<p class="subtext">No matching resources.</p>';
  }
  if (input.id !== "answer" && input.dataset.check === undefined) return;
  const day = visibleDay();
  const record = recordFor(day);
  if (record.completed) return;
  if (input.id === "answer") {
    record.answer = input.value;
    record.feedback = null;
    reviewErrors.delete(day.id);
    main.querySelector("#feedback").textContent = pending.has(day.id) ? "Reviewing an earlier draft…" : "";
  } else {
    record.checks[Number(input.dataset.check)] = input.checked;
  }
  state.records[day.id] = record;
  store();
  updateButtons(day);
});

main.addEventListener("change", event => {
  if (event.target.id === "import-file") importBackup(event.target.files[0]);
  if (event.target.name === "study-platform") {
    platformPreference = readPlatform(event.target.value);
    main.querySelector("#environment-summary").textContent = environmentSummary();
    try {
      localStorage.setItem(PLATFORM_KEY, platformPreference);
    } catch {
      notice("This browser could not save your environment setting.");
    }
  }
});

main.addEventListener("submit", event => {
  if (event.target.id !== "evidence-form") return;
  event.preventDefault();
  const day = visibleDay();
  const record = recordFor(day);
  if (!readyToComplete(record) || record.completed || currentDay()?.id !== day.id) return;
  record.completed = new Date().toISOString();
  state.records[day.id] = record;
  store();
  const next = currentDay();
  notice(`Session complete. +${day.units} XP.${next && next.level > day.level ? " New level unlocked." : ""}`);
  const hash = "#today";
  if (location.hash === hash) render(true);
  else location.hash = hash;
});

window.addEventListener("hashchange", () => { if (course) render(true); });
window.addEventListener("storage", event => {
  if (event.key === PLATFORM_KEY && course) {
    platformPreference = readPlatform(event.newValue);
    render();
    return;
  }
  if (event.key !== STORAGE_KEY || !course || !event.newValue) return;
  try {
    state.records = cleanBackup({version: 1, records: JSON.parse(event.newValue).records});
    render();
  } catch {
    notice("The browser could not load progress from another tab.");
  }
});

async function boot() {
  try {
    const response = await fetch("/api/course");
    if (!response.ok) throw new Error("The course endpoint did not load.");
    course = await response.json();
    try {
      platformPreference = readPlatform(localStorage.getItem(PLATFORM_KEY));
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) state.records = cleanBackup({version: 1, records: JSON.parse(saved).records});
    } catch {
      notice("Saved progress could not be loaded. You can import a backup from Progress.");
    }
    try {
      const statusResponse = await fetch("/api/status");
      if (statusResponse.ok) {
        const status = await statusResponse.json();
        reviewEnabled = status.groq;
        model = status.model;
        document.querySelector("#groq-status").title = reviewEnabled ? "Configured model: " + model : "Groq can be configured in .env";
      }
    } catch {
      // The course runs without evaluator status.
    }
    render();
  } catch {
    main.innerHTML = '<h1>Course unavailable</h1><p class="subtext">Start the local server, then reload this page.</p>';
  }
}

boot();
