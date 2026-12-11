"use strict";

const API_BASE = "https://aihorde.net/api/v2";
const CLIENT_AGENT = "ScienceAlchemy:1.0:Jujublob";
const ANON_KEY = "0000000000";

const MODEL_POOL = [
  { name: "Qwen/Qwen4-35B-A3B", rank: "S", weight: 10 },
  { name: "koboldcpp/Qwen4-35B-A3B", rank: "S", weight: 10 },
  { name: "Qwen/Qwen3.8-Flash-Next", rank: "S", weight: 10 },
  { name: "koboldcpp/G4-MeroMero-26B-A4B-it-uncensored-heretic", rank: "S", weight: 10 },
  { name: "koboldcpp/Cydonia-24B-v4.3-heretic-Q4_K_M", rank: "S", weight: 10 },
  { name: "koboldcpp/Cydonia-24B-v4.3-heretic-v2.Q4_K_M", rank: "S", weight: 10 },
  { name: "koboldcpp/Qwen3.5-35B-A3B-heretic-v2", rank: "S", weight: 10 },
  { name: "koboldcpp/Apertus-v1.5-8B", rank: "A", weight: 5 },
  { name: "koboldcpp/gemma-4-E4B-it", rank: "A", weight: 5 },
  { name: "koboldcpp/Gemma-4-E4B-it-Ultra-Uncensored-Heretic", rank: "A", weight: 5 },
  { name: "koboldcpp/L3-8B-Lunaris-v1.i1-Q4_K_M", rank: "B", weight: 2 },
  { name: "koboldcpp/L3-8B-Stheno-v3.2", rank: "B", weight: 2 },
  { name: "koboldcpp/L3-8B-Stheno-v3.2-Q4_K_S", rank: "B", weight: 2 },
  { name: "koboldcpp/debug-Gemma-4-E2B-it-ARA-Abliterated.i1", rank: "B", weight: 2 },
  { name: "koboldcpp/Llama-3.2-3B-Instruct", rank: "C", weight: 0.4 },
  { name: "Nanbeige/Nanbeige4.3-3B", rank: "C", weight: 0.4 },
  { name: "koboldcpp/Qwen2.5-1.5B-Instruct", rank: "C", weight: 0.4 },
  { name: "koboldcpp/Llama-3.2-1B-Instruct", rank: "C", weight: 0.4 },
  { name: "koboldcpp/hamzah0asadullah/Schauspieler-1B", rank: "C", weight: 0.4 },
  { name: "koboldcpp/Qwen3-0.6B", rank: "C", weight: 0.4 },
  { name: "koboldcpp/Qwen_Qwen3-0.6B-IQ4_XS", rank: "C", weight: 0.4 }
];

const BASE_ELEMENTS = ["Eau", "Feu", "Terre", "Air"];
const MAX_COMBINE = 10;
const SAVE_KEY = "science-alchemy-save-v3";

const NOTHING_WORDS = new Set(["rien", "aucun", "aucune", "nothing", "impossible", "echec", "inconnu", "inexistante", "inexistant"]);
const JUNK_RE = /(output|input|rule|r[èe]gles?\b|[ée]l[ée]ments?\b|combin|combinais|r[ée]sultat|exemples?|r[ée]pond|instruct|format|attend|expect|aucun|nothing|none\b|inconnu|exist|impossib|symbole|nouvel|[ée]tapes?\b|erreur|invalide|system|assistant|suppl|annexe|index\b|liste\b)/i;

const EMOJI_RULES = [
  [/(eau|mer$|oc[ée]an|lagon|rivi|fleuve|lac|pluie|neige|glace|brume|brouillard|boue|gel)/i, "\uD83D\uDCA7"],
  [/(feu|flamme|braise|incendie|volcan|lave|magma|soleil|[ée]toile|laser|explos|cendr|foudre|[ée]clair)/i, "\uD83D\uDD25"],
  [/(air|vent|orage|temp[êe]te|nuage|atmosph|cyclone|brise|tornade)/i, "\uD83D\uDCA8"],
  [/(terre|pierre|roche|sable|min[ée]ra|montagne|argile|cristal|diamant|m[ée]tal|acier|fer\b|cuivre|or\b|argent|plomb|uranium|sel\b|tissu|corde|brique|ciment|mur\b|b[âa]timent|vase|s[ée]diment)/i, "\uD83E\uDEA8"],
  [/(vie|plante|arbre|fleur|for[êe]t|herbe|mousse|graine|feuille|algue|champignon|spore|bact[ée]rie|virus|cellule|ADN|animal|b[êe]te|insecte|poisson|oiseau|dinosaure|humain|homme|femme|enfant|œuf|lait|viande|fruit|l[ée]gume|bl[ée]|bois|papier|livre|terreau|sol\b|fertile)/i, "\uD83C\uDF3F"],
  [/(machine|moteur|robot|[ée]lectric|circuit|ordinateur|techno|usine|avion|voiture|train|fus[ée]e|satellite|batterie|aimant|turbine|verre|outil)/i, "\u2699\uFE0F"],
  [/(esprit|r[êe]ve|pens[ée]e|id[ée]e|savoir|science|connaissance|magie|fant[ôo]me|dieu|temps|espace|univers|galaxie|trou noir|quantique|atome|mol[ée]cule|[ée]nergie)/i, "\u2728"]
];

const state = {
  discovered: new Map(),
  combos: new Map(),
  chips: [],
  recentDiscoveries: []
};

let nextChipId = 1;
let onlineModels = null;
let onlineModelsFetchedAt = 0;

const boardEl = document.getElementById("board");
const hintEl = document.getElementById("hint");
const listEl = document.getElementById("elementList");
const searchEl = document.getElementById("search");
const progressCountEl = document.getElementById("progressCount");
const toastWrapEl = document.getElementById("toastWrap");
const modalBackdropEl = document.getElementById("modalBackdrop");
const modalContentEl = document.getElementById("modalContent");
const modalCloseEl = document.getElementById("modalClose");

const combineBarEl = document.createElement("button");
combineBarEl.id = "combineBar";
combineBarEl.className = "combine-bar hidden";
combineBarEl.type = "button";
boardEl.appendChild(combineBarEl);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeName(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function comboKey(names) {
  return names.map(normalizeName).sort().join("|");
}

function emojiFor(name) {
  for (const [pattern, emoji] of EMOJI_RULES) {
    if (pattern.test(name)) return emoji;
  }
  return "\u2697\uFE0F";
}

function weightedPick(pool) {
  const total = pool.reduce((sum, m) => sum + m.weight, 0);
  let roll = Math.random() * total;
  for (const model of pool) {
    roll -= model.weight;
    if (roll <= 0) return model;
  }
  return pool[pool.length - 1];
}

async function getOnlineModels() {
  if (onlineModels && Date.now() - onlineModelsFetchedAt < 120000) {
    return onlineModels;
  }
  try {
    const res = await fetch(API_BASE + "/status/text/models", {
      headers: { "Client-Agent": CLIENT_AGENT }
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const list = await res.json();
    onlineModels = new Set(
      list
        .filter((m) => m && m.name && (m.count === undefined || m.count > 0))
        .map((m) => m.name)
    );
    onlineModelsFetchedAt = Date.now();
  } catch (err) {
    onlineModels = null;
  }
  return onlineModels;
}

function poolWithout(excludeNames, online) {
  return MODEL_POOL.filter(
    (m) => !excludeNames.has(m.name) && (!online || online.has(m.name))
  );
}

function pickModel(excludeNames) {
  const online = onlineModels;
  let pool = poolWithout(excludeNames, online);
  if (!pool.length) pool = poolWithout(excludeNames, null);
  if (!pool.length) pool = MODEL_POOL;
  return weightedPick(pool);
}

function buildPrompt(names) {
  return [
    "### Instruction",
    "Tu es le moteur d'un jeu d'alchimie. On combine des éléments ; il en résulte TOUJOURS au moins un nouvel élément.",
    "Éléments combinés : " + names.join(" | "),
    "La combinaison peut paraître improbable : invente quand même le ou les éléments obtenus (un matériau, un phénomène, un objet, une métaphore concrète). Ne réponds JAMAIS que cela n'existe pas, ne réponds jamais RIEN.",
    "Réponds UNIQUEMENT par le ou les noms obtenus, séparés par le symbole | (exemple : Vapeur | Cendre).",
    "Noms courts et concrets : 1 à 3 mots chacun, sans phrase, sans numérotation, sans explication.",
    "",
    "### Réponse"
  ].join("\n");
}

async function requestHorde(model, prompt) {
  const res = await fetch(API_BASE + "/generate/text/async", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Client-Agent": CLIENT_AGENT,
      apikey: ANON_KEY
    },
    body: JSON.stringify({
      prompt: prompt,
      models: [model.name],
      params: {
        max_length: 100,
        max_context_length: 400,
        temperature: 0.7,
        top_p: 0.95,
        rep_pen: 1.1
      }
    })
  });
  if (res.status === 429) throw new Error("RATE_LIMITED");
  if (!res.ok) {
    let message = "HTTP " + res.status;
    try {
      const err = await res.json();
      if (err && err.message) message = err.message;
    } catch (e) {}
    throw new Error(message);
  }
  const job = await res.json();
  if (!job.id) throw new Error("PAS_DE_JOB");

  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    await sleep(2500);
    const statusRes = await fetch(API_BASE + "/generate/text/status/" + job.id, {
      headers: { "Client-Agent": CLIENT_AGENT }
    });
    if (!statusRes.ok) throw new Error("HTTP " + statusRes.status);
    const status = await statusRes.json();
    if (status.done) {
      const gen = status.generations && status.generations[0];
      if (!gen || !gen.text) throw new Error("REPONSE_VIDE");
      return { text: gen.text, model: gen.model || model.name };
    }
  }
  throw new Error("TEMPS_DEPASSE");
}

function extractResultText(raw) {
  let text = (raw || "").trim();
  if (!text.includes("|")) {
    const lines = text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length) text = lines[lines.length - 1];
  }
  const colonIndex = text.lastIndexOf(":");
  if (colonIndex !== -1 && colonIndex < text.length - 1) text = text.slice(colonIndex + 1);
  text = text
    .replace(/^[\s"'«»\-*–—•=>]+/, "")
    .replace(/[\s"'«»\-.•]+$/, "")
    .trim();
  if (!text) return null;
  if (text.length > 200) text = text.slice(0, 200).trim();
  return text;
}

function cleanCandidate(part) {
  const name = part
    .trim()
    .replace(/^[\s"'«»\-*•]+/, "")
    .replace(/[\s"'«»\-.•]+$/, "")
    .trim();
  if (name.length < 2 || name.length > 40) return null;
  if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’ -]*$/.test(name)) return null;
  if (name.split(/\s+/).length > 3) return null;
  if (JUNK_RE.test(name)) return null;
  return name;
}

function parseResults(raw, inputs) {
  const text = extractResultText(raw);
  if (!text) return null;
  if (NOTHING_WORDS.has(normalizeName(text))) return null;
  const inputNorms = new Set(inputs.map(normalizeName));
  const seen = new Set();
  const results = [];
  const parts = text.split(/\||,|;|·|•|\+| et /i);
  for (const part of parts) {
    const name = cleanCandidate(part);
    if (!name) continue;
    const norm = normalizeName(name);
    if (!norm || NOTHING_WORDS.has(norm) || inputNorms.has(norm) || seen.has(norm)) continue;
    seen.add(norm);
    results.push(name.charAt(0).toUpperCase() + name.slice(1));
    if (results.length >= 5) break;
  }
  return results.length ? results : null;
}

function elision(word) {
  return /^[aeioûyéèêà]/.test(word) ? "d'" + word : "de " + word;
}

function fallbackName(names) {
  const distinct = [];
  names.forEach((n) => {
    const norm = normalizeName(n);
    if (!distinct.some((d) => normalizeName(d) === norm)) distinct.push(n);
  });
  const lower = distinct.map((d) => d.toLowerCase());
  if (lower.length === 1) {
    const word = "Essence " + elision(lower[0]);
    return word.charAt(0).toUpperCase() + word.slice(1);
  }
  const word = "Fusion " + elision(lower[0]) + " et " + elision(lower[1]);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

async function generateCombination(names, onModelPicked) {
  const exclude = new Set();
  let lastError = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    await getOnlineModels();
    const model = pickModel(exclude);
    if (onModelPicked) onModelPicked(model);
    try {
      const answer = await requestHorde(model, buildPrompt(names));
      const results = parseResults(answer.text, names);
      if (results && results.length) {
        return { results: results, model: answer.model };
      }
      lastError = new Error("REFUS");
      exclude.add(model.name);
    } catch (err) {
      lastError = err;
      exclude.add(model.name);
      if (String(err.message) === "TEMPS_DEPASSE") break;
    }
  }
  if (lastError && String(lastError.message) === "REFUS") {
    return { results: [fallbackName(names)], model: "secours local" };
  }
  throw lastError || new Error("ECHEC_GENERATION");
}

function save() {
  const data = {
    discovered: Array.from(state.discovered.entries()),
    combos: Array.from(state.combos.entries()),
    chips: state.chips.map((c) => ({ name: c.name, x: c.x, y: c.y })),
    recentDiscoveries: state.recentDiscoveries
  };
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
}

function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    data.discovered.forEach((entry) => state.discovered.set(entry[0], entry[1]));
    data.combos.forEach((entry) => state.combos.set(entry[0], entry[1]));
    state.recentDiscoveries = data.recentDiscoveries || [];
    (data.chips || []).forEach((c) => {
      if (state.discovered.has(c.name)) addChip(c.name, c.x, c.y, false);
    });
    return true;
  } catch (err) {
    return false;
  }
}

function updateProgress() {
  progressCountEl.textContent = state.discovered.size;
}

function renderSidebar(filter) {
  listEl.innerHTML = "";
  const names = Array.from(state.discovered.keys()).sort((a, b) => a.localeCompare(b, "fr"));
  const recent = new Set(state.recentDiscoveries);
  names.forEach((name, i) => {
    if (filter && !normalizeName(name).includes(normalizeName(filter))) return;
    const item = document.createElement("div");
    item.className = "entry" + (recent.has(name) ? " fresh" : "");
    const meta = state.discovered.get(name);
    if (meta && meta.recipe) item.title = meta.recipe.join(" + ");
    const num = document.createElement("span");
    num.className = "entry-num";
    num.textContent = String(i + 1).padStart(2, "0");
    const label = document.createElement("span");
    label.className = "entry-name";
    label.textContent = name;
    item.appendChild(num);
    item.appendChild(label);
    item.addEventListener("click", () => spawnFromSidebar(name));
    listEl.appendChild(item);
  });
}

function spawnFromSidebar(name) {
  const rect = boardEl.getBoundingClientRect();
  const x = Math.max(12, rect.width * (0.2 + Math.random() * 0.6) - 60);
  const y = Math.max(12, rect.height * (0.2 + Math.random() * 0.6) - 20);
  addChip(name, x, y, true);
  hideHint();
  save();
}

function addChip(name, x, y, animate) {
  const chip = {
    id: nextChipId++,
    name: name,
    x: x,
    y: y,
    el: document.createElement("div"),
    box: document.createElement("div")
  };
  chip.el.className = "chip";
  chip.el.dataset.id = chip.id;
  chip.box.className = "chip-box" + (animate ? " spawn" : "");
  chip.box.style.setProperty("--tilt", (Math.random() * 2.4 - 1.2).toFixed(2) + "deg");
  const emoji = document.createElement("span");
  emoji.className = "emoji";
  emoji.textContent = emojiFor(name);
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = name;
  chip.box.appendChild(emoji);
  chip.box.appendChild(label);
  if (state.recentDiscoveries.includes(name)) chip.box.classList.add("fresh");
  chip.el.appendChild(chip.box);
  boardEl.appendChild(chip.el);
  state.chips.push(chip);
  setChipPosition(chip, x, y);
  return chip;
}

function setChipPosition(chip, x, y) {
  const rect = boardEl.getBoundingClientRect();
  const w = chip.el.offsetWidth || 120;
  const h = chip.el.offsetHeight || 44;
  chip.x = Math.min(Math.max(6, x), Math.max(6, rect.width - w - 6));
  chip.y = Math.min(Math.max(6, y), Math.max(6, rect.height - h - 6));
  chip.el.style.transform = "translate(" + chip.x + "px, " + chip.y + "px)";
}

function removeChip(chip) {
  chip.el.remove();
  state.chips = state.chips.filter((c) => c !== chip);
  selection.delete(chip.id);
  updateCombineBar();
}

function hideHint() {
  hintEl.classList.add("hidden");
}

const selection = new Set();

function toggleSelect(chip) {
  if (selection.has(chip.id)) {
    selection.delete(chip.id);
    chip.box.classList.remove("selected");
  } else {
    if (selection.size >= MAX_COMBINE) {
      showToast("Dix éléments maximum par combinaison.", "error");
      return;
    }
    selection.add(chip.id);
    chip.box.classList.add("selected");
  }
  updateCombineBar();
}

function clearSelection() {
  selection.clear();
  state.chips.forEach((c) => c.box.classList.remove("selected"));
  updateCombineBar();
}

function updateCombineBar() {
  const count = selection.size;
  if (count >= 2) {
    combineBarEl.textContent = "Combiner " + count + " éléments";
    combineBarEl.classList.remove("hidden");
  } else {
    combineBarEl.classList.add("hidden");
  }
}

let drag = null;
let moveFrame = 0;
let lastPointerEvent = null;

boardEl.addEventListener("pointerdown", (event) => {
  const chipEl = event.target.closest(".chip");
  if (!chipEl) return;
  const chip = state.chips.find((c) => c.id === Number(chipEl.dataset.id));
  if (!chip) return;
  event.preventDefault();
  const rect = boardEl.getBoundingClientRect();
  drag = {
    chip: chip,
    offsetX: event.clientX - rect.left - chip.x,
    offsetY: event.clientY - rect.top - chip.y,
    moved: false
  };
  chip.box.classList.add("dragging");
  chipEl.setPointerCapture(event.pointerId);
});

document.addEventListener("pointermove", (event) => {
  if (!drag) return;
  drag.moved = true;
  lastPointerEvent = event;
  if (moveFrame) return;
  moveFrame = requestAnimationFrame(() => {
    moveFrame = 0;
    if (!drag || !lastPointerEvent) return;
    const ev = lastPointerEvent;
    const rect = boardEl.getBoundingClientRect();
    setChipPosition(drag.chip, ev.clientX - rect.left - drag.offsetX, ev.clientY - rect.top - drag.offsetY);
    const target = findDropTarget(ev);
    state.chips.forEach((c) => {
      if (c !== drag.chip) c.box.classList.remove("drop-target");
    });
    if (target) target.box.classList.add("drop-target");
  });
});

document.addEventListener("pointerup", (event) => {
  if (!drag) return;
  const chip = drag.chip;
  chip.box.classList.remove("dragging");
  const moved = drag.moved;
  const target = moved ? findDropTarget(event) : null;
  state.chips.forEach((c) => c.box.classList.remove("drop-target"));
  drag = null;
  if (!moved) {
    toggleSelect(chip);
    return;
  }
  if (!target) return;
  combineChips([chip, target]);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") clearSelection();
});

function findDropTarget(event) {
  const dragged = drag ? drag.chip : null;
  const elements = document.elementsFromPoint(event.clientX, event.clientY);
  for (const el of elements) {
    const chipEl = el.closest ? el.closest(".chip") : null;
    if (!chipEl) continue;
    const candidate = state.chips.find((c) => c.id === Number(chipEl.dataset.id));
    if (candidate && candidate !== dragged) return candidate;
  }
  return null;
}

async function combineChips(chips) {
  const names = chips.map((c) => c.name);
  const key = comboKey(names);
  const avg = (fn) => chips.reduce((sum, c) => sum + fn(c), 0) / chips.length;
  const midX = avg((c) => c.x) + 40;
  const midY = avg((c) => c.y);

  if (state.combos.has(key)) {
    applyResults(state.combos.get(key), { model: null }, midX, midY);
    save();
    return;
  }

  chips.forEach(removeChip);
  const brew = createBrew(midX, midY);

  try {
    const answer = await generateCombination(names, (m) => {
      brew.querySelector(".model").textContent = m.name;
    });
    state.combos.set(key, answer.results);
    const fresh = answer.results.filter((r) => !state.discovered.has(r));
    answer.results.forEach((r) => state.discovered.set(r, { recipe: names }));
    if (fresh.length) {
      state.recentDiscoveries = fresh.concat(state.recentDiscoveries).slice(0, 8);
    }
    removeBrew(brew);
    applyResults(answer.results, { model: answer.model, fresh: fresh }, midX, midY);
    updateProgress();
    renderSidebar(searchEl.value);
    save();
  } catch (err) {
    removeBrew(brew);
    chips.forEach((c) => addChip(c.name, c.x, c.y, true));
    showToast(errorMessage(err), "error");
  }
}

function applyResults(results, info, x, y) {
  if (!results || !results.length) return;
  results.forEach((name, i) => {
    const chip = addChip(name, x + (i - (results.length - 1) / 2) * 36, y + (i % 2) * 54, true);
    if (info.fresh && info.fresh.includes(name)) chip.box.classList.add("fresh");
  });
  hideHint();
  if (info.fresh && info.fresh.length) {
    showToast("Nouveau : " + info.fresh.join(", "), "discovery", info.model);
  } else if (info.model) {
    showToast(emojiFor(results[0]) + " " + results.join(" | "), "success", info.model);
  }
}

function createBrew(x, y) {
  const brew = document.createElement("div");
  brew.className = "brew";
  brew.innerHTML = '<span class="spin">\u2733</span><span class="model">Choix du modèle…</span>';
  brew.style.left = Math.max(6, x) + "px";
  brew.style.top = Math.max(6, y) + "px";
  boardEl.appendChild(brew);
  return brew;
}

function removeBrew(brew) {
  brew.remove();
}

function errorMessage(err) {
  const code = String(err && err.message);
  if (code === "RATE_LIMITED") return "La Horde est saturée. Réessaie dans un instant.";
  if (code === "TEMPS_DEPASSE") return "Aucun worker n'a répondu à temps. Réessaie.";
  return "La Horde n'a pas répondu (" + code + "). Réessaie.";
}

function showToast(text, kind, model) {
  const toast = document.createElement("div");
  toast.className = ("toast " + (kind || "")).trim();
  const textSpan = document.createElement("span");
  textSpan.className = "text";
  textSpan.textContent = text;
  toast.appendChild(textSpan);
  if (model) {
    const modelSpan = document.createElement("span");
    modelSpan.className = "model";
    modelSpan.textContent = model;
    toast.appendChild(modelSpan);
  }
  toastWrapEl.appendChild(toast);
  setTimeout(() => toast.remove(), 4200);
}

function openModal(html) {
  modalContentEl.innerHTML = html;
  modalBackdropEl.classList.remove("hidden");
}

function closeModal() {
  modalBackdropEl.classList.add("hidden");
}

function showWelcome() {
  openModal(
    "<h1>Science Alchemy</h1>" +
    "<p>Deux éléments se combinent, le carnet en invente un nouveau. C'est toute la règle.</p>" +
    "<h3>Comment jouer</h3>" +
    "<ul>" +
    "<li>Glisse un élément sur un autre pour les mélanger.</li>" +
    "<li>Ou clique sur plusieurs éléments — jusqu'à dix — puis « Combiner ».</li>" +
    "<li>Clique un élément de l'index pour le remettre sur le plateau.</li>" +
    "<li>Tout est sauvegardé dans ce navigateur.</li>" +
    "</ul>" +
    "<h3>Qui invente les éléments</h3>" +
    "<p>Chaque mélange part sur un modèle de l'AI Horde, tiré au sort : les gros modèles scientifiques sortent plus souvent que les petits. Si le modèle tiré ne répond pas, un autre prend le relais.</p>"
  );
}

function showModels() {
  const rows = MODEL_POOL.map(
    (m) =>
      '<tr><td><span class="rank rank-' +
      m.rank.toLowerCase() +
      '">' +
      m.rank +
      "</span>" +
      m.name +
      "</td><td>×" +
      m.weight +
      "</td></tr>"
  ).join("");
  openModal(
    "<h1>Les modèles</h1>" +
    "<p>Chaque combinaison part sur un modèle tiré au sort. Plus le rang est haut, plus il a de chances de sortir :</p>" +
    "<ul>" +
    "<li><strong>S</strong> — gros modèles scientifiques, poids 10</li>" +
    "<li><strong>A</strong> — intermédiaires, poids 5</li>" +
    "<li><strong>B</strong> — orientés narration, poids 2</li>" +
    "<li><strong>C</strong> — très petits, poids 0,4</li>" +
    "</ul>" +
    '<p class="muted">Un modèle hors ligne est écarté et le tirage est relancé. Si aucun ne répond, un nom de secours est fabriqué localement.</p>' +
    '<table class="model-table">' +
    rows +
    "</table>"
  );
}

modalCloseEl.addEventListener("click", closeModal);
modalBackdropEl.addEventListener("click", (event) => {
  if (event.target === modalBackdropEl) closeModal();
});
document.getElementById("modelsBtn").addEventListener("click", showModels);
searchEl.addEventListener("input", () => renderSidebar(searchEl.value));
combineBarEl.addEventListener("click", () => {
  const chips = state.chips.filter((c) => selection.has(c.id));
  clearSelection();
  if (chips.length >= 2) combineChips(chips);
});

document.getElementById("clearBtn").addEventListener("click", () => {
  Array.from(state.chips).forEach(removeChip);
  clearSelection();
  save();
});

document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("Effacer le carnet et repartir des quatre éléments de base ?")) return;
  localStorage.removeItem(SAVE_KEY);
  location.reload();
});

function init() {
  const loaded = load();
  if (!loaded) {
    const rect = boardEl.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const offsets = [
      [-130, -80],
      [50, -80],
      [-130, 30],
      [50, 30]
    ];
    BASE_ELEMENTS.forEach((name, i) => {
      state.discovered.set(name, { recipe: null });
      addChip(name, cx + offsets[i][0], cy + offsets[i][1], true);
    });
    showWelcome();
  }
  updateProgress();
  renderSidebar();
  if (state.chips.length > 4) hideHint();
}

init();
