import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { site, categories } from './data.js';

/* ---------- Langue ---------- */
const STR = {
  fr: { about: 'À propos', contact: 'Contact', hintHover: 'Cliquez sur le miroir', tagline: 'Infographiste · 3D, graphisme et image IA', hintTouch: 'Touchez le miroir',
    projects: 'projets', prevProject: 'Projet précédent', openProject: 'Voir le projet', exHint: 'Glissez pour changer', nextProject: 'Projet suivant', image: 'image', render: 'Rendu', wire: 'Wireframe', close: 'Fermer', prev: 'Précédente', next: 'Suivante', experience: 'Expérience', education: 'Formation', model: 'Modèle 3D · glissez pour tourner', loading: 'Chargement du modèle 3D…',
    contactText: 'Une idée, une collaboration, une question ? Écrivez-moi.' },
  en: { about: 'About', contact: 'Contact', hintHover: 'Click the mirror', tagline: 'CG artist · 3D, graphic design and AI imagery', hintTouch: 'Tap the mirror',
    projects: 'projects', prevProject: 'Previous project', openProject: 'View project', exHint: 'Swipe to browse', nextProject: 'Next project', image: 'image', render: 'Render', wire: 'Wireframe', close: 'Close', prev: 'Previous', next: 'Next', experience: 'Experience', education: 'Education', model: '3D model · drag to rotate', loading: 'Loading 3D model…',
    contactText: 'An idea, a collaboration, a question? Write to me.' },
};
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
let lang = store('lang') || (navigator.language.startsWith('fr') ? 'fr' : 'en');
const t = v => (typeof v === 'string' ? STR[lang][v] ?? v : v[lang] ?? v.fr);
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Images provisoires ---------- */
function placeholderCanvas(label, color, w = 800, h = 600) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#15161b');
  grad.addColorStop(1, color);
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.font = `500 ${Math.round(h / 10)}px Inter, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, w / 2, h / 2);
  return c;
}
const phCache = new Map();
const ph = (label, color) => {
  const k = label + color;
  if (!phCache.has(k)) phCache.set(k, placeholderCanvas(label, color).toDataURL('image/jpeg', 0.85));
  return phCache.get(k);
};
function portraitCanvas() {
  const c = Object.assign(document.createElement('canvas'), { width: 600, height: 800 });
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#30343d');
  grad.addColorStop(1, '#121318');
  g.fillStyle = grad;
  g.fillRect(0, 0, 600, 800);
  g.fillStyle = '#4a505c';
  g.beginPath(); g.arc(300, 330, 115, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(300, 820, 240, 290, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.font = '500 26px Inter, sans-serif';
  g.textAlign = 'center';
  g.fillText('assets/photo.jpg', 300, 60);
  return c;
}

/* ---------- Scène du miroir ---------- */
const W = 3, H = 4; // proportions du miroir (portrait)
const canvas = $('#mirror');
// Sans WebGL (vieil appareil, accélération coupée), le site reste utilisable : accueil en liste, sans miroir.
// `?no3d` dans l'adresse force ce mode pour le tester.
let renderer;
try {
  if (new URLSearchParams(location.search).has('no3d')) throw 0;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  renderer = { setPixelRatio() {}, getPixelRatio: () => 1, setSize() {}, setAnimationLoop() {}, render() {} };
  document.body.classList.add('no3d');
}
const no3d = document.body.classList.contains('no3d');
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping; // rendu "photo" des hautes lumières
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
if (!no3d) scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight('#fff6ea', 1.4); // lumière principale chaude
key.position.set(3, 4, 6);
const rim = new THREE.DirectionalLight('#b8d4ff', 1.6); // contre-jour froid sur les arêtes
rim.position.set(-5, 2, -3);
scene.add(key, rim);

// La photo remplit le miroir en mode "cover", quelle que soit sa taille.
const photoTex = new THREE.Texture();
photoTex.colorSpace = THREE.SRGBColorSpace;
let photoURL = site.photo;
function fitCover(tex, a, box) {
  if (a > box) { tex.repeat.set(box / a, 1); tex.offset.set((1 - box / a) / 2, 0); }
  else { tex.repeat.set(1, a / box); tex.offset.set(0, (1 - a / box) / 2); }
}
function setPhoto(img) {
  photoTex.image = img;
  fitCover(photoTex, img.width / img.height, W / H);
  photoTex.needsUpdate = true;
}
const photoImg = new Image();
photoImg.onload = () => setPhoto(photoImg);
photoImg.onerror = () => {
  const c = portraitCanvas();
  photoURL = c.toDataURL();
  setPhoto(c);
  if (!document.body.classList.contains('is-home')) renderPage(parse()); // la page À propos a pu s'afficher avant
};
photoImg.src = site.photo;

/* Découpe du miroir en éclats convexes : quelques fissures radiales depuis un point d'impact,
   puis on recoupe toujours le plus gros morceau. */
const area = p => Math.abs(p.reduce((s, u, i) => { const v = p[(i + 1) % p.length]; return s + u.x * v.y - v.x * u.y; }, 0)) / 2;
const centroid = p => ({ x: p.reduce((s, v) => s + v.x, 0) / p.length, y: p.reduce((s, v) => s + v.y, 0) / p.length });
function cut(poly, p, ang) {
  const nx = Math.cos(ang), ny = Math.sin(ang), a = [], b = [];
  poly.forEach((u, i) => {
    const v = poly[(i + 1) % poly.length];
    const du = (u.x - p.x) * nx + (u.y - p.y) * ny, dv = (v.x - p.x) * nx + (v.y - p.y) * ny;
    (du >= 0 ? a : b).push(u);
    if ((du >= 0) !== (dv >= 0)) {
      const k = du / (du - dv), m = { x: u.x + (v.x - u.x) * k, y: u.y + (v.y - u.y) * k };
      a.push(m); b.push(m);
    }
  });
  return [a, b].filter(q => q.length >= 3 && area(q) > 1e-4);
}
function makePolys(count) {
  let polys = [[{ x: -W / 2, y: -H / 2 }, { x: W / 2, y: -H / 2 }, { x: W / 2, y: H / 2 }, { x: -W / 2, y: H / 2 }]];
  const impact = { x: rand(-0.4, 0.4), y: rand(-0.2, 0.6) };
  for (let k = 0; k < 4; k++) polys = polys.flatMap(p => cut(p, impact, (k / 4) * Math.PI + rand(-0.2, 0.2)));
  while (polys.length < count) {
    polys.sort((a, b) => area(b) - area(a));
    const p = polys.shift(), c = centroid(p);
    polys.push(...cut(p, { x: c.x + rand(-0.1, 0.1), y: c.y + rand(-0.1, 0.1) }, rand(0, Math.PI)));
  }
  return polys.sort((a, b) => area(b) - area(a));
}
const polys = makePolys(touch || innerWidth < 700 ? 24 : 34);
console.assert(Math.abs(polys.reduce((s, p) => s + area(p), 0) - W * H) < 1e-6, 'les éclats doivent recouvrir tout le miroir');
console.assert(polys.length > categories.length, 'plus de catégories que d\'éclats');

// Matériaux d'un vrai miroir : verre vert sur la tranche, tain argenté au dos, traces légères sur le verre.
const edgeMat = new THREE.MeshPhysicalMaterial({ color: '#4d8473', emissive: '#08181a', roughness: 0.08, clearcoat: 1, ior: 1.5 });
const backMat = new THREE.MeshStandardMaterial({ color: '#6d7175', metalness: 0.6, roughness: 0.55 });
const smudge = (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const g = c.getContext('2d');
  g.fillStyle = '#2a2a2a';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { // traces de doigts / poussière
    const x = rand(0, 256), y = rand(0, 256), r = rand(4, 28), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${rand(0.15, 0.45)})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return new THREE.CanvasTexture(c);
})();
const faceMat = () => new THREE.MeshPhysicalMaterial({
  map: photoTex, roughness: 0.4, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.35, clearcoatRoughnessMap: smudge,
});
const sharedFace = faceMat();
// Visuel de l'éclat-catégorie : `cover` dans data.js, sinon la vignette du premier projet.
function coverTexture(cat) {
  const p = cat.projects[0];
  const tex = new THREE.CanvasTexture(placeholderCanvas(p ? t(p.title) : '', '#1a1e28'));
  tex.colorSpace = THREE.SRGBColorSpace;
  fitCover(tex, 800 / 600, 1);
  const src = cat.cover || p?.thumb;
  if (src) new THREE.TextureLoader().load(src, l => { tex.image = l.image; fitCover(tex, l.image.width / l.image.height, 1); tex.needsUpdate = true; });
  return tex;
}

// Les N plus gros éclats deviennent les catégories, les autres les accompagnent.
const shards = polys.map((poly, i) => {
  const c = centroid(poly);
  const local = poly.map(v => new THREE.Vector2(v.x - c.x, v.y - c.y));
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(local), {
    depth: 0.022, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1,
  });
  // Le groupe 0 contient les deux faces (dos puis devant) : on les sépare pour donner un dos argenté.
  const [lids, sides] = geo.groups, half = lids.count / 2;
  geo.clearGroups();
  geo.addGroup(lids.start, half, 2);
  geo.addGroup(lids.start + half, half, 0);
  geo.addGroup(sides.start, sides.count, 1);
  const box = new THREE.Box2().setFromPoints(local), size = box.getSize(new THREE.Vector2());
  const maxDim = Math.max(size.x, size.y), mid = box.getCenter(new THREE.Vector2());
  const pos = geo.attributes.position;
  const photoUV = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  const coverUV = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2);
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), y = pos.getY(k);
    photoUV.setXY(k, (x + c.x) / W + 0.5, (y + c.y) / H + 0.5);
    coverUV.setXY(k, (x - mid.x) / maxDim + 0.5, (y - mid.y) / maxDim + 0.5);
  }
  geo.setAttribute('uv', photoUV);
  const cat = categories[i];
  const mesh = new THREE.Mesh(geo, [cat ? faceMat() : sharedFace, edgeMat, backMat]);
  mesh.position.set(c.x, c.y, 0);
  scene.add(mesh);
  const s = {
    mesh, cat, maxDim, photoUV, coverUV, cover: cat && coverTexture(cat),
    home: mesh.position.clone(), target: new THREE.Vector3(), tq: new THREE.Quaternion(), ts: 1, size: 0,
    spin: new THREE.Vector3(rand(-5, 5), rand(-5, 5), rand(-3, 3)), phase: rand(0, Math.PI * 2),
    r: Math.random(), z: rand(-0.8, 0.25), tilt: rand(-0.06, 0.06), mix: 0, e: 0, delay: 0, hover: 0, showCover: false,
    dir: new THREE.Vector3(), burst: new THREE.Vector3(), gap: rand(0.01, 0.035),
  };
  mesh.userData.s = s;
  return s;
});
const meshes = shards.map(s => s.mesh);
const catShards = shards.filter(s => s.cat);

/* Décor du miroir intact : cadre, halo, reflet, fissures (disparaît au bris) */
const deco = new THREE.Group();
scene.add(deco);
const frameMat = new THREE.MeshPhysicalMaterial({ color: '#c9d2da', metalness: 1, roughness: 0.22, transparent: true });
const FT = 0.06;
[[W + 2 * FT, FT, 0, (H + FT) / 2], [W + 2 * FT, FT, 0, -(H + FT) / 2], [FT, H, (W + FT) / 2, 0], [FT, H, -(W + FT) / 2, 0]]
  .forEach(([w, h, x, y]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frameMat); b.position.set(x, y, 0.02); deco.add(b); });
function canvasTex(w, h, draw) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}
const fxMat = map => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const glowMat = fxMat(canvasTex(256, 256, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  r.addColorStop(0, 'rgba(170,195,220,.3)');
  r.addColorStop(1, 'rgba(170,195,220,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
}));
const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.6, H * 2), glowMat);
glow.position.z = -0.4;
deco.add(glow);
const bandTex = canvasTex(512, 4, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, w, 0);
  [[0, 0], [0.42, 0], [0.47, 0.2], [0.5, 0.04], [0.53, 0.28], [0.58, 0], [1, 0]].forEach(([o, a]) => l.addColorStop(o, `rgba(255,255,255,${a})`));
  g.fillStyle = l;
  g.fillRect(0, 0, w, h);
});
bandTex.center.set(0.5, 0.5);
bandTex.rotation = 0.45;
const bandMat = fxMat(bandTex);
const band = new THREE.Mesh(new THREE.PlaneGeometry(W, H), bandMat);
band.position.z = 0.05;
deco.add(band);

// Fissures = arêtes des éclats (sauf le bord du miroir), dessinées depuis le point d'impact.
const onBorder = (a, b) => (Math.abs(a.x - b.x) < 1e-6 && Math.abs(Math.abs(a.x) - W / 2) < 1e-6)
  || (Math.abs(a.y - b.y) < 1e-6 && Math.abs(Math.abs(a.y) - H / 2) < 1e-6);
const segs = polys.flatMap(p => p.map((a, i) => [a, p[(i + 1) % p.length]])).filter(([a, b]) => !onBorder(a, b));
const crackGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs.length * 6), 3));
const crackMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false });
const cracks = new THREE.LineSegments(crackGeo, crackMat);
cracks.position.z = 0.045;
deco.add(cracks);
// Poussière de verre : petits points brillants projetés à l'impact, retombent avec la gravité.
const SPARKS = touch ? 140 : 280;
const sparkGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
const sparkVel = new Float32Array(SPARKS * 3);
const sparkMat = new THREE.PointsMaterial({
  size: 0.045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  map: canvasTex(64, 64, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.25, 'rgba(220,240,255,.6)');
    r.addColorStop(1, 'rgba(220,240,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  }),
});
const sparks = new THREE.Points(sparkGeo, sparkMat);
sparks.frustumCulled = false;
scene.add(sparks);
let sparkT = -1;
function burstSparks(at) {
  const p = sparkGeo.attributes.position.array;
  for (let i = 0; i < SPARKS; i++) {
    p.set([at.x + rand(-0.2, 0.2), at.y + rand(-0.2, 0.2), 0.05], i * 3);
    sparkVel.set([rand(-3, 3), rand(-2, 3.5), rand(0.5, 5)], i * 3);
  }
  sparkT = 0;
}
function updateSparks(dt) {
  if (sparkT < 0) return;
  sparkT += dt;
  const p = sparkGeo.attributes.position.array;
  for (let i = 0; i < SPARKS * 3; i += 3) {
    sparkVel[i + 1] -= 5 * dt; // gravité
    for (let k = 0; k < 3; k++) { sparkVel[i + k] *= 0.985; p[i + k] += sparkVel[i + k] * dt; }
  }
  sparkGeo.attributes.position.needsUpdate = true;
  sparkMat.opacity = Math.max(0, 1 - sparkT / 1.6) * (0.6 + 0.4 * Math.random()); // scintillement
  if (sparkT > 1.6) { sparkT = -1; sparkMat.opacity = 0; }
}

function orderCracks(at) {
  const d = ([a, b]) => Math.hypot((a.x + b.x) / 2 - at.x, (a.y + b.y) / 2 - at.y);
  segs.sort((p, q) => d(p) - d(q));
  segs.forEach(([a, b], i) => crackGeo.attributes.position.array.set([a.x, a.y, 0, b.x, b.y, 0], i * 6));
  crackGeo.attributes.position.needsUpdate = true;
}

function layout() {
  const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), visW = visH * camera.aspect;
  const N = catShards.length, portrait = camera.aspect < 0.9;
  // Portrait (téléphone) : les éclats s'empilent. On garde de l'air entre eux pour le nom de chaque catégorie
  // (éclats plus petits que la case), on descend la colonne sous le menu et on aplatit l'arc
  // (sinon les éclats du haut et du bas reculent et rapetissent).
  const slot = portrait ? (visH * 0.78) / N : (visW * 0.82) / N;
  const size = Math.min(slot * (portrait ? 0.56 : 0.78), portrait ? visW * 0.56 : visH * 0.6);
  catShards.forEach((s, i) => {
    const o = (i + 0.5) * slot - (slot * N) / 2, u = N > 1 ? o / ((slot * (N - 1)) / 2) : 0; // u : -1..1
    // en arc : les éclats extérieurs reculent et se tournent vers le centre
    s.target.set(portrait ? 0 : o, portrait ? -o - visH * 0.03 : visH * 0.04, 0.4 - u * u * (portrait ? 0.5 : 1.4));
    s.ts = size / s.maxDim;
    s.size = size;
    s.tq.setFromEuler(new THREE.Euler(portrait ? -u * 0.12 : 0, portrait ? 0 : -u * 0.45, s.tilt));
  });
  shards.filter(s => !s.cat).forEach((s, i) => {
    const a = catShards[i % N], r = size * (0.5 + s.r * 0.4);
    // portrait : petits éclats étalés sur les côtés (il y a de la place en largeur, pas en hauteur)
    s.target.set(a.target.x + Math.cos(s.phase) * r * (portrait ? 1.3 : 1), a.target.y + Math.sin(s.phase) * r * (portrait ? 0.5 : 0.9), a.target.z + s.z - 0.4);
    s.ts = (size * (0.16 + s.r * 0.2)) / s.maxDim;
    s.tq.setFromEuler(new THREE.Euler(s.spin.x * 0.25, s.spin.y * 0.25, s.spin.z * 0.5));
  });
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  const need = Math.max(H / 0.68, W / 0.8 / camera.aspect); // hauteur visible pour que le miroir tienne
  camera.position.z = need / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.updateProjectionMatrix();
  layout();
}
addEventListener('resize', resize);
resize();

/* ---------- Animation bris / reconstruction ---------- */
const clock = new THREE.Clock();
const CRACK = reduced ? 0 : 0.35, DUR_OUT = reduced ? 0.01 : 2.4, DUR_IN = reduced ? 0.01 : 1.6;
const ease = x => 1 - (1 - x) ** 4; // départ brutal, longue fin ralentie
const qId = new THREE.Quaternion(), qTmp = new THREE.Quaternion(), eul = new THREE.Euler(), v = new THREE.Vector3(), a0 = new THREE.Vector3();
const mouse = new THREE.Vector2();
const hint = $('#hint');
let goal = 0, t0 = 0, hovered = null, crack = 0, lastMax = 0, sparked = true;
const impact = new THREE.Vector3();
let impactTime = -1;

/* Atmosphère : faisceaux de lumière volumétrique + poussière qui s'illumine en les traversant */
const uTime = { value: 0 };
const BEAM_SRC = new THREE.Vector3(-6, 7.5, -1.2), BEAM_DIR = new THREE.Vector3(0.55, -1, 0.05).normalize(), BEAM_TAN = 0.17;
key.position.set(BEAM_SRC.x, BEAM_SRC.y, 6); // la lumière principale vient du faisceau
function beam(src, dir, len, tan, opacity, target = scene) { // target : scène de l'accueil, ou celle de l'explorateur
  const geo = new THREE.ConeGeometry(len * tan, len, 48, 1, true).translate(0, -len / 2, 0); // sommet = source
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime, uOpacity: { value: opacity }, uColor: { value: new THREE.Color('#dde8ff') } },
    vertexShader: `varying float vY; varying float vEdge;
      void main() {
        vY = uv.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vEdge = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    // bords du cône transparents, s'efface près de la source et au loin, respire doucement
    fragmentShader: `uniform float uTime, uOpacity; uniform vec3 uColor; varying float vY; varying float vEdge;
      void main() {
        float a = pow(vEdge, 3.0) * smoothstep(0.0, 0.55, vY) * (1.0 - smoothstep(0.85, 1.0, vY));
        a *= 0.85 + 0.15 * sin(uTime * 0.5);
        gl_FragColor = vec4(uColor, a * uOpacity);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(src);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  target.add(m);
}
beam(BEAM_SRC, BEAM_DIR, 18, BEAM_TAN, 0.24);
beam(BEAM_SRC.clone().add(new THREE.Vector3(1.4, 0, 0.6)), BEAM_DIR.clone().add(new THREE.Vector3(0.12, 0, 0.04)).normalize(), 17, 0.08, 0.12);

const DUST = touch ? 260 : 650;
// 55 % de la poussière naît dans le faisceau (là où elle se voit), le reste flotte dans la pièce.
const dustPos = new Float32Array(DUST * 3);
const bu = new THREE.Vector3(0, 0, 1).cross(BEAM_DIR).normalize(), bv = BEAM_DIR.clone().cross(bu), dp = new THREE.Vector3();
for (let i = 0; i < DUST; i++) {
  if (i < DUST * 0.55) {
    const along = rand(4, 15), r = along * BEAM_TAN * Math.sqrt(Math.random()) * 0.8, a = rand(0, Math.PI * 2);
    dp.copy(BEAM_SRC).addScaledVector(BEAM_DIR, along).addScaledVector(bu, Math.cos(a) * r).addScaledVector(bv, Math.sin(a) * r);
  } else dp.set(rand(-8, 8), rand(-6, 6), rand(-3, 2.5));
  dp.toArray(dustPos, i * 3);
}
const dustGeo = new THREE.BufferGeometry()
  .setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  .setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: DUST }, Math.random), 1));
const dustMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime, uSrc: { value: BEAM_SRC }, uDir: { value: BEAM_DIR }, uTan: { value: BEAM_TAN },
    uImpact: { value: impact }, uImpactT: { value: -1 }, uScale: { value: renderer.getPixelRatio() },
  },
  vertexShader: `attribute float aSeed;
    uniform float uTime, uTan, uImpactT, uScale; uniform vec3 uSrc, uDir, uImpact;
    varying float vLight;
    void main() {
      vec3 p = position;
      float s = aSeed * 6.2831;
      p.x += sin(uTime * 0.08 + s * 3.0) * 0.6;
      p.z += cos(uTime * 0.07 + s * 2.0) * 0.4;
      p.y = mod(p.y - uTime * 0.04 * (0.4 + aSeed) + 6.0, 12.0) - 6.0; // tombe lentement, boucle
      if (uImpactT >= 0.0) { // souffle de l'impact, puis retour progressif
        vec3 d = p - uImpact;
        p += normalize(d + 1e-4) * (1.0 - exp(-uImpactT * 4.0)) * exp(-uImpactT * 0.35) * 1.8 * exp(-length(d) * 0.45);
      }
      vec3 v = p - uSrc;
      float along = dot(v, uDir);
      float rad = length(v - uDir * along), cone = max(along, 0.0) * uTan;
      vLight = 0.06 + 0.94 * (1.0 - smoothstep(cone * 0.45, cone, rad)) * step(0.0, along);
      vLight *= 0.6 + 0.4 * sin(uTime * (0.8 + aSeed * 2.0) + s * 10.0); // scintille
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_PointSize = (1.5 + aSeed * 3.5) * (0.8 + vLight * 0.6) * uScale * (9.0 / -mv.z);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `varying float vLight;
    void main() {
      float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vLight;
      gl_FragColor = vec4(1.0, 0.97, 0.92, a);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const dust = new THREE.Points(dustGeo, dustMat);
dust.frustumCulled = false;
scene.add(dust);
// Fond commun à tout le site : hors accueil, le même canvas ne dessine que la pièce (faisceaux + poussière),
// sans le miroir. Les pages (catégories, À propos, Contact, fiche projet) se posent dessus.
const bgScene = new THREE.Scene();
beam(BEAM_SRC, BEAM_DIR, 18, BEAM_TAN, 0.24, bgScene);
beam(BEAM_SRC.clone().add(new THREE.Vector3(1.4, 0, 0.6)), BEAM_DIR.clone().add(new THREE.Vector3(0.12, 0, 0.04)).normalize(), 17, 0.08, 0.12, bgScene);
const bgDust = new THREE.Points(dustGeo, dustMat);
bgDust.frustumCulled = false;
bgScene.add(bgDust);
function bgFrame() {
  clock.getDelta();
  uTime.value = clock.elapsedTime;
  dustMat.uniforms.uImpactT.value = -1;
  camera.position.x = camera.position.y = 0; // pas de secousse résiduelle
  renderer.render(bgScene, camera);
}
addEventListener('pointermove', e => mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));

function breakMirror(at = new THREE.Vector3()) {
  if (goal) return;
  goal = 1; t0 = clock.elapsedTime;
  orderCracks(at);
  impact.copy(at);
  sparked = reduced; // pas de poussière si l'utilisateur réduit les animations
  shards.forEach(s => {
    s.delay = CRACK + s.home.distanceTo(at) * 0.05;
    s.dir.subVectors(s.home, at).setZ(0);
    if (s.dir.lengthSq() < 1e-4) s.dir.set(rand(-1, 1), rand(-1, 1), 0);
    s.dir.normalize();
    s.burst.copy(s.home).addScaledVector(s.dir, rand(0.8, 1.8)).setZ(rand(1.5, 3)); // projeté vers l'écran
  });
  $('#hometext').classList.add('off');
}
function rebuild() {
  if (!goal) return;
  goal = 0; t0 = clock.elapsedTime;
  shards.forEach(s => { s.delay = Math.random() * 0.25; });
  $('#hometext').classList.remove('off');
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), now = clock.elapsedTime, el = now - t0;

  // Fissures : poussent depuis l'impact, puis se referment une fois le miroir recollé.
  if (goal) crack = CRACK ? Math.min(1, el / CRACK) : 1;
  else if (lastMax === 0) crack = Math.max(0, crack - dt / 0.8);
  const intact = 1 - Math.min(1, lastMax * 4);
  deco.visible = intact > 0;
  frameMat.opacity = glowMat.opacity = bandMat.opacity = intact;
  crackMat.opacity = crack * 0.85 * intact;
  crackGeo.setDrawRange(0, Math.ceil(segs.length * (goal ? crack : 1)) * 2);
  const bx = touch ? Math.sin(now * 0.35) * 0.55 : -mouse.x * 0.55 + mouse.y * 0.15; // reflet qui suit la souris
  bandTex.offset.x += (bx - bandTex.offset.x) * 0.08;
  if (goal && !sparked && el >= CRACK) { sparked = true; burstSparks(impact); impactTime = now; }
  updateSparks(dt);
  uTime.value = now;
  dustMat.uniforms.uImpactT.value = impactTime < 0 ? -1 : now - impactTime;
  const shake = goal &&!reduced && el > CRACK && el < CRACK + 0.25 ? (1 - (el - CRACK) / 0.25) * 0.08 : 0;
  camera.position.x = (Math.random() - 0.5) * shake;
  camera.position.y = (Math.random() - 0.5) * shake;

  lastMax = 0;
  for (const s of shards) {
    if (el >= s.delay) s.mix = THREE.MathUtils.clamp(s.mix + (goal ? dt / DUR_OUT : -dt / DUR_IN), 0, 1);
    s.hover += ((s === hovered ? 1 : 0) - s.hover) * 0.15;
    const e = (s.e = ease(s.mix)), arc = reduced ? 0 : Math.sin(Math.PI * e), m = s.mesh;
    const f = Math.sin(now * 0.6 + s.phase) * (s.cat ? 0.04 : 0.15) * e; // flottement
    // courbe départ (légèrement décalé par la fissure) → point de projection → place finale
    a0.copy(s.home).addScaledVector(s.dir, s.gap * crack);
    m.position.copy(a0).multiplyScalar((1 - e) ** 2).addScaledVector(s.burst, 2 * (1 - e) * e).addScaledVector(s.target, e * e);
    m.position.y += Math.sin(now * 0.8 + s.phase) * 0.05 * e;
    lastMax = Math.max(lastMax, e);
    m.quaternion.slerpQuaternions(qId, s.tq, e)
      .multiply(qTmp.setFromEuler(eul.set(s.spin.x * arc + f, s.spin.y * arc + f, s.spin.z * arc * 0.5)));
    m.scale.setScalar(THREE.MathUtils.lerp(1, s.ts, e) * (1 + s.hover * 0.06));
    if (!s.cat) continue;
    const cover = e > 0.5; // à mi-vol l'éclat montre le visuel de sa catégorie
    if (cover !== s.showCover) {
      s.showCover = cover;
      m.material[0].map = cover ? s.cover : photoTex;
      m.geometry.setAttribute('uv', cover ? s.coverUV : s.photoUV);
    }
    v.set(m.position.x, m.position.y - s.size * 0.5 - 0.15, m.position.z).project(camera);
    s.label.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translateX(-50%)`;
    s.label.classList.toggle('show', goal === 1 && e > 0.97);
    s.label.classList.toggle('on', s === hovered);
  }
  renderer.render(scene, camera);
}

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(e) {
  ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  return ray.intersectObjects(meshes, false)[0];
}
// Un éclat de catégorie est cliquable dès qu'il s'est détaché (fin de la fissure + 0,3 s),
// pas seulement à la fin de l'explosion : un visiteur pressé ne clique plus dans le vide.
// Le délai ignore aussi le clic qui vient de casser le miroir.
const catReady = s => goal && s?.cat && clock.elapsedTime - t0 > CRACK + 0.3;
canvas.addEventListener('pointermove', e => {
  const hit = pick(e);
  const s = hit?.object.userData.s;
  hovered = catReady(s) ? s : null;
  canvas.style.cursor = hovered || (!goal && hit) ? 'pointer' : '';
});
canvas.addEventListener('pointerdown', e => { const hit = pick(e); if (!goal && hit) breakMirror(hit.point); });
canvas.addEventListener('click', e => {
  const s = pick(e)?.object.userData.s;
  if (catReady(s)) location.hash = `#/c/${s.cat.id}`;
});
$('#brand').addEventListener('click', () => { if (document.body.classList.contains('is-home')) rebuild(); }); // ailleurs, le retour à l'accueil recolle déjà

/* ---------- Pages ---------- */
const page = $('#page');
const socials = () => `<ul class="socials">${site.socials.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`).join('')}</ul>`;
const fracture = '<div class="fracture" aria-hidden="true"></div>';
// Angles de coupe des cartes (accueil de secours sans 3D)
const CUTS = [24, 32, 20, 36, 28, 16];
const pad2 = n => String(n + 1).padStart(2, '0');

/* ---------- Formes d'éclats ----------
   Chaque projet a sa forme « naturelle » : 5 à 8 sommets autour d'une ellipse, rayons irréguliers.
   La graine vient du nom du projet : aléatoire, mais identique d'une visite à l'autre,
   et la même dans l'explorateur 3D et sur la fiche du projet. */
const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
const rng = seed => () => { // mulberry32
  seed = (seed + 0x6D2B79F5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
};
function shardShape(p) {
  const r = rng(hash(slug(p))), n = 5 + Math.floor(r() * 4), a0 = r() * Math.PI * 2, pts = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + ((k + (r() - 0.5) * 0.6) / n) * Math.PI * 2, rad = 0.78 + r() * 0.22; // décalage < 1/2 pas : l'ordre des sommets est conservé
    pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
  }
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  return pts.map(([x, y]) => [(x - x0) / w, (y - y0) / h]); // dans [0,1]², y vers le haut
}
const clipOf = pts => `polygon(${pts.map(([x, y]) => `${(x * 100).toFixed(1)}% ${((1 - y) * 100).toFixed(1)}%`).join(', ')})`;

/* ---------- Explorateur d'éclats (page catégorie) ----------
   Inspiré d'un portfolio WebGL où des objets flottent dans le noir : chaque projet est un éclat de miroir
   avec sa vignette, entouré de petits éclats qui flottent. Le projet actif vient au centre, encadré d'un viseur fin.
   On change de projet à la molette, au glissement, aux flèches ou par la liste. */
function catPage(id) {
  const cat = categories.find(c => c.id === id);
  if (!cat) return null;
  const P = cat.projects;
  if (no3d) return `<section class="cat"><h1>${t(cat.title)}</h1><p class="count">${P.length} ${t('projects')}</p>
    <div class="grid">${P.map((p, i) => `<button class="card" type="button" data-c="${cat.id}" data-i="${i}" style="--cut:${CUTS[i % CUTS.length]}px">
      <img src="${p.thumb}" alt="" loading="lazy"><span class="t"><span class="name">${t(p.title)}</span>${t(p.infos) ? `<span class="meta">${t(p.infos)}</span>` : ''}</span></button>`).join('')}</div></section>`;
  return `<section class="explorer" data-c="${cat.id}">
    <div class="ex-hud" aria-hidden="true"><div class="ex-ring"></div><div class="ex-frame"><span class="ex-tag"><b></b><span class="lbl"></span></span></div></div>
    <aside class="ex-side"><h1>${t(cat.title)}</h1><p class="lbl">${P.length} ${t('projects')}</p>
      <ol class="ex-list">${P.map((p, i) => `<li><button type="button" data-i="${i}"><span class="idx">${pad2(i)}</span>${t(p.title)}</button></li>`).join('')}</ol></aside>
    <footer class="ex-bar"><span class="lbl ex-count"></span><span class="lbl ex-hint">${t('exHint')}</span>
      <button class="sb-open" type="button" data-open>${t('openProject')} <span aria-hidden="true">→</span></button></footer>
  </section>`;
}

const EX = { items: [], pos: 0, target: 0, cur: -1, mx: 0, my: 0, running: false };
const SW = 3.2, SH = 2.4; // taille de l'éclat (4:3, comme les vignettes)
function initExplorer() {
  if (EX.renderer) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'ex-canvas';
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const sc = new THREE.Scene();
  sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  // Tranche verte du verre (comme le miroir de l'accueil), petits éclats argentés, reflet qui glisse
  EX.edgeMat = new THREE.MeshPhysicalMaterial({ color: '#4d8473', emissive: '#08181a', roughness: 0.1, clearcoat: 1, ior: 1.5 });
  EX.fragMat = new THREE.MeshPhysicalMaterial({ color: '#cfd6dc', metalness: 1, roughness: 0.16, side: THREE.DoubleSide });
  // Lumière : le système de l'accueil, réutilisé tel quel
  // · la double bande de reflet du miroir (bandTex), qui suit la souris
  // · les deux faisceaux volumétriques et la poussière qui s'allume en les traversant (même matériau)
  // · le halo derrière le miroir, et les lumières chaude (faisceau) et froide (contre-jour) pour la tranche
  EX.sheenMat = fxMat(bandTex);
  EX.sheenMat.opacity = 0.9;
  // (faisceaux et poussière : dessinés par le fond commun, derrière ce canvas transparent)
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(SW * 2.6, SH * 2.4), fxMat(glowMat.map)); // derrière l'éclat actif (toujours au centre)
  halo.position.z = -0.6;
  sc.add(halo, key.clone(), rim.clone());
  Object.assign(EX, { renderer: r, scene: sc, camera: cam, canvas, clock: new THREE.Clock(), loader: new THREE.TextureLoader(), ray: new THREE.Raycaster() });

  // Molette / pavé tactile : défilement continu, puis on se cale sur le projet le plus proche
  let snapT;
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    exTo(EX.target + d / 300, false);
    clearTimeout(snapT); snapT = setTimeout(() => exTo(Math.round(EX.target)), 140);
  }, { passive: false });
  // Glisser (souris ou doigt) ; un appui sans glissement = clic sur un éclat
  let drag = null;
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch {} drag = { y: e.clientY, t: EX.target, moved: false }; });
  canvas.addEventListener('pointermove', e => {
    const rc = canvas.getBoundingClientRect();
    EX.mx = ((e.clientX - rc.left) / rc.width) * 2 - 1; EX.my = -(((e.clientY - rc.top) / rc.height) * 2 - 1);
    if (drag) { // défilement vertical : on tire vers le haut pour le projet suivant
      const dy = e.clientY - drag.y;
      if (Math.abs(dy) > 6) drag.moved = true;
      if (drag.moved) exTo(drag.t - dy / Math.max(140, rc.height / 5), false);
    } else canvas.style.cursor = exHit(e) >= 0 ? 'pointer' : '';
  });
  canvas.addEventListener('pointerup', e => {
    if (!drag) return;
    const moved = drag.moved; drag = null;
    if (moved) return exTo(Math.round(EX.target));
    const i = exHit(e);
    if (i < 0) return;
    if (i === EX.cur) exOpen(i); else exTo(i);
  });
  canvas.addEventListener('pointercancel', () => { drag = null; exTo(Math.round(EX.target)); });
}
function exHit(e) {
  const rc = EX.canvas.getBoundingClientRect();
  EX.ray.setFromCamera(new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -(((e.clientY - rc.top) / rc.height) * 2 - 1)), EX.camera);
  const hit = EX.ray.intersectObjects(EX.items.filter(it => it.group.visible).map(it => it.mesh), false)[0];
  return hit ? hit.object.userData.i : -1;
}
function exTo(v, snap = true) {
  const n = EX.items.length;
  EX.target = Math.max(0, Math.min(n - 1, snap ? Math.round(v) : v));
}
function exOpen(i) {
  const host = page.querySelector('.explorer');
  if (!host) return;
  viaCard = true;
  location.hash = `#/c/${host.dataset.c}/${slug(categories.find(c => c.id === host.dataset.c).projects[i])}`;
}
function exBuild(cat) {
  EX.items.forEach(it => { EX.scene.remove(it.group); it.dispose(); });
  EX.items = cat.projects.map((p, i) => {
    const pts = shardShape(p), shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2((u - 0.5) * SW, (v - 0.5) * SH)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 1 });
    geo.translate(0, 0, -0.025);
    const ps = geo.attributes.position, uv = geo.attributes.uv; // vignette posée sur la face (cadrage 4:3 identique)
    for (let k = 0; k < ps.count; k++) uv.setXY(k, ps.getX(k) / SW + 0.5, ps.getY(k) / SH + 0.5);
    const tex = EX.loader.load(p.thumb);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const face = new THREE.MeshBasicMaterial({ map: tex });
    const mesh = new THREE.Mesh(geo, [face, EX.edgeMat]);
    mesh.userData.i = i;
    const sheenGeo = new THREE.ShapeGeometry(shape), sheen = new THREE.Mesh(sheenGeo, EX.sheenMat);
    const su = sheenGeo.attributes.uv, sp = sheenGeo.attributes.position; // UV 0..1 sur l'éclat : une seule bande de reflet
    for (let k = 0; k < sp.count; k++) su.setXY(k, sp.getX(k) / SW + 0.5, sp.getY(k) / SH + 0.5);
    sheen.position.z = 0.045;
    const group = new THREE.Group();
    group.add(mesh, sheen);
    // Petits éclats qui flottent autour, forme et orbite tirées de la même graine
    const r = rng(hash(slug(p)) ^ 0x9e3779b9), frags = [];
    for (let f = 0; f < 7; f++) {
      const s = 0.08 + r() * 0.22, m = 3 + Math.floor(r() * 2), fp = [];
      for (let k = 0; k < m; k++) { const a = (k / m + r() * 0.15) * Math.PI * 2; fp.push(new THREE.Vector2(Math.cos(a) * s * (0.6 + r() * 0.4), Math.sin(a) * s)); }
      const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(fp), { depth: 0.01, bevelEnabled: false }), EX.fragMat);
      fm.userData = { a: r() * Math.PI * 2, rad: 2 + r() * 0.8, sp: (0.08 + r() * 0.12) * (r() < 0.5 ? -1 : 1), z: (r() - 0.5) * 1.4, spin: r() * 2 };
      group.add(fm); frags.push(fm);
    }
    EX.scene.add(group);
    return { group, mesh, frags, tilt: (r() - 0.5) * 0.14,
      dispose() { geo.dispose(); sheenGeo.dispose(); tex.dispose(); face.dispose(); frags.forEach(f => f.geometry.dispose()); } };
  });
  EX.catId = cat.id;
}
function exResize() {
  const host = page.querySelector('.explorer');
  if (!host || !EX.renderer) return;
  const w = host.clientWidth, h = host.clientHeight, a = w / h, tan = Math.tan(THREE.MathUtils.degToRad(17.5));
  EX.renderer.setSize(w, h, false);
  EX.camera.aspect = a;
  // Recul : l'éclat actif tient en hauteur et en largeur (sur téléphone, c'est la largeur qui décide)
  EX.camera.position.set(a > 1.2 ? -1.1 : 0, 0.15, Math.max(SH * 2.1 / 2 / tan, (SW * (a > 1 ? 1.55 : 1.3)) / a / 2 / tan));
  EX.camera.updateProjectionMatrix();
  EX.spread = SH * (a < 1 ? 1.5 : 1.15); // écart vertical entre deux éclats (plus grand sur téléphone : le titre se place dessous)
}
// Après chaque affichage d'une page : si c'est une catégorie, on y installe la scène
function mountExplorer(i = 0) {
  const host = page.querySelector('.explorer');
  if (!host) { if (EX.running) { EX.renderer.setAnimationLoop(null); EX.running = false; } return; }
  initExplorer();
  if (EX.catId !== host.dataset.c) exBuild(categories.find(c => c.id === host.dataset.c));
  host.prepend(EX.canvas);
  EX.pos = EX.target = i; EX.cur = -1;
  exResize();
  EX.clock.getDelta();
  EX.renderer.setAnimationLoop(exFrame); EX.running = true;
}
addEventListener('resize', exResize);
const v3 = new THREE.Vector3();
function exFrame() {
  if (dlg.open) return; // fiche ouverte par-dessus : on ne dessine rien
  const dt = Math.min(EX.clock.getDelta(), 0.05), time = EX.clock.elapsedTime;
  EX.pos = reduced ? EX.target : EX.pos + (EX.target - EX.pos) * Math.min(1, dt * 5);
  EX.items.forEach((it, i) => {
    const d = i - EX.pos, ad = Math.abs(d), g = it.group, act = Math.max(0, 1 - ad * 2);
    g.visible = ad < 3.2;
    if (!g.visible) return;
    const bob = reduced ? 0 : Math.sin(time * 0.8 + i * 1.7) * 0.06;
    // défilement vertical : les voisins sont au-dessus et en dessous, reculés et basculés vers l'arrière
    g.position.set(d * 0.3, -d * EX.spread + bob, -ad * 2.2);
    g.rotation.set(d * 0.45 + EX.my * 0.1 * act, 0.12 + EX.mx * 0.16 * act - d * 0.08, it.tilt);
    g.scale.setScalar(1 - Math.min(ad, 2) * 0.17);
    it.frags.forEach(f => {
      const u = f.userData, a = u.a + (reduced ? 0 : time * u.sp);
      f.position.set(Math.cos(a) * u.rad * 1.15, Math.sin(a) * u.rad * 0.75, u.z + Math.sin(a * 2) * 0.3);
      f.rotation.set(u.spin + (reduced ? 0 : time * 0.4), u.spin * 2 + (reduced ? 0 : time * 0.3), 0);
    });
  });
  // Reflet : même règle que le miroir de l'accueil (suit la souris, dérive seul au toucher), décalé au défilement
  const bx = (touch ? Math.sin(time * 0.35) * 0.55 : -EX.mx * 0.55 + EX.my * 0.15) + EX.pos * 0.25;
  EX.sheenMat.map.offset.x += (bx - EX.sheenMat.map.offset.x) * 0.08;
  EX.renderer.render(EX.scene, EX.camera);
  exHud();
}
// Viseur : un cadre fin autour de l'éclat actif, un grand cercle discret, le titre au-dessus
function exHud() {
  const host = page.querySelector('.explorer');
  if (!host) return;
  const cur = Math.round(EX.pos), it = EX.items[cur];
  if (!it) return;
  if (cur !== EX.cur) {
    EX.cur = cur;
    const p = categories.find(c => c.id === host.dataset.c).projects[cur];
    host.querySelector('.ex-tag b').textContent = t(p.title);
    host.querySelector('.ex-tag .lbl').textContent = t(p.infos) || '';
    host.querySelector('.ex-count').textContent = `${pad2(cur)} / ${pad2(EX.items.length - 1)}`;
    host.querySelectorAll('.ex-list button').forEach((b, k) => b.toggleAttribute('aria-current', k === cur));
    host.querySelector('[data-open]').setAttribute('aria-label', `${t('openProject')} : ${t(p.title)}`);
  }
  const bb = it.mesh.geometry.boundingBox ?? (it.mesh.geometry.computeBoundingBox(), it.mesh.geometry.boundingBox);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let k = 0; k < 8; k++) {
    v3.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(it.mesh.matrixWorld).project(EX.camera);
    x0 = Math.min(x0, v3.x); x1 = Math.max(x1, v3.x); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y);
  }
  const w = host.clientWidth, h = host.clientHeight, pad = 14;
  const L = (x0 + 1) / 2 * w - pad, R = (x1 + 1) / 2 * w + pad, T = (1 - y1) / 2 * h - pad, B = (1 - y0) / 2 * h + pad;
  const hud = host.querySelector('.ex-hud'), fr = hud.querySelector('.ex-frame'), ring = hud.querySelector('.ex-ring');
  fr.style.transform = `translate(${L}px, ${T}px)`; fr.style.width = `${R - L}px`; fr.style.height = `${B - T}px`;
  const D = Math.hypot(R - L, B - T) * 1.15;
  ring.style.transform = `translate(${(L + R) / 2 - D / 2}px, ${(T + B) / 2 - D / 2}px)`; ring.style.width = ring.style.height = `${D}px`;
  hud.classList.toggle('on', Math.abs(EX.pos - EX.target) < 0.04 && Number.isInteger(EX.target));
}
const timeline = (key, items) => `<h2>${t(key)}</h2>${fracture}<ol class="timeline">${items.map(x => `
  <li><span class="period">${t(x.period)}</span><div><strong>${t(x.role)}</strong><span class="org">${x.org}</span></div></li>`).join('')}</ol>`;
const aboutPage = () => `<section class="about">
  <img class="portrait" src="${photoURL}" alt="${site.name}">
  <div><h1>${site.name}</h1><p class="subtitle">${t(site.title)} · ${site.location}</p>
    <p class="lead">${t(site.about)}</p>${socials()}
    ${timeline('experience', site.experience)}${timeline('education', site.education)}</div></section>`;
const contactPage = () => `<section>
  <h1>${t('contact')}</h1><p class="lead">${t('contactText')}</p>
  <a class="btn" href="mailto:${site.email}">${site.email}</a>${socials()}</section>`;

// Accueil de secours quand le miroir ne peut pas s'afficher.
const homeFallback = () => `<section><h1>${site.name}</h1><p class="subtitle">${t(site.title)}</p>
  <div class="grid">${categories.map((c, i) => `<a class="card" href="#/c/${c.id}" style="--cut:${CUTS[i % CUTS.length]}px">
    <img src="${c.cover || c.projects[0]?.thumb || ph(t(c.title), '#191c26')}" alt=""><span class="t"><span class="name">${t(c.title)}</span></span></a>`).join('')}</div></section>`;

// Adresse d'un projet : #/c/<catégorie>/<titre-en-minuscules>
const slug = p => (typeof p.title === 'string' ? p.title : p.title.fr).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
console.assert(slug({ title: 'Défi « Été » 2026' }) === 'defi-ete-2026', 'slug');
console.assert(shardShape({ title: 'Test' }).every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1), 'shardShape');

const parse = () => (location.hash.slice(1) || '/').split('/').slice(1);
function renderPage([a, b]) {
  const html = !a ? homeFallback() : a === 'c' ? catPage(b) : a === 'about' ? aboutPage() : a === 'contact' ? contactPage() : null;
  if (html === null) { location.hash = '#/'; return; }
  page.innerHTML = html;
  mountExplorer(Math.round(EX.target)); // page réaffichée (langue, photo absente) : l'explorateur garde son projet
}

function markNav() {
  const here = '#/' + parse().slice(0, 2).join('/');
  document.querySelectorAll('.nav nav a').forEach(l =>
    l.getAttribute('href') === here ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
}
let wasHome = null, shown = null;
function route() {
  const parts = parse(), home = !parts[0], key = parts.slice(0, 2).join('/');
  document.body.classList.toggle('is-home', home);
  page.hidden = home && !no3d;
  markNav();
  if (home && !no3d) {
    clock.getDelta();
    renderer.setAnimationLoop(frame);
    if (wasHome === false) setTimeout(rebuild, 350); // retour à l'accueil : le miroir se recolle
  } else {
    renderer.setAnimationLoop(bgFrame); // hors accueil : seulement la pièce éclairée, en fond de page
    if (key !== shown) { EX.target = 0; renderPage(parts); scrollTo(0, 0); } // ouvrir/fermer un projet ne recharge pas la liste
  }
  wasHome = home;
  shown = home && !no3d ? null : key;
  syncDetail(parts);
}
addEventListener('hashchange', route);

/* ---------- Verre au survol ---------- */
// Cartes et éclat d'en-tête pivotent légèrement vers le curseur, un reflet suit la souris (--gx/--gy).
// Souris uniquement (le toucher n'a pas de survol), et rien si l'utilisateur réduit les animations.
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduced) {
  let cur = null;
  const release = el => { el.style.transition = ''; el.style.transform = ''; };
  page.addEventListener('pointermove', e => {
    const el = e.target.closest('.card, .shard');
    if (el !== cur) { if (cur) release(cur); cur = el; }
    if (!el) return;
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const max = el.classList.contains('shard') ? 8 : 5;
    el.style.transition = 'transform 120ms ease-out'; // suit le pointeur avec un léger amorti
    el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * max).toFixed(2)}deg) rotateY(${((x - 0.5) * max).toFixed(2)}deg)`;
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
  });
  page.addEventListener('pointerleave', () => { if (cur) release(cur); cur = null; });
}

/* ---------- Détail d'un projet ---------- */
const dlg = $('#detail');
let cleanupViewer = null, viaCard = false;
page.addEventListener('click', e => {
  const item = e.target.closest('.ex-list button');
  if (item) return exTo(+item.dataset.i);
  if (e.target.closest('[data-open]')) return exOpen(EX.cur);
  const card = e.target.closest('button.card'); // accueil de secours sans 3D
  if (!card) return;
  viaCard = true;
  location.hash = `#/c/${card.dataset.c}/${slug(categories.find(x => x.id === card.dataset.c).projects[card.dataset.i])}`;
});
// Explorateur : flèches du clavier (Entrée ouvre le projet actif via le bouton « Voir le projet »)
addEventListener('keydown', e => {
  if (dlg.open || !page.querySelector('.explorer') || e.target.closest?.('input, textarea')) return;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (step) { e.preventDefault(); exTo(Math.round(EX.target) + step); }
});
// La fiche suit l'adresse : lien direct, bouton retour du navigateur ou du téléphone.
function syncDetail([a, b, s]) {
  const cat = a === 'c' && categories.find(c => c.id === b);
  const i = cat && s ? cat.projects.findIndex(p => slug(p) === s) : -1;
  if (i >= 0) {
    if (page.querySelector(`.explorer[data-c="${b}"]`)) EX.pos = EX.target = i; // au retour, l'explorateur montre ce projet
    if (!dlg.open || dlg.dataset.p !== `${b}/${s}`) openDetail(cat, i); // autre projet : on remplace la fiche
    return;
  }
  if (zoom.open) zoom.close();
  if (dlg.open) dlg.close();
  if (s && cat) history.replaceState(null, '', `#/c/${b}`); // projet inconnu : on reste sur la catégorie
}
// Galerie : un rendu et son wireframe (« X » et « X_Wireframe ») deviennent un seul visuel à comparer.
const WIRE = /_wireframe(\.\w+)$/i;
function gallery(p, imgs) {
  const wires = new Set(imgs.filter(u => WIRE.test(u)));
  const items = imgs.filter(u => !wires.has(u)).map(u => {
    const w = [...wires].find(x => x.replace(WIRE, '$1') === u);
    return w ? { render: u, wire: w } : { img: u };
  });
  const alt = k => `${t(p.title)}, ${t('image')} ${k + 1}/${items.length}`;
  return `<div class="gallery${items.length > 8 ? ' many' : ''}">${items.map((it, k) => it.img
    ? `<img src="${it.img}" alt="${alt(k)}" loading="lazy">`
    : `<div class="compare" style="--pos:50%">
        <img src="${it.render}" alt="${alt(k)}" loading="lazy" draggable="false">
        <img class="wire" src="${it.wire}" alt="" aria-hidden="true" loading="lazy" draggable="false">
        <span class="tag tag-l">${t('render')}</span><span class="tag tag-r">${t('wire')}</span>
        <span class="knob" role="slider" tabindex="0" aria-label="${t('render')} / ${t('wire')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"></span>
      </div>`).join('')}</div>`;
}
// Curseur avant/après : glisser (souris ou doigt, capture du pointeur) ou flèches du clavier.
function initCompare(el) {
  const knob = el.querySelector('.knob');
  const set = v => { v = Math.max(0, Math.min(100, v)); el.style.setProperty('--pos', v + '%'); knob.setAttribute('aria-valuenow', Math.round(v)); };
  const fromX = x => { const r = el.getBoundingClientRect(); set(((x - r.left) / r.width) * 100); };
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); fromX(e.clientX); });
  el.addEventListener('pointermove', e => { if (el.hasPointerCapture(e.pointerId)) fromX(e.clientX); });
  knob.addEventListener('keydown', e => {
    const step = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key];
    if (step == null) return;
    e.preventDefault(); e.stopPropagation(); // ne pas changer d'image dans le plein écran
    set(+knob.getAttribute('aria-valuenow') + step);
  });
}
function openDetail(cat, i) {
  const p = cat.projects[i];
  const imgs = p.images.length ? p.images : [1, 2].map(n => ph(`${t(p.title)} · ${n}`, '#1a1e28'));
  cleanupViewer?.(); cleanupViewer = null; // fiche remplacée sans être fermée
  dlg.dataset.p = `${cat.id}/${slug(p)}`;
  // Projets voisins dans la catégorie (en boucle) : on passe de l'un à l'autre sans refermer la fiche
  const n = cat.projects.length, prev = cat.projects[(i - 1 + n) % n], next = cat.projects[(i + 1) % n];
  const pnav = n > 1 ? `${fracture}<nav class="pnav" aria-label="${t('projects')}">
      <a href="#/c/${cat.id}/${slug(prev)}" data-step><span>${t('prevProject')}</span>${t(prev.title)}</a>
      <a href="#/c/${cat.id}/${slug(next)}" data-step><span>${t('nextProject')}</span>${t(next.title)}</a></nav>` : '';
  // En-tête plein cadre, même langage que l'étagère : image du projet floutée en fond, l'éclat incliné,
  // le titre en grand et des libellés à chasse fixe.
  dlg.innerHTML = `<div class="detail">
    <div class="d-bar"><span class="lbl">${t(cat.title)} <span class="d-count">${pad2(i)} / ${pad2(n - 1)}</span></span>
      <button class="close" type="button">${t('close')} <span aria-hidden="true">×</span></button></div>
    <header class="d-hero" style="--hero:url('${p.thumb}')">
      <div class="d-hero-bg" aria-hidden="true"></div>
      <div class="d-title"><h2 id="detail-title">${t(p.title)}</h2>${t(p.infos) ? `<p class="lbl">${t(p.infos)}</p>` : ''}</div>
      <div class="d-glass" style="--shape:${clipOf(shardShape(p))}" aria-hidden="true"><span class="glass-in"><img src="${p.thumb}" alt=""></span></div>
    </header>
    <div class="detail-body">${t(p.desc).split(/\n\s*\n/).map(x => `<p>${x}</p>`).join('')}
    ${p.model ? `<div class="viewer" data-loading="${t('loading')}"></div><p class="small">${t('model')}</p>` : ''}
    ${(v => v.length === 1
      ? `<video src="${v[0]}#t=0.5" controls playsinline preload="metadata"></video>` // aperçu tiré de la vidéo, pas de la vignette (déjà dans la galerie)
      // Plusieurs vidéos (shorts) : grille, chaque lecteur montre sa propre image (#t=0.5 évite un 1er plan noir)
      : `<div class="videos">${v.map(src => `<video src="${src}#t=0.5" controls playsinline preload="metadata"></video>`).join('')}</div>`
    )(p.videos ?? [])}
    ${gallery(p, imgs)}
    ${pnav}</div></div>`;
  dlg.setAttribute('aria-labelledby', 'detail-title');
  dlg.querySelector('.close').onclick = () => dlg.close();
  // replace : l'historique garde une seule entrée « fiche », le bouton retour ramène toujours à la catégorie
  dlg.querySelectorAll('[data-step]').forEach(a => a.onclick = e => { e.preventDefault(); location.replace(a.getAttribute('href')); });
  const first = dlg.querySelector('.gallery.many > img:first-child');
  if (first) first.onload = () => first.classList.toggle('wide', first.naturalWidth > first.naturalHeight);
  dlg.querySelectorAll('.compare').forEach(initCompare);
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  if (p.model) mountViewer(dlg.querySelector('.viewer'), p.model).then(c => (dlg.open ? (cleanupViewer = c) : c()))
    .catch(() => { dlg.querySelector('.viewer + .small')?.remove(); dlg.querySelector('.viewer')?.remove(); }); // pas de WebGL : la fiche reste lisible
}
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // clic sur le fond
dlg.addEventListener('close', () => {
  cleanupViewer?.(); cleanupViewer = null;
  const back = viaCard;
  viaCard = false;
  if (!parse()[2]) return; // déjà fermée par l'adresse (bouton retour)
  // Fermée par ×, Échap ou le fond : l'adresse revient à la catégorie.
  if (back) history.back(); else location.replace(`#/c/${parse()[1]}`);
});

// Plein écran : clic sur une image de la galerie ; flèches / boutons pour naviguer, clic ou Échap pour fermer.
const zoom = Object.assign(document.createElement('dialog'), { className: 'zoom' });
zoom.innerHTML = '<img alt=""><button class="zprev" type="button">‹</button><button class="znext" type="button">›</button>';
document.body.append(zoom);
let zs = [], zi = 0;
const showZoom = i => { zi = (i + zs.length) % zs.length; zoom.querySelector('img').src = zs[zi]; };
dlg.addEventListener('click', e => {
  const img = e.target.closest('.gallery > img'); // le curseur avant/après garde le clic pour lui
  if (!img) return;
  zs = [...dlg.querySelectorAll('.gallery > img')].map(i => i.src);
  zoom.classList.toggle('single', zs.length < 2);
  zoom.querySelector('.zprev').ariaLabel = t('prev');
  zoom.querySelector('.znext').ariaLabel = t('next');
  showZoom(zs.indexOf(img.src));
  zoom.showModal();
});
zoom.addEventListener('click', e => {
  if (e.target.closest('.zprev')) showZoom(zi - 1);
  else if (e.target.closest('.znext')) showZoom(zi + 1);
  else zoom.close();
});
zoom.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showZoom(zi - 1);
  if (e.key === 'ArrowRight') showZoom(zi + 1);
});

// Visionneuse 3D chargée seulement quand un projet a un modèle.
async function mountViewer(el, src) {
  const [{ OrbitControls }, { GLTFLoader }, { DRACOLoader }] = await Promise.all([
    import('three/addons/controls/OrbitControls.js'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/loaders/DRACOLoader.js')]);
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/draco/gltf/'));
  const obj = (await loader.loadAsync(src)).scene; // pendant ce temps, la zone vide affiche « Chargement… »
  // Cadrage : l'objet est centré et la caméra recule juste assez pour que sa sphère englobante tienne dans l'image.
  const box = new THREE.Box3().setFromObject(obj), radius = box.getSize(new THREE.Vector3()).length() / 2 || 1;
  obj.position.sub(box.getCenter(new THREE.Vector3()));
  const cam = new THREE.PerspectiveCamera(40, 1, radius / 100, radius * 100);
  const dist = radius / Math.sin(THREE.MathUtils.degToRad(20)) * 0.9; // 0.9 : la sphère est plus large que l'objet
  cam.position.set(0, 0.25, 1).setLength(dist);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  el.append(r.domElement);
  const sc = new THREE.Scene();
  sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  sc.add(obj);
  const ctl = new OrbitControls(cam, r.domElement);
  Object.assign(ctl, { enableDamping: true, autoRotate: !reduced, enablePan: false, minDistance: radius * 0.3, maxDistance: dist * 2.5 });
  const fit = () => { r.setSize(el.clientWidth, el.clientHeight, false); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit);
  ro.observe(el);
  fit();
  r.setAnimationLoop(() => { ctl.update(); r.render(sc, cam); });
  return () => { r.setAnimationLoop(null); ro.disconnect(); ctl.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); };
}

/* ---------- Textes, langue ---------- */
function renderText() {
  document.documentElement.lang = lang;
  document.title = `${site.name} · Portfolio`;
  $('#brand').textContent = site.name;
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  $('#navcats').innerHTML = categories.map(c => `<a href="#/c/${c.id}">${t(c.title)}</a>`).join(''); // accès direct, sans casser le miroir
  markNav();
  $('#lang').textContent = lang === 'fr' ? 'EN' : 'FR';
  $('#lang').setAttribute('aria-label', lang === 'fr' ? 'Switch to English' : 'Passer en français');
  hint.textContent = t(touch ? 'hintTouch' : 'hintHover');
  // Les noms sur les éclats doublent le menu : hors du parcours clavier et des lecteurs d'écran (sinon 3 liens invisibles)
  $('#labels').innerHTML = catShards.map(s => `<a class="label" href="#/c/${s.cat.id}" tabindex="-1" aria-hidden="true">${t(s.cat.title)}</a>`).join('');
  catShards.forEach((s, i) => { s.label = $('#labels').children[i]; });
  if (!document.body.classList.contains('is-home') || no3d) renderPage(parse());
}
$('#lang').addEventListener('click', () => { lang = lang === 'fr' ? 'en' : 'fr'; store('lang', lang); renderText(); });

renderText();
route();
