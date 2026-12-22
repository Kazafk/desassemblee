// ============================================================
// DÉSASSEMBLÉE — Le Palais Bourbon en 3D, style bande dessinée
// Cel shading à trois aplats, hachures dans les ombres, contours encrés.
// Le bâtiment est fait de pièces : il se monte au chargement et se
// désassemble au défilement (ouverture), puis sert de gros plan au
// chapitre I. Source de docs/palais3d.js (voir build.sh).
// ============================================================

import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LineSegments,
  BoxGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, PlaneGeometry, TorusGeometry,
  ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, EdgesGeometry,
  MeshToonMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, ShaderMaterial, LineBasicMaterial, DataTexture, RedFormat,
  NearestFilter, DirectionalLight, AmbientLight, Color, BackSide, DoubleSide,
  Vector3, Euler, Quaternion, MathUtils, PCFShadowMap,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { personnage, lion } from "./personnages.js";

const ENCRE = new Color("#1B1712");
const PIERRE = "#EFE2C4";
const PIERRE_CLAIRE = "#F6EDD8";
const PIERRE_SOMBRE = "#D8C59D";
const BAIE = "#2E3442";
const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DPR = Math.min(window.devicePixelRatio || 1, 2);

// ── Matériaux ───────────────────────────────────────────────

// Trois aplats : ombre propre, demi-teinte, lumière
const degrade = new DataTexture(new Uint8Array([95, 185, 255]), 3, 1, RedFormat);
degrade.minFilter = degrade.magFilter = NearestFilter;
degrade.generateMipmaps = false;
degrade.needsUpdate = true;

const cacheToon = new Map();
function toon(couleur) {
  if (cacheToon.has(couleur)) return cacheToon.get(couleur);
  const m = new MeshToonMaterial({
    color: couleur,
    gradientMap: degrade,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  // Hachures diagonales à l'encre dans les zones sombres (ombre propre et portée)
  m.onBeforeCompile = (s) => {
    s.uniforms.uPas = { value: 5.0 * DPR };
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", "uniform float uPas;\nvoid main() {")
      .replace("#include <opaque_fragment>", `
        float lumBase = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 1e-3);
        float rapport = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / lumBase;
        float trait = step(mod(gl_FragCoord.x + gl_FragCoord.y, uPas), uPas * 0.22);
        float sombre = 1.0 - smoothstep(0.5, 0.56, rapport);
        outgoingLight = mix(outgoingLight, vec3(0.106, 0.09, 0.07), trait * sombre * 0.55);
        #include <opaque_fragment>`);
  };
  cacheToon.set(couleur, m);
  return m;
}

// Contour : coque inversée, épaisseur constante à l'écran
const uniformesContour = { uPx: { value: 0.002 }, uEp: { value: 2.2 * DPR } };
const contour = new ShaderMaterial({
  uniforms: uniformesContour,
  side: BackSide,
  vertexShader: `
    uniform float uPx; uniform float uEp;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec3 n = normalize(normalMatrix * normal);
      mv.xyz += n * uEp * uPx * -mv.z;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `void main() { gl_FragColor = vec4(${ENCRE.r.toFixed(3)}, ${ENCRE.g.toFixed(3)}, ${ENCRE.b.toFixed(3)}, 1.0); }`,
});
const trait = new LineBasicMaterial({ color: ENCRE });
const traitFin = new LineBasicMaterial({ color: ENCRE, transparent: true, opacity: 0.4 });

// ── Géométrie ───────────────────────────────────────────────

const boite = (l, h, p, x, y, z) => new BoxGeometry(l, h, p).translate(x, y, z);
const cyl = (r1, r2, h, x, y, z, seg = 18) => new CylinderGeometry(r2, r1, h, seg).translate(x, y + h / 2, z);
const propre = (g) => { const c = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(c.attributes)) if (k !== "position" && k !== "normal") c.deleteAttribute(k); return c; };
const fusion = (gs) => mergeGeometries(gs.map(propre));

// Ligne claire : arêtes vives, contour extérieur, et traits de détail facultatifs
function solide(geoms, couleur, { aretes = 32, ombre = true } = {}) {
  const g = Array.isArray(geoms) ? fusion(geoms) : propre(geoms);
  const grp = new Group();
  const m = new Mesh(g, toon(couleur));
  m.castShadow = ombre; m.receiveShadow = true;
  grp.add(m);
  const coque = g.clone(); coque.deleteAttribute("normal");
  const lisse = mergeVertices(coque, 1e-3); lisse.computeVertexNormals();
  grp.add(new Mesh(lisse, contour));
  if (aretes) grp.add(new LineSegments(new EdgesGeometry(g, aretes), trait));
  return grp;
}

function traits(segments, mat = traitFin) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(segments, 3));
  return new LineSegments(g, mat);
}

// Cannelures : traits verticaux à la surface d'un fût conique
function cannelures(r1, r2, y1, y2, n = 20) {
  const seg = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a), sn = Math.sin(a);
    seg.push(c * (r1 + 0.012), y1 + 0.05, sn * (r1 + 0.012), c * (r2 + 0.012), y2 - 0.05, sn * (r2 + 0.012));
  }
  return seg;
}

function triangle(l, h) {
  const s = new Shape();
  s.moveTo(-l / 2, 0); s.lineTo(l / 2, 0); s.lineTo(0, h); s.closePath();
  return s;
}

// ── Le palais, pièce par pièce ──────────────────────────────

const Y0 = 2.4;        // dessus du stylobate
const ZC = 1.5;        // rang des colonnes
const HAUT_COL = 13;   // base + fût + chapiteau
const Y_ENT = Y0 + HAUT_COL;

function construirePalais() {
  const palais = new Group();
  const pieces = [];
  const piece = (obj, x = 0, y = 0, z = 0) => {
    const p = new Group();
    p.add(obj); p.position.set(x, y, z);
    palais.add(p);
    pieces.push(p);
    return p;
  };

  // Parvis pavé, sur lequel tout repose
  {
    const parvis = new Group();
    parvis.add(solide([boite(74, 0.5, 26, 0, -0.25, 1)], "#E6DCC4", { ombre: false }));
    const seg = [];
    for (let z = -11; z <= 15; z += 2) seg.push(-38, 0.01, z, 38, 0.01, z);
    for (let x = -36; x <= 36; x += 3) seg.push(x, 0.01, -12, x, 0.01, 15);
    parvis.add(traits(seg));
    piece(parvis, 0, 0, 0);
  }

  // Escalier : six marches sur toute la largeur du portique
  for (let i = 0; i < 6; i++) {
    const avant = 3.2 + (5 - i) * 0.75;
    piece(solide(boite(40, 0.4, avant + 6, 0, 0, (avant - 6) / 2), PIERRE_CLAIRE, { ombre: false }), 0, i * 0.4 + 0.2, 0);
  }

  // Mur du fond du portique, avec ses trois portes et l'appareil de pierre
  {
    const mur = new Group();
    mur.add(solide(boite(38.6, HAUT_COL, 1, 0, HAUT_COL / 2, 0), PIERRE_SOMBRE));
    for (const x of [-9.6, 0, 9.6]) {
      mur.add(solide([boite(3.4, 6.4, 0.3, x, 3.2, 0.6)], BAIE, { aretes: 0, ombre: false }));
      mur.add(solide([boite(4.2, 0.4, 0.5, x, 6.6, 0.6), boite(0.4, 6.4, 0.45, x - 1.9, 3.2, 0.6), boite(0.4, 6.4, 0.45, x + 1.9, 3.2, 0.6)], PIERRE, { ombre: false }));
      mur.add(solide([new ExtrudeGeometry(triangle(5, 1.2), { depth: 0.5, bevelEnabled: false }).translate(x, 6.8, 0.4)], PIERRE_CLAIRE, { ombre: false }));
      // bas-relief au-dessus de chaque porte
      const rel = [boite(4.6, 2.2, 0.15, x, 9.4, 0.55)];
      for (let j = -2; j <= 2; j++) rel.push(new CapsuleGeometry(0.18, 0.9, 3, 6).rotateZ(j * 0.25).translate(x + j * 0.8, 9.4, 0.7), new SphereGeometry(0.17, 6, 5).translate(x + j * 0.8 - j * 0.12, 10.15, 0.7));
      mur.add(solide(rel, PIERRE_CLAIRE, { aretes: 0, ombre: false }));
    }
    const seg = [];
    for (let y = 0.9; y < HAUT_COL; y += 0.9) seg.push(-19.3, y, 0.52, 19.3, y, 0.52);
    mur.add(traits(seg));
    piece(mur, 0, Y0, -4.5);
  }

  // Les douze colonnes corinthiennes, chacune en trois tambours
  const tore = (r, t, y) => new TorusGeometry(r, t, 6, 20).rotateX(Math.PI / 2).translate(0, y, 0);
  for (let k = 0; k < 12; k++) {
    const x = -17.6 + k * 3.2;
    const base = solide([boite(2, 0.35, 2, 0, 0.175, 0), tore(0.9, 0.16, 0.5), cyl(0.82, 0.8, 0.2, 0, 0.6, 0), tore(0.84, 0.11, 0.85), cyl(0.8, 0.76, 4.1, 0, 0.85, 0, 20)], PIERRE);
    base.add(traits(cannelures(0.8, 0.76, 0.95, 4.95)));
    piece(base, x, Y0, ZC);
    const fut = solide([cyl(0.76, 0.7, 6.6, 0, 0, 0, 20)], PIERRE);
    fut.add(traits(cannelures(0.76, 0.7, 0, 6.6)));
    piece(fut, x, Y0 + 4.95, ZC);
    // Chapiteau : astragale, corbeille, deux couronnes de feuilles d'acanthe, volutes, abaque
    const feuilles = [];
    for (const [rang, y, r, n] of [[0, 0.62, 0.78, 8], [1, 1.02, 0.9, 8]]) {
      for (let i = 0; i < n; i++) {
        const a = (i + rang * 0.5) / n * Math.PI * 2;
        feuilles.push(new SphereGeometry(0.3, 8, 6).scale(0.85, 1.5 - rang * 0.2, 0.42).rotateX(-0.35).translate(0, y, r).rotateY(a));
      }
    }
    const volutes = [-1, 1].flatMap((sx) => [-1, 1].map((sz) =>
      new TorusGeometry(0.2, 0.08, 6, 10).rotateY(Math.atan2(sx, sz) + Math.PI / 2).translate(sx * 0.92, 1.4, sz * 0.92)));
    const chap = solide([
      tore(0.72, 0.09, 0.1),
      cyl(0.7, 1.0, 1.35, 0, 0.2, 0, 14),
      ...feuilles, ...volutes,
      boite(2.3, 0.36, 2.3, 0, 1.72, 0),
      new SphereGeometry(0.17, 8, 6).translate(0, 1.72, 1.2),
    ], PIERRE_CLAIRE, { aretes: 50 });
    piece(chap, x, Y0 + 11.55, ZC);
  }

  // Entablement : architrave à trois bandes, frise à guirlandes, denticules, corniche
  for (const [x0, l] of [[-13.6, 13.2], [0, 14], [13.6, 13.2]]) {
    const bloc = new Group();
    bloc.add(solide([boite(l, 0.36, 7.4, 0, 0.18, -0.1), boite(l, 0.36, 7.5, 0, 0.54, -0.05), boite(l, 0.38, 7.6, 0, 0.91, 0)], PIERRE));
    bloc.add(solide([boite(l, 1.1, 7.2, 0, 1.65, -0.2)], PIERRE_SOMBRE));
    const orn = [];
    for (let x = -l / 2 + 0.8; x < l / 2 - 0.3 && x0 !== 0; x += 1.6) {
      orn.push(new SphereGeometry(0.24, 8, 6).scale(1, 1, 0.5).translate(x, 1.8, 3.42));
      if (x + 1.6 < l / 2 - 0.3) orn.push(new TorusGeometry(0.55, 0.1, 5, 10, Math.PI).rotateZ(Math.PI).translate(x + 0.8, 1.95, 3.42));
    }
    if (orn.length) bloc.add(solide(orn, PIERRE_CLAIRE, { aretes: 0, ombre: false }));
    const dents = [boite(l, 0.3, 7.6, 0, 2.35, 0)];
    for (let x = -l / 2 + 0.25; x < l / 2; x += 0.5) dents.push(boite(0.25, 0.3, 0.2, x, 2.35, 3.88));
    bloc.add(solide(dents, PIERRE, { aretes: 0, ombre: false }));
    bloc.add(solide([boite(l + 0.4, 0.22, 8.4, 0, 2.61, 0.2), boite(l + 0.6, 0.3, 8.7, 0, 2.87, 0.3)], PIERRE_CLAIRE));
    piece(bloc, x0, Y_ENT, -1.2);
  }
  const Y_FR = Y_ENT + 3.0;

  // Inscription dorée sur la frise : « ASSEMBLÉE NATIONALE »
  {
    const c = document.createElement("canvas");
    c.width = 2048; c.height = 128;
    const x = c.getContext("2d");
    x.font = "600 92px Georgia, 'Times New Roman', serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.lineWidth = 10; x.strokeStyle = "#1B1712";
    x.strokeText("ASSEMBLÉE  NATIONALE", 1024, 68);
    x.fillStyle = "#D9A72E";
    x.fillText("ASSEMBLÉE  NATIONALE", 1024, 68);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    const plaque = new Mesh(new PlaneGeometry(17, 1.06), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    plaque.position.set(0, 1.65, 3.43);
    const g = new Group(); g.add(plaque);
    piece(g, 0, Y_ENT, -1.2);
  }

  // Fronton : cadre mouluré, tympan en retrait, figures sculptées
  {
    // Cadre : corniche horizontale et deux rampants, soulignés de denticules
    const ang = Math.atan2(7.4, 20.5), lr = Math.hypot(20.5, 7.4) + 0.6;
    const cadre = [boite(41, 0.75, 1.2, 0, 0.375, 2.6)];
    for (const sx of [-1, 1]) {
      cadre.push(new BoxGeometry(lr, 0.9, 1.2).rotateZ(-sx * ang)
        .translate(sx * 10.25 + sx * 0.45 * Math.sin(ang) * -1, 3.7 - 0.45 * Math.cos(ang), 2.6));
      for (let t = 0.06; t < 0.95; t += 0.028) {
        const px = sx * 20.5 * (1 - t), py = 7.4 * t;
        cadre.push(new BoxGeometry(0.22, 0.28, 0.25).rotateZ(-sx * ang)
          .translate(px + sx * Math.sin(ang) * 1.1 * -1, py - Math.cos(ang) * 1.1, 2.1));
      }
    }
    const corps = new ExtrudeGeometry(triangle(40.6, 7.2), { depth: 7.4, bevelEnabled: false }).translate(0, 0, -5.2);
    const fronton = new Group();
    fronton.add(solide(cadre, PIERRE_CLAIRE));
    fronton.add(solide([corps], "#C9B184", { aretes: 0 }));
    piece(fronton, 0, Y_FR, -1.2);

    // Allégorie : la France au centre, couronne levée ; de part et d'autre,
    // des figures en marche, assises, en armes, agenouillées, accoudées, et un lion dans chaque angle
    // [écart au centre, [pose, attributs] à gauche, [pose, attributs] à droite, hauteur]
    const cortege = [
      [2.6, ["liberte", ["torche"]], ["ordre", ["glaive_bas", "bouclier"]], 4.3],
      [4.9, ["justice", ["balance"]], ["eloquence", ["rouleau"]], 4.6],
      [7.0, ["force", ["massue"]], ["liberte", ["rameau"]], 3.3],
      [9.0, ["agriculture", ["gerbe", "faucille"]], ["industrie", ["marteau"]], 3.4],
      [11.1, ["eloquence", ["rouleau"]], ["commerce", ["caducee"]], 2.75],
      [13.5, ["guerre", ["bouclier_sol", "lance_sol"]], ["paix", ["rameau", "corne"]], 3.2],
    ];
    const poser = (geo, plis, x, H) => {
      const fig = solide(geo, PIERRE_CLAIRE, { aretes: 0 });
      if (plis.length) fig.add(traits(plis));
      piece(fig, x, Y_FR + 0.75, 1.0 + 0.12 * H);
    };
    {
      const corps = personnage("trone", 5.4, 1, ["sceptre", "tables"]);
      corps.forEach((g) => g.translate(0, 0.4, 0));
      corps.push(new BoxGeometry(3.4, 0.4, 1.6).translate(0, 0.2, 0)); // estrade
      poser(corps, [], 0, 5.4);
    }
    for (const [d, gauche, droite, H] of cortege) {
      for (const [sx, [pose, attrs]] of [[-1, gauche], [1, droite]]) poser(personnage(pose, H, -sx, attrs), [], sx * d, H);
    }
    for (const sx of [-1, 1]) poser(lion(1.1, -sx), [], sx * 16.3, 1.1);
  }

  // Les deux ailes : rez-de-chaussée à bossages et baies cintrées, frise sculptée, étage à pilastres
  for (const s of [-1, 1]) {
    const xc = s * 28;
    const L = 16;
    const zf = -2.5;
    for (const [y0, h, bossage] of [[0, 8, true], [8, 7.4, false]]) {
      const etage = new Group();
      etage.add(solide([boite(L, h, 10, 0, h / 2, -5)], PIERRE));
      const fen = [], cadres = [];
      for (let j = 0; j < 4; j++) {
        const x = -L / 2 + 2 + j * 4;
        if (bossage) {
          fen.push(boite(1.8, 3.8, 0.3, x, 1.4 + 1.9, 0.05), new CylinderGeometry(0.9, 0.9, 0.3, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x, 5.2, 0.05));
          cadres.push(boite(0.5, 0.7, 0.45, x, 6.3, 0.12), boite(2.4, 0.3, 0.5, x, 1.25, 0.15));
        } else {
          fen.push(boite(1.7, 4.2, 0.3, x, 1.4 + 2.1, 0.05));
          cadres.push(boite(2.1, 0.25, 0.6, x, 1.25, 0.15), boite(2.3, 0.3, 0.5, x, 5.85, 0.12));
          cadres.push(new ExtrudeGeometry(triangle(2.6, 0.8), { depth: 0.5, bevelEnabled: false }).translate(x, 6.0, -0.1));
          if (j < 3) cadres.push(boite(0.5, h - 0.4, 0.25, x + 2, h / 2, 0.1)); // pilastres
        }
      }
      etage.add(solide(fen, BAIE, { aretes: 0, ombre: false }));
      etage.add(solide(cadres, PIERRE_CLAIRE, { ombre: false }));
      // carreaux des fenêtres
      const vit = [];
      for (let j = 0; j < 4; j++) {
        const x = -L / 2 + 2 + j * 4, yb = 1.4, yh = bossage ? 5.2 : 5.6;
        vit.push(x, yb, 0.22, x, yh, 0.22);
        for (let y = yb + 1.1; y < yh; y += 1.1) vit.push(x - 0.85, y, 0.22, x + 0.85, y, 0.22);
      }
      etage.add(traits(vit, new LineBasicMaterial({ color: "#8A8F9C" })));
      if (bossage) {
        // frise sculptée entre les deux niveaux
        const fr = [boite(L - 1, 0.9, 0.2, 0, 7.35, 0.1)];
        for (let x = -L / 2 + 1.2; x < L / 2 - 0.8; x += 0.9) fr.push(new CapsuleGeometry(0.14, 0.38, 3, 6).rotateZ(Math.sin(x * 3) * 0.4).translate(x, 7.3, 0.28), new SphereGeometry(0.13, 6, 5).translate(x + Math.sin(x * 3) * -0.12, 7.68, 0.28));
        etage.add(solide(fr, PIERRE_CLAIRE, { aretes: 0, ombre: false }));
      }
      const seg = [];
      const pas = bossage ? 0.8 : 1.6;
      for (let y = pas; y < h - 0.1; y += pas) seg.push(-L / 2, y, 0.02, L / 2, y, 0.02);
      if (bossage) for (let y = 0; y < h - 1.2; y += 0.8) for (let x = -L / 2 + ((y / 0.8) % 2) * 0.9; x < L / 2; x += 1.8) seg.push(x, y, 0.02, x, y + 0.8, 0.02);
      etage.add(traits(seg));
      piece(etage, xc, y0, zf);
    }
    const toit = new Group();
    toit.add(solide([boite(L + 0.8, 0.6, 10.8, 0, 0.3, -5)], PIERRE_CLAIRE));
    const bal = [boite(L, 0.25, 0.5, 0, 1.75, -0.4), boite(L, 0.3, 0.6, 0, 0.75, -0.4)];
    for (let x = -L / 2 + 0.4; x <= L / 2 - 0.3; x += 0.55) bal.push(cyl(0.16, 0.12, 0.85, x, 0.9, -0.4, 6));
    for (const x of [-L / 2 + 0.3, L / 2 - 0.3]) bal.push(boite(0.6, 1.4, 0.7, x, 1.2, -0.4), new SphereGeometry(0.3, 8, 6).scale(1, 1.3, 1).translate(x, 2.2, -0.4)); // vases
    toit.add(solide(bal, PIERRE, { aretes: 0 }));
    piece(toit, xc, 15.4, zf);
  }

  // Les deux statues assises au pied de l'escalier, sur leurs piédestaux
  for (const s of [-1, 1]) {
    const socle = solide([boite(3.2, 3.6, 3.6, 0, 1.8, 0), boite(3.7, 0.4, 4.1, 0, 3.8, 0), boite(3.7, 0.4, 4.1, 0, 0.2, 0)], PIERRE_CLAIRE);
    socle.add(solide([boite(2.2, 1.6, 0.1, 0, 1.9, 1.82)], PIERRE_SOMBRE, { aretes: 0, ombre: false }));
    piece(socle, s * 22.5, 0, 6.5);
    const statue = solide([
      boite(2.2, 1.1, 1.6, 0, 0.55, -0.4),                                     // siège
      boite(1.5, 0.7, 1.7, 0, 1.25, 0.5),                                      // genoux
      new CylinderGeometry(0.75, 1.05, 1.6, 10).translate(0, 0.8, 1.2),        // drapé tombant
      new CapsuleGeometry(0.62, 1.2, 4, 10).translate(0, 2.4, -0.3),           // buste
      new SphereGeometry(0.45, 12, 10).translate(0, 3.65, -0.25),              // tête
      new SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.85, -0.25), // casque
      new CapsuleGeometry(0.2, 1.2, 3, 6).rotateZ(s * 0.5).translate(-s * 0.85, 2.6, 0.2),
      new CylinderGeometry(0.07, 0.07, 5.2, 6).translate(-s * 1.15, 2.6, 0.3), // lance
      new CylinderGeometry(0.9, 0.9, 0.18, 16).rotateZ(Math.PI / 2).translate(s * 1.3, 1.7, 0.2), // bouclier
    ], PIERRE, { aretes: 0 });
    piece(statue, s * 22.5, 4.0, 6.5);
  }

  // Deux lampadaires sur le parvis
  for (const s of [-1, 1]) {
    const lamp = solide([
      boite(1.1, 0.8, 1.1, 0, 0.4, 0), cyl(0.3, 0.16, 5.2, 0, 0.8, 0, 10), tore(0.22, 0.08, 3.2),
      boite(2.6, 0.12, 0.12, 0, 5.6, 0),
      ...[-1, 1].flatMap((d) => [cyl(0.22, 0.32, 0.8, d * 1.25, 5.7, 0, 6), new SphereGeometry(0.16, 6, 5).translate(d * 1.25, 6.6, 0)]),
      cyl(0.25, 0.35, 1.0, 0, 5.8, 0, 6), new SphereGeometry(0.2, 6, 5).translate(0, 6.95, 0),
    ], "#34443B", { aretes: 0 });
    piece(lamp, s * 30, 0, 12);
  }

  // Le drapeau, sur sa hampe au sommet du fronton
  const sommet = Y_FR + 7.4;
  const drapeau = new Group();
  drapeau.add(solide([cyl(0.12, 0.09, 7.5, 0, 0, 0, 8), new SphereGeometry(0.22, 8, 6).translate(0, 7.6, 0)], "#6B6B6B", { aretes: 0, ombre: false }));
  const tissu = new Mesh(new PlaneGeometry(5.4, 3.6, 36, 8).translate(2.7, 5.6, 0), materiauDrapeau);
  drapeau.add(tissu);
  piece(drapeau, 0, sommet, -0.5);

  return { palais, pieces };
}

// Drapeau tricolore : vagues dans le vertex shader, aplats et liseré à l'encre
const materiauDrapeau = new ShaderMaterial({
  side: DoubleSide,
  uniforms: { uT: { value: 0 } },
  vertexShader: `
    uniform float uT; varying vec2 vUv; varying float vPli;
    void main() {
      vUv = uv;
      vec3 p = position;
      float a = uv.x * 7.0 - uT * 4.0;
      p.z += sin(a) * 0.45 * uv.x;
      p.y += sin(a * 0.5 + 1.0) * 0.12 * uv.x;
      vPli = cos(a);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    varying vec2 vUv; varying float vPli;
    void main() {
      vec3 c = vUv.x < 0.333 ? vec3(0.13, 0.25, 0.6) : (vUv.x < 0.667 ? vec3(0.97, 0.96, 0.93) : vec3(0.84, 0.12, 0.16));
      c *= vPli > 0.35 ? 0.78 : 1.0;
      float bord = step(min(min(vUv.x, 1.0 - vUv.x) * 1.5, min(vUv.y, 1.0 - vUv.y)), 0.03);
      gl_FragColor = vec4(mix(c, vec3(0.106, 0.09, 0.07), bord), 1.0);
    }`,
});

function nuage(x, y, z, e) {
  const bulles = [[0, 0, 1.4], [1.6, 0.3, 1.1], [-1.5, 0.1, 1.0], [0.7, 0.9, 1.0], [-0.6, 0.8, 0.9], [2.8, -0.1, 0.7], [-2.6, -0.1, 0.7]];
  const g = solide(bulles.map(([bx, by, r]) => new SphereGeometry(r, 14, 10).scale(1, 0.85, 0.6).translate(bx, by, 0)), "#FFFFFF", { aretes: 0, ombre: false });
  g.position.set(x, y, z); g.scale.setScalar(e);
  return g;
}

// ── Une vue : rendu, caméra, animation ──────────────────────

const aleaPiece = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const lisser = (x) => x * x * (3 - 2 * x);

function creerVue(conteneur, type) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(DPR);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = "palais-canvas";
  conteneur.appendChild(renderer.domElement);

  const scene = new Scene();
  const { palais, pieces } = construirePalais();
  scene.add(palais);

  scene.add(new AmbientLight("#D9DEF2", 1.25));
  const soleil = new DirectionalLight("#FFF6E4", 2.1);
  soleil.position.set(-30, 45, 40);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -45, right: 45, top: 40, bottom: -10, near: 1, far: 160 });
  soleil.shadow.bias = -0.0008;
  soleil.shadow.normalBias = 0.04;
  scene.add(soleil);

  const nuages = type === "une"
    ? [nuage(-30, 29, -30, 1.6), nuage(24, 33, -38, 1.3), nuage(44, 22, -40, 1.0)]
    : [nuage(-24, 30, -30, 1.4), nuage(26, 31, -34, 1.2)];
  nuages.forEach((n) => scene.add(n));

  const camera = new PerspectiveCamera(type === "une" ? 24 : 30, 16 / 9, 1, 400);

  // État d'origine et trajectoire d'éparpillement de chaque pièce
  const yMax = 32;
  const etats = pieces.map((p, i) => {
    const pos = p.position.clone();
    const h = MathUtils.clamp(pos.y / yMax, 0, 1);
    const sx = pos.x === 0 ? (aleaPiece(i + 7) - 0.5) * 2 : Math.sign(pos.x);
    return {
      p, pos,
      ecart: new Vector3(sx * (4 + aleaPiece(i) * 14), 6 + aleaPiece(i + 3) * 16 + h * 8, 4 + aleaPiece(i + 5) * 16),
      tour: new Euler((aleaPiece(i + 9) - 0.5) * 1.6, (aleaPiece(i + 11) - 0.5) * 1.6, (aleaPiece(i + 13) - 0.5) * 1.4),
      hauteur: h,
    };
  });
  const q = new Quaternion();
  const qRepos = new Quaternion();

  // montage : 0 = éparpillé, 1 = monté (animation d'arrivée) ; defile : 0..1
  const etat = { montage: type === "une" && !reduit ? 0 : 1, defile: 0, vue: 0.5, t: 0 };

  function placerPieces() {
    for (const e of etats) {
      // Au montage, la base se pose d'abord ; au défilement, le haut s'envole d'abord
      const kM = lisser(MathUtils.clamp((1 - etat.montage) * 1.6 - e.hauteur * 0.6, 0, 1));
      const kD = lisser(MathUtils.clamp(etat.defile * 1.5 - (1 - e.hauteur) * 0.5, 0, 1));
      const k = Math.max(kM, kD);
      e.p.position.copy(e.pos).addScaledVector(e.ecart, k);
      q.setFromEuler(e.tour);
      e.p.quaternion.copy(qRepos).slerp(q, k);
    }
  }

  function placerCamera() {
    const t = reduit ? 0 : etat.t;
    if (type === "une") {
      // De face ; seul un léger souffle vertical anime la vue
      const d = 122;
      camera.position.set(0, 25 + etat.defile * 6 + Math.sin(t * 0.3) * 0.4, d);
      camera.lookAt(0, 15.5 + etat.defile * 3, 0);
    } else {
      // Gros plan sur le fronton et la colonnade, qui glisse au défilement
      // De face, gros plan sur le fronton ; le défilement descend vers les chapiteaux
      const d = 34 * Math.pow(Math.max(1, 2.1 / camera.aspect), 0.6); // recule sur mobile
      const y = MathUtils.lerp(22.5, 17.5, etat.vue);
      camera.position.set(0, y - 1.5, d);
      camera.lookAt(0, y, 0);
    }
  }

  let larg = 0, haut = 0;
  function dimensionner() {
    const w = conteneur.clientWidth, h = conteneur.clientHeight;
    if (!w || !h || (w === larg && h === haut)) return;
    larg = w; haut = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Sur un écran étroit, l'ouverture recule pour garder tout le palais
    if (type === "une") camera.fov = camera.aspect < 1.4 ? 24 * 1.4 / Math.max(camera.aspect, 0.9) : 24;
    camera.updateProjectionMatrix();
  }

  function rendre() {
    dimensionner();
    placerPieces();
    placerCamera();
    materiauDrapeau.uniforms.uT.value = reduit ? 0.6 : etat.t;
    nuages.forEach((n, i) => { n.position.x += reduit ? 0 : 0.006 * (i + 1); if (n.position.x > 70) n.position.x = -70; });
    uniformesContour.uPx.value = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) / Math.max(haut * DPR, 1);
    uniformesContour.uEp.value = (type === "une" ? 2.0 : 2.6) * DPR * Math.min(1, Math.max(0.7, larg / 900));
    renderer.render(scene, camera);
  }

  return { etat, rendre, conteneur, renderer };
}

// ── Mise en place sur la page d'accueil ─────────────────────

function demarrer() {
  const vues = [];
  const une = document.getElementById("batiment");
  const bandeau = document.querySelector(".bandeau-assemblee");
  try {
    if (une) vues.push(creerVue(une, "une"));
    if (bandeau) vues.push(creerVue(bandeau, "bandeau"));
  } catch (e) {
    console.warn("Palais 3D indisponible, illustration fixe affichée", e);
    document.documentElement.classList.remove("palais-3d");
    return;
  }

  const visibles = new Set();
  const io = new IntersectionObserver((entrees) => {
    for (const en of entrees) {
      const v = vues.find((x) => x.conteneur === en.target);
      if (en.isIntersecting) visibles.add(v); else visibles.delete(v);
    }
    relancer();
  }, { rootMargin: "100px" });
  vues.forEach((v) => io.observe(v.conteneur));

  const progression = (node) => {
    const r = node.getBoundingClientRect();
    return MathUtils.clamp((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1);
  };
  const ouverture = document.getElementById("une");

  function lireDefilement() {
    for (const v of vues) {
      if (v.conteneur.id === "batiment") {
        const h = ouverture ? ouverture.offsetHeight : window.innerHeight;
        v.etat.defile = MathUtils.clamp(window.scrollY / (h * 0.75), 0, 1);
      } else {
        v.etat.vue = progression(v.conteneur);
      }
    }
  }

  let enCours = false;
  let precedent = performance.now();
  const debut = precedent;
  function image(t) {
    const dt = Math.min(0.05, (t - precedent) / 1000);
    precedent = t;
    lireDefilement();
    for (const v of visibles) {
      v.etat.t += dt;
      if (v.etat.montage < 1) v.etat.montage = Math.min(1, (t - debut) / 1900);
      v.rendre();
    }
    if (!reduit && visibles.size) requestAnimationFrame(image);
    else enCours = false;
  }
  function relancer() {
    if (reduit) { lireDefilement(); visibles.forEach((v) => v.rendre()); return; }
    if (!enCours && visibles.size) { enCours = true; precedent = performance.now(); requestAnimationFrame(image); }
  }
  if (reduit) {
    window.addEventListener("scroll", () => requestAnimationFrame(relancer), { passive: true });
  }
  window.addEventListener("resize", relancer);
  document.documentElement.classList.add("palais-pret");
}

demarrer();
