// ============================================================
// DÉSASSEMBLÉE — Le Palais Bourbon en 3D, style bande dessinée
// Cel shading à trois aplats, hachures dans les ombres, contours encrés.
// Le bâtiment est fait de pièces : il se monte au chargement et se
// désassemble au défilement (ouverture), puis sert de gros plan au
// chapitre I. Source de docs/palais3d.js (voir build.sh).
// ============================================================

import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, LineSegments,
  BoxGeometry, CylinderGeometry, SphereGeometry, CapsuleGeometry, PlaneGeometry,
  ExtrudeGeometry, Shape, BufferGeometry, Float32BufferAttribute, EdgesGeometry,
  MeshToonMaterial, ShaderMaterial, LineBasicMaterial, DataTexture, RedFormat,
  NearestFilter, DirectionalLight, AmbientLight, Color, BackSide, DoubleSide,
  Vector3, Euler, Quaternion, MathUtils, PCFShadowMap,
} from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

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
const traitFin = new LineBasicMaterial({ color: ENCRE, transparent: true, opacity: 0.35 });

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
      mur.add(solide([boite(4.4, 0.5, 0.5, x, 6.65, 0.6)], PIERRE, { ombre: false }));
    }
    const seg = [];
    for (let y = 0.9; y < HAUT_COL; y += 0.9) seg.push(-19.3, y, 0.52, 19.3, y, 0.52);
    mur.add(traits(seg));
    piece(mur, 0, Y0, -4.5);
  }

  // Les douze colonnes corinthiennes, chacune en trois tambours
  for (let k = 0; k < 12; k++) {
    const x = -17.6 + k * 3.2;
    piece(solide([boite(2, 0.35, 2, 0, 0.175, 0), cyl(0.98, 0.9, 0.3, 0, 0.35, 0), cyl(0.8, 0.76, 4.3, 0, 0.65, 0)], PIERRE), x, Y0, ZC);
    piece(solide([cyl(0.76, 0.7, 6.6, 0, 0, 0)], PIERRE), x, Y0 + 4.95, ZC);
    piece(solide([
      cyl(0.7, 0.68, 0.25, 0, 0, 0),
      cyl(0.7, 1.08, 1.05, 0, 0.25, 0, 12),
      // volutes aux angles
      ...[-1, 1].flatMap((sx) => [-1, 1].map((sz) => new SphereGeometry(0.26, 8, 6).translate(sx * 0.85, 1.05, sz * 0.85))),
      boite(2.3, 0.4, 2.3, 0, 1.5, 0),
    ], PIERRE_CLAIRE), x, Y0 + 11.55, ZC);
  }

  // Entablement : architrave, frise ornée, corniche (en trois blocs)
  for (const [x0, l] of [[-13.6, 13.2], [0, 14], [13.6, 13.2]]) {
    const bloc = new Group();
    bloc.add(solide([boite(l, 1.1, 7.6, 0, 0.55, 0)], PIERRE));
    bloc.add(solide([boite(l, 1.1, 7.2, 0, 1.65, -0.2)], PIERRE_SOMBRE));
    bloc.add(solide([boite(l + 0.4, 0.5, 8.4, 0, 2.45, 0.2)], PIERRE_CLAIRE));
    // rosaces de la frise
    const ros = [];
    for (let x = -l / 2 + 0.9; x < l / 2 - 0.4; x += 1.6) ros.push(new SphereGeometry(0.26, 8, 6).scale(1, 1, 0.5).translate(x, 1.65, 3.45));
    bloc.add(solide(ros, PIERRE_CLAIRE, { aretes: 0, ombre: false }));
    piece(bloc, x0, Y_ENT, -1.2);
  }
  const Y_FR = Y_ENT + 2.7;

  // Fronton : cadre mouluré, tympan en retrait, figures sculptées
  {
    // Cadre : corniche horizontale et deux rampants
    const ang = Math.atan2(7.4, 20.5), lr = Math.hypot(20.5, 7.4) + 0.6;
    const cadre = [boite(41, 0.75, 1.2, 0, 0.375, 2.6)];
    for (const sx of [-1, 1]) cadre.push(new BoxGeometry(lr, 0.9, 1.2).rotateZ(-sx * ang)
      .translate(sx * 10.25 + sx * 0.45 * Math.sin(ang) * -1, 3.7 - 0.45 * Math.cos(ang), 2.6));
    const corps = new ExtrudeGeometry(triangle(40.6, 7.2), { depth: 7.4, bevelEnabled: false }).translate(0, 0, -5.2);
    const fronton = new Group();
    fronton.add(solide(cadre, PIERRE_CLAIRE));
    fronton.add(solide([corps], "#C9B184", { aretes: 0 }));
    piece(fronton, 0, Y_FR, -1.2);

    // Allégorie : la France au centre, debout, et deux cortèges qui s'inclinent vers les angles
    const figures = [[0, 1, 0]];
    for (let i = 1; i <= 6; i++) for (const s of [-1, 1]) figures.push([s * i * 2.6, 1 - i / 7.2, s]);
    for (const [x, f, s] of figures) {
      const haut = Math.max(0.9, 4.6 * f);
      const couche = f < 0.35;
      // Figure allongée près des angles, sinon debout : drapé évasé, buste, tête
      const geo = couche
        ? [new CapsuleGeometry(0.45, 1.6, 4, 8).rotateZ(Math.PI / 2 * s * 0.9).translate(0, 0.55, 0),
           new SphereGeometry(0.42, 10, 8).translate(-s * 1.2, 1.1, 0.1)]
        : [new CylinderGeometry(0.42, 0.85, haut * 0.55, 10).translate(0, haut * 0.275, 0),
           new CapsuleGeometry(0.42, haut * 0.32, 4, 8).rotateZ(-s * 0.15).translate(-s * 0.08, haut * 0.66, 0),
           x === 0 // la France lève le bras droit
             ? new CapsuleGeometry(0.16, haut * 0.3, 3, 6).rotateZ(-0.45).translate(0.75, haut * 0.86, 0.25)
             : new CapsuleGeometry(0.16, haut * 0.3, 3, 6).rotateZ(s * 0.7).translate(s * 0.45, haut * 0.72, 0.25),
           new SphereGeometry(0.4, 10, 8).translate(-s * 0.18, haut * 0.66 + haut * 0.16 + 0.55, 0.05)];
      if (x === 0) geo.push(new BoxGeometry(5, 0.4, 0.6).translate(0, 0.2, 0)); // socle
      piece(solide(geo, PIERRE_CLAIRE, { aretes: 0, ombre: false }), x, Y_FR + 0.75, 1.6);
    }
  }

  // Les deux ailes : rez-de-chaussée à bossages, étage, corniche, balustrade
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
        const fh = bossage ? 4.6 : 4.4;
        const fy = bossage ? 1.6 : 1.3;
        fen.push(boite(1.7, fh, 0.3, x, fy + fh / 2, 0.05));
        cadres.push(boite(2.3, 0.35, 0.5, x, fy + fh + 0.35, 0.1));
        if (!bossage) cadres.push(boite(2.1, 0.25, 0.6, x, fy - 0.1, 0.15));
      }
      etage.add(solide(fen, BAIE, { aretes: 0, ombre: false }));
      etage.add(solide(cadres, PIERRE_CLAIRE, { ombre: false }));
      const seg = [];
      const pas = bossage ? 0.8 : 1.6;
      for (let y = pas; y < h - 0.1; y += pas) seg.push(-L / 2, y, 0.02, L / 2, y, 0.02);
      if (bossage) for (let y = 0; y < h - 0.8; y += 0.8) for (let x = -L / 2 + ((y / 0.8) % 2) * 0.9; x < L / 2; x += 1.8) seg.push(x, y, 0.02, x, y + 0.8, 0.02);
      etage.add(traits(seg));
      piece(etage, xc, y0, zf);
    }
    const toit = new Group();
    toit.add(solide([boite(L + 0.8, 0.6, 10.8, 0, 0.3, -5)], PIERRE_CLAIRE));
    const bal = [boite(L, 0.25, 0.5, 0, 1.75, -0.4), boite(L, 0.3, 0.6, 0, 0.75, -0.4)];
    for (let x = -L / 2 + 0.4; x <= L / 2 - 0.3; x += 0.55) bal.push(cyl(0.16, 0.12, 0.85, x, 0.9, -0.4, 6));
    toit.add(solide(bal, PIERRE, { aretes: 0 }));
    piece(toit, xc, 15.4, zf);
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
      const a = -0.16 + Math.sin(t * 0.18) * 0.05;
      const d = 100;
      camera.position.set(Math.sin(a) * d, 21 + etat.defile * 6, Math.cos(a) * d);
      camera.lookAt(0, 18.5 + etat.defile * 3, 0);
    } else {
      // Gros plan sur le fronton et la colonnade, qui glisse au défilement
      const a = MathUtils.lerp(0.32, -0.32, etat.vue) + Math.sin(t * 0.25) * 0.02;
      const d = 52 * Math.pow(Math.max(1, 2.1 / camera.aspect), 0.6); // recule sur mobile
      camera.position.set(Math.sin(a) * d, 13 + etat.vue * 4, Math.cos(a) * d + 2);
      camera.lookAt(0, 19.5 - etat.vue * 2, 0);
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
