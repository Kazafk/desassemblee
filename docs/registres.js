// Rubrique « Ce qu'ils traînent » : une ligne par nature d'entrée, tirée des données publiées
(() => {
  const fr = (n) => n.toLocaleString("fr-FR");

  // groupes : [{ titre?, eng?, lignes: [{ n, c, label, un?, masquerVide?, contestes? }] }]
  function remplir(id, total, legende, groupes) {
    const art = document.getElementById(id);
    if (!art) return;
    art.querySelector('[data-n="total"]').textContent = fr(total);
    art.querySelector('[data-n="legende"]').textContent = legende;
    const hote = art.querySelector("[data-lignes]");
    for (const g of groupes) {
      const lignes = g.lignes.filter((l) => l.n || !l.masquerVide);
      if (!lignes.length) continue;
      const t = document.createElement("p");
      t.className = "rg-titre" + (g.eng ? " rg-eng" : "");
      t.textContent = g.titre;
      hote.append(t);
      for (const l of lignes) {
        const row = document.createElement("div");
        row.className = "rg-ligne" + (g.eng ? " rg-eng" : "");
        const lab = document.createElement("span");
        lab.className = "rg-lab";
        lab.textContent = l.n === 1 && l.un ? l.un : l.label;
        if (l.contestes) {
          const k = document.createElement("span");
          k.className = "rg-k";
          k.textContent = ` · ${l.contestes} contesté${l.contestes > 1 ? "s" : ""}`;
          lab.append(k);
        }
        const b = document.createElement("b");
        b.textContent = fr(l.n);
        const cases = document.createElement("span");
        cases.className = "rg-cases";
        cases.setAttribute("aria-hidden", "true");
        if (!l.n) {
          const em = document.createElement("em");
          em.textContent = "aucune";
          cases.append(em);
        }
        for (let i = 0; i < l.n; i++) {
          const c = document.createElement("i");
          c.className = l.c + (i < (l.contestes || 0) ? " conteste" : "");
          cases.append(c);
        }
        row.append(lab, b, cases);
        hote.append(row);
      }
    }
  }

  fetch("justice/data/registre.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const n = { definitive: 0, non_definitive: 0, en_cours: 0, favorable: 0 };
    const partis = new Set();
    D.entrees.forEach((e) => { const g = D.etats[e.etat]; if (g in n) n[g]++; partis.add(e.rattachement.parti); });
    remplir("regJustice", D.entrees.length, `entrées publiées, ${partis.size} partis`, [
      { titre: "Décisions et procédures", lignes: [
        { n: n.definitive, c: "c-noir", label: "condamnations définitives", un: "condamnation définitive" },
        { n: n.non_definitive, c: "c-rouge", label: "condamnations frappées d'appel ou de pourvoi", un: "condamnation frappée d'appel ou de pourvoi" },
        { n: n.en_cours, c: "c-ocre", label: "affaires en cours", un: "affaire en cours" },
        { n: n.favorable, c: "c-vide", label: "relaxes, non-lieux, prescriptions" },
      ] },
    ]);
  }).catch(() => {});

  fetch("presidentielle/data/candidats.json", { cache: "no-cache" }).then((r) => r.json()).then((D) => {
    const suivis = D.candidats.length;
    for (const [reg, id] of [["antisemitisme", "regAntisemitisme"], ["racisme", "regRacisme"]]) {
      const n = {}, eng = { acte: 0, promesse: 0, presence: 0 }, contestes = { acte: 0, promesse: 0, presence: 0 };
      let avec = 0, total = 0;
      D.candidats.forEach((c) => {
        const es = (c[reg] && c[reg].entrees) || [];
        if (es.length) avec++;
        es.forEach((e) => {
          n[e.nature] = (n[e.nature] || 0) + 1; total++;
          if (e.nature === "engagement" && e.type_engagement in eng) {
            eng[e.type_engagement]++;
            if (e.contestation) contestes[e.type_engagement]++;
          }
        });
      });
      const g = (k) => n[k] || 0;
      remplir(id, total, `entrées, ${avec} des ${suivis} candidats suivis`, [
        { titre: "Devant la justice", lignes: [
          { n: g("condamnation"), c: "c-noir", label: "condamnations", un: "condamnation" },
          { n: g("decision_favorable"), c: "c-vide", label: "décisions favorables", un: "décision favorable" },
          { n: g("procedure") + g("sanction"), c: "c-rouge", label: "procédures, sanctions", un: "procédure ou sanction", masquerVide: true },
        ] },
        { titre: "Mis en cause publiquement", lignes: [
          { n: g("propos_mis_en_cause"), c: "c-rouge", label: "propos ou actes du candidat", un: "propos ou acte du candidat" },
          { n: g("entourage"), c: "c-ocre", label: "son entourage choisi" },
        ] },
        { titre: "Engagements revendiqués : ni à charge ni à décharge", eng: true, lignes: [
          { n: eng.acte, c: "c-eng", label: "actes accomplis", un: "acte accompli", contestes: contestes.acte },
          { n: eng.promesse, c: "c-eng", label: "promesses", un: "promesse", contestes: contestes.promesse },
          { n: eng.presence, c: "c-eng", label: "présences ou discours", un: "présence ou discours", contestes: contestes.presence },
        ] },
      ]);
    }
  }).catch(() => {});
})();
