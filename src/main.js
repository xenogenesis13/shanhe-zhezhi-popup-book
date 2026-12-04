import * as THREE from 'three';
import { loadTex, makePaperMat, makePageEdgeMat } from './textures.js';
import { CHAPTER_META, buildChapter1, buildChapter2 } from './chapters3d.js';
import { sound } from './audio.js';

// =========================================================================
// CONSTANTS & EXACT THE-FOLDED-ATLAS CAMERA SETUP
// =========================================================================
const PAGE_W = 5.4;
const PAGE_D = 7.2;
const SEGMENTS = 32;

// Exact Folded-Atlas elevated diagonal tabletop framing with generous headroom even at 55% mid-turn!
const DEFAULT_CAM = {
  azimuth: -0.44,   // ~25° counter-clockwise diagonal view
  polar: 0.68,      // ~51° elevated isometric tabletop view
  radius: 19.2,
  targetY: 0.55,
};

const initialMode = new URLSearchParams(window.location.search).get('mode') === 'B' ? 'B' : 'A';

const appState = {
  mode: initialMode,  // 'A' = 真3D精工微缩 | 'B' = 多层白边纸雕剧场
  pageT: 0,           // Continuous physical book turn state: 0.0 = Ch.1, 1.0 = Ch.2
  targetPageT: 0,     // Animated target (0 or 1)
  lastTurnDir: 1,     // +1 = 01 -> 02, -1 = 02 -> 01
  isAnimatingTurn: false,
  isScrubbing: false,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  finaleShown: false,
  // Interactive 3D camera orbit state (TABLE ROTATES!)
  camAzimuth: DEFAULT_CAM.azimuth,
  camPolar: DEFAULT_CAM.polar,
  camRadius: DEFAULT_CAM.radius,
  goalAzimuth: DEFAULT_CAM.azimuth,
  goalPolar: DEFAULT_CAM.polar,
  goalRadius: DEFAULT_CAM.radius,
};

// =========================================================================
// DOM ELEMENTS
// =========================================================================
const hostEl = document.getElementById('canvas-host');
const hudRootEl = document.querySelector('.hud');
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
const tick0El = document.getElementById('tick-0');
const tick1El = document.getElementById('tick-1');

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnModeA = document.getElementById('btn-mode-a');
const btnModeB = document.getElementById('btn-mode-b');
const btnResetView = document.getElementById('btn-reset-view');
const btnMotion = document.getElementById('btn-motion');
const btnAudio = document.getElementById('btn-audio');
const btnMap = document.getElementById('btn-map');
const btnReadPage = document.getElementById('btn-read-page');
const btnReplay = document.getElementById('btn-replay');
const toastEl = document.getElementById('toast');

const storyDialog = document.getElementById('story-dialog');
const mapDialog = document.getElementById('map-dialog');
const finaleDialog = document.getElementById('finale-dialog');

// =========================================================================
// THREE.JS RENDERER, SCENE, LIGHTING & EMERALD FELT DESK
// =========================================================================
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
hostEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Telephoto-like 34° FOV avoids fisheye distortion & matches The Folded Atlas miniature diorama feel!
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.2, 100);

// Warm sunlit studio lighting casting crisp-yet-soft matte diorama shadows!
const hemiLight = new THREE.HemisphereLight(0xffeed0, 0x2a4d3c, 0.98);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0cc, 1.62);
sunLight.position.set(-9.5, 14.5, 7.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 36;
sunLight.shadow.camera.left = -9.5;
sunLight.shadow.camera.right = 9.5;
sunLight.shadow.camera.top = 9.5;
sunLight.shadow.camera.bottom = -9.5;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.025;
sunLight.shadow.radius = 2.5;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xcbe8df, 0.38);
fillLight.position.set(10, 7, -8);
scene.add(fillLight);

// Deep Matte Emerald-Forest Felt Desk receiving real 3D book & sun-stick shadows!
const deskMat = new THREE.ShadowMaterial({ opacity: 0.36 });
const deskShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), deskMat);
deskShadowPlane.rotation.x = -Math.PI / 2;
deskShadowPlane.position.y = -0.44;
deskShadowPlane.receiveShadow = true;
scene.add(deskShadowPlane);

// =========================================================================
// TRUE 3D HARDCOVER BOOK BASE + 32-SEGMENT FLEXIBLE CURVED TURNING LEAF
// =========================================================================
const bookRoot = new THREE.Group();
scene.add(bookRoot);

// Terracotta linen hardcover boards + central rounded spine + hanging red silk ribbon!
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

// Draped 3D Red Silk Bookmark Ribbon extending out the bottom spine!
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

// Left & Right Thick Stacked Ivory Page Blocks (striated cream paper edges!)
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

// Subtle dark center spine gutter line (softened so photographed paper spine crease shines naturally!)
const gutterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.14, PAGE_D),
  new THREE.MeshBasicMaterial({ color: 0x3a2a18, transparent: true, opacity: 0.11, depthWrite: false })
);
gutterMesh.rotation.x = -Math.PI / 2;
gutterMesh.position.set(0, 0.011, 0);
bookRoot.add(gutterMesh);

// Museum Cut-Paper Overhead Diorama Floor Textures + Matching Paper-Relief Bump Maps!
const texCh1L = loadTex('./assets/maps/ch1_left.webp?v=2');
const texCh1R = loadTex('./assets/maps/ch1_right.webp?v=2');
const texCh2L = loadTex('./assets/maps/ch2_left.webp?v=2');
const texCh2LFlip = loadTex('./assets/maps/ch2_left.webp?v=2', { flipX: true });
const texCh2R = loadTex('./assets/maps/ch2_right.webp?v=2');

const bumpCh1L = loadTex('./assets/maps/ch1_left_bump.webp?v=2', { linear: true });
const bumpCh1R = loadTex('./assets/maps/ch1_right_bump.webp?v=2', { linear: true });
const bumpCh2L = loadTex('./assets/maps/ch2_left_bump.webp?v=2', { linear: true });
const bumpCh2LFlip = loadTex('./assets/maps/ch2_left_bump.webp?v=2', { flipX: true, linear: true });
const bumpCh2R = loadTex('./assets/maps/ch2_right_bump.webp?v=2', { linear: true });

const leftStaticMat = new THREE.MeshStandardMaterial({
  map: texCh1L,
  bumpMap: bumpCh1L,
  bumpScale: 0.032,
  roughness: 0.90,
});
const rightStaticMat = new THREE.MeshStandardMaterial({
  map: texCh1R,
  bumpMap: bumpCh1R,
  bumpScale: 0.032,
  roughness: 0.90,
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

// 32-SEGMENT FLEXIBLE CURVED 3D TURNING LEAF (Paired Front + Back geometries with physical paper thickness — zero Z-fighting!)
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
  map: texCh1R,
  bumpMap: bumpCh1R,
  bumpScale: 0.030,
  roughness: 0.90,
  side: THREE.FrontSide,
});
const leafBackMat = new THREE.MeshStandardMaterial({
  map: texCh2LFlip,
  bumpMap: bumpCh2LFlip,
  bumpScale: 0.030,
  roughness: 0.90,
  side: THREE.BackSide,
});

const turningLeafGroup = new THREE.Group();
const leafFrontMesh = new THREE.Mesh(leafFrontGeo, leafFrontMat);
leafFrontMesh.castShadow = true;
leafFrontMesh.receiveShadow = true;
const leafBackMesh = new THREE.Mesh(leafBackGeo, leafBackMat);
leafBackMesh.castShadow = true;
leafBackMesh.receiveShadow = true;
turningLeafGroup.add(leafFrontMesh, leafBackMesh);
turningLeafGroup.visible = false;
bookRoot.add(turningLeafGroup);

// Sampled leaf spine curve points (33 nodes) shared with pop-up riding rig & exact clearance solver!
const leafCurve = new Array(SEGMENTS + 1).fill(null).map(() => ({ x: 0, y: 0.020, phi: 0, curv: 0 }));

function updateTurningLeafCurve(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const baseTheta = clamped * Math.PI;
  const sinT = Math.sin(clamped * Math.PI);
  const maxBend = sinT * 0.34;
  const du = PAGE_W / SEGMENTS;

  let curX = 0;
  let curY = 0.020;
  const frontAttr = leafFrontGeo.attributes.position;
  const backAttr = leafBackGeo.attributes.position;

  const nx0 = -Math.sin(baseTheta);
  const ny0 = Math.cos(baseTheta);
  leafCurve[0].x = curX;
  leafCurve[0].y = curY;
  leafCurve[0].phi = baseTheta;
  leafCurve[0].curv = 0;

  frontAttr.setXYZ(0, curX + nx0 * LEAF_HALF_THICK, curY + ny0 * LEAF_HALF_THICK, -PAGE_D * 0.5);
  frontAttr.setXYZ(1, curX + nx0 * LEAF_HALF_THICK, curY + ny0 * LEAF_HALF_THICK, PAGE_D * 0.5);
  backAttr.setXYZ(0, curX - nx0 * LEAF_HALF_THICK, curY - ny0 * LEAF_HALF_THICK, -PAGE_D * 0.5);
  backAttr.setXYZ(1, curX - nx0 * LEAF_HALF_THICK, curY - ny0 * LEAF_HALF_THICK, PAGE_D * 0.5);

  let prevPhi = baseTheta;
  for (let i = 1; i <= SEGMENTS; i++) {
    const frac = (i - 0.5) / SEGMENTS;
    // Clamp phi strictly in [0, PI] so the turning leaf NEVER dips below y=0.020 into the book block!
    const phi = Math.max(0.0, Math.min(Math.PI, baseTheta - maxBend * Math.pow(frac, 1.15)));
    const archExtra = sinT * 0.14 * Math.sin(frac * Math.PI);
    curX += du * Math.cos(phi);
    curY += du * Math.sin(phi) + archExtra * du * 0.40;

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
  }
  frontAttr.needsUpdate = true;
  backAttr.needsUpdate = true;
  leafFrontGeo.computeVertexNormals();
  leafBackGeo.computeVertexNormals();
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

// Exact 32-segment geometric clearance solver: returns minimum leaf Y strictly above the item's footprint
// on its OWN half-page (never false-triggering against the spine hinge at x=0 once the leaf clears its side!).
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
// BUILD BOTH 3D CHAPTERS + REAL POP-UP FOLDING & LIVE A/B MODE SWITCHER!
// =========================================================================
let ch1 = buildChapter1(appState.mode);
let ch2 = buildChapter2(appState.mode);
bookRoot.add(ch1.root, ch2.root);

function syncModeButtons() {
  if (btnModeA) btnModeA.classList.toggle('active', appState.mode === 'A');
  if (btnModeB) btnModeB.classList.toggle('active', appState.mode === 'B');
}
syncModeButtons();

function switchMode(nextMode) {
  if (nextMode !== 'A' && nextMode !== 'B') return;
  if (nextMode === appState.mode) return;

  const saved1 = { ...ch1.state };
  const saved2 = { ...ch2.state };
  activeDrag = null;
  hostEl.classList.remove('dragging');

  bookRoot.remove(ch1.root, ch2.root);
  appState.mode = nextMode;
  ch1 = buildChapter1(appState.mode);
  ch2 = buildChapter2(appState.mode);
  ch1.restoreState(saved1);
  ch2.restoreState(saved2);
  bookRoot.add(ch1.root, ch2.root);

  syncModeButtons();
  applyBookTurnState(appState.pageT);
  syncHUD();

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('mode', appState.mode);
    window.history.replaceState(null, '', url);
  } catch { /* ignore */ }

  sound.playFlapOpen(true);
  showToast(
    appState.mode === 'A'
      ? '已切换至「版本 A · 真 3D 精工微缩」（实心精绘贴图建筑 + 丰盈花丛）'
      : '已切换至「版本 B · 多层白边纸雕剧场」（全统一奶油白精切卡纸立体剧场）',
    2600
  );
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Gentle cardstock elastic spring pop as items unfold upright!
function paperPop(u) {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return Math.min(1.04, u + Math.sin(u * Math.PI) * 0.08);
}

function applyItemFold(item, openAmt, leafSample = null, isBackFace = false) {
  const vis = openAmt > 0.015;
  item.pivot.visible = vis;
  if (!vis) return;

  if (leafSample) {
    // Offset strictly along the EXACT leaf surface normal (never world Y!) + concave sag lift on back face
    const nx = isBackFace ? Math.sin(leafSample.phi) : -Math.sin(leafSample.phi);
    const ny = isBackFace ? -Math.cos(leafSample.phi) : Math.cos(leafSample.phi);
    const sagLift = isBackFace ? Math.min(0.08, 0.5 * item.radius * item.radius * leafSample.curv) : 0;
    const off = LEAF_HALF_THICK + 0.012 + sagLift;
    item.pivot.position.set(leafSample.x + nx * off, leafSample.y + ny * off, item.baseZ);
    item.pivot.rotation.z = isBackFace ? (leafSample.phi - Math.PI) : leafSample.phi;
  } else {
    // Item sits flat on static left/right page
    item.pivot.position.set(item.baseX, 0.015, item.baseZ);
    item.pivot.rotation.z = 0;
  }

  if (item.isFlatDecal) {
    item.pivot.scale.set(1, 1, 1);
    item.pivot.rotation.x = 0;
    return;
  }

  if (item.obj.userData && typeof item.obj.userData.applyFold === 'function') {
    if (item.foldScaleY) {
      // Back-rim cards (hills) retract vertically straight into the top crease so they never overhang z=-3.6!
      item.obj.userData.applyFold(1.0, item.foldDir);
      const a = Math.max(0, Math.min(1, openAmt));
      item.pivot.scale.set(1, Math.max(0.01, a), 1);
      item.pivot.rotation.x = 0;
    } else {
      // Paper standees hinge cleanly face-UP around their OWN local bottom crease (zero yaw-stabbing & flat Contact AO!)
      item.pivot.scale.set(1, 1, 1);
      item.pivot.rotation.x = 0;
      item.obj.userData.applyFold(openAmt, item.foldDir);
    }
    return;
  }

  if (item.foldScaleY) {
    // 3D volumetric buildings, trees, bridge, piers, sun/cloud sticks flatten cleanly without pancake z-fighting!
    const a = Math.max(0, Math.min(1, openAmt));
    const sXZ = smoothstep(0.0, 0.24, a);
    const sY = Math.max(0.01, a);
    item.pivot.scale.set(Math.max(0.01, sXZ), sY, Math.max(0.01, sXZ));
    item.pivot.rotation.x = 0;

    // Keep Mode A windmill sails circular (compensate Y-scale so rotor never shears into a warped oval!)
    if (item.obj.userData && item.obj.userData.rotorMount) {
      const rm = item.obj.userData.rotorMount;
      const rPop = smoothstep(0.32, 0.92, a);
      rm.visible = rPop > 0.02;
      if (rm.visible) {
        const invY = sXZ / Math.max(0.24, sY);
        rm.scale.set(rPop, rPop * Math.min(2.2, invY), rPop);
      }
    }
  } else {
    item.pivot.scale.set(1, 1, 1);
    item.pivot.rotation.x = (1 - Math.min(1, openAmt)) * (Math.PI * 0.46) * item.foldDir;
  }
}

function applyBookTurnState(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const turning = clamped > 0.002 && clamped < 0.998;

  // Swap static base color & bump textures cleanly
  if (clamped <= 0.002) {
    leftStaticMat.map = texCh1L;
    leftStaticMat.bumpMap = bumpCh1L;
    rightStaticMat.map = texCh1R;
    rightStaticMat.bumpMap = bumpCh1R;
    turningLeafGroup.visible = false;
  } else if (clamped >= 0.998) {
    leftStaticMat.map = texCh2L;
    leftStaticMat.bumpMap = bumpCh2L;
    rightStaticMat.map = texCh2R;
    rightStaticMat.bumpMap = bumpCh2R;
    turningLeafGroup.visible = false;
  } else {
    leftStaticMat.map = texCh1L;
    leftStaticMat.bumpMap = bumpCh1L;
    rightStaticMat.map = texCh2R;
    rightStaticMat.bumpMap = bumpCh2R;
    turningLeafGroup.visible = true;
    updateTurningLeafCurve(clamped);
  }
  leftStaticMat.needsUpdate = true;
  rightStaticMat.needsUpdate = true;

  // --- Chapter 1 Pop-Ups (ZERO penetration with turning leaf or Chapter 2!) ---
  // Left static page folds cleanly from spine outward and finishes BEFORE the leaf enters x < 0,
  // hard-capped by exact 32-segment geometric clearance!
  // Right leaf-front items finish folding flat onto the leaf BEFORE the leaf crosses vertical (t=0.38)!
  ch1.leftPopups.visible = clamped < 0.60;
  ch1.rightPopups.visible = clamped < 0.50;
  ch1.pullTabGroup.visible = clamped <= 0.015;

  for (const item of ch1.items) {
    if (item.side === 'left') {
      const uFrac = Math.min(1, item.u / PAGE_W);
      const foldEnd = 0.46 + uFrac * 0.12;   // inner spine items finish by 0.47, outer by 0.58
      const foldStart = 0.08 + uFrac * 0.08;
      let openAmt = clamped <= 0.002 ? 1.0 : smoothstep(foldEnd, foldStart, clamped);
      if (turning && openAmt > 0.005) {
        const minLeafY = computeLeafClearanceY(item.baseX, item.radius);
        if (minLeafY !== Infinity) {
          const cap = Math.max(0, (minLeafY - 0.16) / Math.max(0.28, item.height));
          openAmt = Math.min(openAmt, cap);
        }
      }
      applyItemFold(item, openAmt, null, false);
    } else {
      const sample = turning ? sampleLeafAt(item.u) : null;
      const openAmt = item.isFlatDecal
        ? (clamped < 0.48 ? 1.0 : 0.0)
        : (clamped <= 0.002 ? 1.0 : smoothstep(0.38, 0.0, clamped));
      applyItemFold(item, openAmt, sample, false);
    }
  }
  if (!turning && clamped <= 0.002) {
    ch1.leftPopups.visible = true;
    ch1.rightPopups.visible = true;
  }

  // --- Chapter 2 Pop-Ups (ZERO penetration with lifting leaf or Chapter 1!) ---
  // Right static page emerges smoothly strictly BELOW the ascending curved leaf (hard-capped by exact clearance)!
  // Left leaf-back items stay hidden until t=0.60 (after Ch.1L is 100% closed), then unfold cleanly onto the left page!
  ch2.rightPopups.visible = clamped > 0.12;
  ch2.leftPopups.visible = clamped > 0.58;

  for (const item of ch2.items) {
    if (item.side === 'right') {
      if (item.isFlatDecal) {
        const minLeafY = turning ? computeLeafClearanceY(item.baseX, item.radius) : Infinity;
        const openAmt = clamped >= 0.998 || (clamped > 0.14 && minLeafY > 0.16) ? 1.0 : 0.0;
        applyItemFold(item, openAmt, null, false);
      } else {
        const uFrac = Math.min(1, item.u / PAGE_W);
        const riseStart = 0.24 + uFrac * 0.14;
        const riseEnd = 0.72 + uFrac * 0.18;
        let openAmt = clamped >= 0.998 ? 1.0 : paperPop(smoothstep(riseStart, riseEnd, clamped));
        if (turning && openAmt > 0.005) {
          const minLeafY = computeLeafClearanceY(item.baseX, item.radius);
          if (minLeafY !== Infinity) {
            const cap = Math.max(0, (minLeafY - 0.16) / Math.max(0.28, item.height));
            openAmt = Math.min(openAmt, cap);
          }
        }
        applyItemFold(item, openAmt, null, false);
      }
    } else {
      const sample = turning ? sampleLeafAt(item.u) : null;
      const openAmt = clamped >= 0.998 ? 1.0 : paperPop(smoothstep(0.60, 1.0, clamped));
      applyItemFold(item, openAmt, sample, true);
    }
  }

  // Theatrical Folded-Atlas HUD fade mid-turn + live PAGE TURN · XX% readout!
  const midTurn = clamped > 0.06 && clamped < 0.94;
  hudRootEl.classList.toggle('hud-turning', midTurn);
  if (midTurn) {
    const pct = Math.round(clamped * 100);
    pagerModeLabel.textContent = `PAGE TURN · ${pct}%`;
    pagerNumLabel.textContent = appState.lastTurnDir >= 0 ? '01 → 02' : '02 → 01';
  } else {
    pagerModeLabel.textContent = 'PAPER TURNS · TABLE ROTATES';
    const curCh = clamped >= 0.5 ? 1 : 0;
    pagerNumLabel.textContent = `0${curCh + 1} / 02`;
  }
  if (!appState.isScrubbing) {
    scrubberEl.value = (clamped * 100).toFixed(1);
  }
}

// =========================================================================
// AMBIENT 3D DRIFTING ORIGAMI PEACH PETALS (dainty folded pink diamonds!)
// =========================================================================
const pShape = new THREE.Shape();
pShape.moveTo(0, 0.085);
pShape.lineTo(0.052, 0);
pShape.lineTo(0, -0.075);
pShape.lineTo(-0.052, 0);
pShape.closePath();
const petalGeo = new THREE.ShapeGeometry(pShape);
const petalMat1 = new THREE.MeshBasicMaterial({ color: 0xf4a5b8, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
const petalMat2 = new THREE.MeshBasicMaterial({ color: 0xfad2dc, side: THREE.DoubleSide, transparent: true, opacity: 0.82 });
const petals3D = [];
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(petalGeo, i % 2 === 0 ? petalMat1 : petalMat2);
  m.position.set((Math.random() - 0.5) * 10, 0.6 + Math.random() * 3.8, (Math.random() - 0.5) * 6.5);
  m.userData = {
    vx: 0.22 + Math.random() * 0.25,
    vy: -0.25 - Math.random() * 0.22,
    vz: (Math.random() - 0.5) * 0.16,
    phase: Math.random() * Math.PI * 2,
  };
  scene.add(m);
  petals3D.push(m);
}

// =========================================================================
// HUD, DIALOGS (MWG COMPLIANT) & TOAST
// =========================================================================
[storyDialog, mapDialog, finaleDialog].forEach((dlg) => {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, d) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dlg.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dlg); });
    dlg.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dlg)) dlg.close('dismiss'); });
  }
});

function openModal(dlg) {
  if (dlg.open) return;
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
  return appState.pageT >= 0.5 ? 1 : 0;
}

function syncHUD() {
  const chIdx = getActiveChapterIndex();
  const meta = CHAPTER_META[chIdx];
  const solvedCount = (ch1.state.solved ? 1 : 0) + (ch2.state.solved ? 1 : 0);

  hudKicker.textContent = meta.kicker;
  hudTitle.textContent = meta.title;
  hudPlace.textContent = meta.place;
  hudSeals.textContent = `朱印 ${solvedCount} / 2`;
  hudStoryKicker.textContent = meta.storyKicker;

  if (chIdx === 0) {
    hudTask.textContent = ch1.state.solved
      ? meta.taskDone
      : (ch1.state.envelopeOpened ? meta.taskStep2 : meta.taskInitial);
    hudStory.textContent = ch1.state.solved ? meta.storySolved : meta.storyInitial;
  } else {
    const turns = Math.min(3, ch2.state.totalRad / (Math.PI * 2));
    hudTask.textContent = ch2.state.solved
      ? meta.taskDone
      : `${meta.taskInitial}（当前 ${turns.toFixed(1)} / 3 圈 · 荷花 ${ch2.state.bloomCount}/3）`;
    hudStory.textContent = ch2.state.solved ? meta.storySolved : meta.storyInitial;
  }

  tick0El.classList.toggle('solved', ch1.state.solved);
  tick1El.classList.toggle('solved', ch2.state.solved);
  btnPrev.disabled = chIdx === 0 && appState.pageT < 0.05;
  btnNext.disabled = chIdx === 1 && appState.pageT > 0.95;
}

function checkBothSolvedFinale() {
  if (ch1.state.solved && ch2.state.solved && !appState.finaleShown) {
    appState.finaleShown = true;
    setTimeout(() => {
      if (!finaleDialog.open) openModal(finaleDialog);
    }, 1500);
  }
}

function turnToChapter(targetCh) {
  const nextT = targetCh === 1 ? 1 : 0;
  appState.lastTurnDir = nextT >= appState.pageT ? 1 : -1;
  appState.targetPageT = nextT;
  if (Math.abs(appState.pageT - appState.targetPageT) < 0.005) return;
  sound.playPageTurn();
  if (appState.reducedMotion) {
    appState.pageT = appState.targetPageT;
    appState.isAnimatingTurn = false;
    applyBookTurnState(appState.pageT);
    syncHUD();
  } else {
    appState.isAnimatingTurn = true;
  }
}

// =========================================================================
// CONTROLS & SCRUBBER EVENTS
// =========================================================================
btnPrev.addEventListener('click', () => turnToChapter(0));
btnNext.addEventListener('click', () => turnToChapter(1));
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
});

scrubberEl.addEventListener('change', () => {
  appState.isScrubbing = false;
  // Let user leave it at any mid-turn angle OR snap cleanly only if very close to 0 or 1!
  if (appState.pageT < 0.08) turnToChapter(0);
  else if (appState.pageT > 0.92) turnToChapter(1);
  syncHUD();
});

btnResetView.addEventListener('click', () => {
  appState.goalAzimuth = DEFAULT_CAM.azimuth;
  appState.goalPolar = DEFAULT_CAM.polar;
  appState.goalRadius = DEFAULT_CAM.radius;
  sound.playPop(520);
  showToast('视角已复位至经典折纸斜俯机位', 1600);
});

function syncMotionUI() {
  btnMotion.textContent = appState.reducedMotion ? '开启动效' : '减弱动效';
  petals3D.forEach((p) => { p.visible = !appState.reducedMotion; });
}
syncMotionUI();
btnMotion.addEventListener('click', () => {
  appState.reducedMotion = !appState.reducedMotion;
  syncMotionUI();
  sound.playPop(500);
});

btnAudio.addEventListener('click', () => {
  sound.setMuted(!sound.muted);
  btnAudio.textContent = sound.muted ? '🔇 静音' : '🔊 音效';
  if (!sound.muted) sound.playPluck(5, 0.12, 0.5);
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
    const isSolved = idx === 0 ? ch1.state.solved : ch2.state.solved;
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
  ch1.reset();
  ch2.reset();
  appState.finaleShown = false;
  appState.goalAzimuth = DEFAULT_CAM.azimuth;
  appState.goalPolar = DEFAULT_CAM.polar;
  appState.goalRadius = DEFAULT_CAM.radius;
  turnToChapter(0);
  syncHUD();
  showToast('已重置立体书，重新开始小狐游记！');
}
btnReplay.addEventListener('click', resetBook);
document.getElementById('btn-finale-replay').addEventListener('click', () => {
  finaleDialog.close('replay');
  resetBook();
});

window.addEventListener('keydown', (e) => {
  if (storyDialog.open || mapDialog.open || finaleDialog.open) return;
  if (e.key === 'ArrowRight') turnToChapter(1);
  if (e.key === 'ArrowLeft') turnToChapter(0);
});

// =========================================================================
// UNIFIED 3D RAYCAST INTERACTION: MECHANISMS vs 360° TABLE ROTATION!
// =========================================================================
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let activeDrag = null; // { mode: 'orbit' | 'pulltab' | 'rotor', ... }

function updatePointerNDC(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickMechanism(e) {
  if (appState.pageT > 0.08 && appState.pageT < 0.92) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(ndc, camera);
  const pool = appState.pageT < 0.5 ? ch1.interactables : ch2.interactables;
  const hits = raycaster.intersectObjects(pool, false);
  return hits.length > 0 ? hits[0] : null;
}

function getRotorScreenAngle(e, rotorMount) {
  const worldHub = new THREE.Vector3();
  rotorMount.getWorldPosition(worldHub);
  worldHub.project(camera);
  const rect = renderer.domElement.getBoundingClientRect();
  const sx = (worldHub.x * 0.5 + 0.5) * rect.width + rect.left;
  const sy = (-worldHub.y * 0.5 + 0.5) * rect.height + rect.top;
  return Math.atan2(e.clientY - sy, e.clientX - sx);
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button === 2) {
    // Right-drag always orbits table!
    e.preventDefault();
    renderer.domElement.setPointerCapture(e.pointerId);
    activeDrag = { mode: 'orbit', id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    hostEl.classList.add('dragging');
    return;
  }
  if (e.button !== 0) return;

  const hit = pickMechanism(e);
  if (hit) {
    const kind = hit.object.userData.kind;
    if (kind === 'ch1_envelope') {
      if (ch1.openEnvelope()) {
        showToast('信封已拆开！向右拉动右书缘的红纸拉条摆渡过溪～');
        syncHUD();
      }
      return;
    }
    if (kind === 'ch1_pulltab') {
      if (!ch1.state.envelopeOpened) {
        sound.playPop(340);
        showToast('先点开左页草坪上的火漆小信封哦！', 2000);
        return;
      }
      if (ch1.state.solved) return;
      renderer.domElement.setPointerCapture(e.pointerId);
      activeDrag = {
        mode: 'pulltab',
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
      const rm = hit.object.userData.rotorMount;
      activeDrag = {
        mode: 'rotor',
        id: e.pointerId,
        rotorMount: rm,
        lastAng: getRotorScreenAngle(e, rm),
        lastTime: performance.now(),
        movedRad: 0,
      };
      hostEl.classList.add('dragging');
      return;
    }
  }

  // Otherwise: drag anywhere on the 3D desk to freely orbit 360° (TABLE ROTATES!)
  renderer.domElement.setPointerCapture(e.pointerId);
  activeDrag = { mode: 'orbit', id: e.pointerId, lastX: e.clientX, lastY: e.clientY };
  hostEl.classList.add('dragging');
});

renderer.domElement.addEventListener('pointermove', (e) => {
  if (!activeDrag) {
    const hover = pickMechanism(e);
    hostEl.classList.toggle('pointer-interactive', !!hover);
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

  if (activeDrag.mode === 'pulltab') {
    const dx = e.clientX - activeDrag.startX;
    if (Math.abs(dx) > 6) activeDrag.moved = true;
    const nextP = Math.max(0, Math.min(1, activeDrag.startVal + dx / 135));
    const tick = Math.floor(nextP * 6);
    if (tick !== activeDrag.lastTick) {
      activeDrag.lastTick = tick;
      sound.playWoodTick(410 + tick * 42, 0.1);
    }
    const justSolved = ch1.setPull(nextP, () => {
      showToast('阿橘乘乌篷小舟渡溪啦！已盖朱砂印「渡」，拖动右下角滑块或点 → 翻页！', 3400);
      syncHUD();
      checkBothSolvedFinale();
    });
    if (justSolved) {
      activeDrag = null;
      hostEl.classList.remove('dragging');
    }
    return;
  }

  if (activeDrag.mode === 'rotor') {
    const ang = getRotorScreenAngle(e, activeDrag.rotorMount);
    let diff = ang - activeDrag.lastAng;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    const now = performance.now();
    const dt = Math.max(0.008, (now - activeDrag.lastTime) / 1000);
    activeDrag.lastAng = ang;
    activeDrag.lastTime = now;
    activeDrag.movedRad += Math.abs(diff);

    // Note: screen Y is downward so screen CW (+diff) maps to -rotation.z in 3D!
    ch2.state.rotorVel = -diff / dt;
    ch2.advanceRotor(
      -diff,
      () => syncHUD(),
      () => {
        showToast('三朵折纸粉荷全开！已盖朱砂印「丰」！', 3400);
        syncHUD();
        checkBothSolvedFinale();
      }
    );
  }
});

function endActiveDrag(e) {
  if (!activeDrag || e.pointerId !== activeDrag.id) return;
  const d = activeDrag;
  activeDrag = null;
  hostEl.classList.remove('dragging');

  if (d.mode === 'pulltab' && !d.moved && !ch1.state.solved) {
    // Effortless click-to-pull accessibility animation!
    const t0 = performance.now();
    const startV = ch1.state.pullProgress;
    const anim = (now) => {
      const k = Math.min(1, (now - t0) / 480);
      const ease = 1 - Math.pow(1 - k, 3);
      ch1.setPull(startV + (1 - startV) * ease, () => {
        showToast('阿橘乘乌篷小舟渡溪啦！已盖朱砂印「渡」！', 3400);
        syncHUD();
        checkBothSolvedFinale();
      });
      if (k < 1 && !ch1.state.solved) requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
  } else if (d.mode === 'rotor' && d.movedRad < 0.22) {
    // Effortless click-to-spin boost on windmill sails!
    ch2.state.rotorVel = Math.min(ch2.state.rotorVel - 5.2, -5.8);
    sound.playWoodTick(440, 0.11);
  }
}

renderer.domElement.addEventListener('pointerup', endActiveDrag);
renderer.domElement.addEventListener('pointercancel', endActiveDrag);
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

renderer.domElement.addEventListener('wheel', (e) => {
  e.preventDefault();
  appState.goalRadius = Math.max(13.2, Math.min(22.5, appState.goalRadius + e.deltaY * 0.008));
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
applyBookTurnState(0);
syncHUD();

function animate(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;
  const now = nowMs * 0.001;

  // 1) Smooth animated 3D page turn when triggered by arrows / map / keyboard
  if (appState.isAnimatingTurn) {
    const diff = appState.targetPageT - appState.pageT;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), dt * 1.05);
    // Ease gently near arrival
    const speed = Math.max(0.28, Math.min(1.15, Math.abs(diff) * 2.6 + 0.18));
    appState.pageT += Math.sign(diff) * Math.min(Math.abs(diff), dt * speed);
    applyBookTurnState(appState.pageT);
    if (Math.abs(appState.targetPageT - appState.pageT) < 0.002) {
      appState.pageT = appState.targetPageT;
      appState.isAnimatingTurn = false;
      applyBookTurnState(appState.pageT);
      syncHUD();
    }
  }

  // 2) Smooth 3D camera orbit + cinematic page-turn swoop & gentle headroom pullback (zero top clipping!)
  const turnSin = Math.sin(appState.pageT * Math.PI);
  const swoopAz = appState.goalAzimuth * (1 - 0.55 * turnSin);
  const swoopPol = appState.goalPolar + (0.94 - appState.goalPolar) * (0.45 * turnSin);
  const swoopRad = appState.goalRadius + 2.8 * turnSin;

  appState.camAzimuth += (swoopAz - appState.camAzimuth) * Math.min(1, dt * 8);
  appState.camPolar += (swoopPol - appState.camPolar) * Math.min(1, dt * 8);
  appState.camRadius += (swoopRad - appState.camRadius) * Math.min(1, dt * 8);

  const sinP = Math.sin(appState.camPolar);
  const cosP = Math.cos(appState.camPolar);
  camera.position.set(
    appState.camRadius * sinP * Math.sin(appState.camAzimuth),
    appState.camRadius * cosP + DEFAULT_CAM.targetY,
    appState.camRadius * sinP * Math.cos(appState.camAzimuth)
  );
  camera.lookAt(0, DEFAULT_CAM.targetY, 0);

  // 3) Update Chapter 1 & Chapter 2 animations and mechanisms (pass isTurning so dynamic actors never overwrite leaf-riding poses!)
  const isTurningNow = appState.pageT > 0.002 && appState.pageT < 0.998;
  ch1.update(dt, now, appState.reducedMotion, isTurningNow);
  ch2.update(
    dt,
    now,
    activeDrag && activeDrag.mode === 'rotor',
    () => syncHUD(),
    () => {
      showToast('三朵折纸粉荷全开！已盖朱砂印「丰」！', 3400);
      syncHUD();
      checkBothSolvedFinale();
    },
    appState.reducedMotion,
    isTurningNow
  );

  // 4) Gentle 3D drifting origami pink petals
  if (!appState.reducedMotion) {
    for (const p of petals3D) {
      const u = p.userData;
      p.position.x += (u.vx + Math.sin(now * 1.4 + u.phase) * 0.14) * dt;
      p.position.y += u.vy * dt;
      p.position.z += u.vz * dt;
      p.rotation.x += 1.2 * dt;
      p.rotation.y += 1.6 * dt;
      if (p.position.y < 0.05 || p.position.x > 6.5) {
        p.position.set(-5.8 + Math.random() * 8.5, 3.6 + Math.random() * 1.6, (Math.random() - 0.5) * 6.2);
      }
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
