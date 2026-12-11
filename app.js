"use strict";

const vocabulary = [
  { id: "book", article: "le", noun: "livre", color: "bleu", hex: "#3f7bd4", italian: "il libro blu" },
  { id: "hat", article: "le", noun: "chapeau", color: "rouge", hex: "#d84a5c", italian: "il cappello rosso" },
  { id: "phone", article: "le", noun: "téléphone", color: "violet", hex: "#8a63c7", italian: "il telefono viola" },
  { id: "scarf", article: "l’", noun: "écharpe", color: "verte", hex: "#48a878", italian: "la sciarpa verde" },
  { id: "camera", article: "l’", noun: "appareil photo", color: "jaune", hex: "#e4b943", italian: "la macchina fotografica gialla" }
];

const extraColors = [
  { color: "orange", hex: "#e78542" },
  { color: "rose", hex: "#d66e9e" },
  { color: "blanc", hex: "#e8e7dd" },
  { color: "noir", hex: "#343744" }
];

const state = {
  player: "Explorateur",
  learned: new Set(),
  score: 0,
  round: 0,
  attempts: 0,
  locked: false,
  sound: true,
  order: []
};

const screens = [...document.querySelectorAll(".screen")];
const scorePill = document.getElementById("scorePill");
const scoreValue = document.getElementById("scoreValue");
const vocabularyGrid = document.getElementById("vocabularyGrid");
const learnCount = document.getElementById("learnCount");
const learnHint = document.getElementById("learnHint");
const startMissionButton = document.getElementById("startMissionButton");
const objectsGrid = document.getElementById("objectsGrid");
const suitcase = document.getElementById("suitcase");
const feedback = document.getElementById("feedback");
const targetPhrase = document.getElementById("targetPhrase");
const missionProgress = document.getElementById("missionProgress");
const roundLabel = document.getElementById("roundLabel");
const toast = document.getElementById("toast");

function phrase(item) {
  return `${item.article}${item.article === "l’" ? "" : " "}${item.noun} ${item.color}`;
}

function itemSVG(id) {
  const common = `viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"`;
  const shapes = {
    book: `<rect x="22" y="18" width="72" height="88" rx="8" fill="currentColor"/><path d="M37 18v88M49 38h29M49 49h22" stroke="#fff" stroke-opacity=".72" stroke-width="5" stroke-linecap="round"/><path d="M94 26h6v72c0 5-4 8-8 8" stroke="#101927" stroke-opacity=".42" stroke-width="5"/>`,
    hat: `<path d="M31 70c2-29 12-45 30-45s29 16 31 45" fill="currentColor"/><path d="M19 72c0-7 6-12 13-12h57c9 0 16 5 16 12s-7 12-16 12H34c-9 0-15-5-15-12z" fill="currentColor"/><path d="M39 59h47" stroke="#fff" stroke-opacity=".72" stroke-width="7"/><path d="M44 30c9 12 28 17 42 13" stroke="#101927" stroke-opacity=".28" stroke-width="4" stroke-linecap="round"/>`,
    phone: `<rect x="31" y="10" width="58" height="100" rx="12" fill="currentColor"/><rect x="38" y="23" width="44" height="67" rx="4" fill="#dce8f4" fill-opacity=".82"/><circle cx="60" cy="100" r="5" fill="#fff" fill-opacity=".75"/><path d="M51 17h18" stroke="#fff" stroke-opacity=".62" stroke-width="3" stroke-linecap="round"/>`,
    scarf: `<path d="M28 17c24 13 44 14 65 0l-4 49c-2 17-11 24-27 21l-10-2-8 25-18-6 10-34c5-16-2-30-8-53z" fill="currentColor"/><path d="M36 37c17 10 34 10 53 0M36 55c18 10 34 10 52 0" stroke="#fff" stroke-opacity=".42" stroke-width="5"/><path d="M29 102l-3 8m11-6-2 9m47-29 1 11m9-14 3 10" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`,
    camera: `<rect x="15" y="35" width="90" height="63" rx="12" fill="currentColor"/><path d="M36 35l8-14h28l9 14" fill="currentColor"/><circle cx="62" cy="66" r="23" fill="#172238" fill-opacity=".9"/><circle cx="62" cy="66" r="15" fill="#bcd6e9" fill-opacity=".75"/><circle cx="67" cy="61" r="5" fill="#fff" fill-opacity=".72"/><rect x="84" y="44" width="11" height="7" rx="3" fill="#fff" fill-opacity=".72"/>`
  };
  return `<svg ${common}>${shapes[id]}</svg>`;
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showScreen(name) {
  screens.forEach(screen => {
    const active = screen.id === `screen-${name}`;
    screen.hidden = !active;
    screen.classList.toggle("active", active);
  });
  scorePill.hidden = !["mission", "result"].includes(name);
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.title = name === "home" ? "Mission Paris" : `Mission Paris · ${name.charAt(0).toUpperCase() + name.slice(1)}`;
}

function updatePlayerName() {
  document.querySelectorAll("[data-player]").forEach(element => {
    element.textContent = state.player;
  });
}

function speak(text, after = null) {
  if (!state.sound || !("speechSynthesis" in window)) {
    if (after) after();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 0.78;
  utterance.pitch = 1.08;
  const voices = window.speechSynthesis.getVoices();
  const frenchVoice = voices.find(voice => voice.lang.toLowerCase().startsWith("fr"));
  if (frenchVoice) utterance.voice = frenchVoice;
  if (after) utterance.onend = after;
  window.speechSynthesis.speak(utterance);
}

function tone(kind = "good") {
  if (!state.sound || !("AudioContext" in window || "webkitAudioContext" in window)) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const context = new AudioCtx();
  const notes = kind === "good" ? [523.25, 659.25, 783.99] : [220, 196];
  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind === "good" ? "sine" : "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, context.currentTime + index * .11);
    gain.gain.linearRampToValueAtTime(.08, context.currentTime + index * .11 + .02);
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + index * .11 + .34);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(context.currentTime + index * .11);
    oscillator.stop(context.currentTime + index * .11 + .36);
  });
  setTimeout(() => context.close(), 900);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2400);
}

function renderVocabulary() {
  vocabularyGrid.innerHTML = "";
  vocabulary.forEach((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `vocab-card${state.learned.has(item.id) ? " seen" : ""}`;
    card.style.setProperty("--item-color", item.hex);
    card.setAttribute("aria-label", `Ascolta ${phrase(item)}`);
    card.innerHTML = `
      <span class="vocab-visual">${itemSVG(item.id)}</span>
      <small>Mot ${String(index + 1).padStart(2, "0")}</small>
      <strong>${phrase(item)}</strong>
      <span class="translation">${item.italian}</span>
      <span class="vocab-listen"><span>▶</span><span>Écouter</span></span>`;
    card.addEventListener("click", () => learnWord(item, card));
    vocabularyGrid.appendChild(card);
  });
}

function learnWord(item, card) {
  const firstTime = !state.learned.has(item.id);
  state.learned.add(item.id);
  card.classList.add("seen");
  card.animate([{ transform: "translateY(-3px) scale(1)" }, { transform: "translateY(-3px) scale(1.025)" }, { transform: "translateY(-3px) scale(1)" }], { duration: 450 });
  speak(phrase(item));
  if (firstTime) updateLearningProgress();
}

function updateLearningProgress() {
  const count = state.learned.size;
  learnCount.textContent = count;
  const missing = vocabulary.length - count;
  startMissionButton.disabled = missing !== 0;
  if (missing === 0) {
    learnHint.textContent = "Parfait! La valigia è pronta.";
    tone("good");
  } else {
    learnHint.textContent = `Scopri ancora ${missing} ${missing === 1 ? "parola" : "parole"}`;
  }
}

function startMission() {
  state.score = 0;
  state.round = 0;
  state.attempts = 0;
  state.locked = false;
  state.order = shuffle(vocabulary);
  scoreValue.textContent = "0";
  showScreen("mission");
  renderRound();
}

function makeOptions(target) {
  const sameItemWrongColor = { ...target, ...extraColors[Math.floor(Math.random() * extraColors.length)], decoy: true };
  const others = shuffle(vocabulary.filter(item => item.id !== target.id)).slice(0, 2);
  return shuffle([target, sameItemWrongColor, ...others]);
}

function renderRound() {
  state.attempts = 0;
  state.locked = false;
  feedback.className = "feedback";
  feedback.textContent = "";
  const target = state.order[state.round];
  targetPhrase.textContent = phrase(target);
  roundLabel.textContent = `Objet ${state.round + 1} sur ${vocabulary.length}`;
  missionProgress.style.width = `${(state.round / vocabulary.length) * 100}%`;
  objectsGrid.innerHTML = "";

  makeOptions(target).forEach((item, index) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "object-card";
    card.draggable = true;
    card.dataset.id = item.id;
    card.dataset.color = item.color;
    card.style.setProperty("--item-color", item.hex);
    card.setAttribute("aria-label", `Scelta ${index + 1}: ${phrase(item)}`);
    card.innerHTML = `${itemSVG(item.id)}<small>Objet ${String(index + 1).padStart(2, "0")}</small>`;
    card.addEventListener("click", () => checkAnswer(item, card));
    card.addEventListener("dragstart", event => {
      card.classList.add("dragging");
      event.dataTransfer.setData("text/plain", JSON.stringify({ id: item.id, color: item.color }));
      event.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));
    objectsGrid.appendChild(card);
  });

  setTimeout(() => speak(phrase(target)), 470);
}

function checkAnswer(selection, card = null) {
  if (state.locked) return;
  const target = state.order[state.round];
  state.attempts += 1;
  const correct = selection.id === target.id && selection.color === target.color;

  if (correct) {
    state.locked = true;
    const gained = state.attempts === 1 ? 200 : 120;
    state.score += gained;
    scoreValue.textContent = state.score;
    card?.classList.add("correct");
    suitcase.classList.add("received");
    feedback.className = "feedback good show";
    feedback.innerHTML = `<strong>Très bien!</strong> +${gained} points. Hai trovato ${phrase(target)}.`;
    tone("good");
    setTimeout(() => suitcase.classList.remove("received"), 650);
    setTimeout(() => {
      state.round += 1;
      if (state.round >= vocabulary.length) finishMission();
      else renderRound();
    }, 1450);
  } else {
    card?.classList.add("wrong");
    setTimeout(() => card?.classList.remove("wrong"), 500);
    feedback.className = "feedback try show";
    feedback.innerHTML = `<strong>Presque!</strong> Quasi. Guarda bene il colore e ascolta ancora.`;
    tone("try");
    setTimeout(() => speak(phrase(target)), 330);
  }
}

function finishMission() {
  missionProgress.style.width = "100%";
  document.getElementById("finalScore").textContent = state.score;
  showScreen("result");
  tone("good");
  launchConfetti();
  try {
    localStorage.setItem("missionParisLastPlayer", state.player);
    localStorage.setItem("missionParisBest", String(Math.max(state.score, Number(localStorage.getItem("missionParisBest") || 0))));
  } catch (_) { /* localStorage may be unavailable in private mode */ }
}

function launchConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  const context = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  context.scale(ratio, ratio);
  const colors = ["#e7b85c", "#d84a5c", "#315fa4", "#f2eee1", "#6bc48d"];
  const pieces = Array.from({ length: 130 }, () => ({
    x: Math.random() * window.innerWidth,
    y: -40 - Math.random() * window.innerHeight * .45,
    w: 5 + Math.random() * 8,
    h: 3 + Math.random() * 5,
    speed: 2 + Math.random() * 4,
    drift: -1.5 + Math.random() * 3,
    spin: Math.random() * Math.PI,
    spinSpeed: -.15 + Math.random() * .3,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  function draw() {
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    pieces.forEach(piece => {
      piece.y += piece.speed;
      piece.x += piece.drift;
      piece.spin += piece.spinSpeed;
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin);
      context.fillStyle = piece.color;
      context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
      context.restore();
    });
    frame += 1;
    if (frame < 240) requestAnimationFrame(draw);
    else context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }
  requestAnimationFrame(draw);
}

function resetExperience() {
  state.learned.clear();
  state.score = 0;
  state.round = 0;
  state.locked = false;
  scoreValue.textContent = "0";
  document.getElementById("playerName").value = "";
  renderVocabulary();
  updateLearningProgress();
  showScreen("home");
}

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    const destination = button.dataset.go;
    if (destination === "learn") renderVocabulary();
    showScreen(destination);
    if (destination === "name") setTimeout(() => document.getElementById("playerName").focus(), 450);
  });
});

document.querySelectorAll("[data-action='home']").forEach(button => button.addEventListener("click", resetExperience));

document.getElementById("nameForm").addEventListener("submit", event => {
  event.preventDefault();
  const field = document.getElementById("playerName");
  const cleaned = field.value.trim().replace(/\s+/g, " ").slice(0, 18);
  if (cleaned.length < 2) {
    document.getElementById("nameError").textContent = "Scrivi almeno due lettere.";
    field.focus();
    return;
  }
  document.getElementById("nameError").textContent = "";
  state.player = cleaned;
  updatePlayerName();
  showScreen("briefing");
  setTimeout(() => speak(`Bonjour ${state.player}. Je m’appelle Élise.`), 650);
});

startMissionButton.addEventListener("click", startMission);
document.getElementById("repeatPrompt").addEventListener("click", () => speak(phrase(state.order[state.round])));
document.getElementById("replayButton").addEventListener("click", startMission);
document.getElementById("printButton").addEventListener("click", () => window.print());

document.getElementById("soundButton").addEventListener("click", event => {
  state.sound = !state.sound;
  event.currentTarget.setAttribute("aria-pressed", String(state.sound));
  event.currentTarget.setAttribute("aria-label", state.sound ? "Disattiva suoni" : "Attiva suoni");
  document.getElementById("soundIcon").textContent = state.sound ? "♪" : "×";
  if (!state.sound && "speechSynthesis" in window) window.speechSynthesis.cancel();
  showToast(state.sound ? "Audio attivo" : "Audio disattivato");
});

suitcase.addEventListener("dragover", event => {
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  suitcase.classList.add("drag-over");
});
suitcase.addEventListener("dragleave", () => suitcase.classList.remove("drag-over"));
suitcase.addEventListener("drop", event => {
  event.preventDefault();
  suitcase.classList.remove("drag-over");
  try {
    const choice = JSON.parse(event.dataTransfer.getData("text/plain"));
    const card = [...objectsGrid.querySelectorAll(".object-card")].find(element => element.dataset.id === choice.id && element.dataset.color === choice.color);
    checkAnswer(choice, card);
  } catch (_) {
    showToast("Trascina una delle carte nella valigia.");
  }
});
suitcase.addEventListener("click", () => showToast("Trascina qui una carta oppure tocca direttamente l’oggetto."));

window.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r" && !document.getElementById("screen-mission").hidden) speak(phrase(state.order[state.round]));
});

renderVocabulary();
updateLearningProgress();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
