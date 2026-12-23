/* ============================================================
   DÉSASSEMBLÉE — Justice : condamnations et affaires par parti
   SVG natif, sans dépendance. Données : data/registre.json,
   produit par scripts/build_condamnations.py.
   ============================================================ */
{
const DATA_URL = "data/registre.json";

const GROUPES = [
  { k: "definitive",     label: "Condamnation définitive",        fill: "#1A1A1A" },
  { k: "non_definitive", label: "Condamnation non définitive",    fill: "#8B0B00" },
  { k: "en_cours",       label: "Affaire en cours",               fill: "#C98A2B" },
  { k: "favorable",      label: "Relaxe, non-lieu, prescription", fill: "#FAFAF7" },
];
const CATS = {
  probite: "Probité", financement_politique: "Financement politique", fraude_fiscale: "Fraude fiscale",
  violences: "Violences", violences_sexuelles: "Violences sexuelles", haine_discrimination: "Haine, discrimination",
  atteinte_autorite: "Atteinte à l’autorité", diffamation_injure: "Diffamation, injure", routiere: "Routière", autre: "Autre",
};

const el = (t, a = {}, txt) => { const n = document.createElement(t); for (const k in a) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
const S = (t, a = {}, txt) => { const n = document.createElementNS("http://www.w3.org/2000/svg", t); for (const k in a) if (a[k] != null) n.setAttribute(k, a[k]); if (txt != null) n.textContent = txt; return n; };
const groupe = k => GROUPES.find(g => g.k === k) || GROUPES[1];

let D, state;

function chips() {
  const fe = document.getElementById("fEtat"), fc = document.getElementById("fCat");
  fe.replaceChildren(); fc.replaceChildren();
  GROUPES.forEach(g => {
    const n = D.entrees.filter(e => e.groupe === g.k && state.cat.has(e.categorie)).length;
    const b = el("button", { type: "button", class: "ju-chip", "aria-pressed": state.etat.has(g.k) });
    const sw = el("span", { class: "ju-sw" }); sw.style.background = g.fill;
    b.append(sw, g.label + " ", el("span", { class: "n" }, "(" + n + ")"));
    b.addEventListener("click", () => { state.etat.has(g.k) ? state.etat.delete(g.k) : state.etat.add(g.k); render(); });
    fe.append(b);
  });
  Object.entries(CATS).forEach(([k, l]) => {
    if (!D.entrees.some(e => e.categorie === k)) return;
    const n = D.entrees.filter(e => e.categorie === k && state.etat.has(e.groupe)).length;
    const b = el("button", { type: "button", class: "ju-chip", "aria-pressed": state.cat.has(k) });
    b.append(l + " ", el("span", { class: "n" }, "(" + n + ")"));
    b.addEventListener("click", () => { state.cat.has(k) ? state.cat.delete(k) : state.cat.add(k); render(); });
    fc.append(b);
  });
}

function render() {
  chips();
  const vis = D.entrees.filter(e => state.etat.has(e.groupe) && state.cat.has(e.categorie));
  const box = document.getElementById("chart"); box.replaceChildren();
  const W = Math.max(760, box.clientWidth || 1000), cell = 15, gap = 3, cols = 2, colW = cols * (cell + gap) - gap;
  const partis = Object.entries(D.partis).map(([slug, p]) => ({ slug, ...p, items: vis.filter(e => e.rattachement.parti === slug) }));
  const maxRows = Math.max(4, ...partis.map(p => Math.ceil(p.items.length / cols)));
  const axisY = 60 + maxRows * (cell + gap) + 40, H = axisY + 70, ml = 50, mr = 50;
  const x = v => ml + (v + 10) / 20 * (W - ml - mr);
  const order = [...partis].sort((a, b) => a.x - b.x), minGap = Math.max(colW + 34, 84);
  order.forEach(p => { p.cx = x(p.x); });
  for (let it = 0; it < 60; it++) {
    let moved = false;
    for (let i = 1; i < order.length; i++) {
      const d = order[i].cx - order[i - 1].cx;
      if (d < minGap) { const s = (minGap - d) / 2; order[i].cx += s; order[i - 1].cx -= s; moved = true; }
    }
    if (!moved) break;
  }
  const svg = S("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
  svg.append(S("line", { x1: ml, x2: W - mr, y1: axisY, y2: axisY, stroke: "#CCBBA0", "stroke-width": 1.5 }));
  for (let v = -10; v <= 10; v += 5) {
    svg.append(S("line", { x1: x(v), x2: x(v), y1: axisY, y2: axisY + 5, stroke: "#CCBBA0" }));
    svg.append(S("text", { x: x(v), y: axisY + 18, "text-anchor": "middle", class: "ju-tick" }, v > 0 ? "+" + v : String(v)));
  }
  svg.append(S("text", { x: ml, y: axisY + 44, class: "ju-pole" }, "← Gauche"));
  svg.append(S("text", { x: W - mr, y: axisY + 44, "text-anchor": "end", class: "ju-pole" }, "Droite →"));

  order.forEach(p => {
    const g = S("g"), tx = x(p.x), left = p.cx - colW / 2, collecte = p.collecte !== "a_faire";
    g.append(S("path", { d: `M${tx},${axisY} L${tx},${axisY - 8} L${p.cx},${axisY - 22}`, fill: "none", stroke: "#CCBBA0" }));
    const pt = S("circle", { cx: tx, cy: axisY, r: 4.5, fill: p.mesure ? p.couleur : "#FAFAF7", stroke: p.couleur, "stroke-width": 2 });
    pt.append(S("title", {}, p.mesure ? `${p.nom} : ${p.x > 0 ? "+" : ""}${p.x} (votes ${p.annee})` : `${p.nom} : ${p.motif_position || "position non mesurée"}`));
    g.append(pt);
    const items = [...p.items].sort((a, b) => GROUPES.findIndex(s => s.k === a.groupe) - GROUPES.findIndex(s => s.k === b.groupe));
    items.forEach((e, i) => {
      const r = Math.floor(i / cols), c = i % cols, cx = left + c * (cell + gap), cy = axisY - 30 - (r + 1) * (cell + gap);
      const st = groupe(e.groupe);
      const a = S("g", { class: "ju-cell", tabindex: 0, role: "button", "aria-label": `${e.personne}, ${e.affaire}, ${st.label}` });
      a.append(S("rect", { x: cx, y: cy, width: cell, height: cell, fill: st.fill, stroke: "#1A1A1A", "stroke-width": 1.3 }));
      if (e.anterieur_au_parti) a.append(S("path", { d: `M${cx + cell / 2 - 3.5},${cy + cell - 3.5} L${cx + cell / 2},${cy + 3.5} L${cx + cell / 2 + 3.5},${cy + cell - 3.5}Z`, fill: e.groupe === "favorable" ? "#1A1A1A" : "#FAFAF7" }));
      a.append(S("title", {}, `${e.personne} — ${e.affaire}`));
      const pick = () => { document.querySelectorAll(".ju-cell.sel").forEach(n => n.classList.remove("sel")); a.classList.add("sel"); detail(e, p); };
      a.addEventListener("click", pick);
      a.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(); } });
      g.append(a);
    });
    const ty = axisY - 30 - Math.ceil(items.length / cols) * (cell + gap) - 10;
    g.append(S("text", { x: p.cx, y: ty, "text-anchor": "middle", class: "ju-total", fill: collecte ? "#1A1A1A" : "#9A9A9A" }, collecte ? String(items.length) : "—"));
    if (!collecte) g.append(S("text", { x: p.cx, y: axisY - 34, "text-anchor": "middle", class: "ju-tick" }, "à collecter"));
    const attente = (D.en_verification || {})[p.slug];
    if (attente) g.append(S("text", { x: p.cx, y: axisY - 12, "text-anchor": "middle", class: "ju-tick" }, `+${attente} en vérif.`));
    g.append(S("text", { x: p.cx, y: ty - 22, "text-anchor": "middle", class: "ju-plabel", fill: p.couleur }, p.court));
    svg.append(g);
  });
  box.append(svg);
}

function detail(e, p) {
  const d = document.getElementById("detail"); d.replaceChildren();
  const st = groupe(e.groupe), r = e.rattachement;
  d.append(el("h3", {}, e.personne));
  const ancien = p.anciens_noms && p.anciens_noms.length ? ` (${p.anciens_noms.join(", ")})` : "";
  d.append(el("p", { class: "ju-meta" }, `${p.nom}${ancien} · ${r.role_au_moment_des_faits} · faits : ${r.periode_des_faits || "date à préciser"}`));
  const pb = el("p");
  pb.append(el("span", { class: "ju-badge" }, st.label), el("span", { class: "ju-badge" }, CATS[e.categorie] || e.categorie),
            document.createTextNode(`${e.affaire} — ${e.infractions.join(", ")}`));
  d.append(pb, el("p", {}, e.resume));
  if (e.parcours && e.parcours.length) {
    const ol = el("ol");
    e.parcours.forEach(s => ol.append(el("li", {}, [s.date || "date à venir", s.juridiction, s.issue, s.peine].filter(Boolean).join(" · "))));
    d.append(ol);
  }
  if (e.prochaine_echeance) d.append(el("p", { class: "ju-meta" }, `Prochaine échéance : ${e.prochaine_echeance.date || "date non connue"} — ${e.prochaine_echeance.objet}`));
  if (e.reponse) d.append(el("p", {}, "Réponse : " + e.reponse));
  e.citations.forEach(c => {
    d.append(el("blockquote", {}, "« " + c.texte + " »"));
    const s = el("p", { class: "ju-meta" });
    if (/^https:\/\//.test(c.source.url)) s.append(el("a", { href: c.source.url, rel: "noopener", target: "_blank" }, c.source.titre));
    s.append(document.createTextNode(` — ${c.source.editeur}, ${c.source.date || ""}`));
    d.append(s);
  });
  if (e.groupe === "non_definitive" || e.groupe === "en_cours") d.append(el("p", { class: "ju-meta" }, "Présomption d’innocence : aucune décision définitive de culpabilité à ce jour."));
  d.append(el("p", { class: "ju-meta" }, "Vérifié le " + e.verifie_le));
}

function reset() {
  state = { etat: new Set(GROUPES.map(g => g.k)), cat: new Set(Object.keys(CATS)) };
  render();
}

fetch(DATA_URL).then(r => r.json()).then(data => {
  D = data;
  const n = Object.values(D.en_verification || {}).reduce((a, b) => a + b, 0);
  if (n) document.getElementById("enVerif").textContent = `${n} entrée${n > 1 ? "s" : ""} en cours de vérification (rôle au moment des faits à sourcer) ne ${n > 1 ? "sont" : "est"} pas encore affichée${n > 1 ? "s" : ""}.`;
  document.getElementById("updateDate").textContent = "Registre vérifié le " + new Date(D.verifie_le + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  document.getElementById("reset").addEventListener("click", reset);
  let t; window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(render, 150); });
  reset();
}).catch(() => {
  document.getElementById("chart").textContent = "Les données n'ont pas pu être chargées.";
});
}
