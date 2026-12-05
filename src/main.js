import * as THREE from 'three';
import { loadTex, makePaperMat, makePageEdgeMat } from './textures.js?v=8';
import { CHAPTER_META, buildChapter1, buildChapter2, buildChapter3, buildChapter4 } from './chapters3d.js?v=8';
import { sound } from './audio.js';

// =========================================================================
// CONSTANTS & FOUR-CHAPTER 3D POP-UP BOOK ENGINE
// =========================================================================
const PAGE_W = 5.4;
const PAGE_D = 7.2;
const SEGMENTS = 32;
const MAX_PAGE_T = 3; // 4 spreads: 0 = Ch.1, 1 = Ch.2, 2 = Ch.3, 3 = Ch.4

const DEFAULT_CAM = {
  azimuth: -0.44,
  polar: 0.68,
  radius: 19.2,
  targetY: 0.55,
};

const params = new URLSearchParams(window.location.search);
const initialMode = params.get('mode') === 'B' ? 'B' : 'A';
const skipCover = params.get('autostart') === '1';

const appState = {
  mode: initialMode,
  coverOpen: !skipCover,
  pageT: 0,
  targetPageT: 0,
  lastTurnDir: 1,
  isAnimatingTurn: false,
  isScrubbing: false,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  finaleShown: false,
  coachDismissed: false,
  camAzimuth: DEFAULT_CAM.azimuth,
  camPolar: DEFAULT_CAM.polar,
  camRadius: skipCover ? DEFAULT_CAM.radius : 23.4,
  goalAzimuth: DEFAULT_CAM.azimuth,
  goalPolar: DEFAULT_CAM.polar,
  goalRadius: DEFAULT_CAM.radius,
};

// =========================================================================
// DOM ELEMENTS
// =========================================================================
const coverScreenEl = document.getElementById('cover-screen');
const coverBgImgEl = document.getElementById('cover-bg-img');
const btnEnterBook = document.getElementById('btn-enter-book');

const hostEl = document.getElementById('canvas-host');
const sunlightGlowEl = document.getElementById('sunlight-glow');
const hudRootEl = document.getElementById('hud-root');
const hudKicker = document.getElementById('hud-kicker');
const hudTitle = document.getElementById('hud-title');
const hudPlace = document.getElementById('hud-place');
const hudTask = document.getElementById('hud-task');
const hudSeals = document.getElementById('hud-seals');
const hudStoryKicker = document.getElementById('hud-story-kicker');
const hudStory = document.getElementById('hud-story');
const pagerModeLabel = document.getElementById('pager-mode-label');
const pagerNumLabel = document.getElementById('pager-num-label');
const scrubberEl = document.getElementById('page-scrubber');
const tickEls = [
  document.getElementById('tick-0'),
  document.getElementById('tick-1'),
  document.getElementById('tick-2'),
  document.getElementById('tick-3'),
];

const coachBarEl = document.getElementById('coach-bar');
const btnCloseCoach = document.getElementById('btn-close-coach');

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnModeA = document.getElementById('btn-mode-a');
const btnModeB = document.getElementById('btn-mode-b');
const btnResetView = document.getElementById('btn-reset-view');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnMotion = document.getElementById('btn-motion');
const btnAudio = document.getElementById('btn-audio');
const btnMap = document.getElementById('btn-map');
const btnHelp = document.getElementById('btn-help');
const btnReadPage = document.getElementById('btn-read-page');
const btnReplay = document.getElementById('btn-replay');
const toastEl = document.getElementById('toast');

const storyDialog = document.getElementById('story-dialog');
const mapDialog = document.getElementById('map-dialog');
const helpDialog = document.getElementById('help-dialog');
const finaleDialog = document.getElementById('finale-dialog');

// Support offline base64 data URI injection for cover image when bundled over file://
if (window.__SHANHE_ASSETS__ && window.__SHANHE_ASSETS__['assets/maps/hero_cover_bg.webp'] && coverBgImgEl) {
  coverBgImgEl.src = window.__SHANHE_ASSETS__['assets/maps/hero_cover_bg.webp'];
}

function dismissCover() {
  if (!appState.coverOpen) return;
  appState.coverOpen = false;
  if (coverScreenEl) {
    coverScreenEl.classList.add('is-dismissed');
    setTimeout(() => {
      if (!appState.coverOpen && coverScreenEl) coverScreenEl.style.display = 'none';
    }, 580);
  }
  if (hudRootEl) hudRootEl.classList.remove('hud-hidden');
  appState.goalRadius = DEFAULT_CAM.radius;
  renderer.shadowMap.needsUpdate = true;
  if (!sound.muted) {
    sound.startBGM();
    sound.playPageTurn();
    syncAudioUI();
  }
}

if (skipCover) {
  if (coverScreenEl) {
    coverScreenEl.classList.add('is-dismissed');
    coverScreenEl.style.display = 'none';
  }
  if (hudRootEl) hudRootEl.classList.remove('hud-hidden');
}
if (btnEnterBook) {
  btnEnterBook.addEventListener('click', dismissCover);
}

function dismissCoach() {
  if (appState.coachDismissed) return;
  appState.coachDismissed = true;
  if (coachBarEl) coachBarEl.hidden = true;
}
if (btnCloseCoach) btnCloseCoach.addEventListener('click', dismissCoach);

// =========================================================================
// =========================================================================
// THREE.JS RENDERER, WARM MORNING SUNLIGHT, SOFT CONTACT SHADOWS & SUN-MOTES
// =========================================================================
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
hostEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.2, 100);

// High-key warm sky & honey-paper bounce light so shaded faces stay bright, warm & airy (never muddy or black!)
const hemiLight = new THREE.HemisphereLight(0xfff6e0, 0x8e8062, 1.14);
scene.add(hemiLight);

// Warm Golden Morning / Afternoon Sunlight (high studio angle for gentle, short miniature contact shadows!)
const sunLight = new THREE.DirectionalLight(0xffeec2, 1.56);
sunLight.position.set(-8.2, 16.2, 8.4);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 4.0;
sunLight.shadow.camera.far = 31;
sunLight.shadow.camera.left = -7.0;
sunLight.shadow.camera.right = 7.0;
sunLight.shadow.camera.top = 5.8;
sunLight.shadow.camera.bottom = -5.8;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.022;
scene.add(sunLight);

// Two reusable scene-level warm sunlight / lantern glow PointLights (fixed count = zero shader recompilations!)
const accentLight = new THREE.PointLight(0xffd27a, 0.55, 11.0, 1.4);
accentLight.position.set(-3.6, 2.4, -1.6);
scene.add(accentLight);

const secondaryLight = new THREE.PointLight(0xffbe58, 0.35, 10.0, 1.5);
secondaryLight.position.set(2.2, 1.8, -0.6);
scene.add(secondaryLight);

const fillLight = new THREE.DirectionalLight(0xfff3dc, 0.44);
fillLight.position.set(9.5, 8.5, -7.5);
scene.add(fillLight);

// Gentle, airy book drop-shadow on the sunlit emerald felt table (light 0.20 opacity, never harsh black!)
const deskMat = new THREE.ShadowMaterial({ opacity: 0.20 });
const deskShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), deskMat);
deskShadowPlane.rotation.x = -Math.PI / 2;
deskShadowPlane.position.y = -0.44;
deskShadowPlane.receiveShadow = true;
scene.add(deskShadowPlane);

// Floating Golden Sunlight Dust-Motes (阳光微尘光斑 drifting gently in the warm upper-left sunbeam!)
function buildGoldenSunMotes() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255, 252, 230, 1.0)');
  g.addColorStop(0.35, 'rgba(255, 226, 138, 0.65)');
  g.addColorStop(0.75, 'rgba(255, 198, 92, 0.16)');
  g.addColorStop(1.0, 'rgba(255, 190, 80, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    color: new THREE.Color(0xffe69c),
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const group = new THREE.Group();
  const motes = [];
  for (let i = 0; i < 20; i++) {
    const sp = new THREE.Sprite(mat);
    const bx = -5.8 + (i % 7) * 1.4 + (Math.random() - 0.5) * 0.7;
    const by = 1.15 + (i % 5) * 0.62 + Math.random() * 0.4;
    const bz = -3.4 + Math.floor(i / 7) * 2.0 + (Math.random() - 0.5) * 0.9;
    const sc = 0.085 + (i % 4) * 0.025;
    sp.position.set(bx, by, bz);
    sp.scale.set(sc, sc, 1);
    group.add(sp);
    motes.push({ sp, bx, by, bz, sc, phase: i * 0.83, speed: 0.55 + (i % 4) * 0.14 });
  }
  scene.add(group);
  return { group, mat, motes };
}
const sunMotes = buildGoldenSunMotes();

// =========================================================================
// TRUE 3D HARDCOVER BOOK BASE + 32-SEGMENT FLEXIBLE CURVED TURNING LEAF
// =========================================================================
const bookRoot = new THREE.Group();
scene.add(bookRoot);

const coverMat = makePaperMat('#d45d42', { roughness: 0.88, flat: false });
const coverLeft = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.34, 0.14, PAGE_D + 0.44), coverMat);
coverLeft.position.set(-(PAGE_W + 0.34) * 0.5 - 0.04, -0.36, 0);
coverLeft.castShadow = true;
coverLeft.receiveShadow = true;
bookRoot.add(coverLeft);

const coverRight = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.34, 0.14, PAGE_D + 0.44), coverMat);
coverRight.position.set((PAGE_W + 0.34) * 0.5 + 0.04, -0.36, 0);
coverRight.castShadow = true;
coverRight.receiveShadow = true;
bookRoot.add(coverRight);

const spineCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, PAGE_D + 0.46, 16), makePaperMat('#b84932', { flat: false }));
spineCyl.rotation.x = Math.PI / 2;
spineCyl.position.set(0, -0.37, 0);
spineCyl.castShadow = true;
bookRoot.add(spineCyl);

const ribShape = new THREE.Shape();
ribShape.moveTo(-0.22, 0);
ribShape.lineTo(0.22, 0);
ribShape.lineTo(0.24, -1.45);
ribShape.lineTo(0, -1.18);
ribShape.lineTo(-0.24, -1.45);
ribShape.closePath();
const ribGeo = new THREE.ShapeGeometry(ribShape);
ribGeo.rotateX(-Math.PI / 2);
const ribbon = new THREE.Mesh(ribGeo, makePaperMat('#cc3628', { side: THREE.DoubleSide, roughness: 0.78 }));
ribbon.position.set(0.06, -0.36, PAGE_D * 0.5 + 0.14);
ribbon.rotation.y = 0.06;
ribbon.castShadow = true;
bookRoot.add(ribbon);

const edgeMat = makePageEdgeMat();
const blockBodyMat = makePaperMat('#f2ead2', { flat: false });
const leftBlock = new THREE.Mesh(
  new THREE.BoxGeometry(PAGE_W, 0.30, PAGE_D),
  [edgeMat, edgeMat, blockBodyMat, blockBodyMat, edgeMat, edgeMat]
);
leftBlock.position.set(-PAGE_W * 0.5 - 0.01, -0.15, 0);
leftBlock.castShadow = true;
leftBlock.receiveShadow = true;
bookRoot.add(leftBlock);

const rightBlock = new THREE.Mesh(
  new THREE.BoxGeometry(PAGE_W, 0.30, PAGE_D),
  [edgeMat, edgeMat, blockBodyMat, blockBodyMat, edgeMat, edgeMat]
);
rightBlock.position.set(PAGE_W * 0.5 + 0.01, -0.15, 0);
rightBlock.castShadow = true;
rightBlock.receiveShadow = true;
bookRoot.add(rightBlock);

const gutterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.14, PAGE_D),
  new THREE.MeshBasicMaterial({ color: 0x3a2a18, transparent: true, opacity: 0.12, depthWrite: false })
);
gutterMesh.rotation.x = -Math.PI / 2;
gutterMesh.position.set(0, 0.011, 0);
bookRoot.add(gutterMesh);

// Load all 4 spreads' overhead floor maps + relief bump maps (?v=3 ensures clean pure-terrain maps load fresh)!
const mapTextures = [1, 2, 3, 4].map((n) => ({
  L: loadTex(`./assets/maps/ch${n}_left.webp?v=3`),
  R: loadTex(`./assets/maps/ch${n}_right.webp?v=3`),
  LFlip: n >= 2 ? loadTex(`./assets/maps/ch${n}_left.webp?v=3`, { flipX: true }) : null,
  bumpL: loadTex(`./assets/maps/ch${n}_left_bump.webp?v=3`, { linear: true }),
  bumpR: loadTex(`./assets/maps/ch${n}_right_bump.webp?v=3`, { linear: true }),
  bumpLFlip: n >= 2 ? loadTex(`./assets/maps/ch${n}_left_bump.webp?v=3`, { flipX: true, linear: true }) : null,
}));

const leftStaticMat = new THREE.MeshStandardMaterial({
  map: mapTextures[0].L,
  bumpMap: mapTextures[0].bumpL,
  bumpScale: 0.058,
  roughness: 0.84,
});
const rightStaticMat = new THREE.MeshStandardMaterial({
  map: mapTextures[0].R,
  bumpMap: mapTextures[0].bumpR,
  bumpScale: 0.058,
  roughness: 0.84,
});

const halfPageGeo = new THREE.PlaneGeometry(PAGE_W, PAGE_D);
halfPageGeo.rotateX(-Math.PI / 2);

const leftStaticPage = new THREE.Mesh(halfPageGeo, leftStaticMat);
leftStaticPage.position.set(-PAGE_W * 0.5, 0.006, 0);
leftStaticPage.receiveShadow = true;
bookRoot.add(leftStaticPage);

const rightStaticPage = new THREE.Mesh(halfPageGeo, rightStaticMat);
rightStaticPage.position.set(PAGE_W * 0.5, 0.006, 0);
rightStaticPage.receiveShadow = true;
bookRoot.add(rightStaticPage);

function createTurningLeafGeometry() {
  const geo = new THREE.BufferGeometry();
  const cols = SEGMENTS + 1;
  const positions = new Float32Array(cols * 2 * 3);
  const uvs = new Float32Array(cols * 2 * 2);
  const indices = [];

  for (let i = 0; i < cols; i++) {
    const u = i / SEGMENTS;
    const idx0 = i * 2;
    positions[idx0 * 3 + 0] = u * PAGE_W;
    positions[idx0 * 3 + 1] = 0.020;
    positions[idx0 * 3 + 2] = -PAGE_D * 0.5;
    uvs[idx0 * 2 + 0] = u;
    uvs[idx0 * 2 + 1] = 1;

    const idx1 = i * 2 + 1;
    positions[idx1 * 3 + 0] = u * PAGE_W;
    positions[idx1 * 3 + 1] = 0.020;
    positions[idx1 * 3 + 2] = PAGE_D * 0.5;
    uvs[idx1 * 2 + 0] = u;
    uvs[idx1 * 2 + 1] = 0;

    if (i < SEGMENTS) {
      const a = idx0, b = idx1, c = idx0 + 2, d = idx1 + 2;
      indices.push(a, b, d, a, d, c);
    }
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const LEAF_HALF_THICK = 0.0045;
const leafFrontGeo = createTurningLeafGeometry();
const leafBackGeo = createTurningLeafGeometry();
const leafFrontMat = new THREE.MeshStandardMaterial({
  map: mapTextures[0].R,
  bumpMap: mapTextures[0].bumpR,
  bumpScale: 0.054,
  roughness: 0.84,
  side: THREE.FrontSide,
});
const leafBackMat = new THREE.MeshStandardMaterial({
  map: mapTextures[1].LFlip,
  bumpMap: mapTextures[1].bumpLFlip,
  bumpScale: 0.054,
  roughness: 0.84,
  side: THREE.BackSide,
});

const turningLeafGroup = new THREE.Group();
const leafFrontMesh = new THREE.Mesh(leafFrontGeo, leafFrontMat);
// Disable castShadow on the giant turning sheet so it NEVER casts a black eclipse wall across the book!
leafFrontMesh.castShadow = false;
leafFrontMesh.receiveShadow = true;
const leafBackMesh = new THREE.Mesh(leafBackGeo, leafBackMat);
leafBackMesh.castShadow = false;
leafBackMesh.receiveShadow = true;
turningLeafGroup.add(leafFrontMesh, leafBackMesh);
turningLeafGroup.visible = false;
bookRoot.add(turningLeafGroup);

// Subtle soft paper-crease shade strip right along the spine during page turns
const underLeafShadeMat = new THREE.MeshBasicMaterial({
  color: 0x3b2a16,
  transparent: true,
  opacity: 0.0,
  depthWrite: false,
});
const underLeafShadeMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.6, PAGE_D), underLeafShadeMat);
underLeafShadeMesh.rotation.x = -Math.PI / 2;
underLeafShadeMesh.position.set(0.35, 0.010, 0);
bookRoot.add(underLeafShadeMesh);

const leafCurve = new Array(SEGMENTS + 1).fill(null).map(() => ({ x: 0, y: 0.016, phi: 0, curv: 0 }));

function updateTurningLeafCurve(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const easedSpine = clamped * clamped * (3 - 2 * clamped);
  const spinePhi = easedSpine * Math.PI;
  const sinT = Math.sin(clamped * Math.PI);
  // Natural supple page curl: outer edge lifts gently first, then floats smoothly onto left page
  const curl = sinT * 0.24 * Math.cos(clamped * Math.PI);
  const du = PAGE_W / SEGMENTS;

  let curX = 0;
  let curY = 0.016;
  const frontAttr = leafFrontGeo.attributes.position;
  const backAttr = leafBackGeo.attributes.position;
  const frontNorm = leafFrontGeo.attributes.normal;
  const backNorm = leafBackGeo.attributes.normal;

  const nx0 = -Math.sin(spinePhi);
  const ny0 = Math.cos(spinePhi);
  leafCurve[0].x = curX;
  leafCurve[0].y = curY;
  leafCurve[0].phi = spinePhi;
  leafCurve[0].curv = 0;

  frontAttr.setXYZ(0, curX + nx0 * LEAF_HALF_THICK, curY + ny0 * LEAF_HALF_THICK, -PAGE_D * 0.5);
  frontAttr.setXYZ(1, curX + nx0 * LEAF_HALF_THICK, curY + ny0 * LEAF_HALF_THICK, PAGE_D * 0.5);
  backAttr.setXYZ(0, curX - nx0 * LEAF_HALF_THICK, curY - ny0 * LEAF_HALF_THICK, -PAGE_D * 0.5);
  backAttr.setXYZ(1, curX - nx0 * LEAF_HALF_THICK, curY - ny0 * LEAF_HALF_THICK, PAGE_D * 0.5);
  frontNorm.setXYZ(0, nx0, ny0, 0);
  frontNorm.setXYZ(1, nx0, ny0, 0);
  backNorm.setXYZ(0, nx0, ny0, 0);
  backNorm.setXYZ(1, nx0, ny0, 0);

  let prevPhi = spinePhi;
  for (let i = 1; i <= SEGMENTS; i++) {
    const frac = (i - 0.5) / SEGMENTS;
    const phi = Math.max(0.0, Math.min(Math.PI, spinePhi + curl * Math.pow(frac, 1.1) - sinT * 0.14 * frac));
    const archExtra = sinT * 0.11 * Math.sin(frac * Math.PI);
    curX += du * Math.cos(phi);
    curY += du * Math.sin(phi) + archExtra * du * 0.35;

    const curv = Math.abs(phi - prevPhi) / du;
    prevPhi = phi;

    leafCurve[i].x = curX;
    leafCurve[i].y = curY;
    leafCurve[i].phi = phi;
    leafCurve[i].curv = curv;

    const nx = -Math.sin(phi);
    const ny = Math.cos(phi);
    frontAttr.setXYZ(i * 2, curX + nx * LEAF_HALF_THICK, curY + ny * LEAF_HALF_THICK, -PAGE_D * 0.5);
    frontAttr.setXYZ(i * 2 + 1, curX + nx * LEAF_HALF_THICK, curY + ny * LEAF_HALF_THICK, PAGE_D * 0.5);
    backAttr.setXYZ(i * 2, curX - nx * LEAF_HALF_THICK, curY - ny * LEAF_HALF_THICK, -PAGE_D * 0.5);
    backAttr.setXYZ(i * 2 + 1, curX - nx * LEAF_HALF_THICK, curY - ny * LEAF_HALF_THICK, PAGE_D * 0.5);
    frontNorm.setXYZ(i * 2, nx, ny, 0);
    frontNorm.setXYZ(i * 2 + 1, nx, ny, 0);
    backNorm.setXYZ(i * 2, nx, ny, 0);
    backNorm.setXYZ(i * 2 + 1, nx, ny, 0);
  }
  frontAttr.needsUpdate = true;
  backAttr.needsUpdate = true;
  frontNorm.needsUpdate = true;
  backNorm.needsUpdate = true;
}

function sampleLeafAt(uDist) {
  const f = Math.max(0, Math.min(1, uDist / PAGE_W)) * SEGMENTS;
  const i0 = Math.floor(f);
  const i1 = Math.min(SEGMENTS, i0 + 1);
  const lt = f - i0;
  const a = leafCurve[i0];
  const b = leafCurve[i1];
  return {
    x: a.x + (b.x - a.x) * lt,
    y: a.y + (b.y - a.y) * lt,
    phi: a.phi + (b.phi - a.phi) * lt,
    curv: a.curv + (b.curv - a.curv) * lt,
  };
}

function computeLeafClearanceY(baseX, radius) {
  const pad = 0.14;
  const xMin = baseX >= 0 ? Math.max(0.10, baseX - radius - pad) : (baseX - radius - pad);
  const xMax = baseX < 0 ? Math.min(-0.10, baseX + radius + pad) : (baseX + radius + pad);
  if (xMin >= xMax) return Infinity;
  let minY = Infinity;
  for (let i = 0; i < SEGMENTS; i++) {
    const a = leafCurve[i];
    const b = leafCurve[i + 1];
    const segMin = Math.min(a.x, b.x);
    const segMax = Math.max(a.x, b.x);
    if (segMax < xMin || segMin > xMax) continue;
    const dx = b.x - a.x;
    if (Math.abs(dx) < 1e-5) {
      minY = Math.min(minY, a.y, b.y);
    } else {
      const o0 = Math.max(xMin, segMin);
      const o1 = Math.min(xMax, segMax);
      const t0 = (o0 - a.x) / dx;
      const t1 = (o1 - a.x) / dx;
      const y0 = a.y + (b.y - a.y) * t0;
      const y1 = a.y + (b.y - a.y) * t1;
      minY = Math.min(minY, y0, y1);
    }
  }
  return minY;
}

// =========================================================================
// BUILD ALL 4 CHAPTERS & DUAL-MODE HOT SWAPPER
// =========================================================================
let ch1 = buildChapter1(appState.mode);
let ch2 = buildChapter2(appState.mode);
let ch3 = buildChapter3(appState.mode);
let ch4 = buildChapter4(appState.mode);
let chapters = [ch1, ch2, ch3, ch4];
chapters.forEach((c) => bookRoot.add(c.root));

function syncModeButtons() {
  if (btnModeA) btnModeA.classList.toggle('active', appState.mode === 'A');
  if (btnModeB) btnModeB.classList.toggle('active', appState.mode === 'B');
}
syncModeButtons();

function switchMode(nextMode) {
  if (nextMode !== 'A' && nextMode !== 'B') return;
  if (nextMode === appState.mode) return;

  const savedStates = chapters.map((c) => ({ ...c.state }));
  activeDrag = null;
  hostEl.classList.remove('dragging');

  chapters.forEach((c) => bookRoot.remove(c.root));
  appState.mode = nextMode;
  ch1 = buildChapter1(appState.mode);
  ch2 = buildChapter2(appState.mode);
  ch3 = buildChapter3(appState.mode);
  ch4 = buildChapter4(appState.mode);
  chapters = [ch1, ch2, ch3, ch4];
  chapters.forEach((c, idx) => {
    c.restoreState(savedStates[idx]);
    bookRoot.add(c.root);
  });

  syncModeButtons();
  applyBookTurnState(appState.pageT);
  syncHUD();

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('mode', appState.mode);
    window.history.replaceState(null, '', url);
  } catch { /* ignore on file:// */ }

  sound.playFlapOpen(true);
  showToast(
    appState.mode === 'A'
      ? '已切换至「真三维微缩」（立体雕塑造景 + 动态暖光）'
      : '已切换至「白边纸雕」（博物馆奶油白卡纸层叠剧场）',
    2400
  );
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function paperPop(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return Math.min(1.04, u + Math.sin(u * Math.PI) * 0.08);
}

function applyItemFold(item, openAmt, leafSample = null, isBackFace = false) {
  const vis = openAmt > 0.02;
  item.pivot.visible = vis;
  if (!vis) return;

  // Use ZYX order so local X-hinge folds flat ON the page surface BEFORE Z-tilt aligns with the curved leaf!
  item.pivot.rotation.order = 'ZYX';

  if (leafSample) {
    const nx = isBackFace ? Math.sin(leafSample.phi) : -Math.sin(leafSample.phi);
    const ny = isBackFace ? -Math.cos(leafSample.phi) : Math.cos(leafSample.phi);
    const sagLift = isBackFace ? Math.min(0.06, 0.4 * item.radius * item.radius * leafSample.curv) : 0;
    const off = LEAF_HALF_THICK + 0.012 + sagLift;
    item.pivot.position.set(leafSample.x + nx * off, leafSample.y + ny * off, item.baseZ);
    item.pivot.rotation.z = isBackFace ? (leafSample.phi - Math.PI) : leafSample.phi;
  } else {
    item.pivot.position.set(item.baseX, 0.015, item.baseZ);
    item.pivot.rotation.z = 0;
  }

  if (item.isFlatDecal) {
    item.pivot.scale.set(1, 1, 1);
    item.pivot.rotation.x = 0;
    return;
  }

  const a = Math.max(0, Math.min(1, openAmt));
  const inwardDir = item.baseZ < -1.45 ? 1 : -1;

  if (item.obj.userData && typeof item.obj.userData.applyFold === 'function') {
    item.pivot.scale.set(1, 1, 1);
    item.pivot.rotation.x = 0;
    item.obj.userData.applyFold(a, inwardDir);
    return;
  }

  // Thin rear horizon backdrops (hills, sun, moon, clouds, crane) & low turntables retract cleanly into their slot
  if (item.baseZ < -2.70 || item.height < 0.46) {
    item.pivot.scale.set(1, Math.max(0.01, a), 1);
    item.pivot.rotation.x = 0;
    return;
  }

  // Compact accordion V-pleat for 3D buildings, trees & bushes: folds neatly within its own stone pad!
  const closeT = 1 - a;
  const smoothA = a * a * (3 - 2 * a);
  item.pivot.scale.set(0.82 + 0.18 * a, Math.max(0.02, smoothA), 0.45 + 0.55 * a);
  item.pivot.rotation.x = closeT * 0.58 * inwardDir;
}

// Generalized Continuous 4-Spread Page-Turn Solver (pageT in [0, 3])
function applyBookTurnState(rawPageT) {
  const totalT = Math.max(0, Math.min(MAX_PAGE_T, rawPageT));
  const seg = Math.min(MAX_PAGE_T - 1, Math.floor(totalT));
  const localT = totalT - seg;
  const turning = localT > 0.002 && localT < 0.998;

  // Hide inactive spreads cleanly
  chapters.forEach((c, idx) => {
    const activePair = idx === seg || idx === seg + 1;
    c.root.visible = activePair;
    if (!activePair && c.pullTabGroup) c.pullTabGroup.visible = false;
  });

  const texA = mapTextures[seg];
  const texB = mapTextures[seg + 1];

  if (localT <= 0.002) {
    leftStaticMat.map = texA.L;
    leftStaticMat.bumpMap = texA.bumpL;
    rightStaticMat.map = texA.R;
    rightStaticMat.bumpMap = texA.bumpR;
    turningLeafGroup.visible = false;
    underLeafShadeMat.opacity = 0;
  } else if (localT >= 0.998) {
    leftStaticMat.map = texB.L;
    leftStaticMat.bumpMap = texB.bumpL;
    rightStaticMat.map = texB.R;
    rightStaticMat.bumpMap = texB.bumpR;
    turningLeafGroup.visible = false;
    underLeafShadeMat.opacity = 0;
  } else {
    leftStaticMat.map = texA.L;
    leftStaticMat.bumpMap = texA.bumpL;
    rightStaticMat.map = texB.R;
    rightStaticMat.bumpMap = texB.bumpR;
    leafFrontMat.map = texA.R;
    leafFrontMat.bumpMap = texA.bumpR;
    leafBackMat.map = texB.LFlip;
    leafBackMat.bumpMap = texB.bumpLFlip;
    turningLeafGroup.visible = true;
    updateTurningLeafCurve(localT);
    const sinTurn = Math.sin(localT * Math.PI);
    underLeafShadeMat.opacity = 0.16 * sinTurn;
    underLeafShadeMesh.position.x = (0.5 - localT) * 1.6;
  }
  if (!turning) {
    renderer.shadowMap.needsUpdate = true;
  }

  const chA = chapters[seg];
  const chB = chapters[seg + 1];

  // Spread A folding down cleanly BEFORE the curved leaf sweeps across
  chA.leftPopups.visible = localT < 0.50;
  chA.rightPopups.visible = localT < 0.26;
  if (chA.pullTabGroup) chA.pullTabGroup.visible = localT <= 0.02;

  for (const item of chA.items) {
    if (item.isSpineBridge) {
      const openAmt = localT <= 0.002 ? 1.0 : smoothstep(0.18, 0.0, localT);
      applyItemFold(item, openAmt, null, false);
    } else if (item.side === 'left') {
      const uFrac = Math.min(1, item.u / PAGE_W);
      const foldEnd = 0.38 + uFrac * 0.10;
      const foldStart = 0.04 + uFrac * 0.06;
      const openAmt = localT <= 0.002 ? 1.0 : smoothstep(foldEnd, foldStart, localT);
      applyItemFold(item, openAmt, null, false);
    } else {
      const sample = turning ? sampleLeafAt(item.u) : null;
      const openAmt = item.isFlatDecal
        ? (localT < 0.45 ? 1.0 : 0.0)
        : (localT <= 0.002 ? 1.0 : smoothstep(0.24, 0.0, localT));
      applyItemFold(item, openAmt, sample, false);
    }
  }
  if (!turning && localT <= 0.002) {
    chA.leftPopups.visible = true;
    chA.rightPopups.visible = true;
    chB.root.visible = false;
  }

  // Spread B unfolding crisply AFTER the curved leaf clears each zone
  if (localT > 0.002) {
    chB.root.visible = true;
    chB.rightPopups.visible = localT > 0.26;
    chB.leftPopups.visible = localT > 0.72;
    if (chB.pullTabGroup) chB.pullTabGroup.visible = localT >= 0.96;

    for (const item of chB.items) {
      if (item.isSpineBridge) {
        const openAmt = localT >= 0.998 ? 1.0 : paperPop(smoothstep(0.82, 0.99, localT));
        applyItemFold(item, openAmt, null, false);
      } else if (item.side === 'right') {
        if (item.isFlatDecal) {
          const openAmt = localT >= 0.998 || localT > 0.55 ? 1.0 : 0.0;
          applyItemFold(item, openAmt, null, false);
        } else {
          const uFrac = Math.min(1, item.u / PAGE_W);
          const riseStart = 0.30 + uFrac * 0.14;
          const riseEnd = 0.72 + uFrac * 0.18;
          const openAmt = localT >= 0.998 ? 1.0 : paperPop(smoothstep(riseStart, riseEnd, localT));
          applyItemFold(item, openAmt, null, false);
        }
      } else {
        const sample = turning ? sampleLeafAt(item.u) : null;
        const openAmt = localT >= 0.998 ? 1.0 : paperPop(smoothstep(0.74, 1.0, localT));
        applyItemFold(item, openAmt, sample, true);
      }
    }
  }
  if (!turning && localT >= 0.998) {
    chA.root.visible = false;
  }

  // HUD mid-turn readout (keep HUD steady during normal clicks; only dim if manually holding scrubber)
  const midTurn = localT > 0.06 && localT < 0.94;
  hudRootEl.classList.toggle('hud-turning', midTurn && appState.isScrubbing);
  if (midTurn) {
    const pct = Math.round(localT * 100);
    pagerModeLabel.textContent = `书页翻折中 · ${pct}%`;
    const fromN = appState.lastTurnDir >= 0 ? seg + 1 : seg + 2;
    const toN = appState.lastTurnDir >= 0 ? seg + 2 : seg + 1;
    pagerNumLabel.textContent = `0${fromN} → 0${toN}`;
  } else {
    pagerModeLabel.textContent = '翻页进度 · 桌面可旋转';
    const curCh = Math.round(totalT);
    pagerNumLabel.textContent = `0${curCh + 1} / 04`;
  }
  if (!appState.isScrubbing) {
    scrubberEl.value = Math.round(totalT * 100);
  }
}

// =========================================================================
// CHAPTER-ADAPTIVE 3D AMBIENT PARTICLES (Petals / Harvest Gold / Bamboo Jade / Lantern Sparks)
// =========================================================================
const pShape = new THREE.Shape();
pShape.moveTo(0, 0.085);
pShape.lineTo(0.052, 0);
pShape.lineTo(0, -0.075);
pShape.lineTo(-0.052, 0);
pShape.closePath();
const petalGeo = new THREE.ShapeGeometry(pShape);
const petalMatA = new THREE.MeshBasicMaterial({ color: 0xf4a5b8, side: THREE.DoubleSide, transparent: true, opacity: 0.86 });
const petalMatB = new THREE.MeshBasicMaterial({ color: 0xfad2dc, side: THREE.DoubleSide, transparent: true, opacity: 0.80 });
const petals3D = [];
for (let i = 0; i < 18; i++) {
  const m = new THREE.Mesh(petalGeo, i % 2 === 0 ? petalMatA : petalMatB);
  m.position.set((Math.random() - 0.5) * 10, 0.6 + Math.random() * 3.8, (Math.random() - 0.5) * 6.5);
  m.userData = {
    vx: 0.22 + Math.random() * 0.24,
    vy: -0.24 - Math.random() * 0.20,
    vz: (Math.random() - 0.5) * 0.16,
    phase: Math.random() * Math.PI * 2,
  };
  scene.add(m);
  petals3D.push(m);
}

const SUN_MOODS = ['spring', 'harvest', 'bamboo', 'moonlight'];
const CHAPTER_ATMOS = [
  {
    sun: new THREE.Color(0xfff0c4),
    sunPos: new THREE.Vector3(-8.2, 16.2, 8.4),
    sunInt: 1.56,
    hemiSky: new THREE.Color(0xfff7e2),
    hemiGnd: new THREE.Color(0x8e8062),
    hemiInt: 1.14,
    fillCol: new THREE.Color(0xfff3dc),
    fillInt: 0.44,
    moteCol: new THREE.Color(0xffea9f),
    moteOp: 0.65,
    pA: new THREE.Color(0xf4a5b8),
    pB: new THREE.Color(0xfad2dc),
    upDrift: false,
  },
  {
    sun: new THREE.Color(0xffe8ae),
    sunPos: new THREE.Vector3(-8.6, 15.8, 8.0),
    sunInt: 1.66,
    hemiSky: new THREE.Color(0xfff5d8),
    hemiGnd: new THREE.Color(0x9a8458),
    hemiInt: 1.16,
    fillCol: new THREE.Color(0xfff0d2),
    fillInt: 0.44,
    moteCol: new THREE.Color(0xffe084),
    moteOp: 0.74,
    pA: new THREE.Color(0xf5cf6b),
    pB: new THREE.Color(0xffeaa8),
    upDrift: false,
  },
  {
    sun: new THREE.Color(0xf2fbe0),
    sunPos: new THREE.Vector3(-8.0, 16.4, 8.2),
    sunInt: 1.48,
    hemiSky: new THREE.Color(0xf0faec),
    hemiGnd: new THREE.Color(0x6e8572),
    hemiInt: 1.06,
    fillCol: new THREE.Color(0xdcf5e8),
    fillInt: 0.42,
    moteCol: new THREE.Color(0xe6fcca),
    moteOp: 0.56,
    pA: new THREE.Color(0x8be0b0),
    pB: new THREE.Color(0xd2f7d8),
    upDrift: false,
  },
  {
    sun: new THREE.Color(0xd4e2ff),
    sunPos: new THREE.Vector3(-7.8, 16.5, 8.0),
    sunInt: 0.96,
    hemiSky: new THREE.Color(0x9fb8e8),
    hemiGnd: new THREE.Color(0x4c5875),
    hemiInt: 0.80,
    fillCol: new THREE.Color(0xffdfa6),
    fillInt: 0.36,
    moteCol: new THREE.Color(0xffd884),
    moteOp: 0.62,
    pA: new THREE.Color(0xffbe4f),
    pB: new THREE.Color(0xffe596),
    upDrift: true,
  },
];

// =========================================================================
// DIALOGS (MWG light-dismiss-a-dialog COMPLIANT) & HUD
// =========================================================================
[storyDialog, mapDialog, helpDialog, finaleDialog].forEach((dlg) => {
  if (!dlg) return;
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dlg.addEventListener('click', (event) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );
      if (isDialogContent) return;
      dlg.close();
    });
  }
});

function openModal(dlg) {
  if (!dlg || dlg.open) return;
  dlg.returnValue = '';
  dlg.showModal();
}

let toastTimer = null;
function showToast(msg, ms = 2500) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

function getActiveChapterIndex() {
  return Math.max(0, Math.min(MAX_PAGE_T, Math.round(appState.pageT)));
}

function syncHUD() {
  const chIdx = getActiveChapterIndex();
  const meta = CHAPTER_META[chIdx];
  const solvedFlags = chapters.map((c) => c.state.solved);
  const solvedCount = solvedFlags.filter(Boolean).length;

  hudKicker.textContent = meta.kicker;
  hudTitle.textContent = meta.title;
  hudPlace.textContent = meta.place;
  hudSeals.textContent = `朱印 ${solvedCount} / 4`;
  hudStoryKicker.textContent = meta.storyKicker;
  if (sunlightGlowEl) sunlightGlowEl.dataset.mood = SUN_MOODS[chIdx] || 'spring';

  if (chIdx === 0) {
    hudTask.textContent = ch1.state.solved
      ? meta.taskDone
      : (ch1.state.envelopeOpened ? meta.taskStep2 : meta.taskInitial);
    hudStory.textContent = ch1.state.solved ? meta.storySolved : meta.storyInitial;
  } else if (chIdx === 1) {
    const turns = Math.min(3, ch2.state.totalRad / (Math.PI * 2));
    hudTask.textContent = ch2.state.solved
      ? meta.taskDone
      : `${meta.taskInitial}（当前 ${turns.toFixed(1)}/3 圈 · 粉荷 ${ch2.state.bloomCount}/3）`;
    hudStory.textContent = ch2.state.solved ? meta.storySolved : meta.storyInitial;
  } else if (chIdx === 2) {
    if (ch3.state.solved) {
      hudTask.textContent = meta.taskDone;
    } else if (ch3.state.outerAligned && !ch3.state.innerAligned) {
      hudTask.textContent = '翠玉外环已归位（1/2）！请继续点击或拨转中心「朱砂内环」对齐子午金针。';
    } else if (!ch3.state.outerAligned && ch3.state.innerAligned) {
      hudTask.textContent = '朱砂内环已归位（1/2）！请继续点击或拨转外圈「翠玉外环」对齐子午金针。';
    } else {
      hudTask.textContent = `${meta.taskInitial}（已归位 0/2 环）`;
    }
    hudStory.textContent = ch3.state.solved ? meta.storySolved : meta.storyInitial;
  } else {
    hudTask.textContent = ch4.state.solved
      ? meta.taskDone
      : (ch4.state.litCount >= 3 ? meta.taskStep2 : `${meta.taskInitial}（已点亮 ${ch4.state.litCount}/3 盏）`);
    hudStory.textContent = ch4.state.solved ? meta.storySolved : meta.storyInitial;
  }

  tickEls.forEach((el, idx) => {
    if (!el) return;
    el.classList.toggle('active', idx === chIdx);
    el.classList.toggle('solved', solvedFlags[idx]);
  });

  btnPrev.disabled = chIdx === 0 && appState.pageT < 0.05;
  btnNext.disabled = chIdx === MAX_PAGE_T && appState.pageT > MAX_PAGE_T - 0.05;
  syncAudioUI();
}

function checkAllSolvedFinale() {
  if (chapters.every((c) => c.state.solved) && !appState.finaleShown) {
    appState.finaleShown = true;
    setTimeout(() => {
      if (!finaleDialog.open) openModal(finaleDialog);
    }, 1500);
  }
}

function turnToChapter(targetCh) {
  const nextT = Math.max(0, Math.min(MAX_PAGE_T, targetCh));
  appState.lastTurnDir = nextT >= appState.pageT ? 1 : -1;
  appState.targetPageT = nextT;
  const dist = Math.abs(appState.pageT - nextT);
  if (dist < 0.004) return;
  sound.playPageTurn();
  if (appState.reducedMotion) {
    appState.pageT = appState.targetPageT;
    appState.isAnimatingTurn = false;
    applyBookTurnState(appState.pageT);
    syncHUD();
  } else {
    appState.turnStartT = appState.pageT;
    appState.turnStartMs = performance.now();
    appState.turnDurationMs = Math.max(320, Math.min(1150, 680 * Math.pow(dist, 0.72)));
    appState.isAnimatingTurn = true;
  }
}

// =========================================================================
// TOOLBAR CONTROLS, FULLSCREEN & SCRUBBER EVENTS
// =========================================================================
btnPrev.addEventListener('click', () => {
  const base = Math.round(appState.isAnimatingTurn ? appState.targetPageT : appState.pageT);
  turnToChapter(base - 1);
});
btnNext.addEventListener('click', () => {
  const base = Math.round(appState.isAnimatingTurn ? appState.targetPageT : appState.pageT);
  turnToChapter(base + 1);
});
if (btnModeA) btnModeA.addEventListener('click', () => switchMode('A'));
if (btnModeB) btnModeB.addEventListener('click', () => switchMode('B'));

scrubberEl.addEventListener('input', () => {
  appState.isScrubbing = true;
  appState.isAnimatingTurn = false;
  const nextVal = Number(scrubberEl.value) / 100;
  if (Math.abs(nextVal - appState.pageT) > 0.002) {
    appState.lastTurnDir = nextVal >= appState.pageT ? 1 : -1;
  }
  appState.pageT = nextVal;
  applyBookTurnState(appState.pageT);
  renderer.shadowMap.needsUpdate = true;
});

scrubberEl.addEventListener('change', () => {
  appState.isScrubbing = false;
  const nearest = Math.round(appState.pageT);
  if (Math.abs(appState.pageT - nearest) > 0.003) {
    turnToChapter(nearest);
  } else {
    appState.pageT = nearest;
    applyBookTurnState(nearest);
  }
  syncHUD();
});

btnResetView.addEventListener('click', () => {
  appState.goalAzimuth = DEFAULT_CAM.azimuth;
  appState.goalPolar = DEFAULT_CAM.polar;
  appState.goalRadius = DEFAULT_CAM.radius;
  sound.playPop(520);
  showToast('视角已复位至经典折纸斜俯机位', 1600);
});

function syncFullscreenBtn() {
  if (!btnFullscreen) return;
  const isFs = !!document.fullscreenElement;
  btnFullscreen.textContent = isFs ? '✕ 退出全屏' : '⛶ 全屏';
}
if (btnFullscreen) {
  btnFullscreen.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        showToast('当前环境限制全屏，可点新窗口打开体验全屏', 2200);
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenBtn);
}

if (btnHelp) {
  btnHelp.addEventListener('click', () => {
    sound.playFlapOpen(true);
    openModal(helpDialog);
  });
}

function syncMotionUI() {
  btnMotion.textContent = appState.reducedMotion ? '开启动效' : '减弱动效';
  petals3D.forEach((p) => { p.visible = !appState.reducedMotion; });
  sunMotes.group.visible = !appState.reducedMotion;
}
syncMotionUI();
btnMotion.addEventListener('click', () => {
  appState.reducedMotion = !appState.reducedMotion;
  syncMotionUI();
  sound.playPop(500);
});

const TRACK_NAMES = [
  '桃源古渡 · 春风纸页（D宫）',
  '稻香大水坊 · 金秋水轮（G宫）',
  '幽篁星盘 · 清风听竹（A羽）',
  '万家灯楼 · 星河千灯（F宫）',
];

function syncAudioUI() {
  btnAudio.textContent = sound.muted ? '🔇 静音' : '🔊 乐声';
  const trackName = TRACK_NAMES[getActiveChapterIndex()] || TRACK_NAMES[0];
  btnAudio.title = sound.muted ? '点击开启四乐章国风互动配乐与音效' : `正在演奏：${trackName}（点击静音）`;
}
syncAudioUI();

let audioAutoUnlocked = false;
function unlockBGMOnce(e) {
  if (audioAutoUnlocked || appState.coverOpen) return;
  if (e && e.target && btnAudio && (e.target === btnAudio || btnAudio.contains(e.target))) return;
  audioAutoUnlocked = true;
  if (!sound.muted) {
    sound.startBGM();
    syncAudioUI();
  }
}
window.addEventListener('pointerdown', unlockBGMOnce, { capture: true, passive: true });
window.addEventListener('keydown', unlockBGMOnce, { capture: true, passive: true });

btnAudio.addEventListener('click', () => {
  audioAutoUnlocked = true;
  if (!sound.bgmRunning && !sound.muted) {
    sound.startBGM();
    sound.playPluck(5, 0.14, 0.7);
    showToast('已开启国风四乐章自适应互动配乐', 1800);
  } else {
    sound.setMuted(!sound.muted);
    if (!sound.muted) sound.playPluck(5, 0.14, 0.7);
  }
  syncAudioUI();
});

btnReadPage.addEventListener('click', () => {
  const m = CHAPTER_META[getActiveChapterIndex()];
  sound.playFlapOpen(true);
  document.getElementById('story-modal-kicker').textContent = `${m.plate} · 折纸手账`;
  document.getElementById('story-modal-title').textContent = `${m.title} · ${m.place}`;
  document.getElementById('story-modal-p1').textContent = m.modalP1;
  document.getElementById('story-modal-p2').textContent = m.modalP2;
  document.getElementById('story-modal-mech').textContent = m.modalMech;
  openModal(storyDialog);
});

btnMap.addEventListener('click', () => {
  sound.playFlapOpen(true);
  const grid = document.getElementById('map-grid');
  grid.innerHTML = '';
  const cur = getActiveChapterIndex();
  CHAPTER_META.forEach((m, idx) => {
    const isSolved = chapters[idx].state.solved;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'map-card' + (idx === cur ? ' current' : '') + (isSolved ? ' solved' : '');
    btn.innerHTML = `
      <div class="map-card-meta">
        <strong>0${idx + 1} · ${m.title}</strong>
        <span>${isSolved ? `已盖朱印「${m.seal}」` : m.place}</span>
      </div>
      <div class="map-seal-sq">${m.seal}</div>
    `;
    btn.addEventListener('click', () => {
      mapDialog.close('jump');
      turnToChapter(idx);
    });
    grid.appendChild(btn);
  });
  openModal(mapDialog);
});

function resetBook() {
  chapters.forEach((c) => c.reset());
  appState.finaleShown = false;
  appState.goalAzimuth = DEFAULT_CAM.azimuth;
  appState.goalPolar = DEFAULT_CAM.polar;
  appState.goalRadius = DEFAULT_CAM.radius;
  turnToChapter(0);
  syncHUD();
  showToast('已重置四折立体书，重新开启小狐游记！');
}
btnReplay.addEventListener('click', resetBook);
document.getElementById('btn-finale-replay').addEventListener('click', () => {
  finaleDialog.close('replay');
  resetBook();
});

window.addEventListener('keydown', (e) => {
  if (appState.coverOpen) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dismissCover();
    }
    return;
  }
  if (storyDialog.open || mapDialog.open || helpDialog.open || finaleDialog.open) return;
  if (e.key === 'ArrowRight') turnToChapter(getActiveChapterIndex() + 1);
  else if (e.key === 'ArrowLeft') turnToChapter(getActiveChapterIndex() - 1);
  else if (e.key === 'r' || e.key === 'R') btnResetView.click();
  else if (e.key === 'f' || e.key === 'F') btnFullscreen?.click();
  else if (e.key === '?') btnHelp?.click();
});

// =========================================================================
// UNIFIED 3D RAYCAST INTERACTION + MULTI-TOUCH PINCH-TO-ZOOM
// =========================================================================
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let activeDrag = null;
const touchPoints = new Map();
let pinchStartDist = 0;
let pinchStartRadius = DEFAULT_CAM.radius;

function updatePointerNDC(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function isSpreadSettled() {
  const frac = appState.pageT - Math.floor(appState.pageT);
  return frac < 0.08 || frac > 0.92;
}

function pickMechanism(e) {
  if (appState.coverOpen || !isSpreadSettled()) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(ndc, camera);
  const chIdx = getActiveChapterIndex();
  const pool = chapters[chIdx].interactables;
  const hits = raycaster.intersectObjects(pool, false);
  return hits.length > 0 ? hits[0] : null;
}

function getWorldObjectScreenAngle(e, targetObj) {
  const worldHub = new THREE.Vector3();
  targetObj.getWorldPosition(worldHub);
  worldHub.project(camera);
  const rect = renderer.domElement.getBoundingClientRect();
  const sx = (worldHub.x * 0.5 + 0.5) * rect.width + rect.left;
  const sy = (-worldHub.y * 0.5 + 0.5) * rect.height + rect.top;
  return Math.atan2(e.clientY - sy, e.clientX - sx);
}

function getPinchDistance() {
  const pts = Array.from(touchPoints.values());
  if (pts.length < 2) return 0;
  return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (appState.coverOpen) return;

  touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (touchPoints.size === 2) {
    // Switch seamlessly into two-finger pinch-to-zoom!
    activeDrag = { mode: 'pinch' };
    pinchStartDist = Math.max(20, getPinchDistance());
    pinchStartRadius = appState.goalRadius;
    hostEl.classList.remove('dragging');
    return;
  }

  if (e.button === 2) {
    e.preventDefault();
    renderer.domElement.setPointerCapture(e.pointerId);
    activeDrag = { mode: 'orbit', id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    hostEl.classList.add('dragging');
    return;
  }
  if (e.button !== 0) return;

  const hit = pickMechanism(e);
  if (hit) {
    dismissCoach();
    const u = hit.object.userData;
    const kind = u.kind;

    if (kind === 'ch1_envelope') {
      if (ch1.openEnvelope()) {
        showToast('信封已拆开！向右拖动或轻点右书缘「红纸拉条」摆渡过溪～');
        syncHUD();
      }
      return;
    }

    if (kind === 'ch1_pulltab') {
      if (!ch1.state.envelopeOpened) {
        sound.playPop(340);
        showToast('请先轻点左页草坪上的「火漆小信封」哦！', 2000);
        return;
      }
      if (ch1.state.solved) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activeDrag = {
        mode: 'ch1_pulltab',
        id: e.pointerId,
        startX: e.clientX,
        startVal: ch1.state.pullProgress,
        moved: false,
        lastTick: 0,
      };
      hostEl.classList.add('dragging');
      return;
    }

    if (kind === 'ch2_rotor') {
      renderer.domElement.setPointerCapture(e.pointerId);
      const rm = u.rotorMount;
      activeDrag = {
        mode: 'ch2_rotor',
        id: e.pointerId,
        rotorMount: rm,
        lastAng: getWorldObjectScreenAngle(e, rm),
        lastTime: performance.now(),
        movedRad: 0,
      };
      hostEl.classList.add('dragging');
      return;
    }

    if (kind === 'ch3_volvelle') {
      if (ch3.state.solved) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activeDrag = {
        mode: 'ch3_volvelle',
        id: e.pointerId,
        ring: u.ring,
        centerObj: u.centerObj,
        lastAng: getWorldObjectScreenAngle(e, u.centerObj),
        movedRad: 0,
      };
      hostEl.classList.add('dragging');
      return;
    }

    if (kind === 'ch4_lotus') {
      if (ch4.lightLotus(u.index, (cnt) => {
        syncHUD();
        if (cnt < 3) {
          showToast(`已点亮祈愿河灯（${cnt}/3 盏）！`, 1800);
        } else {
          showToast('三盏河灯齐明！拉动或轻点右书缘「鎏金拉条」放飞孔明灯！', 3200);
        }
      })) {
        return;
      }
      return;
    }

    if (kind === 'ch4_pulltab') {
      if (ch4.state.litCount < 3) {
        sound.playPop(340);
        showToast(`请先点亮左页夜渠上的 3 盏祈愿河灯（当前 ${ch4.state.litCount}/3）！`, 2300);
        return;
      }
      if (ch4.state.solved) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activeDrag = {
        mode: 'ch4_pulltab',
        id: e.pointerId,
        startX: e.clientX,
        startVal: ch4.state.pullProgress,
        moved: false,
        lastTick: 0,
      };
      hostEl.classList.add('dragging');
      return;
    }
  }

  renderer.domElement.setPointerCapture(e.pointerId);
  activeDrag = { mode: 'orbit', id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
  hostEl.classList.add('dragging');
});

let lastHoverMs = 0;
renderer.domElement.addEventListener('pointermove', (e) => {
  if (touchPoints.has(e.pointerId)) {
    touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (activeDrag && activeDrag.mode === 'pinch' && touchPoints.size >= 2) {
    const dist = getPinchDistance();
    if (dist > 10) {
      const scale = pinchStartDist / dist;
      appState.goalRadius = Math.max(12.8, Math.min(23.5, pinchStartRadius * scale));
    }
    return;
  }

  if (!activeDrag) {
    const nowP = performance.now();
    if (!e.isTrusted || nowP - lastHoverMs > 28) {
      lastHoverMs = nowP;
      const hover = pickMechanism(e);
      hostEl.classList.toggle('pointer-interactive', !!hover);
    }
    return;
  }
  if (e.pointerId !== activeDrag.id) return;

  if (activeDrag.mode === 'orbit') {
    const dx = e.clientX - activeDrag.lastX;
    const dy = e.clientY - activeDrag.lastY;
    activeDrag.lastX = e.clientX;
    activeDrag.lastY = e.clientY;
    appState.goalAzimuth -= dx * 0.0065;
    appState.goalPolar = Math.max(0.28, Math.min(1.18, appState.goalPolar - dy * 0.0052));
    return;
  }

  if (activeDrag.mode === 'ch1_pulltab') {
    const dx = e.clientX - activeDrag.startX;
    if (Math.abs(dx) > 6) activeDrag.moved = true;
    const nextP = Math.max(0, Math.min(1, activeDrag.startVal + dx / 135));
    const tick = Math.floor(nextP * 6);
    if (tick !== activeDrag.lastTick) {
      activeDrag.lastTick = tick;
      sound.playWoodTick(410 + tick * 42, 0.1);
    }
    const justSolved = ch1.setPull(nextP, () => {
      showToast('阿橘乘乌篷小舟渡溪啦！已盖朱砂印「渡」，点右下角 → 翻往第二折！', 3400);
      syncHUD();
      checkAllSolvedFinale();
    });
    if (justSolved) {
      activeDrag = null;
      hostEl.classList.remove('dragging');
    }
    return;
  }

  if (activeDrag.mode === 'ch2_rotor') {
    const ang = getWorldObjectScreenAngle(e, activeDrag.rotorMount);
    let diff = ang - activeDrag.lastAng;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const now = performance.now();
    const dt = Math.max(0.008, (now - activeDrag.lastTime) / 1000);
    activeDrag.lastAng = ang;
    activeDrag.lastTime = now;
    activeDrag.movedRad += Math.abs(diff);

    ch2.state.rotorVel = -diff / dt;
    ch2.advanceRotor(
      -diff,
      () => syncHUD(),
      () => {
        showToast('三朵折纸粉荷全开！已盖朱砂印「丰」，点右下角 → 翻往第三折！', 3400);
        syncHUD();
        checkAllSolvedFinale();
      }
    );
    return;
  }

  if (activeDrag.mode === 'ch3_volvelle') {
    const ang = getWorldObjectScreenAngle(e, activeDrag.centerObj);
    let diff = ang - activeDrag.lastAng;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    activeDrag.lastAng = ang;
    activeDrag.movedRad += Math.abs(diff);

    // Top-down clockwise screen motion (+diff) rotates Y by -diff in right-handed 3D
    ch3.rotateRingBy(
      activeDrag.ring,
      -diff,
      () => syncHUD(),
      () => {
        showToast('双环星轨归位！丹顶纸鹤振翅盘旋，已盖朱砂印「篁」！', 3500);
        syncHUD();
        checkAllSolvedFinale();
      }
    );
    return;
  }

  if (activeDrag.mode === 'ch4_pulltab') {
    const dx = e.clientX - activeDrag.startX;
    if (Math.abs(dx) > 6) activeDrag.moved = true;
    const nextP = Math.max(0, Math.min(1, activeDrag.startVal + dx / 135));
    const tick = Math.floor(nextP * 6);
    if (tick !== activeDrag.lastTick) {
      activeDrag.lastTick = tick;
      sound.playWoodTick(430 + tick * 45, 0.1);
    }
    const justSolved = ch4.setPull(nextP, () => {
      showToast('千灯宝阁齐明、孔明灯冉冉升空！已盖终章朱砂印「明」！', 3600);
      syncHUD();
      checkAllSolvedFinale();
    });
    if (justSolved) {
      activeDrag = null;
      hostEl.classList.remove('dragging');
    }
  }
});

function endActiveDrag(e) {
  touchPoints.delete(e.pointerId);
  if (activeDrag && activeDrag.mode === 'pinch') {
    if (touchPoints.size < 2) activeDrag = null;
    return;
  }
  if (!activeDrag || e.pointerId !== activeDrag.id) return;
  const d = activeDrag;
  activeDrag = null;
  hostEl.classList.remove('dragging');

  if (d.mode === 'ch1_pulltab' && !d.moved && !ch1.state.solved) {
    const t0 = performance.now();
    const startV = ch1.state.pullProgress;
    const anim = (now) => {
      const k = Math.min(1, (now - t0) / 480);
      const ease = 1 - Math.pow(1 - k, 3);
      ch1.setPull(startV + (1 - startV) * ease, () => {
        showToast('阿橘乘乌篷小舟渡溪啦！已盖朱砂印「渡」！', 3400);
        syncHUD();
        checkAllSolvedFinale();
      });
      if (k < 1 && !ch1.state.solved) requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  } else if (d.mode === 'ch2_rotor' && d.movedRad < 0.22) {
    ch2.state.rotorVel = Math.min(ch2.state.rotorVel - 5.2, -5.8);
    sound.playWoodTick(440, 0.11);
  } else if (d.mode === 'ch3_volvelle') {
    if (d.movedRad < 0.16) {
      ch3.stepRingClick(
        d.ring,
        () => syncHUD(),
        () => {
          showToast('双环星轨归位！丹顶纸鹤振翅盘旋，已盖朱砂印「篁」！', 3500);
          syncHUD();
          checkAllSolvedFinale();
        }
      );
    } else {
      ch3.releaseSnap(
        () => syncHUD(),
        () => {
          showToast('双环星轨归位！丹顶纸鹤振翅盘旋，已盖朱砂印「篁」！', 3500);
          syncHUD();
          checkAllSolvedFinale();
        }
      );
    }
  } else if (d.mode === 'ch4_pulltab' && !d.moved && !ch4.state.solved) {
    const t0 = performance.now();
    const startV = ch4.state.pullProgress;
    const anim = (now) => {
      const k = Math.min(1, (now - t0) / 520);
      const ease = 1 - Math.pow(1 - k, 3);
      ch4.setPull(startV + (1 - startV) * ease, () => {
        showToast('千灯宝阁齐明、孔明灯冉冉升空！已盖终章朱砂印「明」！', 3600);
        syncHUD();
        checkAllSolvedFinale();
      });
      if (k < 1 && !ch4.state.solved) requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  }
}

renderer.domElement.addEventListener('pointerup', endActiveDrag);
renderer.domElement.addEventListener('pointercancel', endActiveDrag);
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

renderer.domElement.addEventListener('wheel', (e) => {
  if (appState.coverOpen) return;
  e.preventDefault();
  appState.goalRadius = Math.max(12.8, Math.min(23.5, appState.goalRadius + e.deltaY * 0.008));
}, { passive: false });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =========================================================================
// MAIN 60FPS RENDER LOOP
// =========================================================================
let lastTime = performance.now();
let prevTurnFloor = 0;
let frameCounter = 0;
applyBookTurnState(0);
syncHUD();

function animate(nowMs) {
  frameCounter++;
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  const now = nowMs * 0.001;

  // 1) Exact wall-clock cubic ease-in-out page turn (~0.68s per page, silky smooth & zero lag!)
  if (appState.isAnimatingTurn) {
    const rawU = (nowMs - (appState.turnStartMs || nowMs)) / (appState.turnDurationMs || 680);
    const u = Math.max(0, Math.min(1, rawU));
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    appState.pageT = appState.turnStartT + (appState.targetPageT - appState.turnStartT) * ease;
    const curFloor = Math.floor(appState.pageT);
    if (curFloor !== prevTurnFloor && Math.abs(appState.targetPageT - appState.turnStartT) > 1.2) {
      prevTurnFloor = curFloor;
      sound.playPageTurn();
    }
    applyBookTurnState(appState.pageT);
    if (u >= 1) {
      appState.pageT = appState.targetPageT;
      prevTurnFloor = Math.floor(appState.pageT);
      appState.isAnimatingTurn = false;
      applyBookTurnState(appState.pageT);
      syncHUD();
    }
  }

  // 2) Steady, comfortable camera orbit (no disorienting mid-turn camera yank!)
  const localFrac = appState.pageT - Math.floor(appState.pageT);
  const turnSin = Math.sin(localFrac * Math.PI);
  const aspectZoom = camera.aspect < 1 ? Math.min(1.68, 0.95 / Math.max(0.46, camera.aspect)) : 1.0;
  const targetRad = (appState.goalRadius * aspectZoom) + 0.65 * turnSin;

  appState.camAzimuth += (appState.goalAzimuth - appState.camAzimuth) * Math.min(1, dt * 8);
  appState.camPolar += (appState.goalPolar - appState.camPolar) * Math.min(1, dt * 8);
  appState.camRadius += (targetRad - appState.camRadius) * Math.min(1, dt * 8);

  const sinP = Math.sin(appState.camPolar);
  const cosP = Math.cos(appState.camPolar);
  camera.position.set(
    appState.camRadius * sinP * Math.sin(appState.camAzimuth),
    appState.camRadius * cosP + DEFAULT_CAM.targetY,
    appState.camRadius * sinP * Math.cos(appState.camAzimuth)
  );
  camera.lookAt(0, DEFAULT_CAM.targetY, 0);

  // 3) Smoothly blend warm morning/afternoon sunshine, golden dust-motes & 3D particle colors per chapter!
  const segA = Math.min(MAX_PAGE_T - 1, Math.floor(Math.max(0, appState.pageT)));
  const segB = Math.min(MAX_PAGE_T, segA + 1);
  const blend = Math.max(0, Math.min(1, appState.pageT - segA));
  const atmA = CHAPTER_ATMOS[segA];
  const atmB = CHAPTER_ATMOS[segB];
  sunLight.color.copy(atmA.sun).lerp(atmB.sun, blend);
  sunLight.position.lerpVectors(atmA.sunPos, atmB.sunPos, blend);
  sunLight.intensity = atmA.sunInt + (atmB.sunInt - atmA.sunInt) * blend;
  hemiLight.color.copy(atmA.hemiSky).lerp(atmB.hemiSky, blend);
  hemiLight.groundColor.copy(atmA.hemiGnd).lerp(atmB.hemiGnd, blend);
  hemiLight.intensity = atmA.hemiInt + (atmB.hemiInt - atmA.hemiInt) * blend;
  fillLight.color.copy(atmA.fillCol).lerp(atmB.fillCol, blend);
  fillLight.intensity = atmA.fillInt + (atmB.fillInt - atmA.fillInt) * blend;

  sunMotes.mat.color.copy(atmA.moteCol).lerp(atmB.moteCol, blend);
  const moteBaseOp = atmA.moteOp + (atmB.moteOp - atmA.moteOp) * blend;
  sunMotes.mat.opacity = moteBaseOp * (1 - 0.35 * turnSin);
  if (!appState.reducedMotion) {
    for (const m of sunMotes.motes) {
      m.sp.position.x = m.bx + Math.sin(now * m.speed + m.phase) * 0.28;
      m.sp.position.y = m.by + Math.cos(now * m.speed * 0.8 + m.phase) * 0.20;
      const twinkle = m.sc * (0.82 + 0.28 * Math.sin(now * 2.1 + m.phase));
      m.sp.scale.set(twinkle, twinkle, 1);
    }
  }

  petalMatA.color.copy(atmA.pA).lerp(atmB.pA, blend);
  petalMatB.color.copy(atmA.pB).lerp(atmB.pB, blend);

  // 4) Update visible chapters
  const isTurningNow = localFrac > 0.002 && localFrac < 0.998;
  if (ch1.root.visible) ch1.update(dt, now, appState.reducedMotion, isTurningNow);
  if (ch2.root.visible) {
    ch2.update(
      dt,
      now,
      activeDrag && activeDrag.mode === 'ch2_rotor',
      () => syncHUD(),
      () => {
        showToast('三朵折纸粉荷全开！已盖朱砂印「丰」！', 3400);
        syncHUD();
        checkAllSolvedFinale();
      },
      appState.reducedMotion,
      isTurningNow
    );
  }
  if (ch3.root.visible) ch3.update(dt, now, appState.reducedMotion, isTurningNow);
  if (ch4.root.visible) ch4.update(dt, now, appState.reducedMotion, isTurningNow);

  // 5) Sync dual warm lantern PointLights & 4-movement adaptive soundtrack
  const activeCh = getActiveChapterIndex();
  const flicker = appState.reducedMotion ? 1.0 : (0.95 + 0.06 * Math.sin(now * 5.2) + 0.03 * Math.sin(now * 11.7));
  if (isTurningNow) {
    accentLight.intensity = 0;
    secondaryLight.intensity = 0;
  } else if (activeCh === 0) {
    accentLight.position.set(-3.85, 1.35, -1.45);
    accentLight.color.setHex(0xffc266);
    accentLight.intensity = 0.65 * flicker;
    secondaryLight.position.set(0.55, 0.85, 0.85);
    secondaryLight.color.setHex(0xffbe58);
    secondaryLight.intensity = (0.45 + ch1.state.pullProgress * 0.55) * flicker;
  } else if (activeCh === 1) {
    accentLight.position.set(-2.06, 1.25, -1.75);
    accentLight.color.setHex(0xffb84d);
    accentLight.intensity = (0.65 + (ch2.state.bloomCount >= 2 ? 1.35 : 0) + (ch2.state.solved ? 0.55 : 0)) * flicker;
    secondaryLight.position.set(3.05, 1.55, -1.45);
    secondaryLight.color.setHex(0xffc864);
    secondaryLight.intensity = (0.45 + (ch2.state.solved ? 1.15 : 0)) * flicker;
  } else if (activeCh === 2) {
    accentLight.position.set(3.65, 1.55, -1.75);
    accentLight.color.setHex(0xffda88);
    accentLight.intensity = (ch3.state.solved ? 1.85 : 0.68) * flicker;
    secondaryLight.position.set(-2.85, 1.35, -1.25);
    secondaryLight.color.setHex(0xffd884);
    secondaryLight.intensity = (0.55 + ((ch3.state.outerAligned ? 0.38 : 0) + (ch3.state.innerAligned ? 0.38 : 0))) * flicker;
  } else if (activeCh === 3) {
    accentLight.position.set(2.85, 2.05, -1.35);
    accentLight.color.setHex(0xffad3b);
    accentLight.intensity = (1.35 + ch4.state.litCount * 0.25 + ch4.state.pullProgress * 2.15) * flicker;
    secondaryLight.position.set(0.45, 1.35, 1.85);
    secondaryLight.color.setHex(0xffa63e);
    secondaryLight.intensity = (0.92 + ch4.state.litCount * 0.56) * flicker;
  }

  // Fast 1024px shadow-map cadence: every 4th frame keeps shadows synced mid-turn at full 60fps!
  if (!appState.reducedMotion && frameCounter % 4 === 0) {
    renderer.shadowMap.needsUpdate = true;
  }

  sound.setMusicContext({
    chapter: activeCh,
    turnSin,
    ch1Envelope: ch1.state.envelopeOpened,
    ch1Solved: ch1.state.solved,
    ch2Blooms: ch2.state.bloomCount,
    ch2Solved: ch2.state.solved,
    rotorEnergy: Math.min(1, Math.abs(ch2.state.rotorVel || 0) / 6.0),
    ch3Aligned: (ch3.state.outerAligned ? 1 : 0) + (ch3.state.innerAligned ? 1 : 0),
    ch3Solved: ch3.state.solved,
    ch4Lanterns: ch4.state.litCount,
    ch4Solved: ch4.state.solved,
  });

  // 6) Drifting 3D particles (falling petals/motes in Ch.1-3, gently ascending warm lantern embers in Ch.4!)
  if (!appState.reducedMotion) {
    const upward = activeCh === 3;
    for (const p of petals3D) {
      const u = p.userData;
      p.position.x += (u.vx * (upward ? 0.45 : 1.0) + Math.sin(now * 1.4 + u.phase) * 0.14) * dt;
      p.position.y += (upward ? Math.abs(u.vy) * 0.9 : u.vy) * dt;
      p.position.z += u.vz * dt;
      p.rotation.x += 1.2 * dt;
      p.rotation.y += 1.6 * dt;
      if (!upward && (p.position.y < 0.05 || p.position.x > 6.5)) {
        p.position.set(-5.8 + Math.random() * 8.5, 3.6 + Math.random() * 1.6, (Math.random() - 0.5) * 6.2);
      } else if (upward && (p.position.y > 4.8 || p.position.x > 6.5)) {
        p.position.set(-5.0 + Math.random() * 10.0, 0.18 + Math.random() * 0.5, (Math.random() - 0.5) * 6.2);
      }
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
