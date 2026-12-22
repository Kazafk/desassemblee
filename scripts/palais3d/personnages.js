// ============================================================
// Personnages sculptés du fronton. Chaque figure a un squelette
// (articulations en unités de hauteur, debout = 1), une anatomie en
// volumes simples, des drapés faits de plis séparés (le contour encré
// dessine alors chaque pli), une coiffure et des attributs.
// Les poses regardent vers +x (le centre) ; m = -1 les retourne.
// ============================================================

import { CapsuleGeometry, SphereGeometry, CylinderGeometry, BoxGeometry, TorusGeometry, ConeGeometry, Vector3, Quaternion } from "three";

const Y = new Vector3(0, 1, 0);
const V = (p) => new Vector3(...p);

function membre(a, b, r, aplat = 1) {
  const va = V(a), vb = V(b);
  const d = vb.clone().sub(va);
  const l = Math.max(d.length() - 2 * r, 0.001);
  const g = new CapsuleGeometry(r, l, 3, 8).scale(1, 1, aplat);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(Y, d.normalize()));
  return g.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2);
}
const boule = (p, r, sx = 1, sy = 1, sz = 1) => new SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(...p);
const mi = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);

// ── Poses ───────────────────────────────────────────────────
// tete, cou, bassin ; epaules [arrière, avant] ; bras [[coude, main] arrière, avant] ;
// jambes [[hanche, genou, cheville] arrière, avant]
const POSES = {
  france: {
    tete: [0, 0.925, 0.01], cou: [0, 0.85, 0], bassin: [0, 0.52, 0],
    epaules: [[-0.1, 0.8, 0], [0.1, 0.8, 0]],
    bras: [[[-0.15, 0.66, 0.1], [-0.07, 0.6, 0.16]], [[0.17, 0.93, 0.06], [0.2, 1.08, 0.06]]],
    jambes: [[[-0.05, 0.5, 0], [-0.06, 0.27, 0.02], [-0.07, 0.03, 0.04]], [[0.05, 0.5, 0], [0.09, 0.27, 0.06], [0.1, 0.03, 0.08]]],
    robe: "longue", manteau: true, coiffe: "tours",
  },
  trone: { // la France assise de face sur son trône, sceptre et tables de la loi
    tete: [0, 0.76, 0.02], cou: [0, 0.68, 0], bassin: [0, 0.35, -0.03],
    epaules: [[-0.1, 0.64, 0], [0.1, 0.64, 0]],
    bras: [[[-0.16, 0.48, 0.08], [-0.1, 0.42, 0.17]], [[0.17, 0.5, 0.08], [0.2, 0.6, 0.14]]],
    jambes: [[[-0.05, 0.35, 0], [-0.07, 0.36, 0.21], [-0.08, 0.03, 0.25]], [[0.05, 0.35, 0], [0.07, 0.36, 0.21], [0.08, 0.03, 0.25]]],
    robe: "assise", manteau: true, coiffe: "tours", siege: "trone",
  },
  liberte: { // torche levée vers le ciel, en marche
    tete: [0.04, 0.925, 0.02], cou: [0.03, 0.85, 0], bassin: [0, 0.52, 0],
    epaules: [[-0.08, 0.8, -0.02], [0.11, 0.81, 0.03]],
    bras: [[[-0.15, 0.64, 0.06], [-0.13, 0.49, 0.12]], [[0.2, 0.95, 0.08], [0.25, 1.1, 0.08]]],
    jambes: [[[-0.04, 0.5, 0], [-0.09, 0.27, -0.02], [-0.17, 0.04, -0.02]], [[0.04, 0.5, 0], [0.13, 0.29, 0.07], [0.15, 0.03, 0.09]]],
    robe: "longue", coiffe: "bonnet",
  },
  ordre: { // épée basse, bouclier dressé
    tete: [0.02, 0.925, 0.01], cou: [0.01, 0.85, 0], bassin: [0, 0.52, 0],
    epaules: [[-0.1, 0.8, 0], [0.1, 0.8, 0.02]],
    bras: [[[-0.17, 0.66, 0.1], [-0.15, 0.55, 0.18]], [[0.17, 0.65, 0.1], [0.2, 0.5, 0.14]]],
    jambes: [[[-0.05, 0.5, 0], [-0.07, 0.27, 0], [-0.08, 0.03, 0]], [[0.05, 0.5, 0], [0.1, 0.28, 0.05], [0.11, 0.03, 0.07]]],
    robe: "longue", manteau: true, coiffe: "casque",
  },
  justice: { // assise, balance levée
    tete: [0.02, 0.75, 0.02], cou: [0.01, 0.67, 0], bassin: [0, 0.34, -0.03],
    epaules: [[-0.1, 0.62, 0], [0.1, 0.63, 0.02]],
    bras: [[[-0.15, 0.47, 0.1], [-0.08, 0.4, 0.18]], [[0.2, 0.72, 0.1], [0.24, 0.86, 0.1]]],
    jambes: [[[-0.05, 0.34, 0], [-0.07, 0.35, 0.21], [-0.09, 0.03, 0.25]], [[0.05, 0.34, 0], [0.09, 0.36, 0.21], [0.12, 0.03, 0.26]]],
    robe: "assise", coiffe: "chignon", siege: true,
  },
  eloquence: { // assise, bras tendu vers le centre, rouleau en main
    tete: [0.05, 0.75, 0.02], cou: [0.03, 0.67, 0], bassin: [0, 0.34, -0.03],
    epaules: [[-0.08, 0.62, -0.02], [0.12, 0.64, 0.03]],
    bras: [[[-0.13, 0.47, 0.1], [-0.05, 0.41, 0.19]], [[0.25, 0.66, 0.1], [0.37, 0.72, 0.12]]],
    jambes: [[[-0.05, 0.34, 0], [-0.07, 0.35, 0.21], [-0.1, 0.03, 0.22]], [[0.05, 0.34, 0], [0.12, 0.37, 0.19], [0.17, 0.03, 0.24]]],
    robe: "assise", manteau: true, coiffe: "boucles", siege: true,
  },
  force: { // homme debout, massue sur l'épaule, pied sur un rocher
    tete: [0.03, 0.925, 0.01], cou: [0.02, 0.85, 0], bassin: [0, 0.52, 0],
    epaules: [[-0.12, 0.8, 0], [0.12, 0.81, 0.02]],
    bras: [[[-0.19, 0.64, 0.06], [-0.17, 0.5, 0.12]], [[0.2, 0.88, 0.1], [0.12, 0.95, 0.14]]],
    jambes: [[[-0.05, 0.5, 0], [-0.07, 0.27, 0], [-0.08, 0.03, 0]], [[0.06, 0.5, 0.02], [0.17, 0.4, 0.1], [0.18, 0.16, 0.1]]],
    robe: "pagne", coiffe: "boucles", rocher: true, homme: true,
  },
  commerce: { // assis sur un ballot, caducée
    tete: [0.03, 0.75, 0.02], cou: [0.02, 0.67, 0], bassin: [0, 0.34, -0.03],
    epaules: [[-0.11, 0.63, 0], [0.11, 0.63, 0.02]],
    bras: [[[-0.18, 0.47, 0.06], [-0.2, 0.36, 0.1]], [[0.18, 0.55, 0.12], [0.22, 0.66, 0.16]]],
    jambes: [[[-0.05, 0.34, 0], [-0.12, 0.36, 0.2], [-0.15, 0.03, 0.22]], [[0.05, 0.34, 0], [0.12, 0.33, 0.2], [0.2, 0.03, 0.2]]],
    robe: "pagne", coiffe: "petase", siege: "ballot", homme: true,
  },
  agriculture: { // agenouillée, gerbe et faucille
    tete: [0.08, 0.72, 0.02], cou: [0.06, 0.64, 0], bassin: [0, 0.31, 0],
    epaules: [[-0.04, 0.6, -0.02], [0.13, 0.61, 0.03]],
    bras: [[[0.04, 0.46, 0.12], [0.15, 0.48, 0.16]], [[0.25, 0.6, 0.1], [0.31, 0.72, 0.1]]],
    jambes: [[[-0.04, 0.31, 0], [-0.05, 0.05, 0.03], [-0.26, 0.04, 0.02]], [[0.04, 0.31, 0], [0.19, 0.31, 0.06], [0.2, 0.03, 0.07]]],
    robe: "courte", coiffe: "chignon",
  },
  industrie: { // agenouillé, marteau levé sur l'enclume
    tete: [0.09, 0.71, 0.02], cou: [0.07, 0.63, 0], bassin: [0, 0.31, 0],
    epaules: [[-0.05, 0.6, -0.02], [0.14, 0.61, 0.03]],
    bras: [[[0.02, 0.44, 0.12], [0.16, 0.38, 0.16]], [[0.22, 0.75, 0.1], [0.14, 0.86, 0.12]]],
    jambes: [[[-0.04, 0.31, 0], [-0.05, 0.05, 0.03], [-0.26, 0.04, 0.02]], [[0.04, 0.31, 0], [0.19, 0.31, 0.06], [0.2, 0.03, 0.07]]],
    robe: "pagne", coiffe: "boucles", homme: true, enclume: true,
  },
  guerre: { // guerrier accoudé sur son bouclier
    tete: [0.31, 0.38, 0.02], cou: [0.24, 0.32, 0], bassin: [0, 0.12, 0],
    epaules: [[0.19, 0.29, -0.07], [0.26, 0.31, 0.07]],
    bras: [[[0.17, 0.11, -0.04], [0.11, 0.06, 0.02]], [[0.36, 0.22, 0.12], [0.44, 0.3, 0.14]]],
    jambes: [[[-0.02, 0.12, -0.03], [-0.22, 0.12, -0.02], [-0.44, 0.05, 0]], [[0.0, 0.13, 0.05], [-0.14, 0.27, 0.08], [-0.3, 0.05, 0.1]]],
    robe: "pagne", coiffe: "casque", homme: true,
  },
  paix: { // allongée, rameau d'olivier et corne d'abondance
    tete: [0.31, 0.38, 0.02], cou: [0.24, 0.32, 0], bassin: [0, 0.12, 0],
    epaules: [[0.19, 0.29, -0.07], [0.26, 0.31, 0.07]],
    bras: [[[0.17, 0.11, -0.04], [0.11, 0.06, 0.02]], [[0.36, 0.22, 0.12], [0.44, 0.27, 0.14]]],
    jambes: [[[-0.02, 0.12, -0.03], [-0.22, 0.12, -0.02], [-0.44, 0.05, 0]], [[0.0, 0.13, 0.05], [-0.14, 0.27, 0.08], [-0.3, 0.05, 0.1]]],
    robe: "allongee", coiffe: "chignon",
  },
};

// ── Coiffures ──────────────────────────────────────────────
function coiffe(type, t) {
  const [x, y, z] = t;
  switch (type) {
    case "chignon": return [boule([x - 0.035, y + 0.02, z - 0.04], 0.04), boule([x, y + 0.03, z - 0.005], 0.064, 1, 0.75, 1)];
    case "boucles": return [-2, -1, 0, 1, 2].map((k) => boule([x + k * 0.025, y + 0.05 - Math.abs(k) * 0.012, z - 0.01 - Math.abs(k) * 0.01], 0.027));
    case "casque": return [new SphereGeometry(0.073, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, y + 0.005, z),
                           new BoxGeometry(0.015, 0.09, 0.15).translate(x, y + 0.1, z - 0.01),
                           boule([x, y + 0.15, z - 0.07], 0.03, 0.5, 1, 2)];
    case "bonnet": return [boule([x, y + 0.04, z - 0.01], 0.068, 1, 0.8, 1), membre([x, y + 0.08, z], [x + 0.05, y + 0.13, z + 0.02], 0.03)];
    case "tours": return [new CylinderGeometry(0.06, 0.06, 0.06, 10, 1, true).translate(x, y + 0.065, z),
                          ...[0, 1, 2, 3, 4].map((k) => new BoxGeometry(0.025, 0.03, 0.02).translate(x + Math.sin(k * 1.26) * 0.06, y + 0.105, z + Math.cos(k * 1.26) * 0.06)),
                          boule([x, y + 0.02, z - 0.01], 0.066, 1, 0.75, 1)];
    case "petase": return [boule([x, y + 0.03, z], 0.068, 1, 0.75, 1),
                           ...[-1, 1].map((k) => boule([x + k * 0.07, y + 0.07, z - 0.01], 0.03, 0.5, 1.4, 0.4).rotateZ(k * -0.5))];
    default: return [];
  }
}

// ── Drapés : plis séparés ─────────────────────────────────
function plisRobe(haut, bas, cx, cz, rH, rB, n = 9, arc = 1.15) {
  const g = [];
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2 * arc;
    const ond = 0.006 * Math.sin(i * 2.3);
    g.push(membre([cx + Math.sin(a) * rH, haut, cz + Math.cos(a) * rH * 0.8],
                  [cx + Math.sin(a) * rB + ond, bas + 0.02, cz + Math.cos(a) * rB * 0.9], 0.028, 0.6));
  }
  // ourlet arrière et ceinture
  g.push(new CylinderGeometry(rH * 0.95, rB * 0.95, haut - bas, 12).translate(cx, (haut + bas) / 2, cz - 0.02));
  g.push(new TorusGeometry(rH * 0.95, 0.012, 5, 14).rotateX(Math.PI / 2).translate(cx, haut, cz));
  return g;
}

function drapes(P) {
  const g = [];
  const [eA, eB] = P.epaules;
  const ventre = mi(P.bassin, mi(eA, eB), 0.35);
  switch (P.robe) {
    case "longue": {
      const pieds = mi(P.jambes[0][2], P.jambes[1][2]);
      g.push(...plisRobe(P.bassin[1] + 0.06, 0.02, pieds[0] * 0.7, mi(P.jambes[0][1], P.jambes[1][1])[2], 0.1, 0.17, 9));
      break;
    }
    case "courte":
      g.push(...plisRobe(P.bassin[1] + 0.04, P.bassin[1] - 0.17, P.bassin[0], P.bassin[2] + 0.02, 0.1, 0.15, 7));
      break;
    case "pagne":
      g.push(...plisRobe(P.bassin[1] + 0.03, P.bassin[1] - 0.1, P.bassin[0], P.bassin[2] + 0.02, 0.1, 0.13, 6, 1.3));
      break;
    case "assise": {
      // tissu tendu sur les genoux puis tombant jusqu'aux pieds
      const [gA, gB] = [P.jambes[0][1], P.jambes[1][1]];
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const k = mi(gA, gB, t), p = mi(P.jambes[0][2], P.jambes[1][2], t);
        g.push(membre([k[0], k[1] + 0.03, k[2] - 0.12], [k[0], k[1] + 0.02, k[2] + 0.04], 0.03, 0.7));
        g.push(membre([k[0], k[1], k[2] + 0.05], [p[0] + (t - 0.5) * 0.06, 0.03, p[2] + 0.02], 0.028, 0.6));
      }
      break;
    }
    case "allongee":
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        g.push(membre(mi(P.bassin, [0.02, 0.2, 0.06], t * 0.3), mi(P.jambes[0][2], P.jambes[1][2], t), 0.035, 0.7));
      }
      break;
  }
  if (P.manteau) {
    // manteau en travers du buste, retombant sur le flanc arrière
    g.push(membre([eB[0] - 0.01, eB[1] + 0.01, eB[2] + 0.06], [P.bassin[0] - 0.07, P.bassin[1], P.bassin[2] + 0.09], 0.038, 0.6),
           membre([eB[0] - 0.03, eB[1] - 0.03, eB[2] + 0.07], [P.bassin[0] - 0.02, P.bassin[1] - 0.04, P.bassin[2] + 0.1], 0.03, 0.6),
           membre([eA[0] - 0.02, eA[1], eA[2] - 0.02], [eA[0] - 0.05, P.bassin[1] - 0.22, eA[2] + 0.02], 0.04, 0.6));
  } else if (!P.homme && P.robe !== "allongee") {
    g.push(membre([eA[0] + 0.02, eA[1] - 0.01, eA[2] + 0.07], [ventre[0] + 0.06, ventre[1] - 0.06, ventre[2] + 0.08], 0.024, 0.6));
  }
  return g;
}

// ── Attributs ──────────────────────────────────────────────
function attribut(nom, P) {
  const hA = P.bras[1][1], hB = P.bras[0][1];
  const [ax, ay, az] = hA, [bx, by, bz] = hB;
  switch (nom) {
    case "couronne": return [new TorusGeometry(0.065, 0.016, 6, 16).translate(ax, ay + 0.07, az),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => boule([ax + Math.cos(k * 0.785) * 0.065, ay + 0.07 + Math.sin(k * 0.785) * 0.065, az + 0.01], 0.016, 1.6, 0.8, 0.6))];
    case "tables": return [new BoxGeometry(0.15, 0.2, 0.03).translate(bx + 0.02, by + 0.06, bz + 0.03), new CylinderGeometry(0.075, 0.075, 0.03, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).rotateZ(-Math.PI / 2).translate(bx + 0.02, by + 0.16, bz + 0.03)];
    case "torche": return [membre([ax, ay - 0.08, az], [ax + 0.01, ay + 0.1, az], 0.016), new ConeGeometry(0.035, 0.03, 8).rotateX(Math.PI).translate(ax + 0.01, ay + 0.11, az),
                           boule([ax + 0.01, ay + 0.15, az], 0.035, 0.8, 1.5, 0.8), boule([ax + 0.03, ay + 0.19, az], 0.018, 0.8, 1.4, 0.8)];
    case "epee": return [membre([ax, ay + 0.02, az], [ax + 0.04, ay - 0.42, az + 0.02], 0.012, 0.4), new BoxGeometry(0.11, 0.018, 0.025).translate(ax, ay - 0.02, az), boule([ax - 0.005, ay + 0.04, az], 0.017)];
    case "bouclier": return [new CylinderGeometry(0.15, 0.15, 0.028, 20).rotateX(Math.PI / 2).translate(bx - 0.04, by - 0.06, bz + 0.05),
                             new TorusGeometry(0.15, 0.014, 5, 20).translate(bx - 0.04, by - 0.06, bz + 0.065),
                             boule([bx - 0.04, by - 0.06, bz + 0.07], 0.035, 1, 1, 0.6)];
    case "balance": {
      const s = [ax, ay + 0.03, az];
      const g = [membre(s, [ax, ay + 0.1, az], 0.008), membre([ax - 0.12, ay + 0.1, az], [ax + 0.12, ay + 0.1, az], 0.008)];
      for (const d of [-1, 1]) g.push(membre([ax + d * 0.12, ay + 0.1, az], [ax + d * 0.12, ay - 0.02, az], 0.004),
        new SphereGeometry(0.045, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(ax + d * 0.12, ay - 0.0, az));
      return g;
    }
    case "glaive_bas": return [membre([bx, by + 0.03, bz], [bx + 0.03, 0.04, bz + 0.03], 0.011, 0.4), new BoxGeometry(0.1, 0.016, 0.025).translate(bx, by, bz)];
    case "sceptre": return [membre([ax, ay - 0.25, az], [ax + 0.01, ay + 0.3, az], 0.01), boule([ax + 0.01, ay + 0.32, az], 0.028), new ConeGeometry(0.02, 0.05, 6).translate(ax + 0.01, ay + 0.37, az)];
    case "rouleau": return [new CylinderGeometry(0.022, 0.022, 0.16, 8).rotateZ(1.2).translate(ax + 0.03, ay, az)];
    case "massue": return [membre([ax - 0.02, ay - 0.05, az], [ax - 0.2, ay + 0.2, az - 0.06], 0.02), boule([ax - 0.22, ay + 0.23, az - 0.07], 0.045, 1, 1.3, 1)];
    case "rocher": return [boule([0.18, 0.07, 0.1], 0.12, 1.2, 0.7, 1), boule([0.08, 0.05, 0.12], 0.08, 1.2, 0.7, 1)];
    case "caducee": return [membre([ax, ay - 0.1, az], [ax + 0.02, ay + 0.28, az], 0.009), boule([ax + 0.02, ay + 0.3, az], 0.02),
      ...[-1, 1].map((k) => boule([ax + 0.02 + k * 0.035, ay + 0.28, az], 0.02, 1.6, 0.6, 0.4)),
      ...[0, 1, 2, 3].map((k) => new TorusGeometry(0.025, 0.006, 4, 10).translate(ax + 0.01, ay + 0.02 + k * 0.06, az))];
    case "ballot": return [new BoxGeometry(0.34, 0.3, 0.26).translate(0, 0.15, -0.05), new BoxGeometry(0.36, 0.02, 0.28).translate(0, 0.2, -0.05), new BoxGeometry(0.02, 0.32, 0.28).translate(0.06, 0.15, -0.05)];
    case "gerbe": return [...[-2, -1, 0, 1, 2].map((k) => membre([ax, ay - 0.02, az], [ax + 0.03 + k * 0.03, ay + 0.24, az + k * 0.01], 0.008)),
                          ...[-2, -1, 0, 1, 2].map((k) => boule([ax + 0.03 + k * 0.032, ay + 0.26, az + k * 0.01], 0.016, 0.7, 1.8, 0.7)),
                          new TorusGeometry(0.02, 0.008, 4, 8).rotateX(Math.PI / 2).translate(ax + 0.01, ay + 0.06, az)];
    case "faucille": return [membre([bx, by, bz], [bx + 0.02, by - 0.07, bz], 0.01), new TorusGeometry(0.05, 0.008, 4, 10, Math.PI * 1.2).translate(bx + 0.05, by - 0.1, bz)];
    case "marteau": return [membre([ax, ay - 0.02, az], [ax - 0.02, ay + 0.17, az], 0.01), new BoxGeometry(0.1, 0.045, 0.045).translate(ax - 0.02, ay + 0.18, az)];
    case "enclume": return [new BoxGeometry(0.16, 0.06, 0.08).translate(0.26, 0.2, 0.12), new BoxGeometry(0.07, 0.14, 0.06).translate(0.26, 0.1, 0.12), new ConeGeometry(0.03, 0.07, 6).rotateZ(-Math.PI / 2).translate(0.37, 0.2, 0.12), new BoxGeometry(0.14, 0.04, 0.1).translate(0.26, 0.02, 0.12)];
    case "bouclier_sol": return [new CylinderGeometry(0.15, 0.15, 0.03, 20).rotateX(Math.PI / 2 - 0.3).translate(0.12, 0.13, 0.12), new TorusGeometry(0.15, 0.014, 5, 20).rotateX(-0.3).translate(0.12, 0.13, 0.14), boule([0.12, 0.13, 0.16], 0.035, 1, 1, 0.6)];
    case "lance_sol": return [membre([-0.2, 0.03, -0.06], [0.5, 0.18, -0.06], 0.01), new ConeGeometry(0.02, 0.08, 6).rotateZ(-Math.PI / 2 + 0.2).translate(0.53, 0.19, -0.06)];
    case "rameau": return [membre(hA, [ax + 0.12, ay + 0.17, az], 0.008),
                           ...[0.25, 0.45, 0.65, 0.85, 1].map((t, k) => boule([ax + 0.12 * t + (k % 2 ? 0.02 : -0.015), ay + 0.17 * t, az], 0.022, 1.7, 0.6, 0.6).rotateZ(0))];
    case "corne": { // corne d'abondance, fruits débordants
      const g = [];
      for (let i = 0; i < 6; i++) {
        const t = i / 5, a = t * 1.8;
        g.push(boule([bx - 0.05 - Math.sin(a) * 0.1, by + 0.02 + (1 - Math.cos(a)) * 0.06 + t * 0.05, bz + 0.05], 0.015 + t * 0.035, 1, 1, 0.8));
      }
      g.push(boule([bx - 0.17, by + 0.2, bz + 0.06], 0.03), boule([bx - 0.12, by + 0.22, bz + 0.06], 0.025), boule([bx - 0.2, by + 0.17, bz + 0.08], 0.022));
      return g;
    }
    default: return [];
  }
}

// ── Assemblage ─────────────────────────────────────────────
export function personnage(pose, H, m = 1, attributs = []) {
  const P = POSES[pose];
  const g = [];
  const [eA, eB] = P.epaules;
  const larg = P.homme ? 1.12 : 1;
  // tête, visage (nez, menton), cou
  const [tx, ty, tz] = P.tete;
  g.push(boule(P.tete, 0.066, 0.92, 1.05, 0.95),
         new ConeGeometry(0.012, 0.03, 5).rotateX(Math.PI / 2).translate(tx + 0.012, ty - 0.005, tz + 0.065),
         boule([tx + 0.006, ty - 0.05, tz + 0.03], 0.03),
         membre(P.cou, [tx, ty - 0.04, tz], 0.03));
  g.push(...coiffe(P.coiffe, P.tete));
  // buste : poitrine, ventre, bassin, épaules
  const torse = mi(mi(eA, eB), P.bassin, 0.22);
  const ventre = mi(torse, P.bassin, 0.55);
  g.push(boule(torse, 0.1 * larg, 1.05, 0.95, 0.62), boule(ventre, 0.08 * larg, 1, 1.1, 0.6), boule(P.bassin, 0.092 * larg, 1.1, 0.8, 0.75));
  for (const e of [eA, eB]) g.push(boule(e, 0.043 * larg));
  if (!P.homme) for (const d of [-1, 1]) g.push(boule([torse[0] + d * 0.045, torse[1] - 0.015, torse[2] + 0.05], 0.035)); // drapé du corsage
  // bras : épaule → coude → poignet, main et pouce
  [eA, eB].forEach((e, i) => {
    const [c, main] = P.bras[i];
    g.push(membre(e, c, 0.032 * larg), membre(c, main, 0.026 * larg), boule(mi(e, c, 0.4), 0.036 * larg),
           boule(main, 0.03, 1, 1.2, 0.7), membre(main, [main[0] + 0.025, main[1] + 0.02, main[2] + 0.015], 0.01));
  });
  // jambes : cuisse, mollet, pied
  for (const [hanche, genou, pied] of P.jambes) {
    g.push(membre(hanche, genou, 0.05 * larg), boule(mi(hanche, genou, 0.35), 0.056 * larg, 1, 1.2, 1),
           membre(genou, pied, 0.036), boule(mi(genou, pied, 0.3), 0.042, 1, 1.3, 1),
           membre(pied, [pied[0] + 0.075, pied[1] - 0.008, pied[2] + 0.035], 0.022));
  }
  g.push(...drapes(P));
  if (P.siege === true) g.push(new BoxGeometry(0.36, 0.3, 0.28).translate(-0.02, 0.15, -0.06), new BoxGeometry(0.4, 0.04, 0.32).translate(-0.02, 0.31, -0.06));
  if (P.siege === "trone") g.push(new BoxGeometry(0.4, 0.32, 0.3).translate(0, 0.16, -0.06), new BoxGeometry(0.44, 0.6, 0.06).translate(0, 0.62, -0.2),
    ...[-1, 1].flatMap((d) => [new BoxGeometry(0.05, 0.16, 0.26).translate(d * 0.21, 0.4, -0.05), boule([d * 0.21, 0.5, 0.08], 0.03)]),
    boule([0, 0.95, -0.2], 0.04));
  if (P.siege === "ballot") g.push(...attribut("ballot", P));
  if (P.rocher) g.push(...attribut("rocher", P));
  if (P.enclume) g.push(...attribut("enclume", P));
  for (const a of attributs) g.push(...attribut(a, P));
  return g.map((x) => { x.scale(m * H, H, H); if (m < 0 && x.index) x.setIndex(Array.from(x.index.array).reverse()); return x; });
}

// Lion couché, tête dressée, tourné vers +x
export function lion(H, m = 1) {
  const g = [
    membre([-0.5, 0.24, 0], [0.22, 0.3, 0], 0.16),
    boule([0.05, 0.3, 0], 0.19, 1, 0.95, 0.9),                     // poitrail
    boule([-0.4, 0.26, 0], 0.17, 1, 0.9, 0.95),                    // croupe
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => boule([0.33 + Math.cos(k * 0.9) * 0.12, 0.52 + Math.sin(k * 0.9) * 0.13, 0.02 - Math.abs(Math.cos(k * 0.9)) * 0.04], 0.09)), // crinière
    boule([0.45, 0.5, 0.06], 0.11),
    boule([0.56, 0.46, 0.07], 0.06, 1, 0.8, 0.9),
    ...[-1, 1].map((k) => boule([0.43, 0.6, 0.06 + k * 0.05], 0.025)), // oreilles
    membre([0.22, 0.16, 0.1], [0.6, 0.05, 0.12], 0.055), boule([0.63, 0.04, 0.12], 0.05, 1.2, 0.6, 1),
    membre([0.2, 0.16, -0.1], [0.56, 0.05, -0.08], 0.055), boule([0.59, 0.04, -0.08], 0.05, 1.2, 0.6, 1),
    membre([-0.45, 0.15, 0.13], [-0.12, 0.05, 0.16], 0.075), boule([-0.08, 0.04, 0.16], 0.05, 1.2, 0.6, 1),
    membre([-0.62, 0.25, 0], [-0.88, 0.07, 0.12], 0.022), boule([-0.9, 0.07, 0.12], 0.045),
  ];
  return g.map((x) => { x.scale(m * H, H, H); if (m < 0 && x.index) x.setIndex(Array.from(x.index.array).reverse()); return x; });
}
