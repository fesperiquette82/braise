import { scoreProduct, scoreBasket, gradeFor, normalizeText } from "./scoring.js";
import { fetchProduct, searchCategory, mostSpecificCategory, productName, cleanBarcode, OffError, OFF_BASE } from "./off.js";
import { basket, history, snapshot, profileStore } from "./store.js";
import { PROFILES, PROFILE_SOURCES, normalizeProfile, profileSummary, isGeneral } from "./profiles.js";
import {
  SOURCES, GRADES, ADDITIVE_RULES, INGREDIENT_RULES, NUTRIENT_RULES, NOVA_RULES, BASE_SCORE,
  ADDITIVES_CAP, INGREDIENTS_PRO_CAP, INGREDIENTS_ANTI_CAP,
} from "./rules.js";
import { DII, EDIP } from "./reference.js";
import { RECIPES, INGREDIENTS, MEALS } from "./recipes.js";
import { usableProducts, pickProducts } from "./pick.js";
import { SYNERGIES, CONFLICTS, SYNERGY_SOURCES, EVIDENCE_LABELS, analyzeSynergies } from "./synergies.js";
import { pantry, PANTRY_SUGGESTIONS, parsePantryMarkdown, pantryToMarkdown } from "./pantry.js";
import { matchRecipes, pairingsFor, checkRecipeText, systemPrompt, compatIssues } from "./chef.js";
import { AI_MODES, PROVIDER_LABELS, aiKeys, aiMode, providersFor, hasAnyAi, askAI } from "./ai.js";

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDelta = (d) => (d > 0 ? "+" : "−") + String(Math.abs(Math.round(d * 10) / 10)).replace(".", ",");

const views = {
  scan: $("#view-scan"), product: $("#view-product"), basket: $("#view-basket"),
  list: $("#view-list"), about: $("#view-about"), profile: $("#view-profile"),
  recipes: $("#view-recipes"), recipe: $("#view-recipe"), cook: $("#view-cook"),
};

// ---------- Profil de santé ----------

let profile = normalizeProfile(profileStore.get());

function setProfile(p) {
  profile = normalizeProfile(p);
  profileStore.set(profile);
  updateProfileChip();
}

function updateProfileChip() {
  const chip = $("#profile-chip");
  chip.textContent = profileSummary(profile);
  chip.classList.toggle("flare", !!profile.flare);
}

/** Recalcule le score d'un élément mémorisé selon le profil actuel. */
function rescore(item) {
  if (!item.product) return item;
  const r = scoreProduct(item.product, profile);
  return { ...item, score: r.score, factors: r.factors };
}

function allSources(id) {
  return SOURCES[id] || PROFILE_SOURCES[id] || SYNERGY_SOURCES[id];
}

// ---------- Petits composants ----------

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2200);
}

function pill(score) {
  if (typeof score !== "number") return `<span class="pill none" title="Données insuffisantes">?</span>`;
  const g = gradeFor(score);
  return `<span class="pill" style="background:${g.color}" title="${esc(g.label)}">${score}</span>`;
}

function gauge(score, { size = 104, dark = false } = {}) {
  const r = 42, c = 2 * Math.PI * r;
  const g = gradeFor(score);
  const pct = typeof score === "number" ? score / 100 : 0;
  const color = g ? g.color : "#b8aea5";
  return `<svg class="gauge" viewBox="0 0 100 100" width="${size}" height="${size}" role="img"
      aria-label="${typeof score === "number" ? `Score ${score} sur 100` : "Score indisponible"}">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="${dark ? "#3a322d" : "#f1e7de"}" stroke-width="10"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round"
      stroke-dasharray="${c * pct} ${c}" transform="rotate(-90 50 50)"/>
    <text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="28"
      fill="${dark ? "#fff" : "#1f1a17"}">${typeof score === "number" ? score : "?"}</text>
    <text x="50" y="72" text-anchor="middle" font-size="10" fill="${dark ? "#d9cfc6" : "#5c534c"}">/ 100</text>
  </svg>`;
}

function sourceLink(id) {
  const s = allSources(id);
  return s ? `<a class="src" href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a>` : "";
}

function itemRow(i, { withQty = false } = {}) {
  const sub = i.brand;
  return `<li class="item" data-code="${esc(i.code)}">
    <a href="#/p/${esc(i.code)}" class="item-link">
      ${i.image ? `<img class="item-thumb" src="${esc(i.image)}" alt="" loading="lazy">` : `<span class="item-thumb"></span>`}
      <span class="item-main"><span class="item-name">${esc(i.name)}</span><span class="item-sub">${esc(sub || i.code)}</span></span>
    </a>
    ${withQty ? `<span class="qty">
        <button data-act="dec" aria-label="Retirer un ${esc(i.name)}">−</button>
        <span>${i.qty}</span>
        <button data-act="inc" aria-label="Ajouter un ${esc(i.name)}">+</button>
      </span>` : ""}
    ${pill(i.score)}
  </li>`;
}

function updateBadge() {
  const n = basket.all().reduce((s, i) => s + (i.qty || 1), 0);
  const b = $("#basket-badge");
  b.textContent = n;
  b.hidden = n === 0;
}

// ---------- Scanner ----------

const scanner = {
  stream: null, detector: null, zxing: null, running: false, lastCode: null,

  async start() {
    const status = $("#scan-status");
    status.className = "status";
    status.textContent = "";
    if (!navigator.mediaDevices?.getUserMedia) {
      status.className = "status error";
      status.textContent = "La caméra n'est pas disponible ici : tapez le code-barres.";
      return;
    }
    const video = $("#video");
    $("#scanner-idle").hidden = true;
    $("#btn-stop").hidden = false;
    $(".scanner").classList.add("on");
    this.running = true;
    this.lastCode = null;

    try {
      if ("BarcodeDetector" in window) {
        const formats = await BarcodeDetector.getSupportedFormats();
        const wanted = ["ean_13", "ean_8", "upc_a", "upc_e"].filter((f) => formats.includes(f));
        if (wanted.length) this.detector = new BarcodeDetector({ formats: wanted });
      }
      if (this.detector) {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
        });
        video.srcObject = this.stream;
        await video.play();
        this.loop();
      } else {
        await loadScript("vendor/zxing.min.js");
        const hints = new Map();
        const Z = window.ZXing;
        hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
        this.zxing = new Z.BrowserMultiFormatReader(hints, 300);
        await this.zxing.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } }, audio: false }, video,
          (result) => { if (result) this.found(result.getText()); },
        );
      }
    } catch (e) {
      this.stop();
      status.className = "status error";
      status.textContent = e && e.name === "NotAllowedError"
        ? "Accès à la caméra refusé. Autorisez-le dans le navigateur, ou tapez le code-barres."
        : "Impossible d'ouvrir la caméra. Tapez le code-barres.";
    }
  },

  async loop() {
    if (!this.running || !this.detector) return;
    const video = $("#video");
    try {
      if (video.readyState >= 2) {
        const codes = await this.detector.detect(video);
        if (codes.length) { this.found(codes[0].rawValue); return; }
      }
    } catch { /* image pas prête */ }
    setTimeout(() => this.loop(), 180);
  },

  found(code) {
    const c = cleanBarcode(code);
    if (!c || c === this.lastCode) return;
    this.lastCode = c;
    if (navigator.vibrate) navigator.vibrate(60);
    this.stop();
    location.hash = `#/p/${c}`;
  },

  stop() {
    this.running = false;
    if (this.zxing) { try { this.zxing.reset(); } catch { /* déjà arrêté */ } this.zxing = null; }
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
    const video = $("#video");
    video.srcObject = null;
    $("#scanner-idle").hidden = false;
    $("#btn-stop").hidden = true;
    $(".scanner").classList.remove("on");
  },
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("load " + src));
    document.head.appendChild(s);
  });
}

function renderScan() {
  const items = history.all().map(rescore);
  renderFlareCard();
  $("#history").innerHTML = items.map((i) => itemRow(i)).join("");
  $("#history-empty").hidden = items.length > 0;
  $("#btn-clear-history").hidden = items.length === 0;
}

// ---------- Fiche produit ----------

let current = null; // { product, result, item }

async function renderProduct(code) {
  const v = views.product;
  v.innerHTML = `<a href="#/scan" class="back">← Retour</a><p><span class="spinner"></span> Recherche du produit ${esc(code)}…</p>`;
  let product;
  try {
    product = await fetchProduct(code);
  } catch (e) {
    v.innerHTML = `<a href="#/scan" class="back">← Retour</a>
      <div class="empty"><h1>Oups</h1><p>${esc(e instanceof OffError ? e.message : "Erreur inattendue.")}</p>
      <button class="btn btn-primary" id="retry">Réessayer</button></div>`;
    $("#retry", v).onclick = () => renderProduct(code);
    return;
  }
  if (location.hash !== `#/p/${code}`) return; // l'utilisateur est parti ailleurs

  if (!product) {
    v.innerHTML = `<a href="#/scan" class="back">← Retour</a>
      <div class="empty"><h1>Produit introuvable</h1>
      <p>Le code ${esc(code)} n'est pas dans Open Food Facts. Vous pouvez l'y ajouter avec l'application Open Food Facts : il sera ensuite noté ici.</p>
      <a class="btn btn-primary" href="#/scan">Scanner un autre produit</a></div>`;
    return;
  }

  const name = productName(product);
  const result = scoreProduct(product, profile);
  const item = snapshot(product, result, name);
  current = { product, result, item };
  history.push(item);

  const pro = result.factors.filter((f) => f.kind === "pro");
  const anti = result.factors.filter((f) => f.kind === "anti");
  const infos = result.factors.filter((f) => f.kind === "info");
  const g = result.grade;
  const factorList = (list) => `<ul class="factors">${list.map((f) => `
      <li class="factor ${f.kind}">
        <div class="factor-head"><span>${esc(f.label)}</span>${f.kind === "info" ? "" : `<span class="delta">${fmtDelta(f.delta)}</span>`}</div>
        <p>${esc(f.detail)}</p>
        <p>${esc(f.why)}</p>
        ${sourceLink(f.source)}
      </li>`).join("")}</ul>`;

  const conf = { high: "Données complètes.", medium: "Quelques données manquent : score indicatif.",
    low: "Beaucoup de données manquent : score peu fiable.", none: "" }[result.confidence];

  v.innerHTML = `
    <a href="#/scan" class="back">← Retour</a>
    <div class="hero">
      ${product.image_front_small_url ? `<img class="hero-img" src="${esc(product.image_front_url || product.image_front_small_url)}" alt="">` : ""}
      <div>
        <h1>${esc(name)}</h1>
        <div class="muted small">${esc([product.brands, product.quantity].filter(Boolean).join(" · "))}</div>
        <div class="muted small">${esc(product.code)}</div>
      </div>
    </div>
    <div class="score-card">
      ${gauge(result.score)}
      <div>
        <p class="grade-label" style="color:${g ? g.color : "inherit"}">${g ? esc(g.label) : "Données insuffisantes"}</p>
        <p class="muted small" style="margin:.25rem 0 0">${g ? "Score de 0 (très inflammatoire) à 100 (très faible charge)." : "Ni ingrédients ni valeurs nutritionnelles dans Open Food Facts."} ${esc(conf)}</p>
      </div>
    </div>
    ${isGeneral(profile) ? "" : `<a class="profile-banner${profile.flare ? " flare" : ""}" href="#/profil">Score adapté à votre profil : <strong>${esc(profileSummary(profile))}</strong></a>`}
    <div class="actions">
      <button class="btn btn-primary" id="btn-add" ${result.score === null ? "disabled" : ""}>Ajouter au panier</button>
      <button class="btn" id="btn-alt">Trouver mieux</button>
    </div>
    <div id="alternatives"></div>
    ${infos.length ? `<h2>À savoir pour votre profil (${infos.length})</h2>${factorList(infos)}` : ""}
    ${pro.length ? `<h2>Ce qui charge (${pro.length})</h2>${factorList(pro)}` : ""}
    ${anti.length ? `<h2>Ce qui protège (${anti.length})</h2>${factorList(anti)}` : ""}
    ${result.score !== null && !pro.length && !anti.length ? `<p class="muted">Aucun facteur marquant : le produit reste au score de départ.</p>` : ""}
    ${result.missing.length ? `<div class="note"><strong>Données manquantes :</strong> ${esc(result.missing.join(", "))}.
      <p>Vous pouvez les compléter sur <a href="${OFF_BASE}/product/${esc(product.code)}" target="_blank" rel="noopener">la fiche Open Food Facts</a>.</p></div>` : ""}
    <p class="muted small">Données : <a href="${OFF_BASE}/product/${esc(product.code)}" target="_blank" rel="noopener">Open Food Facts</a> (licence ODbL).
      Score indicatif, pas un avis médical. <a href="#/methode">Comment est-il calculé ?</a></p>`;

  $("#btn-add", v).onclick = () => {
    basket.add(item);
    updateBadge();
    toast("Ajouté au panier");
  };
  $("#btn-alt", v).onclick = () => renderAlternatives(product, result);
}

async function renderAlternatives(product, result) {
  const box = $("#alternatives");
  const cat = mostSpecificCategory(product);
  if (!cat) {
    box.innerHTML = `<div class="note">Ce produit n'a pas de catégorie dans Open Food Facts : impossible de chercher des équivalents.</div>`;
    return;
  }
  box.innerHTML = `<p><span class="spinner"></span> Recherche de produits similaires…</p>`;
  let list;
  try {
    list = await searchCategory(cat);
  } catch (e) {
    box.innerHTML = `<div class="note">${esc(e instanceof OffError ? e.message : "Erreur de recherche.")}</div>`;
    return;
  }
  const base = typeof result.score === "number" ? result.score : 0;
  const better = list
    .filter((p) => p.code && p.code !== product.code)
    .map((p) => ({ p, r: scoreProduct(p, profile) }))
    .filter(({ r }) => typeof r.score === "number" && r.score >= base + 5 && r.confidence !== "low")
    .sort((a, b) => b.r.score - a.r.score)
    .slice(0, 6);
  const catLabel = cat.replace(/^en:/, "").replace(/-/g, " ");
  if (!better.length) {
    box.innerHTML = `<div class="note">Aucun produit nettement mieux noté parmi les ${list.length} plus courants de la catégorie « ${esc(catLabel)} ».</div>`;
    return;
  }
  box.innerHTML = `<h2>Mieux notés dans « ${esc(catLabel)} »</h2>
    <ul class="items">${better.map(({ p, r }) => itemRow(snapshot(p, r, productName(p)))).join("")}</ul>`;
}

// ---------- Panier ----------

function renderBasket() {
  const v = views.basket;
  const items = basket.all().map(rescore);
  if (!items.length) {
    v.innerHTML = `<h1>Mon panier</h1>
      <div class="empty"><p>Votre panier est vide.</p><p class="muted small">Scannez vos produits et ajoutez-les pour mesurer la charge inflammatoire de vos courses.</p>
      <a class="btn btn-primary" href="#/scan">Scanner un produit</a></div>`;
    return;
  }
  const b = scoreBasket(items);
  const order = ["low", "moderate", "high", "very-high"];
  const dist = order.filter((id) => b.distribution[id]).map((id) => {
    const g = GRADES.find((x) => x.id === id);
    return { g, n: b.distribution[id] };
  });
  const maxImpact = Math.max(1, ...b.topFactors.map((f) => f.impact));

  v.innerHTML = `
    <h1>Mon panier</h1>
    <div class="basket-summary">
      <div class="score-row">
        ${gauge(b.score, { dark: true })}
        <div>
          <p class="grade-label" style="color:${b.grade.color}">${esc(b.grade.label)}</p>
          <p class="small" style="margin:.25rem 0 0;color:#d9cfc6">Profil : ${esc(profileSummary(profile))}</p>
          <p class="small" style="margin:.25rem 0 0;color:#d9cfc6">${b.totalQty} produit${b.totalQty > 1 ? "s" : ""} notés · moyenne pondérée par la quantité</p>
        </div>
      </div>
      <div class="distribution" aria-hidden="true">${dist.map(({ g, n }) => `<span style="width:${(n / b.totalQty) * 100}%;background:${g.color}"></span>`).join("")}</div>
      <div class="legend">${dist.map(({ g, n }) => `<span><i style="background:${g.color}"></i>${esc(g.label)} : ${n}</span>`).join("")}</div>
    </div>

    ${b.topFactors.length ? `<h2>Ce qui pèse le plus</h2>
      <ul class="bars">${b.topFactors.map((f) => `<li><span>${esc(f.label)}</span><span class="muted small">${f.products} produit${f.products > 1 ? "s" : ""}</span>
        <span class="bar"><span style="width:${(f.impact / maxImpact) * 100}%"></span></span></li>`).join("")}</ul>` : ""}

    ${b.worst.length > 1 ? `<h2>À remplacer en priorité</h2><ul class="items">${b.worst.map((i) => itemRow(i)).join("")}</ul>` : ""}

    <div class="section-head"><h2>Tous les produits (${items.length})</h2><button class="link small" id="btn-clear">Vider le panier</button></div>
    <ul class="items" id="basket-items">${items.map((i) => itemRow(i, { withQty: true })).join("")}</ul>`;

  $("#basket-items", v).onclick = (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const code = btn.closest("[data-code]").dataset.code;
    const it = basket.all().find((i) => i.code === code);
    basket.setQty(code, (it.qty || 1) + (btn.dataset.act === "inc" ? 1 : -1));
    updateBadge();
    renderBasket();
  };
  $("#btn-clear", v).onclick = () => {
    if (confirm("Vider le panier ?")) { basket.clear(); updateBadge(); renderBasket(); }
  };
}

// ---------- Liste de référence ----------

let listFilter = "all";
let listQuery = "";

function renderList() {
  const v = views.list;
  const q = listQuery.trim().toLowerCase();
  const match = (...txt) => !q || txt.join(" ").toLowerCase().includes(q);
  const want = (kind) => listFilter === "all" || listFilter === kind;

  const additives = ADDITIVE_RULES.filter((r) => want("pro") && match(r.name, r.codes.join(" "), r.why));
  const ingredients = INGREDIENT_RULES.filter((r) => want(r.kind) && match(r.label, r.why));
  const nutrients = NUTRIENT_RULES.filter((r) => want(r.kind) && match(r.label, r.why));
  const dii = DII.filter((d) => want(d.value > 0 ? "pro" : "anti") && match(d.name, d.foods));
  const diiAnti = dii.filter((d) => d.value < 0).sort((a, b) => a.value - b.value);
  const diiPro = dii.filter((d) => d.value > 0).sort((a, b) => b.value - a.value);
  const syns = want("anti") ? SYNERGIES.filter((x) => match(x.title, x.why, x.tip)) : [];
  const confs = listFilter === "all" ? CONFLICTS.filter((x) => match(x.title, x.why, x.tip)) : [];
  const edipPro = want("pro") ? EDIP.pro.filter((x) => match(x)) : [];
  const edipAnti = want("anti") ? EDIP.anti.filter((x) => match(x)) : [];
  const maxAbs = Math.max(...DII.map((d) => Math.abs(d.value)));
  const diiRows = (rows, kind) => `<ul class="dii ${kind}">${rows.map((d) => `<li>
      <span class="dii-name">${esc(d.name)}</span>
      <span class="track"><span style="width:${(Math.abs(d.value) / maxAbs) * 100}%"></span></span>
      <span class="val">${(d.value > 0 ? "+" : "") + d.value.toFixed(3).replace(".", ",")}</span>
      <span class="dii-foods">${esc(d.foods)}</span></li>`).join("")}</ul>`;

  const refItem = (title, kind, body, src) => `<li><div class="ref-head"><span>${esc(title)}</span>
      <span class="tag ${kind}">${kind === "pro" ? "pro-inflammatoire" : "anti-inflammatoire"}</span></div>
      <p>${esc(body)}</p>${src ? sourceLink(src) : ""}</li>`;

  v.innerHTML = `
    <h1>Liste pro- et anti-inflammatoire</h1>
    <p class="muted small">Ce que Douce Assiette repère dans les produits, et les deux grandes références scientifiques sur lesquelles il s'appuie.</p>
    <input type="search" id="list-q" placeholder="Rechercher (ex. E471, sucre, curcuma…)" value="${esc(listQuery)}" aria-label="Rechercher dans la liste">
    <div class="chips" role="group" aria-label="Filtrer">
      ${[["all", "Tout"], ["pro", "Pro-inflammatoires"], ["anti", "Anti-inflammatoires"]].map(([id, l]) =>
        `<button class="chip" data-f="${id}" aria-pressed="${listFilter === id}">${l}</button>`).join("")}
    </div>

    ${dii.length ? `<h2>Nutriments et composés (DII)</h2>
      <p class="muted small">Poids de chaque nutriment dans le Dietary Inflammatory Index, avec des aliments qui en apportent. Plus la barre est longue, plus l'effet est marqué.</p>
      ${diiAnti.length ? `<h3 style="color:var(--low)">Anti-inflammatoires, du plus au moins marqué</h3>${diiRows(diiAnti, "anti")}` : ""}
      ${diiPro.length ? `<h3 style="color:var(--very-high)">Pro-inflammatoires, du plus au moins marqué</h3>${diiRows(diiPro, "pro")}` : ""}
      <p class="muted small">Valeurs recopiées de l'article ; à vérifier dans son tableau avant tout usage sérieux. Les aliments cités sont des exemples de sources, pas des recommandations adaptées à votre profil.</p>${sourceLink("dii")}` : ""}

    ${syns.length || confs.length ? `<h2>Associations d'aliments</h2>
      <p class="muted small">Certains aliments se renforcent quand on les mange ensemble ; d'autres se gênent. Les recettes les signalent automatiquement.</p>
      <ul class="syns">${syns.map((x) => synergyCard({ ...x, missing: [], cautions: x.warning ? [x.warning] : [] }, "ref")).join("")}${confs.map((c) => synergyCard(c, "conflict")).join("")}</ul>` : ""}

    ${additives.length ? `<h2>Additifs à surveiller</h2><ul class="ref">${additives.map((r) =>
      refItem(`${r.name} — ${r.codes.map((c) => c.toUpperCase()).join(", ")}`, "pro", r.why, r.source)).join("")}</ul>` : ""}

    ${ingredients.length || nutrients.length ? `<h2>Ingrédients et nutriments repérés</h2><ul class="ref">
      ${nutrients.map((r) => refItem(r.label, r.kind, r.why, r.source)).join("")}
      ${ingredients.map((r) => refItem(r.label, r.kind, r.why, r.source)).join("")}</ul>` : ""}

    ${edipPro.length || edipAnti.length ? `<h2>Groupes d'aliments (EDIP)</h2>
      <div class="cols">
        ${edipPro.length ? `<div><h3 style="color:var(--very-high)">Pro-inflammatoires</h3><ul>${edipPro.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : "<div></div>"}
        ${edipAnti.length ? `<div><h3 style="color:var(--low)">Anti-inflammatoires</h3><ul>${edipAnti.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
      </div>
      <p class="muted small">${esc(EDIP.note)}</p>${sourceLink("edip")}` : ""}



    ${!syns.length && !confs.length && !additives.length && !ingredients.length && !nutrients.length && !dii.length && !edipPro.length && !edipAnti.length
      ? `<p class="muted">Aucun résultat pour « ${esc(listQuery)} ».</p>` : ""}`;

  const input = $("#list-q", v);
  input.oninput = () => {
    listQuery = input.value;
    const pos = input.selectionStart;
    renderList();
    const again = $("#list-q", views.list);
    again.focus();
    again.setSelectionRange(pos, pos);
  };
  v.querySelectorAll(".chip").forEach((c) => {
    c.onclick = () => { listFilter = c.dataset.f; renderList(); };
  });
}

// ---------- Méthode ----------

function renderAbout() {
  const v = views.about;
  v.innerHTML = `
    <h1>Comment le score est calculé</h1>
    <p>Chaque produit part de <strong>${BASE_SCORE} points</strong>, puis gagne ou perd des points selon quatre familles de critères. Le résultat est borné entre 0 et 100 : <strong>plus il est haut, plus la charge inflammatoire est faible.</strong></p>
    <h2>1. Nutriments (pour 100 g)</h2>
    <ul>${NUTRIENT_RULES.map((r) => `<li><strong>${esc(r.label)}</strong> : ${r.kind === "pro" ? "jusqu'à −" : "jusqu'à +"}${r.max} points
      (de ${r.lo} à ${r.hi} ${esc(r.unit)}${r.loDrink !== undefined ? `, de ${r.loDrink} à ${r.hiDrink} ${esc(r.unit)} pour les boissons` : ""}).</li>`).join("")}
      <li><strong>Acides gras trans</strong> ou huile hydrogénée : −10 points.</li></ul>
    <p class="muted small">Les directions et l'ordre d'importance suivent le Dietary Inflammatory Index. Pénalité « graisses saturées » divisée par deux si elles font moins de 20 % des graisses (huile d'olive, noix…).</p>
    <h2>2. Degré de transformation (NOVA)</h2>
    <ul>${Object.entries(NOVA_RULES).map(([k, r]) => `<li>${esc(r.label)} : ${r.delta > 0 ? "+" : r.delta < 0 ? "−" : "±"}${Math.abs(r.delta)}</li>`).join("")}</ul>
    <h2>3. Additifs</h2>
    <p>${ADDITIVE_RULES.length} familles d'additifs étudiées pour leurs effets sur l'intestin ou l'inflammation, de −3 à −6 points chacune, ${ADDITIVES_CAP} au maximum. Détail dans l'onglet <a href="#/liste">Liste</a>.</p>
    <h2>4. Ingrédients</h2>
    <p>La liste d'ingrédients est lue pour repérer des groupes d'aliments : charcuterie, sirops de sucre, farine raffinée… (jusqu'à ${INGREDIENTS_PRO_CAP}) et céréales complètes, légumineuses, poissons gras, épices… (jusqu'à +${INGREDIENTS_ANTI_CAP}).</p>
    <h2>Profils de santé</h2>
    <p>Dans <a href="#/profil">Mon profil</a>, vous pouvez cocher une ou plusieurs situations. Le score s'adapte et chaque ajustement est signalé sur la fiche produit :</p>
    <ul>
      <li><strong>MICI</strong> : additifs déconseillés par l'IOIBD (carraghénanes, E466, polysorbate 80, E171), maltodextrine, sulfites, viande rouge et transformée pénalisés en plus.</li>
      <li><strong>MICI en poussée</strong> : logique pauvre en fibres. Fibres, céréales complètes, légumineuses, fruits à coque et graines deviennent négatifs ; polyols, épices fortes, alcool, café, produits gras ou frits pénalisés.</li>
      <li><strong>Polyarthrite rhumatoïde</strong> : bonus poissons gras, oméga-3 et huile d'olive (modèle méditerranéen), pénalité renforcée pour les sodas sucrés et le sel.</li>
      <li><strong>Ablation de la thyroïde</strong> : alertes sur la prise du Levothyrox (soja, café, calcium, fer, fibres), sans effet sur le score. En option, régime pauvre en iode : laitages, œufs, produits de la mer, algues et sel iodé fortement pénalisés.</li>
    </ul>
    <h2>Le panier</h2>
    <p>Le score du panier est la moyenne des scores de ses produits, pondérée par leur quantité. Douce Assiette indique aussi les facteurs qui reviennent le plus et les produits à remplacer en priorité.</p>
    <h2>Niveaux</h2>
    <ul>${GRADES.map((g) => `<li><span style="color:${g.color};font-weight:700">${esc(g.label)}</span> : ${g.min} et plus</li>`).join("")}</ul>
    <div class="note">
      <p><strong>Limites.</strong> Ce score est une heuristique personnelle, construite à partir de publications scientifiques, mais il n'a pas été validé contre des mesures biologiques (CRP, IL-6…). Il note des produits isolés, alors que l'inflammation dépend de l'alimentation dans son ensemble, des quantités, du sommeil, de l'activité physique…</p>
      <p>Ce n'est pas un dispositif médical et ne remplace pas l'avis d'un professionnel de santé.</p>
    </div>
    <h2>Sources</h2>
    <ul class="small">${[...Object.values(SOURCES), ...Object.values(PROFILE_SOURCES)].map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.label)}</a></li>`).join("")}</ul>
    <h2>Crédits</h2>
    <p class="small muted">Données produits : <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, base collaborative sous licence ODbL.
      Lecture des codes-barres : ZXing (licence Apache 2.0) quand le navigateur n'a pas de lecteur intégré.
      Vos données (panier, historique) restent sur cet appareil.</p>`;
}

// ---------- Recettes ----------

let recipeData = null;
let recipeFilter = "profile";
let recipeMeal = null;
let ideaSeed = Math.floor(Date.now() / 864e5); // les idées changent chaque jour, et à la demande
let refreshJob = null;
const CHOICES_KEY = "braise.recipeChoices.v1";
const LIVE_KEY = "braise.recipeLive.v1";
const readJson = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const readChoices = () => readJson(CHOICES_KEY);
const readLive = () => readJson(LIVE_KEY);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const mealLabel = (id) => (MEALS.find(([m]) => m === id) || [, "Tous les repas"])[1];

function mealForHour(h = new Date().getHours()) {
  if (h >= 5 && h < 10) return "petitDej";
  if (h >= 10 && h < 15) return "dejeuner";
  if (h >= 15 && h < 18) return "collation";
  return "diner";
}

async function loadRecipeData() {
  if (recipeData) return recipeData;
  const res = await fetch("data/recipe-products.json");
  if (!res.ok) throw new Error("recettes");
  recipeData = await res.json();
  return recipeData;
}

/** Produits candidats d'un ingrédient (présélection + mises à jour en direct), classés selon le profil. */
function candidates(key) {
  const byCode = new Map();
  for (const p of recipeData?.ingredients?.[key]?.products || []) byCode.set(p.code, p);
  for (const p of readLive()[key]?.products || []) byCode.set(p.code, p);
  return [...byCode.values()]
    .map((p) => { const r = scoreProduct(p, profile); return { p, score: r.score, factors: r.factors }; })
    .filter((c) => typeof c.score === "number")
    .sort((a, b) => b.score - a.score);
}

function selectedFor(key) {
  const list = candidates(key);
  const code = readChoices()[key];
  return list.find((c) => c.p.code === code) || list[0] || null;
}

/** Date de la mise à jour la plus ancienne parmi ces ingrédients. */
function productsDate(keys) {
  const live = readLive();
  const base = recipeData ? Date.parse(recipeData.generatedAt) : Date.now();
  const t = Math.min(...keys.map((k) => live[k]?.at || base));
  return new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

const recipeKeys = (recipes) => [...new Set(recipes.flatMap((r) => r.items.filter((i) => i.key).map((i) => i.key)))];
const durationLabel = (n) => { const s = n * 8; return s < 60 ? "moins d'une minute" : `environ ${Math.ceil(s / 60)} min`; };

/** Interroge Open Food Facts pour ces ingrédients, en respectant sa limite de 10 recherches par minute. */
async function refreshProducts(keys) {
  if (refreshJob) return;
  const job = refreshJob = { total: keys.length, done: 0, current: "", cancelled: false, updated: 0, failed: [] };
  rerenderRecipeViews();
  let first = true;
  outer: for (const key of keys) {
    const ing = INGREDIENTS[key];
    job.current = ing.label;
    updateRefreshStatus();
    let usable = [];
    for (const tag of ing.tags) {
      if (!first) await sleep(6500);
      first = false;
      if (job.cancelled) break outer;
      let products = null;
      for (let attempt = 0; attempt < 3 && !products; attempt++) {
        try { products = await searchCategory(tag, { pageSize: 60, useCache: false }); }
        catch (e) {
          if (e instanceof OffError && e.kind === "network") { job.offline = true; break outer; }
          job.current = `${ing.label} (Open Food Facts est chargé, nouvel essai…)`;
          updateRefreshStatus();
          await sleep(20000);
          if (job.cancelled) break outer;
        }
      }
      if (!products) break;
      usable = usableProducts(ing, products);
      if (usable.length >= 3) break;
    }
    if (usable.length) {
      const live = readLive();
      live[key] = { at: Date.now(), products: pickProducts(usable, profile) };
      try { localStorage.setItem(LIVE_KEY, JSON.stringify(live)); job.updated++; } catch { job.failed.push(ing.label); }
    } else job.failed.push(ing.label);
    job.done++;
    updateRefreshStatus();
  }
  refreshJob = null;
  if (job.offline) toast("Pas de connexion à Open Food Facts : mise à jour interrompue.");
  else toast(`${job.updated} ingrédient${job.updated > 1 ? "s" : ""} mis à jour${job.failed.length ? ` · sans résultat : ${job.failed.join(", ")}` : ""}`);
  rerenderRecipeViews();
}

function refreshBox(keys, scope) {
  if (refreshJob) return `<div class="refresh-box">${refreshStatusHtml()}</div>`;
  return `<div class="refresh-box">
    <span class="muted small">Produits à jour du ${productsDate(keys)}</span>
    <button class="btn btn-small btn-refresh" data-keys="${keys.join(",")}">↻ Mettre à jour ${scope}</button>
    <span class="muted small">${keys.length} ingrédient${keys.length > 1 ? "s" : ""}, ${durationLabel(keys.length)} (Open Food Facts limite le nombre de recherches).</span>
  </div>`;
}

function refreshStatusHtml() {
  const j = refreshJob;
  const pct = Math.round((j.done / j.total) * 100);
  return `<span class="small"><span class="spinner small-spinner"></span> Mise à jour des produits : ${j.done}/${j.total}${j.current ? ` · ${esc(j.current)}` : ""}</span>
    <span class="progress"><span style="width:${pct}%"></span></span>
    <button class="btn btn-small btn-refresh-stop">Arrêter</button>`;
}

function updateRefreshStatus() {
  if (!refreshJob) return;
  document.querySelectorAll(".refresh-box").forEach((el) => { el.innerHTML = refreshStatusHtml(); bindRefresh(el); });
}

function bindRefresh(root) {
  const go = $(".btn-refresh", root);
  if (go) go.onclick = () => refreshProducts(go.dataset.keys.split(","));
  const stop = $(".btn-refresh-stop", root);
  if (stop) stop.onclick = () => { if (refreshJob) { refreshJob.cancelled = true; stop.disabled = true; stop.textContent = "Arrêt…"; } };
}

function rerenderRecipeViews() {
  const h = location.hash;
  if (h === "#/recettes") renderRecipes();
  else if (h.startsWith("#/r/")) renderRecipe(decodeURIComponent(h.slice(4)));
}

const recipeCompat = (r) => compatIssues(r, profile);

function recipeScore(r) {
  const scores = r.items.filter((i) => i.key).map((i) => selectedFor(i.key)?.score).filter((x) => typeof x === "number");
  return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
}

const badges = (r) => {
  const n = recipeSynergies(r).present.filter((s) => s.partners.length).length;
  return [
    r.flare ? `<span class="tag anti">Compatible poussée</span>` : "",
    r.lowIodine ? `<span class="tag info">Pauvre en iode</span>` : "",
    n ? `<span class="tag syn-tag">✨ ${n} association${n > 1 ? "s" : ""}</span>` : "",
  ].join(" ");
};

/** Texte d'une recette, pour y repérer les associations d'aliments. */
const recipeText = (r) => normalizeText([r.title, r.intro,
  ...r.items.map((i) => (i.key ? INGREDIENTS[i.key]?.label : `${i.fresh} ${i.note || ""}`)), ...r.steps].join(" "));
const recipeSynergies = (r) => analyzeSynergies(recipeText(r), profile);
const evidenceTag = (e) => `<span class="tag evidence ev-${e === "solide" ? "strong" : e === "modérée" ? "mid" : "low"}">${esc(EVIDENCE_LABELS[e])}</span>`;

function synergyCard(s, kind) {
  const head = kind === "suggest" ? "💡 À ajouter" : kind === "conflict" ? "⚠ À espacer"
    : s.partners?.length === 0 ? "👩‍🍳 Astuce" : kind === "ref" ? "✨ Association" : "✓ Déjà dans la recette";
  return `<li class="syn syn-${kind}">
    <div class="syn-head"><span class="syn-kind">${head}</span>${evidenceTag(s.evidence)}</div>
    <strong>${esc(s.title)}</strong>
    ${kind === "suggest" ? `<p class="syn-add">Ajoutez ${s.missing.map((m) => esc(m.label)).join(" et ")}.</p>` : ""}
    <p>${esc(s.why)}</p>
    <p class="muted small">${esc(s.tip)}</p>
    ${(s.cautions || []).map((c) => `<p class="small syn-caution">${esc(c)}</p>`).join("")}
    ${sourceLink(s.source)}
  </li>`;
}

/** Version courte d'une association, pour la conversation : l'explication se déplie. */
function synergyMini(s, kind) {
  const head = kind === "suggest" ? "💡 À ajouter" : kind === "conflict" ? "⚠ À espacer"
    : s.partners?.length === 0 ? "👩‍🍳 Astuce" : kind === "have" ? "✓ Vous avez tout" : "✓ Dans la recette";
  return `<li class="syn syn-${kind === "have" ? "present" : kind} syn-mini">
    <div class="syn-head"><span class="syn-kind">${head}</span>${evidenceTag(s.evidence)}</div>
    <strong>${esc(s.title)}</strong>
    ${kind === "suggest" ? `<p class="syn-add">Ajoutez ${s.missing.map((m) => esc(m.label)).join(" et ")}.</p>` : ""}
    <p class="small">${esc(s.tip)}</p>
    ${(s.cautions || []).map((c) => `<p class="small syn-caution">${esc(c)}</p>`).join("")}
    <details><summary class="small">Pourquoi ?</summary><p class="small">${esc(s.why)}</p>${sourceLink(s.source)}</details>
  </li>`;
}

/** Nombre pseudo-aléatoire stable pour une recette et un tirage donnés. */
function seeded(id, seed) {
  let h = 2166136261 ^ seed;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

const recipeItem = ({ r, score, issues }, showMeals) => `
  <li class="item recipe-item">
    <a href="#/r/${r.id}" class="item-link">
      <span class="item-main">
        <span class="item-name">${esc(r.title)}</span>
        <span class="item-sub">${r.time} min · ${r.servings} pers.${showMeals ? " · " + r.meals.map(mealLabel).join(", ") : ""}${issues.length ? " · ⚠ peu adaptée à votre profil" : ""}</span>
        <span class="recipe-badges">${badges(r)}</span>
      </span>
    </a>
    ${pill(score)}
  </li>`;

async function renderRecipes() {
  const v = views.recipes;
  if (!recipeData) v.innerHTML = `<h1>Recettes</h1><p><span class="spinner"></span> Chargement…</p>`;
  try { await loadRecipeData(); } catch {
    v.innerHTML = `<h1>Recettes</h1><div class="note">Impossible de charger les recettes. Vérifiez votre connexion.</div>`;
    return;
  }
  if (!recipeMeal) recipeMeal = mealForHour();
  const inMeal = RECIPES.filter((r) => recipeMeal === "all" || r.meals.includes(recipeMeal));
  const list = inMeal
    .map((r) => ({ r, score: recipeScore(r), issues: recipeCompat(r) }))
    .filter((x) => recipeFilter === "all" || x.issues.length === 0);
  const hidden = inMeal.length - list.length;
  const ideas = [...list]
    .sort((a, b) => ((b.score ?? 50) / 100 + seeded(b.r.id, ideaSeed)) - ((a.score ?? 50) / 100 + seeded(a.r.id, ideaSeed)))
    .slice(0, 3);
  const rest = list.filter((x) => !ideas.includes(x)).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const showMeals = recipeMeal === "all";
  const forMeal = recipeMeal === "all" ? "" : ` pour le ${mealLabel(recipeMeal).toLowerCase()}`;

  v.innerHTML = `
    <h1>Recettes</h1>
    <a href="#/cuisiner" class="cook-cta"><span class="cook-cta-icon" aria-hidden="true">🎙</span>
      <span><strong>Cuisiner avec ce que j'ai</strong><span class="muted small">Dites vos ingrédients : une recette anti-inflammatoire sur mesure.</span></span></a>
    <p class="muted small">Chaque ingrédient emballé est un vrai produit, avec son code-barres, choisi parmi les mieux notés pour votre profil (<a href="#/profil">${esc(profileSummary(profile))}</a>).</p>
    <div class="chips" role="group" aria-label="Type de repas">
      ${[...MEALS, ["all", "Tous"]].map(([id, l]) => `<button class="chip" data-meal="${id}" aria-pressed="${recipeMeal === id}">${l}</button>`).join("")}
    </div>
    <div class="chips" role="group" aria-label="Filtrer selon le profil">
      <button class="chip" data-f="profile" aria-pressed="${recipeFilter === "profile"}">Adaptées à mon profil</button>
      <button class="chip" data-f="all" aria-pressed="${recipeFilter === "all"}">Toutes (${inMeal.length})</button>
    </div>
    ${list.length ? `
      <div class="section-head"><h2>Idées${forMeal}</h2>
        ${list.length > 3 ? `<button class="btn btn-small" id="btn-ideas">↻ Autres idées</button>` : ""}</div>
      <ul class="items ideas">${ideas.map((x) => recipeItem(x, showMeals)).join("")}</ul>
      ${rest.length ? `<h2>Les autres recettes${forMeal}</h2><ul class="items">${rest.map((x) => recipeItem(x, showMeals)).join("")}</ul>` : ""}`
    : `<div class="note">Aucune recette${forMeal} ne convient à votre profil pour l'instant. Affichez « Toutes » pour les voir quand même.</div>`}
    ${hidden ? `<p class="muted small">${hidden} recette${hidden > 1 ? "s" : ""} masquée${hidden > 1 ? "s" : ""} car peu adaptée${hidden > 1 ? "s" : ""} à votre profil.</p>` : ""}
    ${refreshBox(recipeKeys(inMeal), "les produits de ces recettes")}
    <p class="muted small">Le score d'une recette est la moyenne de ses produits emballés. La mise à jour cherche les produits les plus vendus en France dans Open Food Facts et garde les mieux notés pour votre profil.</p>`;

  v.querySelectorAll(".chip[data-meal]").forEach((c) => { c.onclick = () => { recipeMeal = c.dataset.meal; renderRecipes(); }; });
  v.querySelectorAll(".chip[data-f]").forEach((c) => { c.onclick = () => { recipeFilter = c.dataset.f; renderRecipes(); }; });
  const more = $("#btn-ideas", v);
  if (more) more.onclick = () => { ideaSeed++; renderRecipes(); };
  bindRefresh(v);
}

async function renderRecipe(id) {
  const v = views.recipe;
  const r = RECIPES.find((x) => x.id === id);
  if (!r) { v.innerHTML = `<a href="#/recettes" class="back">← Recettes</a><p>Recette introuvable.</p>`; return; }
  try { await loadRecipeData(); } catch {
    v.innerHTML = `<a href="#/recettes" class="back">← Recettes</a><div class="note">Impossible de charger les produits.</div>`;
    return;
  }
  const issues = recipeCompat(r);
  const score = recipeScore(r);
  const packaged = r.items.filter((i) => i.key).map((i) => ({ i, sel: selectedFor(i.key), all: candidates(i.key) }));

  v.innerHTML = `
    <a href="#/recettes" class="back">← Recettes</a>
    <h1>${esc(r.title)}</h1>
    <p class="muted small">${r.meals.map(mealLabel).join(", ")} · ${r.time} min · ${r.servings} personne${r.servings > 1 ? "s" : ""} ${badges(r)}</p>
    <div class="score-card">
      ${gauge(score)}
      <div>
        <p class="grade-label" style="color:${score !== null ? gradeFor(score).color : "inherit"}">${score !== null ? esc(gradeFor(score).label) : "Score indisponible"}</p>
        <p class="muted small" style="margin:.25rem 0 0">${esc(r.intro)}</p>
      </div>
    </div>
    ${issues.length ? `<div class="note"><strong>Attention pour votre profil :</strong> ${issues.map(esc).join(" ")}</div>` : ""}
    <h2>Ingrédients</h2>
    <ul class="ingredients">
      ${r.items.map((i) => {
        if (!i.key) return `<li class="ing fresh"><div><strong>${esc(i.fresh)}</strong> <span class="muted">· ${esc(i.qty)}</span>
          ${i.note ? `<div class="muted small">${esc(i.note)}</div>` : ""}</div><span class="tag fresh-tag">Produit frais</span></li>`;
        const { sel, all } = packaged.find((x) => x.i === i);
        const label = INGREDIENTS[i.key]?.label || i.key;
        if (!sel) return `<li class="ing"><div><strong>${esc(label)}</strong> <span class="muted">· ${esc(i.qty)}</span>
          <div class="muted small">Aucun produit trouvé pour l'instant : essayez « Mettre à jour ».</div></div></li>`;
        return `<li class="ing">
          ${sel.p.image ? `<img class="item-thumb" src="${esc(sel.p.image)}" alt="" loading="lazy">` : `<span class="item-thumb"></span>`}
          <div class="ing-main">
            <div><strong>${esc(label)}</strong> <span class="muted">· ${esc(i.qty)}</span></div>
            ${i.note ? `<span class="muted small">${esc(i.note)}</span>` : ""}
            <a class="ing-product" href="#/p/${esc(sel.p.code)}">${esc(sel.p.name)}${sel.p.brand ? " — " + esc(sel.p.brand) : ""}${sel.p.quantity ? " (" + esc(sel.p.quantity) + ")" : ""}</a>
            <span class="barcode">Code-barres ${esc(sel.p.code)}</span>
            ${all.length > 1 ? `<select data-key="${esc(i.key)}" aria-label="Choisir un autre produit pour ${esc(label)}">
              ${all.map((c) => `<option value="${esc(c.p.code)}" ${c.p.code === sel.p.code ? "selected" : ""}>${c.score} · ${esc(c.p.name)}${c.p.brand ? " — " + esc(c.p.brand) : ""}</option>`).join("")}
            </select>` : ""}
          </div>
          ${pill(sel.score)}
        </li>`;
      }).join("")}
    </ul>
    <div class="actions"><button class="btn btn-primary" id="btn-recipe-basket" ${packaged.some((x) => x.sel) ? "" : "disabled"}>${(() => { const n = packaged.filter((x) => x.sel).length; return n === 1 ? "Ajouter le produit au panier" : `Ajouter les ${n} produits au panier`; })()}</button></div>
    ${packaged.length ? refreshBox(packaged.map((x) => x.i.key), "les produits") : ""}
    ${(() => {
      const a = recipeSynergies(r);
      if (!a.present.length && !a.suggest.length && !a.conflicts.length) return "";
      return `<h2>Associations qui renforcent l'effet</h2>
        <ul class="syns">${a.present.map((s) => synergyCard(s, "present")).join("")}${a.suggest.map((s) => synergyCard(s, "suggest")).join("")}${a.conflicts.map((c) => synergyCard(c, "conflict")).join("")}</ul>`;
    })()}
    <h2>Préparation</h2>
    <ol class="steps">${r.steps.map((st) => `<li>${esc(st)}</li>`).join("")}</ol>
    <p class="muted small">Les produits proposés sont les mieux notés pour votre profil parmi les plus vendus en France ; vous pouvez en choisir un autre dans la liste. Recette indicative, pas un avis médical.</p>`;

  v.querySelectorAll("select[data-key]").forEach((sel) => {
    sel.onchange = () => {
      const c = readChoices();
      c[sel.dataset.key] = sel.value;
      localStorage.setItem(CHOICES_KEY, JSON.stringify(c));
      renderRecipe(id);
    };
  });
  bindRefresh(v);
  $("#btn-recipe-basket", v).onclick = () => {
    let n = 0;
    for (const { sel } of packaged) {
      if (!sel) continue;
      basket.add({ product: sel.p, code: sel.p.code, name: sel.p.name, brand: sel.p.brand, image: sel.p.image,
        score: sel.score, factors: sel.factors });
      n++;
    }
    updateBadge();
    toast(`${n} produit${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""} au panier`);
  };
}

// ---------- Cuisiner avec ce que j'ai ----------

const cook = { chat: [], turns: [], meal: null, busy: false, abort: null, importPreview: null };
let recognition = null;

/** Markdown minimal et sûr (titres, listes, gras, italique) pour les réponses de Claude. */
function md(text) {
  const inline = (t) => esc(t).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  let html = "";
  let list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of String(text).split("\n")) {
    const line = raw.trimEnd();
    let m;
    if ((m = line.match(/^#{1,2}\s+(.*)/))) { close(); html += `<h3>${inline(m[1])}</h3>`; }
    else if ((m = line.match(/^#{3,6}\s+(.*)/))) { close(); html += `<h4>${inline(m[1])}</h4>`; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); html += "<ul>"; list = "ul"; } html += `<li>${inline(m[1])}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== "ol") { close(); html += "<ol>"; list = "ol"; } html += `<li>${inline(m[1])}</li>`; }
    else if (!line.trim()) close();
    else { close(); html += `<p>${inline(line)}</p>`; }
  }
  close();
  return html;
}

function checksHtml(text) {
  const c = checkRecipeText(text, profile);
  if (!c.alerts.length && !c.conflicts.length && !c.present.length && !c.suggest.length) return "";
  return `<div class="checks">
    <p class="checks-title">Vérification automatique pour votre profil</p>
    ${c.alerts.length ? `<ul class="alerts">${c.alerts.map((a) => `<li><strong>⚠ ${esc(a.label)}</strong> : ${esc(a.detail)}</li>`).join("")}</ul>`
      : `<p class="small ok-line">✓ Aucun ingrédient à éviter repéré pour votre profil (contrôle par mots-clés, incomplet).</p>`}
    ${c.conflicts.length || c.present.length || c.suggest.length ? `<ul class="syns">${c.present.map((s) => synergyMini(s, "present")).join("")}${c.suggest.map((s) => synergyMini(s, "suggest")).join("")}${c.conflicts.map((x) => synergyMini(x, "conflict")).join("")}</ul>` : ""}
    <p class="muted small">Recette écrite par une IA : relisez-la. Ce contrôle repère des mots : il peut en manquer ou se tromper.</p>
  </div>`;
}

function localAnswer(text) {
  const items = pantry.all();
  const found = matchRecipes(text, items, { profile, meal: cook.meal });
  const pairs = pairingsFor(text, items, profile);
  const missingLabel = (i) => (i.key ? INGREDIENTS[i.key]?.label || i.key : i.fresh);
  const recipesHtml = found.length ? `<p>Les recettes de l'application les plus proches de ce que vous avez :</p>
    <ul class="items">${found.map(({ r, missing, issues }) => `
      <li class="item"><a href="#/r/${r.id}" class="item-link"><span class="item-main">
        <span class="item-name">${esc(r.title)}</span>
        <span class="item-sub wrap">${missing.length ? "Il manque : " + missing.map((i) => esc(missingLabel(i))).join(", ") : "Vous avez tout ✓"}${issues.length ? " · ⚠ " + esc(issues.join(" ")) : ""}</span>
      </span></a></li>`).join("")}</ul>`
    : `<p>Aucune recette de l'application ne correspond à ces ingrédients${cook.meal ? " pour ce repas" : ""}. Essayez des mots simples, par exemple « carottes, riz, poulet ».</p>`;
  const cards = [...pairs.present.map((s) => synergyMini(s, "have")), ...pairs.suggest.map((s) => synergyMini(s, "suggest")), ...pairs.conflicts.map((c) => synergyMini(c, "conflict"))];
  return recipesHtml
    + (cards.length ? `<p>Associations à exploiter avec vos ingrédients${items.length ? " et votre placard" : ""} :</p><ul class="syns">${cards.join("")}</ul>` : "")
    + (hasAnyAi() ? "" : `<p class="muted small">Moteur local, sans IA. Pour une recette inventée sur mesure, ajoutez une clé Gemini (gratuite) ou Claude dans « Réglages de l'IA ».</p>`);
}

const bubble = (m) => `<div class="bubble ${m.role}${m.local ? " local" : ""}">${m.role === "user" ? `<p>${esc(m.text)}</p>` : m.html}</div>`;

function renderChat() {
  const box = $("#chat", views.cook);
  if (!box) return;
  box.innerHTML = cook.chat.length ? cook.chat.map(bubble).join("")
    : `<div class="bubble assistant hello"><p>Bonjour ! Dites-moi ce que vous avez dans le frigo ou le placard, par exemple : « J'ai des lentilles corail, des carottes et un oignon ». Je vous propose une recette orientée anti-inflammatoire, adaptée à votre profil.</p></div>`;
}

async function sendCook(text) {
  if (cook.busy) return;
  cook.chat.push({ role: "user", text });
  const providers = providersFor();
  if (!providers.length) {
    cook.chat.push({ role: "assistant", local: true, html: localAnswer(text) });
    renderCook();
    return;
  }
  const waiting = (p) => `<p><span class="small-spinner"></span> ${PROVIDER_LABELS[p]} réfléchit…</p>`;
  const msg = { role: "assistant", html: waiting(providers[0]) };
  cook.chat.push(msg);
  const turns = [...cook.turns, { role: "user", text }];
  cook.busy = true;
  cook.abort = new AbortController();
  renderCook();
  const el = () => views.cook.querySelector(".bubble.assistant:last-child");
  const show = () => { const b = el(); if (b) b.innerHTML = msg.html; };
  let acc = "";
  try {
    const r = await askAI({
      system: systemPrompt(profile, pantry.all(), cook.meal), turns, signal: cook.abort.signal,
      onText: (d) => { acc += d; msg.html = md(acc); show(); },
      onReset: () => { acc = ""; msg.html = `<p><span class="small-spinner"></span> On passe au fournisseur suivant…</p>`; show(); },
    });
    const by = `<p class="muted small provider-line">Réponse de ${PROVIDER_LABELS[r.provider]}${r.skipped.length ? ` (${esc(r.skipped.join(" "))})` : ""}</p>`;
    if (r.refused) {
      msg.html = `<p>${PROVIDER_LABELS[r.provider]} n'a pas pu répondre à cette demande. Reformulez-la en parlant de vos ingrédients.</p>${by}`;
    } else {
      cook.turns = [...turns, { role: "assistant", text: acc, claude: r.claude }];
      msg.html = md(acc) + (r.truncated ? `<p class="muted small">Réponse coupée car trop longue.</p>` : "") + checksHtml(acc) + by;
    }
  } catch (e) {
    const aborted = cook.abort?.signal.aborted;
    msg.local = !aborted;
    msg.html = aborted ? `<p class="muted">Réponse interrompue.</p>` : `<p class="status error">${esc(e.message)}</p>${localAnswer(text)}`;
  } finally {
    cook.busy = false;
    cook.abort = null;
    renderCook();
  }
}

function stopDictation() { if (recognition) { recognition.abort(); recognition = null; } }

function startDictation(input, btn, status) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (recognition) { recognition.stop(); return; }
  recognition = new SR();
  recognition.lang = "fr-FR";
  recognition.interimResults = true;
  recognition.continuous = false;
  const base = input.value.trim() ? input.value.trimEnd() + " " : "";
  recognition.onresult = (e) => { input.value = base + [...e.results].map((r) => r[0].transcript).join(""); };
  recognition.onerror = (e) => {
    status.textContent = e.error === "not-allowed" || e.error === "service-not-allowed"
      ? "Micro refusé : autorisez-le dans les réglages du navigateur." : e.error === "no-speech" ? "Je n'ai rien entendu. Réessayez." : `Dictée indisponible (${e.error}).`;
  };
  recognition.onend = () => { recognition = null; btn.classList.remove("listening"); btn.textContent = "🎙 Dicter"; if (status.textContent === "J'écoute…") status.textContent = ""; };
  recognition.start();
  btn.classList.add("listening");
  btn.textContent = "■ Arrêter";
  status.textContent = "J'écoute…";
}

function pantryPanel() {
  const items = pantry.all();
  const lower = new Set(items.map((n) => normalizeText(n)));
  const sugg = PANTRY_SUGGESTIONS.map((n) => (profile.lowIodine && n === "Sel iodé" ? "Sel non iodé" : n)).filter((n) => !lower.has(normalizeText(n)));
  const prev = cook.importPreview;
  return `
    <p class="muted small">Épices, huiles, condiments… ce que vous avez en général. Ils servent à chaque proposition.</p>
    ${items.length ? `<div class="chips pantry-items">${items.map((n) => `<span class="chip pantry-item">${esc(n)}<button type="button" data-rm="${esc(n)}" aria-label="Retirer ${esc(n)}">×</button></span>`).join("")}</div>`
      : `<p class="small">Votre placard est vide.</p>`}
    <form id="pantry-form" class="row" autocomplete="off">
      <input id="pantry-input" placeholder="ex. curcuma, huile d'olive" aria-label="Ajouter au placard">
      <button class="btn" type="submit">Ajouter</button>
    </form>
    ${sugg.length ? `<p class="small muted">Suggestions :</p><div class="chips">${sugg.map((n) => `<button type="button" class="chip" data-add="${esc(n)}">+ ${esc(n)}</button>`).join("")}</div>` : ""}
    <h3>Obsidian</h3>
    <p class="muted small">Gardez une note « Placard » dans votre coffre Obsidian : une liste où <code>- [x]</code> veut dire « j'en ai » et <code>- [ ]</code> « à racheter ». Les listes simples (<code>- curcuma</code>) comptent aussi.</p>
    <div class="row wrap-row">
      <label class="btn" for="pantry-file">Importer la note (.md)</label>
      <input id="pantry-file" type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden>
      <button type="button" class="btn" id="btn-pantry-export" ${items.length ? "" : "disabled"}>Exporter vers Obsidian</button>
    </div>
    <details class="sub"><summary class="small">Ou coller le texte de la note</summary>
      <textarea id="pantry-paste" rows="5" placeholder="- [x] Curcuma&#10;- [x] Huile d'olive&#10;- [ ] Poivre noir"></textarea>
      <button type="button" class="btn btn-small" id="btn-pantry-paste">Lire la note</button>
    </details>
    ${prev ? `<div class="import-preview">
      <p class="small"><strong>${prev.items.length} article${prev.items.length > 1 ? "s" : ""} trouvé${prev.items.length > 1 ? "s" : ""}</strong>${prev.missing.length ? ` · ${prev.missing.length} à racheter, ignoré${prev.missing.length > 1 ? "s" : ""}` : ""}</p>
      <div class="chips">${prev.items.map((n, k) => `<label class="chip"><input type="checkbox" data-imp="${k}" checked> ${esc(n)}</label>`).join("")}</div>
      <div class="row"><button type="button" class="btn btn-primary btn-small" id="btn-imp-add">Ajouter</button>
        <button type="button" class="btn btn-small" id="btn-imp-replace">Remplacer mon placard</button>
        <button type="button" class="link small" id="btn-imp-cancel">Annuler</button></div>
    </div>` : ""}`;
}

function keyRow(p, placeholder) {
  const key = aiKeys[p].get();
  return key ? `<p class="small key-row"><strong>${PROVIDER_LABELS[p]}</strong> : clé <code>${esc(key.slice(0, 8))}…${esc(key.slice(-4))}</code>
      <button type="button" class="link small" data-forget="${p}">Oublier</button></p>`
    : `<form class="row key-form" data-key="${p}" autocomplete="off">
        <input type="password" placeholder="${placeholder}" aria-label="Clé API ${PROVIDER_LABELS[p]}">
        <button class="btn" type="submit">Enregistrer</button>
      </form>`;
}

function settingsPanel() {
  const mode = aiMode.get();
  return `
    <div class="ai-modes" role="radiogroup" aria-label="Moteur d'IA">
      ${Object.entries(AI_MODES).map(([id, m]) => `<label class="ai-mode"><input type="radio" name="ai-mode" value="${id}" ${id === mode ? "checked" : ""}>
        <span><strong>${m.label}</strong><span class="muted small">${m.hint}</span></span></label>`).join("")}
    </div>
    <h3>Gemini (Google), gratuit</h3>
    ${keyRow("gemini", "Clé Gemini (AIza…)")}
    <p class="muted small">Clé gratuite sur Google AI Studio (aistudio.google.com, « Get API key »). Avec l'offre gratuite, Google peut utiliser vos demandes pour améliorer ses produits, et des personnes peuvent les relire : vos ingrédients et votre profil de santé en font partie.</p>
    <h3>Claude (Anthropic), payant</h3>
    ${keyRow("claude", "Clé Claude (sk-ant-…)")}
    <p class="muted small">Clé sur la console Claude (platform.claude.com, rubrique « API keys ») ; fixez-y une limite de dépenses. Comptez quelques centimes par recette. Par défaut, Anthropic n'utilise pas les demandes faites par l'API pour entraîner ses modèles.</p>
    <ul class="small muted plain">
      <li>Sans aucune clé, l'application utilise son moteur local : elle cherche parmi ses recettes et ses associations vérifiées, sans rien envoyer.</li>
      <li>Les clés restent sur ce téléphone et ne sont envoyées qu'à leur fournisseur. Vos ingrédients, votre placard et votre profil de santé (situations cochées) sont envoyés au fournisseur qui répond (Google ou Anthropic, sociétés américaines). Ne cochez que ce que vous acceptez de partager.</li>
    </ul>`;
}

function renderCook() {
  const v = views.cook;
  const providers = providersFor();
  const draft = $("#cook-input", v)?.value || "";
  const openPanels = [...v.querySelectorAll("details.panel[open]")].map((d) => d.id);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  v.innerHTML = `
    <a href="#/recettes" class="back">← Recettes</a>
    <h1>Cuisiner avec ce que j'ai</h1>
    <p class="muted small">Profil : <a href="#/profil">${esc(profileSummary(profile))}</a> · <span class="mode ${providers.length ? "mode-ai" : ""}">${providers.length ? "✨ " + providers.map((p) => PROVIDER_LABELS[p]).join(" puis ") : "Moteur local, sans IA"}</span></p>
    <div id="chat" class="chat" aria-live="polite"></div>
    <form id="cook-form" class="composer" autocomplete="off">
      <div class="chips" role="group" aria-label="Pour quel repas">
        ${[[null, "Peu importe"], ...MEALS].map(([id, l]) => `<button type="button" class="chip" data-cmeal="${id ?? ""}" aria-pressed="${cook.meal === id}">${l}</button>`).join("")}
      </div>
      <textarea id="cook-input" rows="3" placeholder="ex. J'ai des lentilles corail, des carottes et un oignon…" aria-label="Vos ingrédients ou votre question"></textarea>
      <div class="row">
        ${SR ? `<button type="button" class="btn mic" id="btn-mic">🎙 Dicter</button>` : ""}
        ${cook.busy ? `<button type="button" class="btn" id="btn-cook-stop">Arrêter</button>` : `<button class="btn btn-primary" type="submit">Proposer une recette</button>`}
      </div>
      <p id="mic-status" class="muted small" role="status">${SR ? "" : "Pour dicter, utilisez le micro de votre clavier."}</p>
    </form>
    ${cook.chat.length && !cook.busy ? `<button type="button" class="link small" id="btn-new-chat">↺ Nouvelle conversation</button>` : ""}
    <details class="panel" id="panel-pantry"><summary>Mon placard (${pantry.all().length})</summary>${pantryPanel()}</details>
    <details class="panel" id="panel-ai"><summary>Réglages de l'IA</summary>${settingsPanel()}</details>
    <p class="muted small">Propositions indicatives, pas un avis médical. En cas de doute, demandez à votre médecin ou à votre diététicien.</p>`;
  for (const id of openPanels) { const d = $("#" + id, v); if (d) d.open = true; }
  if (cook.importPreview) $("#panel-pantry", v).open = true;
  renderChat();
  const input = $("#cook-input", v);
  input.value = draft;

  v.querySelectorAll("[data-cmeal]").forEach((c) => { c.onclick = () => { cook.meal = c.dataset.cmeal || null; renderCook(); }; });
  $("#cook-form", v).onsubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    stopDictation();
    input.value = "";
    sendCook(text);
  };
  input.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#cook-form", v).requestSubmit(); };
  const mic = $("#btn-mic", v);
  if (mic) mic.onclick = () => startDictation(input, mic, $("#mic-status", v));
  const stop = $("#btn-cook-stop", v);
  if (stop) stop.onclick = () => cook.abort?.abort();
  const fresh = $("#btn-new-chat", v);
  if (fresh) fresh.onclick = () => { cook.chat = []; cook.turns = []; renderCook(); };

  v.querySelectorAll("[data-rm]").forEach((b) => { b.onclick = () => { pantry.remove(b.dataset.rm); renderCook(); }; });
  v.querySelectorAll("[data-add]").forEach((b) => { b.onclick = () => { pantry.add(b.dataset.add); renderCook(); }; });
  $("#pantry-form", v).onsubmit = (e) => {
    e.preventDefault();
    const val = $("#pantry-input", v).value;
    if (val.trim()) { pantry.add(val.split(/[,;\n]/)); renderCook(); $("#pantry-input", views.cook).focus(); }
  };
  const preview = (md) => {
    const r = parsePantryMarkdown(md);
    if (!r.items.length) { toast("Aucune liste trouvée dans cette note"); return; }
    cook.importPreview = r;
    renderCook();
  };
  $("#pantry-file", v).onchange = async (e) => { const f = e.target.files[0]; if (f) preview(await f.text()); };
  $("#btn-pantry-paste", v).onclick = () => preview($("#pantry-paste", v).value);
  $("#btn-pantry-export", v).onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([pantryToMarkdown(pantry.all())], { type: "text/markdown" }));
    a.download = "Placard.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const chosen = () => [...v.querySelectorAll("[data-imp]")].filter((c) => c.checked).map((c) => cook.importPreview.items[+c.dataset.imp]);
  const impAdd = $("#btn-imp-add", v);
  if (impAdd) {
    impAdd.onclick = () => { const n = chosen(); pantry.add(n); cook.importPreview = null; toast(`${n.length} article${n.length > 1 ? "s" : ""} ajouté${n.length > 1 ? "s" : ""} au placard`); renderCook(); };
    $("#btn-imp-replace", v).onclick = () => { const n = chosen(); pantry.clear(); pantry.add(n); cook.importPreview = null; toast("Placard remplacé"); renderCook(); };
    $("#btn-imp-cancel", v).onclick = () => { cook.importPreview = null; renderCook(); };
  }
  v.querySelectorAll('input[name="ai-mode"]').forEach((r) => { r.onchange = () => { aiMode.set(r.value); renderCook(); }; });
  const KEY_FORMAT = { claude: [/^sk-ant-/, "Une clé Claude commence par « sk-ant- »"], gemini: [/^[\w-]{20,}$/, "Cette clé Gemini semble incomplète"] };
  v.querySelectorAll("form.key-form").forEach((f) => {
    f.onsubmit = (e) => {
      e.preventDefault();
      const p = f.dataset.key;
      const k = f.querySelector("input").value.trim();
      if (!KEY_FORMAT[p][0].test(k)) { toast(KEY_FORMAT[p][1]); return; }
      aiKeys[p].set(k);
      toast(`Clé ${PROVIDER_LABELS[p]} enregistrée sur ce téléphone`);
      renderCook();
    };
  });
  v.querySelectorAll("[data-forget]").forEach((b) => { b.onclick = () => { aiKeys[b.dataset.forget].clear(); toast("Clé supprimée"); renderCook(); }; });
  const last = v.querySelector(".bubble:last-child");
  if (cook.chat.length && last) last.scrollIntoView({ block: "nearest" });
}

// ---------- Mon profil ----------

function renderProfile() {
  const v = views.profile;
  v.innerHTML = `
    <a href="#/scan" class="back">← Retour</a>
    <h1>Mon profil</h1>
    <p class="muted small">Cochez ce qui vous concerne : le score de chaque produit et du panier s'adapte. Ces réglages restent sur votre téléphone.</p>
    <div class="profiles">
      ${PROFILES.map((pr) => `
        <div class="profile-card">
          <label class="switch-row">
            <span><strong>${esc(pr.label)}</strong><span class="muted small">${esc(pr.help)}</span></span>
            <input type="checkbox" data-key="${pr.id}" ${profile[pr.id] ? "checked" : ""}>
          </label>
          ${(pr.options || []).map((o) => `
            <label class="switch-row sub" ${profile[pr.id] ? "" : "hidden"}>
              <span><strong>${esc(o.label)}</strong><span class="muted small">${esc(o.help)}</span></span>
              <input type="checkbox" data-key="${o.id}" ${profile[o.id] ? "checked" : ""}>
            </label>`).join("")}
        </div>`).join("")}
    </div>
    <div class="note">
      <p>Ces profils s'appuient sur des recommandations publiées (sources dans <a href="#/methode">Méthode</a>), mais ne remplacent pas l'avis de votre médecin ou d'un diététicien. Un régime pauvre en fibres ou pauvre en iode est temporaire et se décide avec l'équipe soignante.</p>
    </div>`;
  v.querySelectorAll("input[data-key]").forEach((inp) => {
    inp.onchange = () => {
      setProfile({ ...profile, [inp.dataset.key]: inp.checked });
      renderProfile();
    };
  });
}

function renderFlareCard() {
  const box = $("#flare-card");
  if (!profile.mici) { box.hidden = true; return; }
  box.hidden = false;
  box.classList.toggle("on", profile.flare);
  box.innerHTML = `<label class="switch-row">
      <span><strong>${profile.flare ? "Mode poussée activé" : "Je suis en poussée"}</strong>
        <span class="small">${profile.flare ? "Les fibres et aliments à résidus sont pénalisés." : "Passe le score en logique pauvre en fibres."}</span></span>
      <input type="checkbox" ${profile.flare ? "checked" : ""} aria-label="Mode poussée MICI">
    </label>`;
  $("input", box).onchange = (e) => {
    setProfile({ ...profile, flare: e.target.checked });
    toast(e.target.checked ? "Mode poussée activé" : "Mode poussée désactivé");
    renderScan();
  };
}

// ---------- Navigation ----------

function route() {
  const h = location.hash || "#/scan";
  let name = "scan";
  let code = null;
  if (h.startsWith("#/p/")) { name = "product"; code = cleanBarcode(h.slice(4)); }
  else if (h === "#/panier") name = "basket";
  else if (h === "#/liste") name = "list";
  else if (h === "#/methode") name = "about";
  else if (h === "#/profil") name = "profile";
  else if (h === "#/recettes") name = "recipes";
  else if (h.startsWith("#/r/")) name = "recipe";
  else if (h === "#/cuisiner") name = "cook";

  if (name !== "scan" && scanner.running) scanner.stop();
  if (name !== "cook") stopDictation();
  for (const [k, el] of Object.entries(views)) el.hidden = k !== name;
  const tab = { scan: "scan", product: "scan", basket: "basket", list: "list", about: "about", profile: null, recipes: "recipes", recipe: "recipes", cook: "recipes" }[name];
  document.querySelectorAll(".tabbar a").forEach((a) => {
    if (a.dataset.tab === tab) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });

  if (name === "scan") renderScan();
  if (name === "product") renderProduct(code);
  if (name === "basket") renderBasket();
  if (name === "list") renderList();
  if (name === "about") renderAbout();
  if (name === "profile") renderProfile();
  if (name === "recipes") renderRecipes();
  if (name === "recipe") renderRecipe(h.slice(4));
  if (name === "cook") renderCook();
  window.scrollTo(0, 0);
}

// ---------- Démarrage ----------

$("#btn-camera").onclick = () => scanner.start();
$("#btn-stop").onclick = () => scanner.stop();
$("#manual-form").onsubmit = (e) => {
  e.preventDefault();
  const code = cleanBarcode($("#manual-code").value);
  if (code.length < 6) {
    const s = $("#scan-status");
    s.className = "status error";
    s.textContent = "Ce code-barres semble incomplet.";
    return;
  }
  $("#manual-code").value = "";
  location.hash = `#/p/${code}`;
};
$("#btn-clear-history").onclick = () => { history.clear(); renderScan(); };

window.addEventListener("hashchange", route);
updateBadge();
updateProfileChip();
route();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
