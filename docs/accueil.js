// ============================================================
// DÉSASSEMBLÉE — Page d'accueil
// 1. Ouverture : l'Assemblée découpée en tranches qui se mettent en place
//    au chargement, puis se désassemblent au défilement.
// 2. Graphiques en bande sur les données réelles (scores.json, candidats.json).
// 3. Compte à rebours, hémicycle de 577 sièges, apparitions au défilement.
// ============================================================

const SVGNS = "http://www.w3.org/2000/svg";
const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const PREMIER_TOUR = new Date(window.DESASSEMBLEE.premierTour); // docs/config.js

const FAMILLES = {
  gauche_radicale: "#B3261E",
  gauche:          "#D6408F",
  centre_gauche:   "#E07AA8",
  centre:          "#C77700",
  centre_droit:    "#5B9BD5",
  droite:          "#2F80D0",
  droite_radicale: "#4A3FA8",
  divers:          "#6E6E6E",
};

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};

const fmtDate = (iso) => {
  if (!iso) return null;
  const d = new Date(iso + "T00:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
};

// Pseudo-aléatoire déterministe : le désassemblage est le même à chaque visite
const alea = (i) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

document.documentElement.classList.toggle("reveal-ok", !reduit && "IntersectionObserver" in window);

// ── 1. Ouverture ─────────────────────────────────────────────

const N_TRANCHES = window.innerWidth < 640 ? 9 : 15;
const batiment = document.getElementById("batiment");
const tranches = [];

for (let i = 0; i < N_TRANCHES; i++) {
  const t = document.createElement("div");
  t.className = "tranche";
  t.style.left = `${(i / N_TRANCHES) * 100}%`;
  t.style.width = `calc(${100 / N_TRANCHES}% + 1px)`;
  t.style.backgroundSize = `${N_TRANCHES * 100}% 100%`;
  t.style.backgroundPosition = `${(i / (N_TRANCHES - 1)) * 100}% 0`;
  batiment.appendChild(t);
  // Amplitude propre à chaque tranche : le centre s'élève, les ailes tombent
  const centre = Math.abs(i - (N_TRANCHES - 1) / 2) / ((N_TRANCHES - 1) / 2);
  tranches.push({
    n: t,
    dy: (alea(i) - 0.35) * 220 + (centre - 0.5) * 120,
    rot: (alea(i + 50) - 0.5) * 10,
  });
}

const coupe = document.querySelector(".une-coupe");
const une = document.getElementById("une");
let mise = reduit ? 1 : 0; // 0 = éparpillé, 1 = assemblé (animation d'arrivée)

function dessinerUne() {
  const h = une.offsetHeight || window.innerHeight;
  const p = Math.min(1, Math.max(0, window.scrollY / (h * 0.75)));
  const ecart = reduit ? 0 : Math.max(1 - mise, p); // éparpillement total
  tranches.forEach(({ n, dy, rot }) => {
    n.style.transform = `translateY(${(dy * ecart).toFixed(1)}px) rotate(${(rot * ecart).toFixed(2)}deg)`;
    n.style.opacity = (1 - 0.35 * p).toFixed(2);
  });
  if (coupe && !reduit) {
    coupe.style.setProperty("--decal", `${(p * 40).toFixed(1)}px`);
    coupe.style.setProperty("--penche", `${(p * 6).toFixed(2)}deg`);
  }
}

if (!reduit) {
  const debut = performance.now();
  const duree = 1400;
  const pas = (t) => {
    const x = Math.min(1, (t - debut) / duree);
    mise = 1 - Math.pow(1 - x, 3);
    dessinerUne();
    if (x < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}
dessinerUne();

// ── Parallaxe des bandeaux et sommaire actif ─────────────────

const bandeauA = document.querySelector(".bandeau-assemblee img");
const bandeauE = document.querySelector(".bandeau-elysee img");
const liensSommaire = [...document.querySelectorAll(".sommaire a")];
const chapitres = liensSommaire.map((a) => document.querySelector(a.getAttribute("href")));

function progression(node) {
  const r = node.getBoundingClientRect();
  const vh = window.innerHeight;
  return (vh - r.top) / (vh + r.height); // 0 en entrant par le bas, 1 en sortant par le haut
}

function auDefilement() {
  dessinerUne();
  if (!reduit) {
    if (bandeauA) {
      const p = progression(bandeauA.parentElement);
      bandeauA.style.setProperty("--parallaxe", `${((p - 0.5) * -140).toFixed(1)}px`);
    }
    if (bandeauE) {
      const p = progression(bandeauE.parentElement);
      bandeauE.style.setProperty("--parallaxe", `${((p - 0.5) * -50).toFixed(1)}px`);
      bandeauE.style.setProperty("--zoom", (0.92 + Math.min(1, Math.max(0, p)) * 0.12).toFixed(3));
    }
  }
  let actif = -1;
  chapitres.forEach((c, i) => { if (c && c.getBoundingClientRect().top < window.innerHeight * 0.4) actif = i; });
  liensSommaire.forEach((a, i) => a.classList.toggle("actif", i === actif));
}

let attente = false;
window.addEventListener("scroll", () => {
  if (attente) return;
  attente = true;
  requestAnimationFrame(() => { auDefilement(); attente = false; });
}, { passive: true });
window.addEventListener("resize", auDefilement);
auDefilement();

// ── Apparitions ──────────────────────────────────────────────

const io = "IntersectionObserver" in window
  ? new IntersectionObserver((entrees) => {
      entrees.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("vu"); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 })
  : null;

const observer = (n) => (io ? io.observe(n) : n.classList.add("vu"));
document.querySelectorAll(".reveal").forEach(observer);

// ── 2. Graphiques en bande ───────────────────────────────────

/**
 * Bande horizontale −10 → +10. Les étiquettes sont empilées en rangées
 * pour ne jamais se chevaucher ; une tige relie chaque étiquette à son point.
 */
function bande(conteneur, items, { ic = true } = {}) {
  conteneur.innerHTML = "";
  if (!items.length) {
    conteneur.innerHTML = '<p class="graphe-vide">Données indisponibles pour le moment.</p>';
    return;
  }
  const W = Math.max(320, Math.min(760, conteneur.clientWidth || 760)), marge = 24, rangH = 17;
  const x = (s) => marge + ((s + 10) / 20) * (W - 2 * marge);
  const tri = [...items].sort((a, b) => a.score - b.score);

  // Rangées d'étiquettes, au-dessus de l'axe
  const fins = [];
  tri.forEach((it) => {
    const larg = it.label.length * 7 + 10;
    const gauche = Math.min(Math.max(x(it.score) - larg / 2, 0), W - larg);
    let r = fins.findIndex((f) => f < gauche);
    if (r === -1) { r = fins.length; fins.push(0); }
    fins[r] = gauche + larg;
    it._rang = r; it._lx = gauche + larg / 2;
  });

  const nRangs = fins.length;
  const yAxe = 20 + nRangs * rangH + 24;
  const H = yAxe + 40;
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img" });
  svg.setAttribute("aria-label", tri.map((it) => `${it.label} ${it.score.toLocaleString("fr-FR")}`).join(", "));

  for (let s = -10; s <= 10; s += 5) {
    el("line", { x1: x(s), x2: x(s), y1: 12, y2: yAxe + 6, class: s === 0 ? "axe-zero" : "axe-tick" }, svg);
    el("text", { x: x(s), y: yAxe + 20, "text-anchor": "middle", class: "axe-txt" }, svg).textContent =
      s > 0 ? `+${s}` : `${s}`.replace("-", "−");
  }
  el("line", { x1: marge, x2: W - marge, y1: yAxe, y2: yAxe, class: "axe-ligne" }, svg);
  el("text", { x: marge, y: yAxe + 36, class: "axe-pole" }, svg).textContent = "← Gauche";
  el("text", { x: W - marge, y: yAxe + 36, "text-anchor": "end", class: "axe-pole" }, svg).textContent = "Droite →";

  tri.forEach((it, i) => {
    const px = x(it.score);
    const ly = 20 + (nRangs - 1 - it._rang) * rangH + 12;
    const g = el("g", {}, svg);
    el("title", {}, g).textContent = `${it.nom} : ${it.score.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}`;
    el("line", { x1: it._lx, y1: ly + 4, x2: px, y2: yAxe - 7, class: "tige" }, g);
    if (ic && it.ci) {
      el("line", { x1: x(it.ci[0]), x2: x(it.ci[1]), y1: yAxe, y2: yAxe, class: "ic", stroke: it.couleur }, g);
    }
    const c = el("circle", { cx: px, cy: yAxe, r: 6.5, fill: it.couleur, stroke: "var(--bg)", "stroke-width": 2, class: "point" }, g);
    c.style.setProperty("--depart", `${(x(0) - px).toFixed(0)}px`);
    c.style.transitionDelay = `${i * 45}ms`;
    const t = el("text", { x: it._lx, y: ly, "text-anchor": "middle", class: "lbl" }, g);
    t.textContent = it.label;
    t.style.transitionDelay = `${200 + i * 45}ms`;
  });

  conteneur.appendChild(svg);
}

const set = (id, v) => { const n = document.getElementById(id); if (n && v != null) n.textContent = v; };
const nf = new Intl.NumberFormat("fr-FR");

fetch("data/scores.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((d) => {
    const parties = d.parties || [];
    set("nPartis", parties.length);
    const maj = fmtDate(d.meta && d.meta.updated);
    if (maj) set("uneMaj", `Mis à jour le ${maj}`);

    // Dernière année commune : score des votes (ACP calibrée), axe général, tous scrutins
    const serie = (p) => (p.scores || []).filter((s) =>
      s.source === "pca_calibrated" && (!s.axis || s.axis === "lrgen") && (!s.scope || s.scope === "tous"));
    const annees = parties.flatMap((p) => serie(p).map((s) => s.year));
    const annee = Math.max(...annees);
    const items = parties.map((p) => {
      const s = serie(p).find((x) => x.year === annee);
      return s && { label: p.name_short || p.slug, nom: p.name, score: s.score, ci: s.ci, couleur: p.color };
    }).filter(Boolean);
    if (isFinite(annee)) set("anneeVotes", `en ${annee}`);
    bande(document.getElementById("stripVotes"), items);
  })
  .catch(() => bande(document.getElementById("stripVotes"), []));

fetch("presidentielle/data/candidats.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
  .then((d) => {
    const m = d.meta || {};
    if (m.n_candidats != null) set("nCandidats", nf.format(m.n_candidats));
    if (m.n_mesures != null) set("nMesures", nf.format(m.n_mesures));
    const items = (d.candidats || [])
      .filter((c) => ["declare", "investi"].includes(c.statut) && c.scores && c.scores.general && c.scores.general.score != null)
      .map((c) => ({
        label: c.nom.split(" ").slice(1).join(" ").replace(/^(de|d')\s*/i, "") || c.nom,
        nom: `${c.nom} (${c.parti_court || c.parti})`,
        score: c.scores.general.score,
        ci: c.scores.general.ci,
        couleur: FAMILLES[c.famille] || FAMILLES.divers,
      }));
    bande(document.getElementById("stripCandidats"), items, { ic: false });
  })
  .catch(() => bande(document.getElementById("stripCandidats"), []));

document.querySelectorAll(".graphe").forEach(observer);

// ── 3. Compte à rebours ──────────────────────────────────────

const jours = Math.ceil((PREMIER_TOUR - new Date()) / 86400000);
const nJours = document.getElementById("jours");
if (jours > 0) {
  if (reduit || !io) nJours.textContent = jours;
  else {
    const car = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      car.disconnect();
      const debut = performance.now();
      const pas = (t) => {
        const x = Math.min(1, (t - debut) / 1200);
        nJours.textContent = Math.round(jours * (1 - Math.pow(1 - x, 3)));
        if (x < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }, { threshold: 0.5 });
    car.observe(nJours);
  }
} else {
  nJours.closest(".compte-a-rebours").hidden = true;
}

// ── Hémicycle : 577 sièges, qui s'allument rangée par rangée ──

(function hemicycle() {
  const zone = document.getElementById("hemicycle");
  if (!zone) return;
  const N = 577, RANGS = 12, W = 900, H = 470, cx = W / 2, cy = H - 20;
  const r0 = 215, r1 = 435;
  // Répartition des sièges proportionnelle à la longueur de chaque rangée
  const rayons = Array.from({ length: RANGS }, (_, i) => r0 + (i * (r1 - r0)) / (RANGS - 1));
  const total = rayons.reduce((a, b) => a + b, 0);
  const parRang = rayons.map((r) => Math.round((N * r) / total));
  parRang[RANGS - 1] += N - parRang.reduce((a, b) => a + b, 0);

  const sieges = [];
  rayons.forEach((r, i) => {
    const n = parRang[i];
    for (let k = 0; k < n; k++) {
      const a = Math.PI - (Math.PI * (k + 0.5)) / n;
      sieges.push({ x: cx + r * Math.cos(a), y: cy - r * Math.sin(a), a, rang: i });
    }
  });

  const svg = el("svg", { viewBox: `0 0 ${W} ${H}` });
  const nodes = sieges.map((s) => el("circle", { cx: s.x.toFixed(1), cy: s.y.toFixed(1), r: 7.6, class: "siege" }, svg));
  el("text", { x: cx, y: cy - 62, "text-anchor": "middle", class: "hemi-txt", "font-size": 104 }, svg).textContent = "577";
  const sous = el("text", { x: cx, y: cy - 30, "text-anchor": "middle", class: "hemi-sous" }, svg);
  sous.textContent = "sièges à l'Assemblée nationale";
  zone.appendChild(svg);

  // Balayage de gauche à droite, comme une lecture de l'hémicycle
  const ordre = sieges.map((s, i) => ({ i, a: s.a })).sort((p, q) => q.a - p.a);
  const allumer = () => {
    if (reduit) { nodes.forEach((n) => n.classList.add("allume")); return; }
    ordre.forEach(({ i }, rang) => setTimeout(() => nodes[i].classList.add("allume"), rang * 2.2));
  };
  if (!io) return allumer();
  const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { obs.disconnect(); allumer(); } }, { threshold: 0.35 });
  obs.observe(zone);
})();
