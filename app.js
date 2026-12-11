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
  musicStarted: false,
  passport: null,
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
const soundButton = document.getElementById("soundButton");
const fullscreenButton = document.getElementById("fullscreenButton");

let audioContext = null;
let musicMaster = null;
let effectsMaster = null;
let musicTimer = null;
let nextBarTime = 0;
let musicBar = 0;

const parisWaltz = [
  { bass: 146.83, chord: [293.66, 349.23, 440.00], melody: [587.33, 659.25, 698.46] },
  { bass: 110.00, chord: [277.18, 329.63, 392.00], melody: [659.25, 587.33, 554.37] },
  { bass: 130.81, chord: [261.63, 329.63, 392.00], melody: [523.25, 587.33, 659.25] },
  { bass: 98.00, chord: [293.66, 349.23, 392.00], melody: [587.33, 523.25, 493.88] },
  { bass: 116.54, chord: [233.08, 293.66, 349.23], melody: [466.16, 523.25, 587.33] },
  { bass: 110.00, chord: [277.18, 329.63, 392.00], melody: [554.37, 493.88, 440.00] },
  { bass: 146.83, chord: [293.66, 349.23, 440.00], melody: [587.33, 698.46, 659.25] },
  { bass: 110.00, chord: [277.18, 329.63, 392.00], melody: [587.33, 554.37, 523.25] }
];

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

function ensureAudioContext() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = new AudioCtx();
  musicMaster = audioContext.createGain();
  effectsMaster = audioContext.createGain();
  musicMaster.gain.value = state.sound ? .78 : 0;
  effectsMaster.gain.value = .9;
  musicMaster.connect(audioContext.destination);
  effectsMaster.connect(audioContext.destination);
  return audioContext;
}

function scheduleNote(frequency, start, duration, volume, type = "sine", destination = musicMaster) {
  if (!audioContext || !destination) return;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (type === "triangle") {
    oscillator.detune.setValueAtTime(-4, start);
    oscillator.detune.linearRampToValueAtTime(4, start + duration);
  }
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + .055);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
  oscillator.connect(envelope).connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + .04);
}

function scheduleWaltzBar(bar, start) {
  const beat = 60 / 84;
  scheduleNote(bar.bass, start, beat * .88, .036, "sine");
  bar.melody.forEach((note, index) => scheduleNote(note, start + beat * index, beat * .78, .019, "triangle"));
  [1, 2].forEach(beatIndex => {
    bar.chord.forEach(note => scheduleNote(note, start + beat * beatIndex, beat * .56, .0065, "sine"));
  });
}

function fillMusicQueue() {
  if (!audioContext || !state.sound || !state.musicStarted) return;
  const barLength = (60 / 84) * 3;
  while (nextBarTime < audioContext.currentTime + 3.2) {
    scheduleWaltzBar(parisWaltz[musicBar % parisWaltz.length], nextBarTime);
    nextBarTime += barLength;
    musicBar += 1;
  }
}

function startBackgroundMusic() {
  if (!state.sound) return;
  const context = ensureAudioContext();
  if (!context) {
    showToast("La musica non è supportata da questo browser.");
    return;
  }
  context.resume().catch(() => {});
  state.musicStarted = true;
  soundButton.dataset.music = "playing";
  musicMaster.gain.cancelScheduledValues(context.currentTime);
  musicMaster.gain.setValueAtTime(Math.max(.0001, musicMaster.gain.value), context.currentTime);
  musicMaster.gain.linearRampToValueAtTime(.78, context.currentTime + .45);
  if (!musicTimer) {
    nextBarTime = context.currentTime + .08;
    fillMusicQueue();
    musicTimer = window.setInterval(fillMusicQueue, 700);
  }
}

function pauseBackgroundMusic() {
  soundButton.dataset.music = "paused";
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (audioContext && musicMaster) {
    musicMaster.gain.cancelScheduledValues(audioContext.currentTime);
    musicMaster.gain.setValueAtTime(Math.max(.0001, musicMaster.gain.value), audioContext.currentTime);
    musicMaster.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + .3);
  }
}

function isFullscreen() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function updateFullscreenButton() {
  const active = isFullscreen();
  fullscreenButton.setAttribute("aria-pressed", String(active));
  fullscreenButton.setAttribute("aria-label", active ? "Esci dallo schermo intero" : "Attiva schermo intero");
  document.getElementById("fullscreenIcon").textContent = active ? "↙" : "⛶";
}

function requestFullscreen() {
  if (isFullscreen()) return;
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!request) {
    showToast("Su questo telefono usa «Aggiungi alla schermata Home» per la modalità a tutto schermo.");
    return;
  }
  try {
    const result = request.call(root);
    if (result?.catch) result.catch(() => showToast("Tocca il pulsante ⛶ per lo schermo intero."));
  } catch (_) {
    showToast("Tocca il pulsante ⛶ per lo schermo intero.");
  }
}

function toggleFullscreen() {
  if (!isFullscreen()) {
    requestFullscreen();
    return;
  }
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  if (exit) {
    const result = exit.call(document);
    if (result?.catch) result.catch(() => {});
  }
}

function activateImmersiveMode() {
  requestFullscreen();
  startBackgroundMusic();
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
  if (!state.sound) return;
  const context = ensureAudioContext();
  if (!context || !effectsMaster) return;
  context.resume().catch(() => {});
  const notes = kind === "good" ? [523.25, 659.25, 783.99] : [220, 196];
  notes.forEach((frequency, index) => {
    scheduleNote(frequency, context.currentTime + index * .11, .34, .075, kind === "good" ? "sine" : "triangle", effectsMaster);
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2400);
}

function localDateStamp(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatPassportDate(stamp) {
  const [year, month, day] = stamp.split("-");
  return `${day}.${month}.${year}`;
}

function newPassportCode() {
  if (window.crypto?.getRandomValues) {
    const value = window.crypto.getRandomValues(new Uint32Array(1))[0];
    return value.toString(36).toUpperCase().padStart(6, "0").slice(-6);
  }
  return Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, "0");
}

function createPassportData() {
  return {
    n: state.player,
    s: state.score,
    d: localDateStamp(),
    c: newPassportCode()
  };
}

function encodePassportData(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  let binary = "";
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodePassportData(token) {
  const base64 = token.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(token.length / 4) * 4, "=");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  const parsed = JSON.parse(new TextDecoder().decode(bytes));
  const name = String(parsed.n || "").trim().replace(/\s+/g, " ").slice(0, 18);
  const score = Number(parsed.s);
  const date = String(parsed.d || "");
  const code = String(parsed.c || "").toUpperCase();
  if (name.length < 2 || !Number.isFinite(score) || score < 0 || score > 1000 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^[A-Z0-9]{6}$/.test(code)) {
    throw new Error("Dati del passaporto non validi");
  }
  return { n: name, s: Math.round(score), d: date, c: code };
}

function passportMachineLine(data) {
  const safeName = data.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z]+/g, "<");
  return `MP<<${safeName}<<${data.c}<<${data.d.replace(/-/g, "")}`;
}

function buildPassportUrl(data) {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("passport", encodePassportData(data));
  return url.toString();
}

function populatePassport(data, mobile = false) {
  state.player = data.n;
  state.score = data.s;
  state.passport = data;
  updatePlayerName();
  const line = passportMachineLine(data);
  if (mobile) {
    document.getElementById("mobilePassportScore").textContent = `${data.s} points`;
    document.getElementById("mobilePassportDate").textContent = formatPassportDate(data.d);
    document.getElementById("mobilePassportCode").textContent = line;
  } else {
    document.getElementById("passportScore").textContent = `${data.s} points`;
    document.getElementById("passportMachineCode").textContent = line;
  }
}

function renderPassportQr(data) {
  const url = buildPassportUrl(data);
  document.getElementById("passportDirectLink").href = url;
  try {
    window.MissionQr.render(document.getElementById("passportQr"), url, {
      scale: 6,
      foreground: "#071326",
      background: "#ffffff"
    });
  } catch (_) {
    document.getElementById("passportQr").hidden = true;
    showToast("QR non disponibile: usa il collegamento al passaporto digitale.");
  }
}

function clearPassportUrl() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("passport")) return;
  url.searchParams.delete("passport");
  history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
}

function openPassportFromUrl() {
  const token = new URLSearchParams(window.location.search).get("passport");
  if (!token) return false;
  try {
    const data = decodePassportData(token);
    populatePassport(data, true);
    showScreen("passport");
    return true;
  } catch (_) {
    clearPassportUrl();
    showToast("Il QR code non contiene un passaporto valido.");
    return false;
  }
}

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function fitCanvasText(context, text, maxWidth, startingSize, family = "Georgia") {
  let size = startingSize;
  do {
    context.font = `600 ${size}px ${family}`;
    size -= 2;
  } while (context.measureText(text).width > maxWidth && size > 22);
}

function makePassportImage(data) {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1000;
  const context = canvas.getContext("2d");

  const background = context.createLinearGradient(0, 0, 1600, 1000);
  background.addColorStop(0, "#071326");
  background.addColorStop(1, "#030914");
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.shadowColor = "rgba(0,0,0,.45)";
  context.shadowBlur = 42;
  roundedRect(context, 70, 65, 1460, 870, 34);
  context.fillStyle = "#e9dfc5";
  context.fill();
  context.shadowBlur = 0;

  roundedRect(context, 70, 65, 525, 870, 34);
  const cover = context.createLinearGradient(70, 65, 595, 935);
  cover.addColorStop(0, "#982f43");
  cover.addColorStop(1, "#531321");
  context.fillStyle = cover;
  context.fill();

  context.strokeStyle = "rgba(232,201,132,.72)";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(332, 197, 50, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#e8c984";
  context.textAlign = "center";
  context.font = "600 30px Georgia";
  context.fillText("MP", 332, 208);
  context.font = "500 22px Arial";
  context.fillText("P A S S E P O R T", 332, 312);

  context.save();
  context.translate(332, 510);
  context.strokeStyle = "#e8c984";
  context.lineWidth = 7;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, -135); context.lineTo(-74, 145);
  context.moveTo(0, -135); context.lineTo(74, 145);
  context.moveTo(-44, 5); context.lineTo(44, 5);
  context.moveTo(-63, 76); context.lineTo(63, 76);
  context.moveTo(-98, 145); context.lineTo(98, 145);
  context.stroke();
  context.restore();

  context.font = "600 38px Georgia";
  context.fillText("MISSION PARIS", 332, 748);
  context.font = "600 14px Arial";
  context.fillText("RÉPUBLIQUE DES EXPLORATEURS", 332, 790);

  context.textAlign = "left";
  context.fillStyle = "#17233a";
  context.font = "500 23px Arial";
  context.fillText("MISSION PARIS  ·  PREMIÈRE AVENTURE", 665, 146);
  context.fillStyle = "#a72f43";
  context.fillRect(665, 174, 780, 7);

  const fields = [
    ["PRÉNOM", data.n],
    ["TITRE", "Petit explorateur de Paris"],
    ["MISSION", "La valise magique"],
    ["SCORE", `${data.s} points`],
    ["DATE", formatPassportDate(data.d)]
  ];
  fields.forEach(([label, value], index) => {
    const y = 265 + index * 112;
    context.fillStyle = "#92775d";
    context.font = "700 17px Arial";
    context.fillText(label, 685, y);
    context.fillStyle = "#17233a";
    fitCanvasText(context, value, 620, index === 0 ? 58 : 40);
    context.fillText(value, 685, y + 49);
  });

  context.save();
  context.translate(1287, 650);
  context.rotate(-.16);
  context.strokeStyle = "rgba(167,47,67,.78)";
  context.lineWidth = 7;
  context.beginPath();
  context.arc(0, 0, 116, 0, Math.PI * 2);
  context.stroke();
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, 96, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "rgba(167,47,67,.8)";
  context.textAlign = "center";
  context.font = "800 22px Arial";
  context.fillText("MISSION", 0, -45);
  context.font = "600 72px Georgia";
  context.fillText("01", 0, 25);
  context.font = "800 18px Arial";
  context.fillText("ACCOMPLIE", 0, 58);
  context.restore();

  context.fillStyle = "#17233a";
  context.font = "500 17px monospace";
  context.fillText(passportMachineLine(data), 665, 865);
  context.fillStyle = "#17447b";
  context.fillRect(665, 891, 260, 12);
  context.fillStyle = "#f4f0e5";
  context.fillRect(925, 891, 260, 12);
  context.fillStyle = "#d84a5c";
  context.fillRect(1185, 891, 260, 12);

  return canvas;
}

function downloadPassport(data = state.passport) {
  if (!data) return;
  const canvas = makePassportImage(data);
  const safeName = data.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "explorateur";
  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);

  function startDownload(href, revoke = null) {
    const link = document.createElement("a");
    link.download = `Passaporto-Mission-Paris-${safeName}.png`;
    link.href = href;
    if (isAppleMobile) link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (revoke) setTimeout(revoke, 60000);
    const message = isAppleMobile
      ? "L’immagine è aperta: tienila premuta per salvarla sul telefono."
      : "Passaporto PNG scaricato.";
    showToast(message);
    document.getElementById("downloadNote").textContent = message;
  }

  if (canvas.toBlob) {
    canvas.toBlob(blob => {
      if (!blob) {
        startDownload(canvas.toDataURL("image/png"));
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      startDownload(objectUrl, () => URL.revokeObjectURL(objectUrl));
    }, "image/png");
  } else {
    startDownload(canvas.toDataURL("image/png"));
  }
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
  state.passport = createPassportData();
  populatePassport(state.passport, false);
  renderPassportQr(state.passport);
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
  clearPassportUrl();
  state.learned.clear();
  state.score = 0;
  state.round = 0;
  state.locked = false;
  state.passport = null;
  scoreValue.textContent = "0";
  document.getElementById("playerName").value = "";
  renderVocabulary();
  updateLearningProgress();
  showScreen("home");
}

document.querySelectorAll("[data-go]").forEach(button => {
  button.addEventListener("click", () => {
    const destination = button.dataset.go;
    if (destination === "name") activateImmersiveMode();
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
document.getElementById("downloadPassportLocal").addEventListener("click", () => downloadPassport());
document.getElementById("downloadPhonePassport").addEventListener("click", () => downloadPassport());
document.getElementById("enterMissionButton").addEventListener("click", () => {
  clearPassportUrl();
  resetExperience();
});

fullscreenButton.addEventListener("click", () => {
  startBackgroundMusic();
  toggleFullscreen();
});

soundButton.addEventListener("click", event => {
  state.sound = !state.sound;
  event.currentTarget.setAttribute("aria-pressed", String(state.sound));
  event.currentTarget.setAttribute("aria-label", state.sound ? "Disattiva suoni" : "Attiva suoni");
  document.getElementById("soundIcon").textContent = state.sound ? "♫" : "×";
  if (state.sound) {
    startBackgroundMusic();
  } else {
    pauseBackgroundMusic();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }
  showToast(state.sound ? "Musica, voce ed effetti attivi" : "Audio disattivato");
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

document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

renderVocabulary();
updateLearningProgress();
updateFullscreenButton();
openPassportFromUrl();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js?v=4", { updateViaCache: "none" }).catch(() => {}));
}
