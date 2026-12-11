"use strict";

const ESCAPE_SECONDS = 12 * 60;
const FINAL_CODE = "3524";

const trainingGroups = [
  {
    icon: "👋",
    title: "Les salutations",
    subtitle: "Per salutare",
    words: [
      { fr: "Bonjour", it: "Ciao / Buongiorno" },
      { fr: "Bonsoir", it: "Buonasera" },
      { fr: "Au revoir", it: "Arrivederci" }
    ]
  },
  {
    icon: "🎨",
    title: "Les couleurs",
    subtitle: "Tre colori",
    words: [
      { fr: "Bleu", it: "Blu", swatch: "#368bd0" },
      { fr: "Blanc", it: "Bianco", swatch: "#f4f2e9" },
      { fr: "Rouge", it: "Rosso", swatch: "#e4535c" }
    ]
  },
  {
    icon: "🧳",
    title: "La valise",
    subtitle: "Tre oggetti",
    words: [
      { fr: "Le livre", it: "Il libro" },
      { fr: "Le chapeau", it: "Il cappello" },
      { fr: "Le téléphone", it: "Il telefono" }
    ]
  },
  {
    icon: "🚇",
    title: "Les nombres",
    subtitle: "Da uno a quattro",
    words: [
      { fr: "Un", it: "Uno" },
      { fr: "Deux", it: "Due" },
      { fr: "Trois", it: "Tre" },
      { fr: "Quatre", it: "Quattro" }
    ]
  }
];

const puzzles = [
  {
    id: "colors",
    location: "Pont Alexandre III",
    title: "Le drapeau secret",
    story: "Sul ponte c’è una targa colorata. Riproduci la sequenza francese per aprire la prima serratura.",
    tip: "Bleu, blanc, rouge: ascolta e scegli nello stesso ordine.",
    speech: "Bleu, blanc, rouge.",
    hint: "Inizia dal blu, continua con il bianco e termina con il rosso.",
    digit: "3"
  },
  {
    id: "suitcase",
    location: "Café de Paris",
    title: "La valise perdue",
    story: "La valigia di Élise contiene l’indizio successivo. Scegli l’oggetto esatto indicato sul biglietto.",
    tip: "Le livre rouge significa il libro rosso.",
    speech: "Trouve le livre rouge.",
    hint: "Livre significa libro. Cerca il libro di colore rouge, cioè rosso.",
    digit: "5"
  },
  {
    id: "greetings",
    location: "Place du Trocadéro",
    title: "Les mots de passe",
    story: "Due persone custodiscono la terza chiave. Usa il saluto giusto in entrambe le situazioni.",
    tip: "Bonjour quando incontri qualcuno; au revoir quando vai via.",
    speech: "Bonjour. Au revoir.",
    hint: "Prima stai incontrando il panettiere; nella seconda scena stai lasciando il café.",
    digit: "2"
  },
  {
    id: "metro",
    location: "Métro Bir-Hakeim",
    title: "Le plan du métro",
    story: "La mappa conduce all’ultima cifra. Leggi i due numeri francesi e scegli il biglietto corretto.",
    tip: "Deux è due. Quatre è quattro.",
    speech: "Deux, puis quatre.",
    hint: "Il primo numero è 2 e il secondo è 4: uniscili nello stesso ordine.",
    digit: "4"
  }
];

const state = {
  player: "Explorateur",
  score: 0,
  puzzleIndex: 0,
  digits: [],
  currentPenalty: 0,
  hintUsed: false,
  locked: false,
  greetingRound: 0,
  remaining: ESCAPE_SECONDS,
  timerId: null,
  startedAt: null,
  musicOn: true,
  volume: 0.72,
  musicStarted: false,
  passport: null,
  codeEntry: ""
};

const screens = [...document.querySelectorAll(".screen")];
const routeProgress = document.getElementById("routeProgress");
const timerPill = document.getElementById("timerPill");
const timerValue = document.getElementById("timerValue");
const trainingGroupsElement = document.getElementById("trainingGroups");
const puzzleContent = document.getElementById("puzzleContent");
const puzzleFeedback = document.getElementById("puzzleFeedback");
const hintButton = document.getElementById("hintButton");
const hintText = document.getElementById("hintText");
const musicButton = document.getElementById("musicButton");
const fullscreenButton = document.getElementById("fullscreenButton");
const toast = document.getElementById("toast");

let audioContext = null;
let musicGain = null;
let effectsGain = null;
let compressor = null;
let musicTimer = null;
let nextMusicTime = 0;
let musicBar = 0;

const musetteWaltz = [
  { bass: 146.83, chord: [293.66, 349.23, 440.00], melody: [587.33, 659.25, 698.46, 659.25, 587.33, 523.25] },
  { bass: 110.00, chord: [277.18, 329.63, 392.00], melody: [554.37, 659.25, 739.99, 698.46, 659.25, 554.37] },
  { bass: 130.81, chord: [261.63, 329.63, 392.00], melody: [523.25, 587.33, 659.25, 783.99, 739.99, 659.25] },
  { bass: 98.00, chord: [293.66, 349.23, 392.00], melody: [698.46, 659.25, 587.33, 523.25, 493.88, 587.33] },
  { bass: 146.83, chord: [293.66, 349.23, 440.00], melody: [587.33, 698.46, 880.00, 783.99, 698.46, 659.25] },
  { bass: 116.54, chord: [233.08, 293.66, 349.23], melody: [587.33, 523.25, 466.16, 523.25, 587.33, 698.46] },
  { bass: 110.00, chord: [277.18, 329.63, 392.00], melody: [739.99, 698.46, 659.25, 587.33, 554.37, 493.88] },
  { bass: 146.83, chord: [293.66, 349.23, 440.00], melody: [523.25, 587.33, 659.25, 698.46, 659.25, 587.33] }
];

function showScreen(name) {
  screens.forEach(screen => {
    const active = screen.id === `screen-${name}`;
    screen.hidden = !active;
    screen.classList.toggle("active", active);
  });
  document.body.dataset.screen = name;
  const timed = ["room", "code"].includes(name);
  routeProgress.hidden = !timed;
  timerPill.hidden = !timed;
  window.scrollTo({ top: 0, behavior: "smooth" });
  document.title = name === "home" ? "Mission Paris · Escape room" : `Mission Paris · ${name}`;
  updateRouteProgress();
}

function updatePlayerName() {
  document.querySelectorAll("[data-player]").forEach(element => {
    element.textContent = state.player;
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2800);
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[target]] = [copy[target], copy[index]];
  }
  return copy;
}

function ensureAudioContext() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = new AudioCtx();
  compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -19;
  compressor.knee.value = 20;
  compressor.ratio.value = 7;
  compressor.attack.value = 0.006;
  compressor.release.value = 0.22;
  musicGain = audioContext.createGain();
  effectsGain = audioContext.createGain();
  musicGain.gain.value = 0.0001;
  effectsGain.gain.value = 0.8;
  musicGain.connect(compressor);
  effectsGain.connect(compressor);
  compressor.connect(audioContext.destination);
  return audioContext;
}

function musicTarget() {
  return state.musicOn ? Math.max(0.0001, state.volume * 0.32) : 0.0001;
}

function scheduleSimpleTone(frequency, start, duration, volume, type = "sine", destination = effectsGain) {
  if (!audioContext || !destination) return;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.025);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

function scheduleAccordionNote(frequency, start, duration, volume) {
  if (!audioContext || !musicGain) return;
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(2450, start);
  filter.Q.value = 0.7;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.035);
  envelope.gain.setValueAtTime(volume * 0.9, Math.max(start + 0.04, start + duration - 0.08));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  filter.connect(envelope).connect(musicGain);
  [
    { type: "sawtooth", detune: -7, gain: 0.42 },
    { type: "triangle", detune: 6, gain: 0.72 }
  ].forEach(part => {
    const oscillator = audioContext.createOscillator();
    const partialGain = audioContext.createGain();
    oscillator.type = part.type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.detune.setValueAtTime(part.detune, start);
    partialGain.gain.value = part.gain;
    oscillator.connect(partialGain).connect(filter);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  });
}

function scheduleWaltzBar(bar, start) {
  const beat = 60 / 110;
  scheduleSimpleTone(bar.bass, start, beat * 0.78, 0.12, "sine", musicGain);
  [1, 2].forEach(beatIndex => {
    bar.chord.forEach(note => scheduleAccordionNote(note, start + beat * beatIndex, beat * 0.38, 0.024));
  });
  bar.melody.forEach((note, index) => {
    scheduleAccordionNote(note, start + index * beat / 2, beat * 0.43, index % 2 === 0 ? 0.052 : 0.044);
  });
}

function fillMusicQueue() {
  if (!audioContext || !state.musicStarted) return;
  const barLength = (60 / 110) * 3;
  while (nextMusicTime < audioContext.currentTime + 2.6) {
    scheduleWaltzBar(musetteWaltz[musicBar % musetteWaltz.length], nextMusicTime);
    nextMusicTime += barLength;
    musicBar += 1;
  }
}

function setMusicLevel(target = musicTarget(), duration = 0.25) {
  if (!audioContext || !musicGain) return;
  musicGain.gain.cancelScheduledValues(audioContext.currentTime);
  musicGain.gain.setValueAtTime(Math.max(0.0001, musicGain.gain.value), audioContext.currentTime);
  musicGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), audioContext.currentTime + duration);
}

function startMusic() {
  const context = ensureAudioContext();
  if (!context) {
    showToast("Questo browser non supporta la musica interattiva.");
    return;
  }
  context.resume().catch(() => {});
  if (!state.musicStarted) {
    state.musicStarted = true;
    nextMusicTime = context.currentTime + 0.08;
    fillMusicQueue();
    musicTimer = window.setInterval(fillMusicQueue, 650);
  }
  setMusicLevel();
}

function toggleMusic() {
  state.musicOn = !state.musicOn;
  musicButton.setAttribute("aria-pressed", String(state.musicOn));
  musicButton.setAttribute("aria-label", state.musicOn ? "Disattiva musica" : "Attiva musica");
  document.getElementById("musicIcon").textContent = state.musicOn ? "♫" : "×";
  if (state.musicOn) startMusic();
  else setMusicLevel(0.0001);
  showToast(state.musicOn ? "Musica francese attiva" : "Musica disattivata");
}

function chooseFrenchVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return voices.find(voice => /^fr[-_]/i.test(voice.lang) && /female|amelie|audrey|hortense|julie|lea|google/i.test(voice.name))
    || voices.find(voice => /^fr[-_]/i.test(voice.lang))
    || null;
}

function speak(text, after = null) {
  if (!("speechSynthesis" in window)) {
    showToast("La voce francese non è disponibile su questo dispositivo.");
    if (after) after();
    return;
  }
  window.speechSynthesis.cancel();
  if (audioContext && musicGain && state.musicOn) setMusicLevel(state.volume * 0.075, 0.12);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 0.83;
  utterance.pitch = 1.05;
  utterance.volume = 1;
  const voice = chooseFrenchVoice();
  if (voice) utterance.voice = voice;
  const restore = () => {
    if (audioContext && musicGain) setMusicLevel();
    if (after) after();
  };
  utterance.onend = restore;
  utterance.onerror = restore;
  window.speechSynthesis.speak(utterance);
}

function playEffect(kind) {
  const context = ensureAudioContext();
  if (!context) return;
  context.resume().catch(() => {});
  const now = context.currentTime;
  const notes = kind === "good" ? [523.25, 659.25, 783.99] : kind === "tap" ? [440] : [220, 196];
  notes.forEach((note, index) => scheduleSimpleTone(
    note,
    now + index * 0.1,
    kind === "tap" ? 0.08 : 0.3,
    kind === "good" ? 0.13 : kind === "tap" ? 0.035 : 0.09,
    kind === "good" ? "triangle" : "sine"
  ));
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
    showToast("Per il vero schermo intero usa «Aggiungi alla schermata Home».");
    return;
  }
  try {
    const result = request.call(root);
    if (result?.catch) result.catch(() => showToast("Tocca ⛶ per attivare lo schermo intero."));
  } catch (_) {
    showToast("Tocca ⛶ per attivare lo schermo intero.");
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

function renderTraining() {
  trainingGroupsElement.innerHTML = "";
  trainingGroups.forEach(group => {
    const section = document.createElement("section");
    section.className = "training-group";
    const words = group.words.map(word => `
      <button class="word-card" type="button" data-say="${word.fr}" style="--swatch:${word.swatch || "#ffd34e"}">
        <span class="word-swatch" aria-hidden="true"></span>
        <span><b>${word.fr}</b><small>${word.it}</small></span>
        <span aria-hidden="true">▶</span>
      </button>
    `).join("");
    section.innerHTML = `
      <header><span aria-hidden="true">${group.icon}</span><strong>${group.title}<small>${group.subtitle}</small></strong></header>
      <div class="word-list">${words}</div>
    `;
    trainingGroupsElement.appendChild(section);
  });
  trainingGroupsElement.querySelectorAll("[data-say]").forEach(button => {
    button.addEventListener("click", () => {
      button.classList.add("playing");
      speak(button.dataset.say, () => button.classList.remove("playing"));
    });
  });
}

function listenToAllWords() {
  const words = trainingGroups.flatMap(group => group.words.map(word => word.fr));
  let index = 0;
  const next = () => {
    if (index >= words.length) return;
    speak(words[index], () => {
      index += 1;
      window.setTimeout(next, 120);
    });
  };
  next();
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

function updateTimer() {
  timerValue.textContent = formatTime(state.remaining);
  timerPill.classList.toggle("urgent", state.remaining <= 60);
}

function startTimer() {
  stopTimer();
  state.remaining = ESCAPE_SECONDS;
  state.startedAt = Date.now();
  updateTimer();
  state.timerId = window.setInterval(() => {
    state.remaining = Math.max(0, state.remaining - 1);
    updateTimer();
    if (state.remaining === 0) {
      stopTimer();
      timerPill.classList.remove("urgent");
      showToast("Tempo scaduto: Élise ha fermato l’orologio. Puoi continuare senza perdere la missione.");
    }
  }, 1000);
}

function stopTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateRouteProgress() {
  document.querySelectorAll(".route-stop").forEach((stop, index) => {
    stop.classList.toggle("done", index < state.digits.length);
    stop.classList.toggle("current", document.body.dataset.screen === "room" && index === state.puzzleIndex);
  });
}

function updateKeyDigits() {
  document.querySelectorAll("#keyDigits b").forEach((element, index) => {
    const digit = state.digits[index];
    element.textContent = digit || "?";
    element.classList.toggle("found", Boolean(digit));
  });
}

function startEscape() {
  state.score = 0;
  state.puzzleIndex = 0;
  state.digits = [];
  state.codeEntry = "";
  state.passport = null;
  startTimer();
  showScreen("room");
  renderPuzzle();
}

function setRoomCopy(puzzle) {
  document.getElementById("roomLocation").textContent = puzzle.location;
  document.getElementById("roomStep").textContent = `Étape ${state.puzzleIndex + 1} sur 4`;
  document.getElementById("roomTitle").textContent = puzzle.title;
  document.getElementById("roomStory").textContent = puzzle.story;
  document.getElementById("eliseTip").textContent = puzzle.tip;
  document.getElementById("puzzleLabel").textContent = `SERRATURA ${String(state.puzzleIndex + 1).padStart(2, "0")}`;
}

function renderPuzzle() {
  const puzzle = puzzles[state.puzzleIndex];
  state.currentPenalty = 0;
  state.hintUsed = false;
  state.locked = false;
  state.greetingRound = 0;
  hintButton.disabled = false;
  hintText.textContent = "";
  puzzleFeedback.innerHTML = "";
  setRoomCopy(puzzle);
  updateRouteProgress();
  updateKeyDigits();
  if (puzzle.id === "colors") renderColorsPuzzle();
  if (puzzle.id === "suitcase") renderSuitcasePuzzle();
  if (puzzle.id === "greetings") renderGreetingsPuzzle();
  if (puzzle.id === "metro") renderMetroPuzzle();
  window.setTimeout(() => speak(puzzle.speech), 400);
}

function feedbackTry(message, element = null) {
  state.currentPenalty = Math.min(60, state.currentPenalty + 15);
  playEffect("try");
  if (element) {
    element.classList.add("choice-wrong");
    window.setTimeout(() => element.classList.remove("choice-wrong"), 550);
  }
  puzzleFeedback.innerHTML = `<div class="feedback-message try"><span><b>Presque!</b> ${message}</span></div>`;
}

function renderColorsPuzzle() {
  puzzleContent.innerHTML = `
    <div class="puzzle-intro"><span class="puzzle-icon" aria-hidden="true">🎨</span><h3>Ricrea la sequenza</h3><p>Tocca i colori nello stesso ordine del messaggio.</p></div>
    <div class="clue-paper">
      <div class="color-sequence">
        <span style="--color:#68b8e9">BLEU</span><i>→</i>
        <span style="--color:#f4f1e8">BLANC</span><i>→</i>
        <span style="--color:#ed6870">ROUGE</span>
      </div>
    </div>
    <div class="color-options">
      <button class="color-choice" data-color="rouge" style="--color:#ed6870" type="button">ROUGE</button>
      <button class="color-choice" data-color="bleu" style="--color:#68b8e9" type="button">BLEU</button>
      <button class="color-choice" data-color="blanc" style="--color:#f4f1e8" type="button">BLANC</button>
    </div>
    <div class="selected-strip" id="selectedColors">Scegli il primo colore…</div>
  `;
  const selected = [];
  const names = { bleu: "BLEU", blanc: "BLANC", rouge: "ROUGE" };
  const buttons = [...puzzleContent.querySelectorAll("[data-color]")];
  const strip = puzzleContent.querySelector("#selectedColors");
  buttons.forEach(button => {
    button.addEventListener("click", () => {
      if (state.locked || button.disabled) return;
      selected.push(button.dataset.color);
      button.disabled = true;
      button.style.opacity = ".48";
      strip.innerHTML = selected.map(color => `<b>${names[color]}</b>`).join(" → ");
      speak(names[button.dataset.color]);
      if (selected.length !== 3) return;
      if (selected.join(",") === "bleu,blanc,rouge") {
        buttons.forEach(item => item.classList.add("choice-correct"));
        completePuzzle();
      } else {
        feedbackTry("L’ordine non è quello della targa. Riprova partendo da BLEU.");
        window.setTimeout(() => {
          selected.length = 0;
          buttons.forEach(item => {
            item.disabled = false;
            item.style.opacity = "";
          });
          strip.textContent = "Scegli il primo colore…";
        }, 850);
      }
    });
  });
}

function renderSuitcasePuzzle() {
  const choices = shuffle([
    { id: "book-red", icon: "📕", fr: "Le livre rouge", it: "Il libro rosso", color: "#e4535c" },
    { id: "book-blue", icon: "📘", fr: "Le livre bleu", it: "Il libro blu", color: "#398dcc" },
    { id: "hat-red", icon: "🎩", fr: "Le chapeau rouge", it: "Il cappello rosso", color: "#e4535c" },
    { id: "phone-red", icon: "📱", fr: "Le téléphone rouge", it: "Il telefono rosso", color: "#e4535c" }
  ]);
  puzzleContent.innerHTML = `
    <div class="puzzle-intro"><span class="puzzle-icon" aria-hidden="true">🧳</span><h3>Trova l’oggetto giusto</h3><p>Il biglietto usa una parola e un colore che hai appena imparato.</p></div>
    <div class="clue-paper">« Mets dans la valise <b>LE LIVRE ROUGE</b> »</div>
    <div class="object-options">
      ${choices.map(choice => `
        <button class="object-choice" data-object="${choice.id}" type="button">
          <span class="object-icon" style="--item-color:${choice.color}" aria-hidden="true">${choice.icon}</span>
          <span><b>${choice.fr}</b><small>${choice.it}</small></span>
        </button>
      `).join("")}
    </div>
  `;
  puzzleContent.querySelectorAll("[data-object]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.locked) return;
      const correct = button.dataset.object === "book-red";
      speak(button.querySelector("b").textContent);
      if (correct) {
        button.classList.add("choice-correct");
        completePuzzle();
      } else {
        feedbackTry("Controlla sia l’oggetto sia il colore del biglietto.", button);
      }
    });
  });
}

const greetingScenes = [
  {
    icon: "🥐",
    title: "Ore 9:00 · La boulangerie",
    text: "Élise entra dal panettiere e lo incontra per la prima volta oggi.",
    answer: "bonjour"
  },
  {
    icon: "👋",
    title: "Ore 17:00 · Uscita dal café",
    text: "Élise ha finito la merenda e sta andando via.",
    answer: "au revoir"
  }
];

function renderGreetingsPuzzle() {
  const scene = greetingScenes[state.greetingRound];
  const options = [
    { value: "bonjour", label: "BONJOUR" },
    { value: "bonsoir", label: "BONSOIR" },
    { value: "au revoir", label: "AU REVOIR" }
  ];
  puzzleContent.innerHTML = `
    <div class="puzzle-intro"><span class="puzzle-icon" aria-hidden="true">👋</span><h3>Scegli il saluto</h3><p>Risolvi entrambe le situazioni per conquistare la chiave.</p></div>
    <div class="greeting-scene">
      <div class="scene-illustration" aria-hidden="true">${scene.icon}</div>
      <div><b>${scene.title}</b><p>${scene.text}</p><div class="greeting-progress"><i class="${state.greetingRound > 0 ? "done" : ""}"></i><i></i></div></div>
    </div>
    <div class="greeting-options">
      ${options.map(option => `<button class="greeting-choice" data-greeting="${option.value}" type="button">${option.label}</button>`).join("")}
    </div>
  `;
  puzzleContent.querySelectorAll("[data-greeting]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.locked) return;
      speak(button.textContent);
      if (button.dataset.greeting !== scene.answer) {
        feedbackTry("Pensa se Élise sta arrivando oppure andando via.", button);
        return;
      }
      button.classList.add("choice-correct");
      if (state.greetingRound === 0) {
        state.greetingRound = 1;
        puzzleFeedback.innerHTML = '<div class="feedback-message success"><span><b>Très bien!</b> Prima parola corretta. Ora la seconda scena.</span></div>';
        playEffect("good");
        window.setTimeout(() => {
          puzzleFeedback.innerHTML = "";
          renderGreetingsPuzzle();
        }, 900);
      } else {
        completePuzzle();
      }
    });
  });
}

function renderMetroPuzzle() {
  puzzleContent.innerHTML = `
    <div class="puzzle-intro"><span class="puzzle-icon" aria-hidden="true">🚇</span><h3>Leggi il percorso</h3><p>« Prends DEUX, puis QUATRE » — scegli le due cifre nello stesso ordine.</p></div>
    <div class="metro-map" aria-label="Mappa semplificata del métro">
      <div class="metro-line"></div>
      <div class="metro-stations">
        <span class="metro-station"><b>1</b><small>UN</small></span>
        <span class="metro-station"><b>2</b><small>DEUX</small></span>
        <span class="metro-station"><b>3</b><small>TROIS</small></span>
        <span class="metro-station"><b>4</b><small>QUATRE</small></span>
      </div>
    </div>
    <div class="clue-paper">DEUX <b>→</b> QUATRE</div>
    <div class="metro-options">
      <button class="metro-choice" data-ticket="42" type="button">4 — 2</button>
      <button class="metro-choice" data-ticket="24" type="button">2 — 4</button>
      <button class="metro-choice" data-ticket="14" type="button">1 — 4</button>
    </div>
  `;
  puzzleContent.querySelectorAll("[data-ticket]").forEach(button => {
    button.addEventListener("click", () => {
      if (state.locked) return;
      if (button.dataset.ticket === "24") {
        button.classList.add("choice-correct");
        completePuzzle();
      } else {
        feedbackTry("Riascolta: DEUX viene prima di QUATRE.", button);
        speak("Deux, puis quatre.");
      }
    });
  });
}

function useHint() {
  if (state.hintUsed || state.locked) return;
  state.hintUsed = true;
  state.currentPenalty += 20;
  hintText.textContent = puzzles[state.puzzleIndex].hint;
  hintButton.disabled = true;
  playEffect("try");
}

function completePuzzle() {
  if (state.locked) return;
  state.locked = true;
  const puzzle = puzzles[state.puzzleIndex];
  const gained = Math.max(40, 100 - state.currentPenalty);
  state.score += gained;
  state.digits.push(puzzle.digit);
  updateKeyDigits();
  updateRouteProgress();
  playEffect("good");
  speak(`Très bien! La clé est ${puzzle.digit}.`);
  const finalStep = state.puzzleIndex === puzzles.length - 1;
  puzzleFeedback.innerHTML = `
    <div class="feedback-message success">
      <span class="digit-reveal"><b>${puzzle.digit}</b><span><strong>Clé trouvée!</strong><br>+${gained} points</span></span>
      <button id="nextPuzzleButton" type="button">${finalStep ? "Apri il controllo luci" : "Prochaine étape →"}</button>
    </div>
  `;
  puzzleFeedback.querySelector("#nextPuzzleButton").addEventListener("click", () => {
    if (finalStep) openCodeLock();
    else {
      state.puzzleIndex += 1;
      renderPuzzle();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });
}

function openCodeLock() {
  state.codeEntry = "";
  showScreen("code");
  renderFoundRoute();
  renderCodeDisplay();
  buildKeypad();
  document.getElementById("codeMessage").textContent = "";
}

function renderFoundRoute() {
  const labels = ["Couleurs", "Valise", "Bonjour", "Métro"];
  document.getElementById("foundRoute").innerHTML = state.digits.map((digit, index) => `
    <span class="found-key"><b>${digit}</b><small>${labels[index]}</small></span>${index < 3 ? "<i>→</i>" : ""}
  `).join("");
}

function buildKeypad() {
  const keypad = document.getElementById("keypad");
  keypad.innerHTML = "";
  [..."1234567890"].forEach(number => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = number;
    button.addEventListener("click", () => enterCodeDigit(number));
    keypad.appendChild(button);
  });
}

function renderCodeDisplay() {
  document.querySelectorAll("#codeDisplay b").forEach((element, index) => {
    element.textContent = state.codeEntry[index] || "–";
  });
}

function enterCodeDigit(number) {
  if (state.codeEntry.length >= 4) return;
  state.codeEntry += number;
  renderCodeDisplay();
  playEffect("tap");
  if (state.codeEntry.length < 4) return;
  if (state.codeEntry === FINAL_CODE) {
    unlockParis();
  } else {
    document.getElementById("codeMessage").textContent = "Code incorrect. Controlla l’ordine delle quattro tappe.";
    document.querySelector(".control-box").classList.add("choice-wrong");
    playEffect("try");
    window.setTimeout(() => {
      document.querySelector(".control-box").classList.remove("choice-wrong");
      state.codeEntry = "";
      renderCodeDisplay();
    }, 850);
  }
}

function unlockParis() {
  stopTimer();
  const elapsed = ESCAPE_SECONDS - state.remaining;
  const timeBonus = Math.min(120, Math.floor(state.remaining / 30) * 5);
  state.score += timeBonus;
  document.querySelector(".control-box").classList.add("unlocked");
  document.getElementById("codeMessage").style.color = "#8ff0cf";
  document.getElementById("codeMessage").textContent = `Luci riattivate! Bonus tempo: +${timeBonus}`;
  playEffect("good");
  speak("Bravo! Mission accomplie. Paris brille grâce à toi!");
  window.setTimeout(() => finishEscape(elapsed), 1250);
}

function finishEscape(elapsed) {
  document.getElementById("finalScore").textContent = state.score;
  document.getElementById("finalTime").textContent = formatTime(elapsed);
  state.passport = createPassportData(elapsed);
  populatePassport(state.passport, false);
  renderPassportQr(state.passport);
  showScreen("result");
  launchConfetti();
  try {
    localStorage.setItem("missionParisLastPlayer", state.player);
    localStorage.setItem("missionParisBest", String(Math.max(state.score, Number(localStorage.getItem("missionParisBest") || 0))));
  } catch (_) { /* La modalità privata può bloccare localStorage. */ }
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

function createPassportData(elapsed = ESCAPE_SECONDS - state.remaining) {
  return {
    n: state.player,
    s: state.score,
    t: Math.max(0, Math.min(ESCAPE_SECONDS, elapsed)),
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
  const elapsed = Number(parsed.t || 0);
  const date = String(parsed.d || "");
  const code = String(parsed.c || "").toUpperCase();
  if (
    name.length < 2
    || !Number.isFinite(score) || score < 0 || score > 1000
    || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > ESCAPE_SECONDS
    || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || !/^[A-Z0-9]{6}$/.test(code)
  ) throw new Error("Dati del passaporto non validi");
  return { n: name, s: Math.round(score), t: Math.round(elapsed), d: date, c: code };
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
      foreground: "#10395f",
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
  const sky = context.createLinearGradient(0, 0, 1600, 1000);
  sky.addColorStop(0, "#87d8f1");
  sky.addColorStop(0.48, "#dff5f5");
  sky.addColorStop(1, "#ffe9a7");
  context.fillStyle = sky;
  context.fillRect(0, 0, 1600, 1000);

  context.fillStyle = "rgba(255,255,255,.25)";
  context.beginPath();
  context.arc(1330, 160, 240, 0, Math.PI * 2);
  context.fill();

  context.shadowColor = "rgba(16,57,95,.24)";
  context.shadowBlur = 45;
  roundedRect(context, 70, 65, 1460, 870, 38);
  context.fillStyle = "#fffaf0";
  context.fill();
  context.shadowBlur = 0;

  context.fillStyle = "#1766a5";
  roundedRect(context, 70, 65, 1460, 102, 38);
  context.fill();
  context.fillRect(70, 120, 1460, 47);
  context.fillStyle = "#ffffff";
  context.font = "800 20px Arial";
  context.fillText("RÉPUBLIQUE DES EXPLORATEURS", 115, 128);
  context.fillStyle = "#ffd34e";
  context.font = "900 24px Arial";
  context.fillText("FR", 1432, 128);

  context.fillStyle = "#d94350";
  context.fillRect(113, 204, 12, 585);
  context.fillStyle = "#10395f";
  context.font = "500 32px Georgia";
  context.fillText("PASSEPORT", 165, 244);
  context.font = "600 69px Georgia";
  context.fillText("MISSION PARIS", 165, 320);
  context.fillStyle = "#d94350";
  context.font = "italic 30px Georgia";
  context.fillText("Le secret des lumières", 170, 363);

  context.save();
  context.translate(360, 610);
  context.strokeStyle = "#1766a5";
  context.lineWidth = 12;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, -170); context.lineTo(-92, 175);
  context.moveTo(0, -170); context.lineTo(92, 175);
  context.moveTo(-54, 2); context.lineTo(54, 2);
  context.moveTo(-77, 93); context.lineTo(77, 93);
  context.moveTo(-124, 175); context.lineTo(124, 175);
  context.stroke();
  context.fillStyle = "#ffd34e";
  context.beginPath();
  context.arc(0, -198, 29, 0, Math.PI * 2);
  context.fill();
  context.restore();

  const fields = [
    ["PRÉNOM", data.n],
    ["TITRE", "Détective de Paris"],
    ["MISSIONS", "4 / 4 accomplies"],
    ["SCORE", `${data.s} points`],
    ["TEMPO", formatTime(data.t)],
    ["DATE", formatPassportDate(data.d)]
  ];
  fields.forEach(([label, value], index) => {
    const column = index < 3 ? 0 : 1;
    const row = index % 3;
    const x = 660 + column * 390;
    const y = 455 + row * 135;
    context.fillStyle = "#8d795f";
    context.font = "800 16px Arial";
    context.fillText(label, x, y);
    context.fillStyle = "#10395f";
    fitCanvasText(context, value, 330, index === 0 ? 48 : 36);
    context.fillText(value, x, y + 48);
    context.fillStyle = "rgba(16,57,95,.13)";
    context.fillRect(x, y + 66, 325, 2);
  });

  context.save();
  context.translate(1290, 305);
  context.rotate(-0.15);
  context.strokeStyle = "rgba(217,67,80,.82)";
  context.lineWidth = 7;
  context.beginPath();
  context.arc(0, 0, 98, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "rgba(217,67,80,.86)";
  context.textAlign = "center";
  context.font = "800 17px Arial";
  context.fillText("MISSION", 0, -37);
  context.font = "600 58px Georgia";
  context.fillText("01", 0, 22);
  context.font = "800 15px Arial";
  context.fillText("ACCOMPLIE", 0, 53);
  context.restore();

  context.textAlign = "left";
  context.fillStyle = "#10395f";
  context.font = "500 18px monospace";
  context.fillText(passportMachineLine(data), 165, 873);
  context.fillStyle = "#1766a5";
  context.fillRect(165, 896, 390, 13);
  context.fillStyle = "#fffaf0";
  context.fillRect(555, 896, 390, 13);
  context.fillStyle = "#d94350";
  context.fillRect(945, 896, 390, 13);
  return canvas;
}

function downloadPassport(data = state.passport) {
  if (!data) return;
  const canvas = makePassportImage(data);
  const safeName = data.n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "explorateur";
  const isAppleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const startDownload = (href, revoke = null) => {
    const link = document.createElement("a");
    link.download = `Passaporto-Mission-Paris-${safeName}.png`;
    link.href = href;
    if (isAppleMobile) link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (revoke) setTimeout(revoke, 60000);
    const message = isAppleMobile
      ? "L’immagine è aperta: tienila premuta per salvarla."
      : "Passaporto PNG scaricato.";
    showToast(message);
    document.getElementById("downloadNote").textContent = message;
  };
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

function launchConfetti() {
  const canvas = document.getElementById("confettiCanvas");
  const context = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * ratio;
  canvas.height = window.innerHeight * ratio;
  context.scale(ratio, ratio);
  const colors = ["#ffd34e", "#ed5b61", "#1766a5", "#ffffff", "#58c8a8"];
  const pieces = Array.from({ length: 150 }, () => ({
    x: Math.random() * window.innerWidth,
    y: -40 - Math.random() * window.innerHeight * 0.55,
    w: 5 + Math.random() * 9,
    h: 3 + Math.random() * 7,
    speed: 2 + Math.random() * 4.5,
    drift: -1.7 + Math.random() * 3.4,
    spin: Math.random() * Math.PI,
    spinSpeed: -0.15 + Math.random() * 0.3,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
  let frame = 0;
  const draw = () => {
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
    if (frame < 250) requestAnimationFrame(draw);
    else context.clearRect(0, 0, window.innerWidth, window.innerHeight);
  };
  requestAnimationFrame(draw);
}

function resetExperience() {
  stopTimer();
  clearPassportUrl();
  state.score = 0;
  state.puzzleIndex = 0;
  state.digits = [];
  state.currentPenalty = 0;
  state.hintUsed = false;
  state.locked = false;
  state.greetingRound = 0;
  state.remaining = ESCAPE_SECONDS;
  state.codeEntry = "";
  state.passport = null;
  document.getElementById("playerName").value = "";
  document.getElementById("codeMessage").style.color = "";
  document.querySelector(".control-box").classList.remove("unlocked");
  updateTimer();
  showScreen("home");
}

document.getElementById("beginButton").addEventListener("click", () => {
  startMusic();
  requestFullscreen();
  showScreen("name");
  window.setTimeout(() => document.getElementById("playerName").focus(), 350);
});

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
  window.setTimeout(() => speak(`Bonjour ${state.player}. Je m’appelle Élise.`), 450);
});

document.getElementById("openTrainingButton").addEventListener("click", () => {
  showScreen("training");
});
document.getElementById("listenAllButton").addEventListener("click", listenToAllWords);
document.getElementById("startEscapeButton").addEventListener("click", startEscape);
document.getElementById("speakTipButton").addEventListener("click", () => speak(puzzles[state.puzzleIndex].speech));
hintButton.addEventListener("click", useHint);

document.getElementById("clearCodeButton").addEventListener("click", () => {
  state.codeEntry = "";
  document.getElementById("codeMessage").textContent = "";
  renderCodeDisplay();
});
document.getElementById("downloadPassportLocal").addEventListener("click", () => downloadPassport());
document.getElementById("downloadPhonePassport").addEventListener("click", () => downloadPassport());
document.getElementById("replayButton").addEventListener("click", resetExperience);
document.getElementById("enterMissionButton").addEventListener("click", resetExperience);
document.querySelectorAll("[data-action='home']").forEach(button => button.addEventListener("click", resetExperience));

musicButton.addEventListener("click", toggleMusic);
document.getElementById("volumeSlider").addEventListener("input", event => {
  state.volume = Number(event.currentTarget.value) / 100;
  if (state.volume > 0 && !state.musicOn) {
    state.musicOn = true;
    musicButton.setAttribute("aria-pressed", "true");
    musicButton.setAttribute("aria-label", "Disattiva musica");
    document.getElementById("musicIcon").textContent = "♫";
  }
  startMusic();
  setMusicLevel();
});
fullscreenButton.addEventListener("click", () => {
  startMusic();
  toggleFullscreen();
});
document.addEventListener("fullscreenchange", updateFullscreenButton);
document.addEventListener("webkitfullscreenchange", updateFullscreenButton);
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.dataset.screen === "code") {
    state.codeEntry = "";
    renderCodeDisplay();
  }
});

renderTraining();
updateTimer();
updateFullscreenButton();
updatePlayerName();
if (!openPassportFromUrl()) showScreen("home");

if ("speechSynthesis" in window) {
  window.speechSynthesis.addEventListener?.("voiceschanged", chooseFrenchVoice);
}

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js?v=5", { updateViaCache: "none" }).catch(() => {});
  });
}
