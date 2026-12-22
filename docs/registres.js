// Rubrique « Ce qu'ils traînent » : comptes et cases tirés des données publiées
(() => {
  const fr = n => n.toLocaleString("fr-FR");
  function remplir(id, total, legende, groupes) {
    const art = document.getElementById(id);
    if (!art) return;
    art.querySelector('[data-n="total"]').textContent = fr(total);
    art.querySelector('[data-n="legende"]').textContent = legende;
    const cases = art.querySelector("[data-cases]"), leg = art.querySelector("[data-legende]");
    groupes.forEach((g, i) => {
      for (let k = 0; k < g.n; k++) { const c = document.createElement("i"); c.className = g.c; cases.append(c); }
      const li = document.createElement("li");
      if (g.sep) li.className = "sep";
      const sw = document.createElement("i"); sw.className = g.c;
      const b = document.createElement("b"); b.textContent = fr(g.n);
      if (g.n === 1 && g.un) g.label = g.un;
      const t = document.createElement("span"); t.textContent = g.label;
      li.append(sw, b, t); leg.append(li);
    });
  }

  fetch("justice/data/registre.json", { cache: "no-cache" }).then(r => r.json()).then(D => {
    const n = { definitive: 0, non_definitive: 0, en_cours: 0, favorable: 0 };
    const partis = new Set();
    D.entrees.forEach(e => { const g = D.etats[e.etat]; if (g in n) n[g]++; partis.add(e.rattachement.parti); });
    remplir("regJustice", D.entrees.length, `entrées publiées, ${partis.size} partis`, [
      { n: n.definitive, c: "c-noir", label: "condamnations définitives" },
      { n: n.non_definitive, c: "c-rouge", label: "condamnations frappées d'appel ou de pourvoi" },
      { n: n.en_cours, c: "c-ocre", label: "affaires en cours", un: "affaire en cours" },
      { n: n.favorable, c: "c-vide", label: "relaxes, non-lieux, prescriptions", sep: true },
    ]);
  }).catch(() => {});

  fetch("presidentielle/data/candidats.json", { cache: "no-cache" }).then(r => r.json()).then(D => {
    const suivis = D.candidats.length;
    for (const [reg, id] of [["antisemitisme", "regAntisemitisme"], ["racisme", "regRacisme"]]) {
      const n = {}; let avec = 0, total = 0;
      D.candidats.forEach(c => {
        const es = (c[reg] && c[reg].entrees) || [];
        if (es.length) avec++;
        es.forEach(e => { n[e.nature] = (n[e.nature] || 0) + 1; total++; });
      });
      const g = k => n[k] || 0;
      remplir(id, total, `entrées, ${avec} des ${suivis} candidats suivis`, [
        { n: g("condamnation"), c: "c-noir", label: "condamnations", un: "condamnation" },
        { n: g("propos_mis_en_cause") + g("sanction") + g("procedure"), c: "c-rouge", label: "propos ou actes mis en cause, procédures" },
        { n: g("entourage"), c: "c-ocre", label: "entourage choisi par le candidat, mis en cause" },
        { n: g("engagement") + g("decision_favorable"), c: "c-vide", label: "engagements contre, décisions favorables", sep: true },
      ]);
    }
  }).catch(() => {});
})();
