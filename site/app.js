// Dernière Sortie — répertoire statique, données : ../data/gta6.json
const DATA_URL = "../data/gta6.json";
const PAGE = 48;

const CATS = {
  mystery:        { label: "Énigmes",             c: "#ff4f9a" },
  heist:          { label: "Casses",              c: "#7dffa1" },
  vehicle:        { label: "Véhicules",           c: "#ffa53b" },
  weapon:         { label: "Armes",               c: "#ff6b5a" },
  "side-mission": { label: "Missions secondaires", c: "#c08bff" },
  activity:       { label: "Activités",           c: "#2ad4c4" },
  collectible:    { label: "Collectibles",        c: "#ffd23f" },
  property:       { label: "Propriétés",          c: "#8fb8ff" },
  outfit:         { label: "Tenues",              c: "#ffb3d1" },
  other:          { label: "Boutiques et services", c: "#c9b9c9" },
};
const REWARDS = {
  argent: "Argent", arme: "Arme", vehicule: "Véhicule", bonus: "Bonus de stats",
  tenue: "Tenue ou style", propriete: "Propriété", trophee: "Trophée", progression: "Progression 100 %",
};
const VALUE_KIND = { payout: "butin", price: "prix", reward: "gain", sell_value: "revente" };
const CONF = { high: "fiable (2+ sources)", medium: "probable", low: "à vérifier (1 source)" };
const VIEWS = ["repertoire", "carte", "chronologie"];
const LEGACY = { catalogue: "repertoire", chapitres: "chronologie" };

// ---------- état ----------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
};
const state = {
  data: null, byId: new Map(),
  done: new Set(store.get("lfg-done", [])),
  chapter: store.get("lfg-chapter", 1),
  cats: new Set(), rewards: new Set(), shown: PAGE, view: null,
};

// ---------- utilitaires ----------
const $ = (s, r = document) => r.querySelector(s);
const mobile = window.matchMedia("(max-width: 900px)");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? esc(u) : "");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const money = (v) => "$" + v.toLocaleString("fr-FR").replace(/ | /g, " ");
const cat = (e) => CATS[e.category] || CATS.other;
const title = (e) => e.name_fr || e.name;
const where = (e) => [e.location.area, e.location.region].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
const img = (url, alt, extra = "") =>
  `<img src="${safeUrl(url)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" ${extra}>`;

function toggleDone(id) {
  state.done.has(id) ? state.done.delete(id) : state.done.add(id);
  store.set("lfg-done", [...state.done]);
}

// ---------- routeur ----------
function route() {
  let [, view = "repertoire", id] = location.hash.split("/");
  view = LEGACY[view] || view;
  if (view === "fiche" && id) { openDrawer(decodeURIComponent(id)); return; }
  const v = VIEWS.includes(view) ? view : "repertoire";
  closeDrawer(false);
  showView(v);
}
function showView(v) {
  if (state.view && state.view !== v) window.scrollTo(0, 0);
  document.querySelectorAll(".view").forEach((s) => (s.hidden = s.id !== `view-${v}`));
  document.querySelectorAll(".tabs a").forEach((a) =>
    a.dataset.view === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  state.view = v;
  if (v === "repertoire") renderRepertoire();
  if (v === "chronologie") renderChronologie();
  if (v === "carte") renderMap();
}

// ---------- Répertoire ----------
function filters() {
  return {
    q: norm($("#q").value.trim()),
    available: $("#f-available").checked, missable: $("#f-missable").checked,
    steps: $("#f-steps").checked, value: $("#f-value").checked, images: $("#f-images").checked,
    hideDone: $("#f-hide-done").checked, char: $("#f-char").value, sort: $("#sort").value,
  };
}

function filtered() {
  const f = filters();
  const xs = state.data.items.filter((e) => {
    if (state.cats.size && !state.cats.has(e.category)) return false;
    if (state.rewards.size && !e.reward_kinds.some((k) => state.rewards.has(k))) return false;
    if (f.available && e.chapter_from && e.chapter_from > state.chapter) return false;
    if (f.available && e.missable && e.missable_chapter && e.missable_chapter < state.chapter) return false;
    if (f.missable && !e.missable) return false;
    if (f.steps && e.steps.length < 4) return false;
    if (f.value && e.value_usd == null) return false;
    if (f.images && !e.images.length) return false;
    if (f.hideDone && state.done.has(e.id)) return false;
    if (f.char && e.character !== f.char && e.character !== "both") return false;
    if (f.q && !e._search.includes(f.q)) return false;
    return true;
  });
  const byName = (a, b) => title(a).localeCompare(title(b), "fr");
  const sorters = {
    "value-desc": (a, b) => (b.value_usd ?? -1) - (a.value_usd ?? -1) || b.images.length - a.images.length || byName(a, b),
    "value-asc": (a, b) => (a.value_usd ?? Infinity) - (b.value_usd ?? Infinity) || byName(a, b),
    images: (a, b) => b.images.length - a.images.length || byName(a, b),
    steps: (a, b) => b.steps.length - a.steps.length || byName(a, b),
    chapter: (a, b) => (a.chapter_from ?? 9) - (b.chapter_from ?? 9) || byName(a, b),
    name: byName,
  };
  return xs.sort(sorters[f.sort]);
}

function renderFacets() {
  const counts = {}, rcounts = {};
  state.data.items.forEach((e) => {
    counts[e.category] = (counts[e.category] || 0) + 1;
    e.reward_kinds.forEach((k) => (rcounts[k] = (rcounts[k] || 0) + 1));
  });
  // vignette d'illustration par type : la fiche la plus illustrée
  const cover = {};
  state.data.items.forEach((e) => {
    if (e.images.length && (!cover[e.category] || e.images.length > cover[e.category].images.length)) cover[e.category] = e;
  });
  $("#cat-tiles").innerHTML = Object.entries(CATS).filter(([k]) => counts[k]).map(([k, v]) => `
    <button type="button" class="cat-tile" style="--c:${v.c}" data-cat="${k}" aria-pressed="${state.cats.has(k)}">
      ${cover[k] ? img(cover[k].images[0].url, "", 'onerror="this.remove()"') : ""}
      <span class="cat-tile-label">${v.label}</span><span class="cat-tile-n">${counts[k]}</span>
    </button>`).join("");
  $("#reward-chips").innerHTML = Object.entries(REWARDS).filter(([k]) => rcounts[k]).map(([k, label]) =>
    `<button type="button" class="chip" data-reward="${k}" aria-pressed="${state.rewards.has(k)}">${label}<span class="n">${rcounts[k]}</span></button>`).join("");
}

function tile(e) {
  const c = cat(e);
  const cover = e.images[0];
  const locked = e.chapter_from && e.chapter_from > state.chapter;
  const done = state.done.has(e.id);
  const tags = [
    e.chapter_from ? `<span class="tag ${locked ? "locked" : ""}">Chap. ${e.chapter_from}+</span>` : "",
    e.steps.length >= 4 ? `<span class="tag">${e.steps.length} étapes</span>` : "",
    e.missable ? `<span class="tag timed" title="À faire avant ${esc(e.missable_after_fr || "")}">Limité au chap. ${e.missable_chapter ?? "?"}</span>` : "",
    done ? `<span class="tag done">Fait</span>` : "",
  ].join("");
  return `<li class="tile ${done ? "is-done" : ""}" style="--c:${c.c}">
    <button type="button" data-id="${esc(e.id)}">
      <div class="tile-img">
        ${cover ? img(cover.url, "", 'onerror="this.remove()"') : ""}
        <span class="ph" aria-hidden="true">${esc(c.label)}</span>
        ${e.images.length > 1 ? `<span class="shots">${e.images.length} captures</span>` : ""}
        ${e.value_usd != null ? `<span class="money">${money(e.value_usd)}<small>${VALUE_KIND[e.value_kind] || ""}</small></span>` : ""}
      </div>
      <div class="tile-body">
        <span class="tile-cat">${esc(c.label)}${e.subcategory_fr ? " · " + esc(e.subcategory_fr) : ""}</span>
        <h3 class="tile-name">${esc(title(e))}</h3>
        ${title(e) !== e.name_en ? `<p class="tile-en">En jeu : ${esc(e.name_en)}</p>` : ""}
        ${e.reward_summary ? `<p class="tile-reward"><span>Rapporte</span>${esc(e.reward_summary)}</p>` : ""}
        ${where(e) ? `<p class="tile-where">${esc(where(e))}</p>` : ""}
        <div class="tile-foot">${tags}</div>
      </div>
    </button>
  </li>`;
}

function renderRepertoire() {
  const xs = filtered();
  $("#count").textContent = `${xs.length} fiche${xs.length > 1 ? "s" : ""}`;
  $("#grid").innerHTML = xs.length
    ? xs.slice(0, state.shown).map(tile).join("")
    : `<li class="empty">Aucune fiche ne correspond. Retire un filtre ou change de chapitre.</li>`;
  $("#more").hidden = xs.length <= state.shown;
  $("#more").textContent = `Afficher plus (${xs.length - state.shown} restantes)`;
  const f = filters();
  const active = state.cats.size + state.rewards.size + (f.char ? 1 : 0) +
    ["available", "missable", "steps", "value", "images", "hideDone"].filter((k) => f[k]).length;
  $("#filters-count").hidden = !active;
  $("#filters-count").textContent = active;
}

// ---------- Chronologie ----------
function renderChronologie() {
  const root = $("#view-chronologie");
  const timed = state.data.items.filter((e) => e.missable);
  const legs = state.data.chapters.map((ch) => {
    const n = ch.chapter;
    const lost = timed.filter((e) => e.missable_chapter === n);
    const unlocks = state.data.items.filter((e) => e.chapter_from === n && !e.missable && e.category !== "collectible").length;
    const cls = n === state.chapter ? "current" : n < state.chapter ? "past" : "";
    const signs = (ch.points_of_no_return || []).map((p) => `
      <div class="exit-sign">
        <span class="exit-tab">Sans retour</span>
        <h3>Avant de lancer « ${esc(p.mission_fr || p.mission)} »</h3>
        ${p.mission_fr && p.mission_fr !== p.mission ? `<p class="exit-en">En jeu : ${esc(p.mission)}</p>` : ""}
        <ul>${p.consequences.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      </div>`).join("");
    return `
      <section class="leg ${cls}" aria-labelledby="leg-${n}">
        <div class="leg-num" aria-hidden="true">${n}</div>
        <h2 class="leg-title" id="leg-${n}">${esc(ch.title_fr || ch.title || "Chapitre " + n)}${n === state.chapter ? '<span class="you-are-here">Tu es ici</span>' : ""}</h2>
        <p class="leg-meta">${ch.main_missions?.length || "?"} missions principales · ${unlocks} fiches débloquées</p>
        <details class="missions"><summary>Missions du chapitre</summary>
          <ol>${(ch.main_missions_fr || ch.main_missions || []).map((m) => `<li>${esc(m)}</li>`).join("")}</ol></details>
        ${signs}
        ${lost.length ? `<h3 class="lost-title">Limité à ce chapitre (${lost.filter((e) => state.done.has(e.id)).length}/${lost.length} faits)</h3>
        <ul class="lost-list">${lost.map(timedItem).join("")}</ul>` : ""}
      </section>`;
  }).join("");
  const free = timed.filter((e) => !e.missable_chapter);
  root.innerHTML = `
    <div class="road-hero">
      <h1>L'histoire, chapitre par chapitre</h1>
      <p>Ce que chaque chapitre ouvre, et les quelques missions qui ferment des portes derrière elles. Les missions ne se rejouent pas : passe ici avant de lancer une mission marquée « sans retour ».</p>
    </div>
    <nav class="leg-jump" aria-label="Aller au chapitre">${state.data.chapters.map((ch) =>
      `<button type="button" data-leg="${ch.chapter}" class="${ch.chapter === state.chapter ? "current" : ""}" aria-label="Chapitre ${ch.chapter}">${ch.chapter}</button>`).join("")}</nav>
    <div class="road">${legs}</div>
    ${free.length ? `<div class="offroad"><h2>Selon tes choix</h2>
      <p class="leg-meta">Ces rencontres se perdent selon ce que tu fais, pas selon l'histoire.</p>
      <ul class="lost-list">${free.map(timedItem).join("")}</ul></div>` : ""}`;
  root.querySelectorAll(".lost-item input").forEach((cb) =>
    cb.addEventListener("change", () => { toggleDone(cb.dataset.id); renderChronologie(); }));
  root.querySelectorAll(".leg-jump button").forEach((b) => b.addEventListener("click", () => {
    const leg = $(`#leg-${b.dataset.leg}`).closest(".leg");
    window.scrollTo({ top: leg.getBoundingClientRect().top + scrollY - 60, behavior: "smooth" });
  }));
  root.querySelectorAll(".lost-item button").forEach((b) =>
    b.addEventListener("click", () => (location.hash = `#/fiche/${encodeURIComponent(b.dataset.id)}`)));
}

function timedItem(e) {
  const d = state.done.has(e.id);
  return `<li class="lost-item ${d ? "done" : ""}">
    <input type="checkbox" data-id="${esc(e.id)}" ${d ? "checked" : ""} aria-label="Marquer ${esc(title(e))} comme fait">
    <button type="button" data-id="${esc(e.id)}">${esc(title(e))}</button>
    <span class="before">${esc(cat(e).label)}${e.reward_summary ? " · " + esc(e.reward_summary) : ""}</span>
  </li>`;
}

// ---------- Fiche ----------
let lastFocus = null;
function openDrawer(id) {
  const e = state.byId.get(id);
  if (!e) { location.hash = "#/repertoire"; return; }
  if (!state.view) showView("repertoire");
  lastFocus = document.activeElement;
  const c = cat(e);
  const panel = $(".drawer-panel");
  panel.style.setProperty("--c", c.c);
  const list = (arr) => `<ul class="plain">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  const facts = [
    ["Disponible dès", e.chapter_from ? `Chapitre ${e.chapter_from}` : "Non précisé"],
    ["Personnage", { both: "Jason et Lucia", unknown: "Non précisé" }[e.character] || e.character],
    where(e) && ["Lieu", where(e)],
    ["Fiabilité", CONF[e.confidence]],
  ].filter(Boolean);
  const hasCoords = e.location.coords && typeof e.location.coords.lat === "number";
  const shots = e.images.slice(0, 60);
  const rewards = e.rewards.length ? e.rewards : e.reward_summary ? [e.reward_summary] : [];

  panel.innerHTML = `
    <button type="button" class="d-close" data-close>Fermer</button>
    ${shots.length ? `<figure class="d-hero">
      <a id="d-hero-link" href="${safeUrl(shots[0].url)}" target="_blank" rel="noopener">${img(shots[0].url, shots[0].caption || title(e), 'id="d-hero-img"')}</a>
      <figcaption id="d-hero-cap">${esc(shots[0].caption || "")}</figcaption>
    </figure>
    ${shots.length > 1 ? `<div class="d-thumbs" role="list">${shots.map((s, i) => `
      <button type="button" role="listitem" class="d-thumb" data-i="${i}" aria-pressed="${i === 0}" aria-label="Capture ${i + 1}">${img(s.url, "", `onerror="this.closest('button').remove()"`)}</button>`).join("")}</div>` : ""}` : ""}
    <p class="d-cat">${esc(c.label)}${e.subcategory_fr ? " · " + esc(e.subcategory_fr) : ""}</p>
    <h1 class="d-title" id="d-title">${esc(title(e))}</h1>
    ${title(e) !== e.name_en ? `<p class="d-en">Nom en jeu : ${esc(e.name_en)}</p>` : ""}
    ${rewards.length || e.value_usd != null ? `<div class="d-reward">
      <h2>Ce que ça rapporte</h2>
      ${e.value_usd != null ? `<p class="d-money">${money(e.value_usd)} <small>${VALUE_KIND[e.value_kind] || "valeur"}</small></p>` : ""}
      ${rewards.length ? list(rewards) : ""}
    </div>` : ""}
    ${e.missable ? `<p class="d-timed">Limité dans le temps : à faire avant « ${esc(e.missable_after_fr || "la fin du chapitre " + e.missable_chapter)} »${e.missable_chapter ? ` (chapitre ${e.missable_chapter})` : ""}.</p>` : ""}
    <dl class="d-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
    <div class="d-actions">
      <button type="button" class="btn" id="d-done" aria-pressed="${state.done.has(e.id)}">${state.done.has(e.id) ? "Fait" : "Marquer comme fait"}</button>
      ${hasCoords ? `<button type="button" class="btn primary" id="d-map">Voir sur la carte</button>` : ""}
      ${safeUrl(e.location.map_url) ? `<a class="btn" href="${safeUrl(e.location.map_url)}" target="_blank" rel="noopener">Carte de la source</a>` : ""}
    </div>
    ${e.location.description ? `<section class="d-section"><h2>Où aller</h2><p>${esc(e.location.description)}</p></section>` : ""}
    ${e.prerequisites.length ? `<section class="d-section"><h2>Prérequis</h2>${list(e.prerequisites)}</section>` : ""}
    ${e.steps.length ? `<section class="d-section"><h2>Étapes</h2><ol class="steps">${e.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></section>` : ""}
    ${e.notes ? `<section class="d-section"><h2>À savoir</h2><p class="notes">${esc(e.notes)}</p></section>` : ""}
    <section class="d-section"><h2>Sources</h2><ul class="plain sources">${e.sources.map((s) => `<li><a href="${safeUrl(s)}" target="_blank" rel="noopener">${esc(s)}</a></li>`).join("")}</ul></section>`;

  $("#drawer").hidden = false;
  document.body.style.overflow = "hidden";
  panel.scrollTop = 0;
  panel.focus();
  $("#d-hero-img")?.addEventListener("error", (ev) => {
    const next = panel.querySelector(".d-thumb:not([aria-pressed='true'])");
    next ? next.click() : ev.target.closest("figure").remove();
  });
  panel.querySelectorAll(".d-thumb").forEach((b) => b.addEventListener("click", () => {
    const s = shots[+b.dataset.i];
    $("#d-hero-img").src = s.url;
    $("#d-hero-link").href = s.url;
    $("#d-hero-cap").textContent = s.caption || "";
    panel.querySelectorAll(".d-thumb").forEach((t) => t.setAttribute("aria-pressed", t === b));
  }));
  $("#d-done").addEventListener("click", (ev) => {
    toggleDone(e.id);
    const on = state.done.has(e.id);
    ev.target.setAttribute("aria-pressed", on);
    ev.target.textContent = on ? "Fait" : "Marquer comme fait";
    refreshBehind();
  });
  $("#d-map")?.addEventListener("click", () => { state.focusItem = e.id; location.hash = "#/carte"; });
}

function closeDrawer(updateHash = true) {
  if ($("#drawer").hidden) return;
  $("#drawer").hidden = true;
  document.body.style.overflow = "";
  if (updateHash) history.replaceState(null, "", `#/${state.view || "repertoire"}`);
  lastFocus?.focus?.();
}
function refreshBehind() {
  if (state.view === "repertoire") renderRepertoire();
  if (state.view === "chronologie") renderChronologie();
}

// ---------- Carte ----------
const G8 = 187.5 / 256; // espace Game8 0–256 -> Leaflet CRS.Simple
const LAYER_COLORS = {
  "Fiches du guide": "#ff4f9a", Collectibles: "#ffd23f", Vehicles: "#ffa53b", "Weapon Stores": "#ff6b5a",
  "Illegal Operations": "#7dffa1", Activities: "#2ad4c4", "WAiNK Scan Locations": "#c08bff", Stunts: "#8fb8ff",
  "Points of Interest": "#ffb3d1", "Clothing Stores": "#9a8aa8", "Food and Drink": "#9a8aa8", Autres: "#c9b9c9",
};
const LAYER_LABELS = {
  Collectibles: "Collectibles", Vehicles: "Véhicules et garages", "Weapon Stores": "Armureries",
  "Illegal Operations": "Opérations de gangs", Activities: "Activités et banques", "WAiNK Scan Locations": "Scans WAiNK",
  Stunts: "Cascades", "Points of Interest": "Points d'intérêt", "Clothing Stores": "Vêtements", "Food and Drink": "Restauration",
};
const DEFAULT_OFF = new Set(["Clothing Stores", "Food and Drink"]);
let map, layers = {}, itemMarkers = new Map();

function renderMap() {
  if (!window.L) { $("#map").textContent = "Leaflet n'a pas pu être chargé."; return; }
  if (!map) buildMap();
  setTimeout(() => {
    map.invalidateSize();
    if (state.focusItem && itemMarkers.has(state.focusItem)) {
      const m = itemMarkers.get(state.focusItem);
      layers["Fiches du guide"].addTo(map);
      map.setView(m.getLatLng(), 6);
      m.openPopup();
      state.focusItem = null;
    }
  }, 50);
}

function buildMap() {
  map = L.map("map", {
    crs: L.CRS.Simple, minZoom: 1, maxZoom: 7, zoomSnap: 0.5,
    renderer: L.canvas({ tolerance: mobile.matches ? 10 : 3 }), // zone de toucher élargie au doigt
    maxBounds: [[-40, -40], [227.5, 227.5]],
  });
  L.tileLayer("https://assets.game8.co/tools/map/gta6tilemap/{z}_{x}_{y}.webp", {
    tileSize: 187.5, maxNativeZoom: 5, maxZoom: 7, minZoom: 0, noWrap: true,
    bounds: [[0, 0], [187.5, 187.5]],
    attribution: 'Fond de carte et points : <a href="https://game8.co/games/GTA-6/archives/638636" target="_blank" rel="noopener">Game8</a>',
  }).addTo(map);
  map.setView([105, 115], 2);

  const groups = {};
  const add = (g, mk) => (groups[g] ||= []).push(mk);
  const marker = (lat, lng, color, html) =>
    L.circleMarker([lat * G8, lng * G8], { radius: 5, color: "#1b1035", weight: 1.5, fillColor: color, fillOpacity: .95 })
      .bindPopup(html, { maxWidth: 280 });

  state.data.items.forEach((e) => {
    const k = e.location.coords;
    if (!k || typeof k.lat !== "number") return;
    const m = marker(k.lat, k.lng, LAYER_COLORS["Fiches du guide"], popupItem(e));
    m.setRadius(7);
    itemMarkers.set(e.id, m);
    add("Fiches du guide", m);
  });
  state.data.map_markers.forEach((p) => {
    if (!p.coords || typeof p.coords.lat !== "number") return;
    const g = LAYER_COLORS[p.group] ? p.group : "Autres";
    add(g, marker(p.coords.lat, p.coords.lng, LAYER_COLORS[g], popupMarker(p)));
  });

  const list = $("#layer-list");
  Object.keys(LAYER_COLORS).filter((g) => groups[g]).forEach((g) => {
    layers[g] = L.layerGroup(groups[g]);
    const on = !DEFAULT_OFF.has(g);
    if (on) layers[g].addTo(map);
    const label = document.createElement("label");
    label.className = "layer";
    label.style.setProperty("--c", LAYER_COLORS[g]);
    label.innerHTML = `<input type="checkbox" ${on ? "checked" : ""}><span class="dot"></span>${esc(LAYER_LABELS[g] || g)}<span class="n">${groups[g].length}</span>`;
    label.querySelector("input").addEventListener("change", (ev) => ev.target.checked ? layers[g].addTo(map) : layers[g].remove());
    list.append(label);
  });

  map.on("popupopen", (ev) => {
    ev.popup.getElement().querySelector("[data-open]")?.addEventListener("click", (b) =>
      (location.hash = `#/fiche/${encodeURIComponent(b.currentTarget.dataset.open)}`));
  });
}

function popupItem(e) {
  const cover = e.images[0];
  return `<div class="pop"><h3>${esc(title(e))}</h3><p>${esc(cat(e).label)}${where(e) ? " · " + esc(where(e)) : ""}</p>
    ${e.reward_summary ? `<p><strong>Rapporte :</strong> ${esc(e.reward_summary)}</p>` : ""}
    ${cover ? img(cover.url, "", 'onerror="this.remove()"') : ""}
    <button type="button" class="btn primary" data-open="${esc(e.id)}">Ouvrir la fiche</button></div>`;
}
function popupMarker(p) {
  return `<div class="pop"><h3>${esc(p.name)}</h3><p>${esc(p.category)}${p.area ? " · " + esc(p.area) : ""}</p>
    ${p.description ? `<p>${esc(p.description)}</p>` : ""}
    ${p.image ? img(p.image, "", 'onerror="this.remove()"') : ""}</div>`;
}

// ---------- init ----------
async function init() {
  const res = await fetch(DATA_URL, { cache: "no-cache" });
  if (!res.ok) {
    $("main").textContent = `Impossible de charger ${DATA_URL} (${res.status}). Lance le site via un serveur HTTP à la racine du projet.`;
    return;
  }
  state.data = await res.json();
  state.data.items.forEach((e) => {
    e.reward_kinds ||= [];
    e._search = norm([e.name_fr, e.name, e.subcategory_fr, e.location.area, e.location.region,
      e.location.description, e.rewards.join(" ")].join(" "));
    state.byId.set(e.id, e);
  });

  const sel = $("#current-chapter");
  sel.value = state.chapter;
  sel.addEventListener("change", () => { state.chapter = +sel.value; store.set("lfg-chapter", state.chapter); refreshBehind(); });

  renderFacets();
  const rerender = () => { state.shown = PAGE; renderRepertoire(); };
  $("#filters-toggle").addEventListener("click", (ev) => {
    const open = $("#filters").classList.toggle("open");
    ev.currentTarget.setAttribute("aria-expanded", open);
  });
  // Calques : repliés par défaut sur téléphone, toujours ouverts sur grand écran
  const box = $("#layers-box");
  box.open = !mobile.matches;
  box.querySelector("summary").addEventListener("click", (ev) => { if (!mobile.matches) ev.preventDefault(); });
  box.addEventListener("toggle", () => map && setTimeout(() => map.invalidateSize(), 50));
  $("#cat-tiles").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cat]"); if (!b) return;
    const k = b.dataset.cat;
    state.cats.has(k) ? state.cats.delete(k) : state.cats.add(k);
    b.setAttribute("aria-pressed", state.cats.has(k)); rerender();
  });
  $("#reward-chips").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-reward]"); if (!b) return;
    const k = b.dataset.reward;
    state.rewards.has(k) ? state.rewards.delete(k) : state.rewards.add(k);
    b.setAttribute("aria-pressed", state.rewards.has(k)); rerender();
  });
  let t;
  $("#q").addEventListener("input", () => { clearTimeout(t); t = setTimeout(rerender, 120); });
  ["#f-available", "#f-missable", "#f-steps", "#f-value", "#f-images", "#f-hide-done", "#f-char", "#sort"].forEach((s) =>
    $(s).addEventListener("change", rerender));
  $("#reset-filters").addEventListener("click", () => {
    $("#q").value = "";
    ["#f-available", "#f-missable", "#f-steps", "#f-value", "#f-images", "#f-hide-done"].forEach((s) => ($(s).checked = false));
    $("#f-char").value = ""; state.cats.clear(); state.rewards.clear(); renderFacets(); rerender();
  });
  $("#more").addEventListener("click", () => { state.shown += PAGE; renderRepertoire(); });
  $("#grid").addEventListener("click", (ev) => {
    const b = ev.target.closest("button[data-id]");
    if (b) location.hash = `#/fiche/${encodeURIComponent(b.dataset.id)}`;
  });
  $("#drawer").addEventListener("click", (ev) => { if (ev.target.closest("[data-close]")) closeDrawer(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeDrawer(); });
  window.addEventListener("hashchange", route);
  route();
}
init();
