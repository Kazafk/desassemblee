/* ============================================================
   DÉSASSEMBLÉE — Présidentielle 2027
   SVG natif, sans dépendance.
   ============================================================ */

const DATA_URL = "data/candidats.json";
const PREMIER_TOUR = new Date(window.DESASSEMBLEE.premierTour); // docs/config.js

const AXES = {
  general:      { nom: "Général",      neg: "Gauche",             pos: "Droite",
                  note: "Moyenne des axes économie et société." },
  economie:     { nom: "Économie",     neg: "Interventionnisme",  pos: "Libéralisme",
                  note: "Fiscalité, dépenses publiques, retraites, rôle de l'État : de la redistribution et de l'intervention (gauche) au marché et à la baisse des dépenses (droite)." },
  societe:      { nom: "Société",      neg: "Libertaire, ouvert", pos: "Autoritaire, national",
                  note: "Immigration, sécurité, justice, mœurs : du pôle libertaire et ouvert au pôle autoritaire et national." },
  europe:       { nom: "Europe",       neg: "Souverainisme",      pos: "Intégration",
                  note: "De la primauté du national sur les traités à une Union plus intégrée." },
  ecologie:     { nom: "Écologie",     neg: "Production d'abord", pos: "Écologie de rupture",
                  note: "Du recul des normes environnementales à la planification et à la sortie accélérée des fossiles. Le nucléaire n'est pas compté sur cet axe." },
  institutions: { nom: "Institutions", neg: "Statu quo",          pos: "Transformation",
                  note: "Du maintien de la Ve République à sa refonte : VIe République, proportionnelle, référendum d'initiative citoyenne." },
};
const AXES_MESURES = ["economie", "societe", "europe", "ecologie", "institutions"];
const AXES_PARTI = ["general", "economie", "societe"];

const FAMILLES = {
  gauche_radicale: { nom: "Gauche radicale", couleur: "#B3261E" },
  gauche:          { nom: "Gauche",          couleur: "#D6408F" },
  centre:          { nom: "Centre",          couleur: "#C77700" },
  droite:          { nom: "Droite",          couleur: "#2F80D0" },
  droite_radicale: { nom: "Droite radicale", couleur: "#4A3FA8" },
  divers:          { nom: "Hors blocs",      couleur: "#6E6E6E" },
};

const STATUTS = {
  declare:   "Candidat déclaré",
  investi:   "Candidat investi",
  pressenti: "Pressenti, non déclaré",
  retire:    "Retiré",
  empeche:   "Empêché",
};
const VERIFS = {
  source_lue:        "source lue",
  extrait_recherche: "vue en recherche",
  non_verifiee:      "non vérifiée",
};
const SOURCE_TYPES = {
  programme:           "Programme",
  texte_parlementaire: "Texte parlementaire",
  declaration:         "Déclaration",
  presse:              "Presse",
};

const state = {
  x: "economie",
  y: "societe",
  repere: "aucun",
  statuts: new Set(["declare", "pressenti"]),
  rankAxis: "general",
  themeAxis: "economie",
  selected: null,
};

let DATA = null;
let EN_COURSE = [];

/* ── Utilitaires ─────────────────────────────────────── */

const $ = (id) => document.getElementById(id);
const SVG_NS = "http://www.w3.org/2000/svg";

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function safeUrl(u) {
  return /^https?:\/\//i.test(u || "") ? u : "#";
}
function svg(name, attrs = {}, parent) {
  const el = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") el.textContent = v;
    else el.setAttribute(k, v);
  }
  if (parent) parent.appendChild(el);
  return el;
}
function fmt(v) {
  if (v == null) return "–";
  const r = Math.round(v * 10) / 10;
  return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r).toFixed(1).replace(".", ",");
}
function fmtDate(iso) {
  if (!iso) return "date non précisée";
  const d = new Date(iso + "T00:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
function nomCourt(c) {
  return c.nom_court || c.nom.split(" ").slice(1).join(" ") || c.nom;
}
function groupeStatut(c) {
  return c.statut === "investi" ? "declare" : c.statut;
}
function estPlein(c) {
  return c.statut === "declare" || c.statut === "investi";
}
function couleur(c) {
  return (FAMILLES[c.famille] || FAMILLES.divers).couleur;
}
function scoreDe(c, axe) {
  return c.scores && c.scores[axe] ? c.scores[axe] : null;
}
function repereDe(c, axe, couche) {
  const p = c.parti_couches;
  return p && p[couche] && p[couche][axe] ? p[couche][axe] : null;
}

/* ── Tooltip ─────────────────────────────────────────── */

const tip = {
  el: null,
  show(html, evt) {
    this.el.innerHTML = html;
    this.el.classList.add("visible");
    this.el.setAttribute("aria-hidden", "false");
    this.move(evt);
  },
  move(evt) {
    const pad = 14;
    const r = this.el.getBoundingClientRect();
    let x = evt.clientX + pad, y = evt.clientY + pad;
    if (x + r.width > window.innerWidth - 8) x = evt.clientX - r.width - pad;
    if (y + r.height > window.innerHeight - 8) y = evt.clientY - r.height - pad;
    this.el.style.left = Math.max(8, x) + "px";
    this.el.style.top = Math.max(8, y) + "px";
  },
  hide() {
    this.el.classList.remove("visible");
    this.el.setAttribute("aria-hidden", "true");
  },
};

function ligneScore(axe, s) {
  if (!s) return `<div class="tooltip-meta">${esc(AXES[axe].nom)} : moins de ${DATA.meta.min_mesures} mesures</div>`;
  return `<div>${esc(AXES[axe].nom)} <span class="tooltip-score">${fmt(s.score)}</span></div>
          <div class="tooltip-meta">intervalle ${fmt(s.ci[0])} à ${fmt(s.ci[1])} · ${s.n} mesures</div>`;
}
function tipCandidat(c, axes) {
  return `<div class="tooltip-party">${esc(c.nom)}</div>
          <div class="tooltip-meta">${esc(c.parti_court || c.parti)} · ${esc(STATUTS[c.statut])}</div>
          ${axes.map((a) => ligneScore(a, scoreDe(c, a))).join("")}`;
}

/* ── Bandeau de synthèse ─────────────────────────────── */

function renderSummary() {
  const m = DATA.meta;
  const jours = Math.ceil((PREMIER_TOUR - new Date()) / 86400000);
  const bilan = { source_lue: 0, extrait_recherche: 0, non_verifiee: 0 };
  DATA.candidats.forEach((c) => Object.keys(bilan).forEach((k) => (bilan[k] += c.verification_bilan[k] || 0)));
  const nDecl = DATA.candidats.filter(estPlein).length;
  const nPress = DATA.candidats.filter((c) => c.statut === "pressenti").length;
  const tuiles = [
    [jours > 0 ? jours : 0, jours > 0 ? "jours avant le premier tour" : "premier tour passé"],
    [nDecl, "candidats déclarés suivis"],
    [nPress, "pressentis suivis"],
    [m.n_mesures, "mesures sourcées"],
  ];
  $("summary").innerHTML =
    `<div class="pr-tiles">${tuiles.map(([v, l]) =>
      `<div class="pr-tile"><span class="pr-tile-value">${v}</span><span class="pr-tile-label">${l}</span></div>`).join("")}</div>
     <p class="pr-verif-line">Vérification des ${m.n_mesures} mesures :
       ${Object.entries(bilan).map(([k, n]) => `<span class="pr-verif v-${k}">${VERIFS[k]}</span> ${n}`).join(" · ")}.
       ${m.n_non_comptees ? `${m.n_non_comptees} mesures issues de médias à ligne engagée ne sont pas comptées dans les scores.` : ""}
       <a href="#methode">Ce que cela veut dire</a></p>`;
  $("updateDate").textContent = "Données au " + fmtDate(m.donnees_au) +
    (m.scores_partis_au ? " · votes au " + fmtDate(m.scores_partis_au) : "");
}

/* ── Carte (nuage à deux axes) ───────────────────────── */

function placerEtiquettes(points, W, H) {
  // Placement glouton : pour chaque point, la position qui chevauche le moins.
  const boites = [];
  const CH = 6.4, HT = 14;
  const chevauche = (a, b) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const marques = points.map((p) => ({ x: p.px - 9, y: p.py - 9, w: 18, h: 18 }));
  points.forEach((p, i) => {
    const w = p.label.length * CH + 4, d = 11;
    const options = [
      { x: p.px + d, y: p.py - HT / 2, anchor: "start" },
      { x: p.px - d - w, y: p.py - HT / 2, anchor: "end" },
      { x: p.px - w / 2, y: p.py - d - HT, anchor: "middle" },
      { x: p.px - w / 2, y: p.py + d, anchor: "middle" },
      { x: p.px + d - 2, y: p.py - d - HT + 4, anchor: "start" },
      { x: p.px + d - 2, y: p.py + d - 4, anchor: "start" },
      { x: p.px - d - w + 2, y: p.py - d - HT + 4, anchor: "end" },
      { x: p.px - d - w + 2, y: p.py + d - 4, anchor: "end" },
    ];
    let best = null;
    options.forEach((o, k) => {
      const b = { x: o.x, y: o.y, w, h: HT };
      let cout = k * 0.5;
      boites.forEach((o2) => (cout += chevauche(b, o2) * 3));
      marques.forEach((mq, j) => { if (j !== i) cout += chevauche(b, mq) * 6; });
      if (b.x < 2 || b.x + w > W - 2 || b.y < 2 || b.y + HT > H - 2) cout += 5000;
      if (!best || cout < best.cout) best = { ...o, b, cout };
    });
    boites.push(best.b);
    p.lx = best.anchor === "start" ? best.b.x + 2 : best.anchor === "end" ? best.b.x + w - 2 : best.b.x + w / 2;
    p.ly = best.b.y + HT - 3;
    p.anchor = best.anchor;
  });
}

function renderMap() {
  const host = $("map");
  host.innerHTML = "";
  const X = state.x, Y = state.y;
  const repereOk = state.repere !== "aucun" && AXES_PARTI.includes(X) && AXES_PARTI.includes(Y);

  const visibles = EN_COURSE.filter((c) => state.statuts.has(groupeStatut(c)));
  const places = visibles.filter((c) => scoreDe(c, X) && scoreDe(c, Y));
  const nonPlaces = visibles.filter((c) => !(scoreDe(c, X) && scoreDe(c, Y)));

  const size = Math.max(320, Math.min(host.clientWidth || 720, 760));
  const M = { top: 16, right: 18, bottom: 46, left: 54 };
  const W = size, H = size;
  const iw = W - M.left - M.right, ih = H - M.top - M.bottom;
  const sx = (v) => M.left + ((v + 10) / 20) * iw;
  const sy = (v) => M.top + ((10 - v) / 20) * ih;

  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img",
    "aria-label": `Carte des candidats : ${AXES[X].nom} en horizontal, ${AXES[Y].nom} en vertical` }, host);

  // Grille
  for (let v = -10; v <= 10; v += 5) {
    svg("line", { x1: sx(v), x2: sx(v), y1: M.top, y2: M.top + ih, class: v === 0 ? "pr-zero" : "pr-grid" }, root);
    svg("line", { x1: M.left, x2: M.left + iw, y1: sy(v), y2: sy(v), class: v === 0 ? "pr-zero" : "pr-grid" }, root);
    svg("text", { x: sx(v), y: M.top + ih + 16, "text-anchor": "middle", class: "pr-tick", text: v > 0 ? "+" + v : v }, root);
    svg("text", { x: M.left - 8, y: sy(v) + 4, "text-anchor": "end", class: "pr-tick", text: v > 0 ? "+" + v : v }, root);
  }
  // Pôles : X sous le graphique, Y le long du bord gauche
  svg("text", { x: M.left, y: H - 8, "text-anchor": "start", class: "pr-pole", text: "◀ " + AXES[X].neg }, root);
  svg("text", { x: M.left + iw, y: H - 8, "text-anchor": "end", class: "pr-pole", text: AXES[X].pos + " ▶" }, root);
  const vert = (y, anchor, cls, text) => svg("text", { x: 0, y: 0, "text-anchor": anchor, class: cls,
    transform: `translate(12,${y}) rotate(-90)`, text }, root);
  vert(M.top + ih, "start", "pr-pole", "◀ " + AXES[Y].neg);
  vert(M.top, "end", "pr-pole", AXES[Y].pos + " ▶");
  if (W >= 560) {
    svg("text", { x: M.left + iw / 2, y: H - 8, "text-anchor": "middle", class: "pr-axis-name", text: AXES[X].nom }, root);
    vert(M.top + ih / 2, "middle", "pr-axis-name", AXES[Y].nom);
  }

  const gReperes = svg("g", {}, root);
  const gCI = svg("g", {}, root);
  const gPoints = svg("g", {}, root);
  const gLabels = svg("g", {}, root);

  const points = places.map((c) => ({
    c, label: nomCourt(c),
    px: sx(scoreDe(c, X).score), py: sy(scoreDe(c, Y).score),
  }));
  // Les points les plus centraux sont étiquetés en dernier (moins de place) : on trie par isolement.
  points.sort((a, b) => a.py - b.py || a.px - b.px);
  placerEtiquettes(points, W, H);

  // Repères de parti (losanges) et traits d'écart
  if (repereOk) {
    const vus = new Map();
    points.forEach((p) => {
      const rx = repereDe(p.c, X, state.repere), ry = repereDe(p.c, Y, state.repere);
      if (!rx || !ry) return;
      const qx = sx(rx.score), qy = sy(ry.score);
      svg("line", { x1: p.px, y1: p.py, x2: qx, y2: qy, class: "pr-gap", stroke: couleur(p.c) }, gReperes);
      const cle = p.c.groupe_an;
      if (!vus.has(cle)) vus.set(cle, { qx, qy, c: p.c, rx, ry });
    });
    vus.forEach(({ qx, qy, c, rx, ry }) => {
      const d = 6.5;
      const lz = svg("path", { d: `M${qx},${qy - d}L${qx + d},${qy}L${qx},${qy + d}L${qx - d},${qy}Z`,
        class: "pr-diamond", fill: couleur(c) }, gReperes);
      svg("text", { x: qx, y: qy + d + 11, "text-anchor": "middle", class: "pr-diamond-label",
        text: c.parti_couches.nom_court }, gReperes);
      const quoi = state.repere === "votes" ? "votes à l'Assemblée" : "experts (CHES)";
      lz.addEventListener("mousemove", (e) => tip.show(
        `<div class="tooltip-party">${esc(c.parti_couches.nom)}</div>
         <div class="tooltip-meta">${quoi} · ${rx.annee}</div>
         <div>${esc(AXES[X].nom)} <span class="tooltip-score">${fmt(rx.score)}</span></div>
         <div>${esc(AXES[Y].nom)} <span class="tooltip-score">${fmt(ry.score)}</span></div>`, e));
      lz.addEventListener("mouseleave", () => tip.hide());
    });
  }

  points.forEach((p) => {
    const c = p.c, col = couleur(c);
    const sX = scoreDe(c, X), sY = scoreDe(c, Y);
    const ci = svg("g", { class: "pr-ci", "data-slug": c.slug, stroke: col }, gCI);
    svg("line", { x1: sx(sX.ci[0]), x2: sx(sX.ci[1]), y1: p.py, y2: p.py }, ci);
    svg("line", { x1: p.px, x2: p.px, y1: sy(sY.ci[0]), y2: sy(sY.ci[1]) }, ci);

    const g = svg("g", { class: "pr-point", "data-slug": c.slug, tabindex: 0, role: "button",
      "aria-label": `${c.nom}, ${STATUTS[c.statut]} : ${AXES[X].nom} ${fmt(sX.score)}, ${AXES[Y].nom} ${fmt(sY.score)}` }, gPoints);
    svg("circle", { cx: p.px, cy: p.py, r: 14, fill: "transparent" }, g);           // cible élargie
    svg("circle", { cx: p.px, cy: p.py, r: 7, class: "pr-dot",
      fill: estPlein(c) ? col : "var(--bg)", stroke: estPlein(c) ? "var(--bg)" : col,
      "stroke-width": estPlein(c) ? 2 : 2.5 }, g);
    svg("text", { x: p.lx, y: p.ly, "text-anchor": p.anchor, class: "pr-label", "data-slug": c.slug, text: p.label }, gLabels);

    const on = (e) => { setHover(c.slug); tip.show(tipCandidat(c, [X, Y]), e); };
    g.addEventListener("mousemove", on);
    g.addEventListener("mouseleave", () => { setHover(null); tip.hide(); });
    g.addEventListener("focus", () => setHover(c.slug));
    g.addEventListener("blur", () => setHover(null));
    g.addEventListener("click", () => selectCandidate(c.slug, true));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectCandidate(c.slug, true); } });
  });

  // Note sous les contrôles
  let note = AXES[X].note + " " + AXES[Y].note;
  if (state.repere !== "aucun") {
    note = repereOk
      ? (state.repere === "votes"
          ? "Les losanges situent les votes du groupe parlementaire de chaque candidat à l'Assemblée nationale ; le trait relie ce qui est proposé à ce qui a été voté (deux méthodes différentes : l'écart est indicatif)."
          : "Les losanges situent le parti de chaque candidat selon les politologues du Chapel Hill Expert Survey (vague 2024).")
      : "Les repères de parti n'existent que pour les axes général, économie et société : choisissez deux de ces axes pour les afficher.";
  }
  $("carteNote").textContent = note;

  // Légende
  const familles = [...new Set(places.map((c) => c.famille))].filter((f) => FAMILLES[f]);
  const ordre = Object.keys(FAMILLES);
  familles.sort((a, b) => ordre.indexOf(a) - ordre.indexOf(b));
  $("mapLegend").innerHTML =
    familles.map((f) => `<span class="legend-item"><span class="pr-swatch" style="background:${FAMILLES[f].couleur}"></span><span class="legend-name">${FAMILLES[f].nom}</span></span>`).join("") +
    `<span class="legend-item"><span class="pr-swatch pr-swatch-plein"></span><span class="legend-name">déclaré</span></span>
     <span class="legend-item"><span class="pr-swatch pr-swatch-creux"></span><span class="legend-name">pressenti</span></span>` +
    (repereOk ? `<span class="legend-item"><span class="pr-swatch-diamond">◆</span><span class="legend-name">${state.repere === "votes" ? "votes du parti" : "parti selon les experts"}</span></span>` : "");

  $("unplaced").innerHTML = nonPlaces.length
    ? `<strong>Non placés sur cette carte</strong> (moins de ${DATA.meta.min_mesures} mesures sur l'un des deux axes) : ` +
      nonPlaces.map((c) => `<a href="#fiches" data-slug="${esc(c.slug)}">${esc(c.nom)}</a>`).join(", ") + "."
    : "";
  $("unplaced").querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => selectCandidate(a.dataset.slug, false)));
  if (!places.length) {
    svg("text", { x: W / 2, y: H / 2, "text-anchor": "middle", class: "pr-empty", text: "Aucun candidat à placer avec ces réglages." }, root);
  }
  applySelection();
}

function setHover(slug) {
  document.querySelectorAll("#map .pr-ci").forEach((el) =>
    el.classList.toggle("on", el.dataset.slug === slug || el.dataset.slug === state.selected));
  document.querySelectorAll("#map .pr-label").forEach((el) =>
    el.classList.toggle("on", el.dataset.slug === slug || el.dataset.slug === state.selected));
}
function applySelection() {
  setHover(null);
  document.querySelectorAll("#map .pr-point").forEach((el) =>
    el.classList.toggle("selected", el.dataset.slug === state.selected));
  document.querySelectorAll("#rank .pr-row").forEach((el) =>
    el.classList.toggle("selected", el.dataset.slug === state.selected));
  document.querySelectorAll("#candidateChips button").forEach((el) => {
    const on = el.dataset.slug === state.selected;
    el.classList.toggle("active", on);
    el.setAttribute("aria-pressed", on);
  });
}

/* ── Axe par axe (points triés, intervalle, repère de parti) ── */

function renderRank() {
  const host = $("rank");
  host.innerHTML = "";
  const A = state.rankAxis;
  const rows = EN_COURSE.filter((c) => scoreDe(c, A)).sort((a, b) => scoreDe(a, A).score - scoreDe(b, A).score);
  const sans = EN_COURSE.filter((c) => !scoreDe(c, A));
  const avecRepere = AXES_PARTI.includes(A);

  const W = Math.max(320, host.clientWidth || 900);
  const etroit = W < 560;
  const M = { top: 30, right: 58, bottom: 30, left: etroit ? 118 : 190 };
  const RH = 28;
  const H = M.top + rows.length * RH + M.bottom;
  const iw = W - M.left - M.right;
  const sx = (v) => M.left + ((v + 10) / 20) * iw;

  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: "img",
    "aria-label": `Candidats classés sur l'axe ${AXES[A].nom}` }, host);
  for (let v = -10; v <= 10; v += 5) {
    svg("line", { x1: sx(v), x2: sx(v), y1: M.top - 6, y2: H - M.bottom + 4, class: v === 0 ? "pr-zero" : "pr-grid" }, root);
    svg("text", { x: sx(v), y: H - M.bottom + 18, "text-anchor": "middle", class: "pr-tick", text: v > 0 ? "+" + v : v }, root);
  }
  svg("text", { x: sx(-10), y: 14, "text-anchor": "start", class: "pr-pole", text: "◀ " + AXES[A].neg }, root);
  svg("text", { x: sx(10), y: 14, "text-anchor": "end", class: "pr-pole", text: AXES[A].pos + " ▶" }, root);

  rows.forEach((c, i) => {
    const s = scoreDe(c, A), y = M.top + i * RH + RH / 2, col = couleur(c);
    const g = svg("g", { class: "pr-row", "data-slug": c.slug, tabindex: 0, role: "button",
      "aria-label": `${c.nom} : ${fmt(s.score)}` }, root);
    svg("rect", { x: 0, y: y - RH / 2, width: W, height: RH, class: "pr-row-bg" }, g);
    svg("text", { x: M.left - 12, y: y + 4, "text-anchor": "end", class: "pr-row-name",
      text: etroit ? nomCourt(c) : c.nom }, g);
    svg("line", { x1: sx(s.ci[0]), x2: sx(s.ci[1]), y1: y, y2: y, class: "pr-whisker", stroke: col }, g);

    const votes = avecRepere ? repereDe(c, A, "votes") : null;
    if (votes) {
      const qx = sx(votes.score), d = 5.5;
      svg("line", { x1: sx(s.score), x2: qx, y1: y, y2: y, class: "pr-gap", stroke: col }, g);
      svg("path", { d: `M${qx},${y - d}L${qx + d},${y}L${qx},${y + d}L${qx - d},${y}Z`, class: "pr-diamond", fill: col }, g);
    }
    svg("circle", { cx: sx(s.score), cy: y, r: 6.5, class: "pr-dot",
      fill: estPlein(c) ? col : "var(--bg)", stroke: estPlein(c) ? "var(--bg)" : col,
      "stroke-width": estPlein(c) ? 2 : 2.5 }, g);
    svg("text", { x: W - 6, y: y + 4, "text-anchor": "end", class: "pr-row-value", text: fmt(s.score) }, g);

    const html = () => tipCandidat(c, [A]) + (votes
      ? `<div>Votes ${esc(c.parti_couches.nom_court)} <span class="tooltip-score">${fmt(votes.score)}</span></div>
         <div class="tooltip-meta">écart programme − votes : ${fmt(s.score - votes.score)}</div>` : "");
    g.addEventListener("mousemove", (e) => tip.show(html(), e));
    g.addEventListener("mouseleave", () => tip.hide());
    g.addEventListener("click", () => selectCandidate(c.slug, true));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectCandidate(c.slug, true); } });
  });

  $("rankNote").innerHTML = esc(AXES[A].note) +
    (avecRepere ? " ● programme · ◆ votes du groupe à l'Assemblée." : " Pas de repère de votes sur cet axe.") +
    (sans.length ? ` <span class="pr-muted">Trop peu de mesures : ${sans.map((c) => esc(nomCourt(c))).join(", ")}.</span>` : "");
  applySelection();
}

function renderScoreTable() {
  const axes = Object.keys(AXES);
  const lignes = EN_COURSE.map((c) =>
    `<tr><th scope="row">${esc(c.nom)}</th><td>${esc(STATUTS[c.statut])}</td>` +
    axes.map((a) => { const s = scoreDe(c, a); return `<td class="num">${s ? fmt(s.score) + ` <span class="pr-muted">(${s.n})</span>` : "–"}</td>`; }).join("") +
    AXES_PARTI.map((a) => { const v = repereDe(c, a, "votes"); return `<td class="num">${v ? fmt(v.score) : "–"}</td>`; }).join("") +
    "</tr>").join("");
  $("scoreTable").innerHTML =
    `<table class="pr-table"><thead>
       <tr><th rowspan="2">Candidat</th><th rowspan="2">Statut</th><th colspan="${axes.length}">Programme (nombre de mesures)</th><th colspan="3">Votes du parti</th></tr>
       <tr>${axes.map((a) => `<th>${AXES[a].nom}</th>`).join("")}${AXES_PARTI.map((a) => `<th>${AXES[a].nom}</th>`).join("")}</tr>
     </thead><tbody>${lignes}</tbody></table>`;
}

/* ── Fiches ──────────────────────────────────────────── */

function echelle(direction, axe) {
  const cells = [-2, -1, 0, 1, 2].map((v) => `<i class="${v === direction ? "on" : ""}"></i>`).join("");
  const sens = direction < 0 ? AXES[axe].neg : direction > 0 ? AXES[axe].pos : "position médiane";
  const force = Math.abs(direction) === 2 ? "nettement " : "";
  return `<span class="pr-scale" title="Codage ${direction > 0 ? "+" : ""}${direction} sur l'axe ${AXES[axe].nom}">
            <span class="pr-scale-cells" aria-hidden="true">${cells}</span>
            <span class="pr-scale-text">${direction > 0 ? "+" : direction < 0 ? "−" : ""}${Math.abs(direction)} · ${direction === 0 ? sens : force + "vers « " + esc(sens.toLowerCase()) + " »"}</span>
          </span>`;
}

function htmlMesure(m, avecAxe) {
  const s = m.source || {};
  return `<li class="pr-mesure">
      <div class="pr-mesure-head">
        ${m.theme ? `<span class="pr-theme">${esc(m.theme)}</span>` : ""}
        ${avecAxe ? `<span class="pr-theme pr-theme-axe">${esc(AXES[m.axe].nom)}</span>` : ""}
        ${echelle(m.direction, m.axe)}
      </div>
      <p class="pr-mesure-text">${esc(m.resume)}</p>
      ${m.citation ? `<blockquote class="pr-quote">${esc(m.citation)}</blockquote>` : ""}
      ${m.justification ? `<p class="pr-justif">Codage : ${esc(m.justification)}</p>` : ""}
      ${m.note_verification ? `<p class="pr-justif">À la lecture de la source : ${esc(m.note_verification)}</p>` : ""}
      <p class="pr-source">
        ${m.prudence ? `<span class="pr-verif v-prudence">média engagé : ${esc(m.prudence)}</span>` : ""}
        ${m.comptee === false ? `<span class="pr-verif v-noncomptee">non comptée dans le score</span>` : ""}
        <span class="pr-verif v-${esc(m.verification)}">${esc(VERIFS[m.verification] || m.verification)}</span>
        ${esc(SOURCE_TYPES[s.type] || s.type || "Source")} ·
        <a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.titre || s.url)}</a>${s.editeur ? " — " + esc(s.editeur) : ""} ·
        ${esc(fmtDate(s.date))}
      </p>
    </li>`;
}

function renderChips() {
  $("candidateChips").innerHTML = EN_COURSE.map((c) =>
    `<button type="button" class="pr-chip" data-slug="${esc(c.slug)}" aria-pressed="false">
       <span class="pr-chip-dot ${estPlein(c) ? "" : "creux"}" style="--c:${couleur(c)}"></span>${esc(c.nom)}
     </button>`).join("");
  $("candidateChips").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => selectCandidate(b.dataset.slug, false)));
}

function renderFiche() {
  const c = DATA.candidats.find((x) => x.slug === state.selected);
  if (!c) {
    $("fiche").innerHTML = `<p class="pr-empty-text">Choisissez un candidat ci-dessus, ou cliquez sur un point de la carte.</p>`;
    return;
  }
  const ss = c.statut_source || {};
  const scores = Object.keys(AXES).map((a) => {
    const s = scoreDe(c, a);
    const v = repereDe(c, a, "votes");
    return `<div class="pr-score">
        <span class="pr-score-axis">${AXES[a].nom}</span>
        <span class="pr-score-value">${s ? fmt(s.score) : "–"}</span>
        <span class="pr-score-meta">${s ? `${fmt(s.ci[0])} à ${fmt(s.ci[1])} · ${s.n} mesures` : "trop peu de mesures"}</span>
        ${v ? `<span class="pr-score-meta">◆ votes ${esc(c.parti_couches.nom_court)} : ${fmt(v.score)}</span>` : ""}
      </div>`;
  }).join("");
  const parAxe = AXES_MESURES.map((a) => {
    const ms = c.mesures.filter((m) => m.axe === a);
    if (!ms.length) return "";
    const nc = ms.filter((m) => m.comptee === false).length;
    return `<h4>${AXES[a].nom} <span class="pr-muted">${ms.length} mesure${ms.length > 1 ? "s" : ""}${nc ? `, dont ${nc} non comptée${nc > 1 ? "s" : ""}` : ""}</span></h4>
            <ul class="pr-mesures">${ms.map((m) => htmlMesure(m, false)).join("")}</ul>`;
  }).join("");
  $("fiche").innerHTML = `
    <article class="pr-fiche" style="--c:${couleur(c)}">
      <header>
        <h3>${esc(c.nom)}</h3>
        <p class="pr-fiche-meta">${esc(c.parti)} · <strong>${esc(STATUTS[c.statut])}</strong>${c.statut_date ? " depuis le " + esc(fmtDate(c.statut_date)) : ""}
          ${ss.url ? ` · <a href="${esc(safeUrl(ss.url))}" target="_blank" rel="noopener noreferrer">source${ss.editeur ? " : " + esc(ss.editeur) : ""}</a>` : ""}</p>
        ${c.statut_note ? `<p class="pr-fiche-note">${esc(c.statut_note)}</p>` : ""}
        <p class="pr-fiche-note">${c.programme_officiel
          ? `Programme officiel : <a href="${esc(safeUrl(c.programme_officiel.url))}" target="_blank" rel="noopener noreferrer">${esc(c.programme_officiel.titre || c.programme_officiel.url)}</a>${c.programme_officiel.date ? " (" + esc(fmtDate(c.programme_officiel.date)) + ")" : ""}`
          : "Pas de programme présidentiel publié à ce jour : les mesures ci-dessous viennent de déclarations, de textes parlementaires ou du projet de son parti."}
          Fiche mise à jour le ${esc(fmtDate(c.maj))}.</p>
      </header>
      <div class="pr-scores">${scores}</div>
      ${parAxe || `<p class="pr-empty-text">Aucune mesure relevée.</p>`}
      ${Object.keys(REGISTRES).map((k) => !c[k] ? "" : `<h4>Registre « ${REGISTRES[k].nom} » <span class="pr-muted">${c[k].entrees.length ? esc(bilanTexte(c[k + "_bilan"])) + " · hors score" : "rien de sourçable trouvé au " + esc(fmtDate(c[k].verifie_le))}</span></h4>
        ${c[k].entrees.length ? `<ul class="pr-mesures">${ordreEntrees(c[k]).map(htmlEntree).join("")}</ul>` : ""}`).join("")}
    </article>`;
}

function selectCandidate(slug, scroll) {
  state.selected = slug;
  history.replaceState(null, "", "#c=" + encodeURIComponent(slug));
  renderFiche();
  applySelection();
  if (scroll) $("fiches").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ── Par thème ───────────────────────────────────────── */

function renderThemes() {
  const A = state.themeAxis;
  const blocs = EN_COURSE
    .map((c) => ({ c, ms: c.mesures.filter((m) => m.axe === A) }))
    .filter((b) => b.ms.length)
    .sort((a, b) => {
      const sa = scoreDe(a.c, A), sb = scoreDe(b.c, A);
      const moy = (x) => x.ms.reduce((t, m) => t + m.direction, 0) / x.ms.length * 5;
      return (sa ? sa.score : moy(a)) - (sb ? sb.score : moy(b));
    });
  $("themeList").innerHTML =
    `<p class="mode-description">${esc(AXES[A].note)}</p>` +
    blocs.map(({ c, ms }) => {
      const s = scoreDe(c, A);
      return `<details class="pr-theme-bloc" style="--c:${couleur(c)}">
        <summary><span class="pr-chip-dot ${estPlein(c) ? "" : "creux"}"></span>
          <span class="pr-theme-name">${esc(c.nom)}</span>
          <span class="pr-theme-score">${s ? fmt(s.score) : "–"}</span>
          <span class="pr-theme-apercu">${ms.map((m) => esc(m.theme || "")).filter(Boolean).filter((t, i, arr) => arr.indexOf(t) === i).join(" · ")}</span>
        </summary>
        <ul class="pr-mesures">${ms.map((m) => htmlMesure(m, false)).join("")}</ul>
      </details>`;
    }).join("") || `<p class="pr-empty-text">Aucune mesure relevée sur ce sujet.</p>`;
}

/* ── Registre antisémitisme ──────────────────────────── */

const NATURES = {
  engagement:          { nom: "Engagement",          pluriel: "engagements" },
  condamnation:        { nom: "Condamnation",        pluriel: "condamnations" },
  procedure:           { nom: "Procédure en cours",  pluriel: "procédures en cours" },
  decision_favorable:  { nom: "Décision favorable",  pluriel: "décisions favorables" },
  sanction:            { nom: "Sanction",            pluriel: "sanctions" },
  propos_mis_en_cause: { nom: "Propos mis en cause", pluriel: "propos mis en cause" },
  entourage:           { nom: "Entourage proche",    pluriel: "faits concernant l'entourage" },
};
const TYPES_REGISTRE = { ...SOURCE_TYPES, texte_officiel: "Texte officiel" };
// Un engagement n'est ni à charge ni à décharge : on dit ce qu'il est, et s'il a été contesté
const TYPES_ENGAGEMENT = {
  acte:     { nom: "acte accompli",       pluriel: "actes accomplis" },
  promesse: { nom: "promesse",            pluriel: "promesses" },
  presence: { nom: "présence ou discours", pluriel: "présences ou discours" },
};

function fmtDateFait(d) {
  if (!d) return "";
  if (/^\d{4}$/.test(d)) return d;
  if (/^\d{4}-\d{2}$/.test(d)) {
    const x = new Date(d + "-01T00:00:00");
    return isNaN(x) ? d : x.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  }
  return fmtDate(d);
}

function htmlEntree(x) {
  const s = x.source || {}, r = x.source_reponse;
  const nat = NATURES[x.nature] || { nom: x.nature };
  const etat = x.nature === "condamnation" || x.nature === "decision_favorable"
    ? (x.definitif === true ? " · définitive" : x.definitif === false ? " · non définitive" : "") : "";
  return `<li class="pr-mesure">
      <div class="pr-mesure-head">
        <span class="pr-theme pr-nature n-${esc(x.nature)}">${esc(nat.nom)}${etat}${x.type_engagement && TYPES_ENGAGEMENT[x.type_engagement] ? " · " + esc(TYPES_ENGAGEMENT[x.type_engagement].nom) : ""}</span>
        ${x.contestation ? `<span class="pr-theme pr-conteste">contesté</span>` : ""}
        ${x.date_fait ? `<span class="pr-muted">${esc(fmtDateFait(x.date_fait))}</span>` : ""}
      </div>
      <p class="pr-mesure-text">${esc(x.resume)}</p>
      ${x.personne ? `<p class="pr-justif"><strong>Personne concernée :</strong> ${esc(x.personne)}</p>` : ""}
      ${x.decision_candidat ? `<p class="pr-justif"><strong>Ce qu'a fait le candidat :</strong> ${esc(x.decision_candidat)}</p>` : ""}
      ${x.qualifie_par ? `<p class="pr-justif"><strong>${x.nature === "propos_mis_en_cause" || x.nature === "entourage" ? "Mis en cause par" : "Décidé par"} :</strong> ${esc(x.qualifie_par)}</p>` : ""}
      ${x.nature !== "engagement" ? `<p class="pr-justif"><strong>Réponse du candidat :</strong> ${x.reponse ? esc(x.reponse) : "non trouvée dans les sources lues"}${r && r.url ? ` (<a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener noreferrer">source</a>)` : ""}</p>` : ""}
      <blockquote class="pr-quote">${esc(x.citation)}</blockquote>
      ${x.contestation ? `<p class="pr-justif pr-contestation"><strong>Contesté par :</strong> ${esc(x.contestation.par)}, en raison de ${esc(x.contestation.motif)}.
        « ${esc(x.contestation.citation)} »${x.contestation.source && x.contestation.source.url ? ` (<a href="${esc(safeUrl(x.contestation.source.url))}" target="_blank" rel="noopener noreferrer">source</a>)` : ""}</p>` : ""}
      ${(x.decisions || []).map((d) => `<p class="pr-justif"><strong>Décision lue à la source :</strong>
        <a href="${esc(safeUrl(d.url))}" target="_blank" rel="noopener noreferrer">${esc(d.juridiction)}, ${esc(fmtDate(d.date))}, n° ${esc(d.numero)}</a>
        (${esc(d.solution.toLowerCase())}) — « ${esc(d.citation)} »</p>`).join("")}
      <p class="pr-source">
        <span class="pr-verif v-source_lue">source lue</span>
        ${esc(TYPES_REGISTRE[s.type] || "Source")} ·
        <a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.titre || s.url)}</a>${s.editeur ? " — " + esc(s.editeur) : ""} ·
        ${esc(fmtDate(s.date))}
      </p>
    </li>`;
}

function bilanTexte(b) {
  return Object.keys(NATURES).filter((n) => b[n])
    .map((n) => {
      if (n === "entourage") return `entourage : ${b[n]}`;
      const txt = `${b[n]} ${b[n] > 1 ? NATURES[n].pluriel : NATURES[n].nom.toLowerCase()}`;
      const e = n === "engagement" && b.engagements;
      if (!e) return txt;
      const det = Object.keys(TYPES_ENGAGEMENT).filter((t) => e[t])
        .map((t) => `${e[t]} ${e[t] > 1 ? TYPES_ENGAGEMENT[t].pluriel : TYPES_ENGAGEMENT[t].nom}`);
      if (e.contestes) det.push(`${e.contestes} contesté${e.contestes > 1 ? "s" : ""}`);
      return det.length ? `${txt} (${det.join(", ")})` : txt;
    }).join(" · ");
}

function ordreEntrees(reg) {
  const rang = Object.keys(NATURES);
  return [...reg.entrees].sort((a, b) =>
    rang.indexOf(a.nature) - rang.indexOf(b.nature) || String(b.date_fait || "").localeCompare(String(a.date_fait || "")));
}

const REGISTRES = {
  antisemitisme: { nom: "antisémitisme", liste: "registreList", vide: "registreVide" },
  racisme:       { nom: "racisme",       liste: "racismeList",  vide: "racismeVide" },
};

function renderRegistre(k) {
  const R = REGISTRES[k];
  if (!$(R.liste)) return;
  const alpha = [...EN_COURSE].sort((a, b) => nomCourt(a).localeCompare(nomCourt(b), "fr"));
  const avec = alpha.filter((c) => c[k] && c[k].entrees.length);
  const vides = alpha.filter((c) => c[k] && !c[k].entrees.length);
  const nonFaits = alpha.filter((c) => !c[k]);
  $(R.liste).innerHTML = avec.map((c) =>
    `<details class="pr-theme-bloc pr-registre-bloc" style="--c:${couleur(c)}">
       <summary><span class="pr-chip-dot ${estPlein(c) ? "" : "creux"}"></span>
         <span class="pr-theme-name">${esc(c.nom)}</span>
         <span class="pr-theme-apercu">${esc(bilanTexte(c[k + "_bilan"]))}</span>
       </summary>
       <ul class="pr-mesures">${ordreEntrees(c[k]).map(htmlEntree).join("")}</ul>
     </details>`).join("") || `<p class="pr-empty-text">Aucune entrée pour l'instant.</p>`;
  const liste = (cs) => cs.map((c) => esc(c.nom)).join(", ");
  $(R.vide).innerHTML =
    (avec.length ? "Les candidats sont rangés par ordre alphabétique : ce registre ne classe personne, et il est incomplet (voir la méthode). " : "") +
    (vides.length ? `Rien de sourçable trouvé à ce jour pour : ${liste(vides)}. ` : "") +
    (nonFaits.length ? `Recherche non encore faite pour : ${liste(nonFaits)}.` : "");
}

/* ── Hors course ─────────────────────────────────────── */

function renderRetraits() {
  const hors = DATA.candidats.filter((c) => c.statut === "retire" || c.statut === "empeche");
  $("retraits").hidden = !hors.length;
  $("retraitsList").innerHTML = `<ul class="pr-retraits">` + hors.map((c) => {
    const ss = c.statut_source || {};
    return `<li><strong>${esc(c.nom)}</strong> (${esc(c.parti_court || c.parti)}) — ${esc(STATUTS[c.statut].toLowerCase())}${c.statut_date ? " le " + esc(fmtDate(c.statut_date)) : ""}.
      ${esc(c.statut_note || "")}
      ${ss.url ? `<a href="${esc(safeUrl(ss.url))}" target="_blank" rel="noopener noreferrer">Source${ss.editeur ? " : " + esc(ss.editeur) : ""}</a>` : ""}</li>`;
  }).join("") + `</ul>`;
}

/* ── Contrôles ───────────────────────────────────────── */

function boutonsAxes(hostId, axes, cle, rerender) {
  const host = $(hostId);
  host.innerHTML = axes.map((a) =>
    `<button class="mode-btn${state[cle] === a ? " active" : ""}" data-axe="${a}" aria-pressed="${state[cle] === a}">${AXES[a].nom}</button>`).join("");
  host.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    state[cle] = b.dataset.axe;
    host.querySelectorAll("button").forEach((x) => {
      x.classList.toggle("active", x === b);
      x.setAttribute("aria-pressed", x === b);
    });
    rerender();
  }));
}

function initControls() {
  const opts = Object.keys(AXES).map((a) => `<option value="${a}">${AXES[a].nom}</option>`).join("");
  $("axisX").innerHTML = opts; $("axisY").innerHTML = opts;
  $("axisX").value = state.x; $("axisY").value = state.y;
  $("axisX").addEventListener("change", (e) => { state.x = e.target.value; renderMap(); });
  $("axisY").addEventListener("change", (e) => { state.y = e.target.value; renderMap(); });

  $("repereSelector").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    state.repere = b.dataset.repere;
    $("repereSelector").querySelectorAll("button").forEach((x) => {
      x.classList.toggle("active", x === b);
      x.setAttribute("aria-pressed", x === b);
    });
    renderMap();
  }));
  $("statutFilter").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const s = b.dataset.statut;
    if (state.statuts.has(s)) state.statuts.delete(s); else state.statuts.add(s);
    b.classList.toggle("active", state.statuts.has(s));
    b.setAttribute("aria-pressed", state.statuts.has(s));
    renderMap();
  }));
  boutonsAxes("rankAxisSelector", Object.keys(AXES), "rankAxis", renderRank);
  boutonsAxes("themeAxisSelector", AXES_MESURES, "themeAxis", renderThemes);

  let t = null;
  window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { renderMap(); renderRank(); }, 150); });
}

/* ── Démarrage ───────────────────────────────────────── */

async function main() {
  tip.el = $("tooltip");
  try {
    const res = await fetch(DATA_URL, { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    DATA = await res.json();
  } catch (e) {
    $("summary").innerHTML = `<p class="pr-empty-text">Données non disponibles. Lancez <code>python scripts/build_presidentielle.py</code> pour générer candidats.json.</p>`;
    return;
  }
  EN_COURSE = DATA.candidats.filter((c) => !["retire", "empeche"].includes(c.statut));
  const m = /^#c=(.+)$/.exec(location.hash);
  if (m && DATA.candidats.some((c) => c.slug === decodeURIComponent(m[1]))) state.selected = decodeURIComponent(m[1]);

  initControls();
  renderSummary();
  renderChips();
  renderMap();
  renderRank();
  renderScoreTable();
  renderFiche();
  renderThemes();
  Object.keys(REGISTRES).forEach(renderRegistre);
  renderRetraits();
  applySelection();
}

main();
