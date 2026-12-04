import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const texCache = new Map();

export function loadTex(url, { flipX = false, linear = false } = {}) {
  const key = `${url}|${flipX}|${linear}`;
  if (texCache.has(key)) return texCache.get(key);
  const tex = loader.load(url);
  tex.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (flipX) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
  }
  texCache.set(key, tex);
  return tex;
}

// Helper: paint cotton/kraft fiber noise onto any 2D canvas
function addPaperGrain(ctx, w, h, strength = 1.0) {
  for (let i = 0; i < Math.floor((w * h) / 36); i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const a = Math.random() * 0.052 * strength;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,248,230,${a})` : `rgba(42,26,12,${a * 0.9})`;
    ctx.fillRect(x, y, 1 + Math.random() * 2.2, 1 + Math.random() * 1.4);
  }
}

// Procedural matte cotton/kraft paper material
const paperGrainCache = new Map();
export function makePaperMat(hex, { roughness = 0.92, side = THREE.FrontSide, flat = true } = {}) {
  const key = `${hex}|${roughness}|${side}|${flat}`;
  if (paperGrainCache.has(key)) return paperGrainCache.get(key);

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 256, 256);
  addPaperGrain(ctx, 256, 256, 1.0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const mat = new THREE.MeshStandardMaterial({ map, roughness, metalness: 0.0, flatShading: flat, side });
  paperGrainCache.set(key, mat);
  return mat;
}

// =========================================================================
// CUSTOM HAND-PAINTED PAPERCRAFT 3D ARCHITECTURAL TEXTURES (FOR VERSION A!)
// =========================================================================

// 1) Scalloped Chinese coral-terracotta tiled roof texture (瓦垄 + 暖阳质感)
let roofTileMatCache = null;
export function makeCoralRoofTileMat() {
  if (roofTileMatCache) return roofTileMatCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich warm coral gradient top-to-eave
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#c84533');
  g.addColorStop(0.55, '#dc5946');
  g.addColorStop(1, '#e66c55');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp vertical Chinese barrel-tile ribs (筒瓦垄)
  const cols = 16;
  const cw = 512 / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    const rg = ctx.createLinearGradient(x, 0, x + cw, 0);
    rg.addColorStop(0, 'rgba(110, 28, 18, 0.36)');
    rg.addColorStop(0.28, 'rgba(255, 198, 165, 0.24)');
    rg.addColorStop(0.65, 'rgba(218, 82, 62, 0.05)');
    rg.addColorStop(1, 'rgba(98, 24, 14, 0.34)');
    ctx.fillStyle = rg;
    ctx.fillRect(x, 0, cw, 512);
  }

  // Horizontal overlapping scalloped tile rows
  for (let row = 0; row < 12; row++) {
    const y = row * (512 / 12);
    ctx.strokeStyle = 'rgba(116, 30, 18, 0.30)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 224, 195, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 3);
    ctx.lineTo(512, y + 3);
    ctx.stroke();
  }

  // Decorative cream-gold eave drip trim at bottom edge
  ctx.fillStyle = '#f2caa2';
  ctx.fillRect(0, 492, 512, 20);
  for (let i = 0; i < cols; i++) {
    ctx.fillStyle = '#c24332';
    ctx.beginPath();
    ctx.arc(i * cw + cw * 0.5, 502, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  addPaperGrain(ctx, 512, 512, 1.1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  roofTileMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
  return roofTileMatCache;
}

// 2) Painted sandstone-kraft & timber-framed watermill wall texture (with lower stone masonry!)
let millWallMatCache = null;
export function makeMillWallMat() {
  if (millWallMatCache) return millWallMatCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Upper warm sandstone-kraft plaster
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#d8ba88');
  g.addColorStop(0.62, '#e6cd9e');
  g.addColorStop(1, '#c8b28a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Soft eave cast shadow at very top
  const es = ctx.createLinearGradient(0, 0, 0, 75);
  es.addColorStop(0, 'rgba(66, 38, 18, 0.38)');
  es.addColorStop(1, 'rgba(66, 38, 18, 0)');
  ctx.fillStyle = es;
  ctx.fillRect(0, 0, 512, 75);

  // 8 vertical timber frame columns + horizontal wooden tie beam
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    ctx.fillStyle = '#9c6c3f';
    ctx.fillRect(x - 5, 0, 10, 360);
    ctx.fillStyle = 'rgba(255, 224, 178, 0.28)';
    ctx.fillRect(x - 3, 0, 3, 360);
  }
  ctx.fillStyle = '#9c6c3f';
  ctx.fillRect(0, 14, 512, 16);
  ctx.fillRect(0, 352, 512, 18);

  // Lower carved stone masonry blocks (y = 370..512)
  const stoneColors = ['#cbb792', '#bfa982', '#d4c29e', '#b59f79'];
  for (let row = 0; row < 4; row++) {
    const y = 370 + row * 36;
    const offset = (row % 2) * 32;
    for (let col = -1; col < 9; col++) {
      const x = col * 64 + offset;
      ctx.fillStyle = stoneColors[(row * 3 + col + 8) % stoneColors.length];
      ctx.fillRect(x + 2, y + 2, 60, 32);
      ctx.strokeStyle = 'rgba(84, 62, 38, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 2, y + 2, 60, 32);
    }
  }

  addPaperGrain(ctx, 512, 512, 1.15);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  millWallMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0 });
  return millWallMatCache;
}

// 3) Cream-and-teal striped wooden village cottage facade texture
let teaWallMatCache = null;
export function makeTeaWallMat() {
  if (teaWallMatCache) return teaWallMatCache;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3e7c8';
  ctx.fillRect(0, 0, 512, 256);

  // Decorative teal vertical timber stripes & top/bottom wooden trim
  for (let x = 16; x < 512; x += 48) {
    ctx.fillStyle = '#5da49b';
    ctx.fillRect(x, 18, 16, 220);
  }
  ctx.fillStyle = '#8f5d34';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 228, 512, 28);

  // Cozy wooden door & warm lattice window on front panel
  ctx.fillStyle = '#7c4c28';
  ctx.fillRect(210, 62, 92, 168);
  ctx.strokeStyle = '#c89b62';
  ctx.lineWidth = 5;
  ctx.strokeRect(216, 68, 80, 158);
  // Window
  ctx.fillStyle = '#f6d57a';
  ctx.fillRect(88, 74, 72, 72);
  ctx.strokeStyle = '#634123';
  ctx.lineWidth = 6;
  ctx.strokeRect(88, 74, 72, 72);
  ctx.beginPath();
  ctx.moveTo(124, 74); ctx.lineTo(124, 146);
  ctx.moveTo(88, 110); ctx.lineTo(160, 110);
  ctx.stroke();

  addPaperGrain(ctx, 512, 256, 1.0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  teaWallMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });
  return teaWallMatCache;
}

// 4) Woven bamboo canopy texture for 3D covered sampan boat
let bambooCanopyMatCache = null;
export function makeBambooCanopyMat() {
  if (bambooCanopyMatCache) return bambooCanopyMatCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cfa063';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 32) {
      const off = ((y / 16) % 2) * 16;
      ctx.fillStyle = 'rgba(255, 232, 180, 0.22)';
      ctx.fillRect((x + off) % 256, y + 2, 26, 11);
      ctx.strokeStyle = 'rgba(104, 64, 26, 0.34)';
      ctx.lineWidth = 2;
      ctx.strokeRect((x + off) % 256, y + 2, 28, 12);
    }
  }
  addPaperGrain(ctx, 256, 256, 1.0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  bambooCanopyMatCache = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  return bambooCanopyMatCache;
}

// Striated stacked ivory book-page edge texture
export function makePageEdgeMat() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe5c8';
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(132,106,68,0.22)' : 'rgba(255,252,240,0.45)';
    ctx.fillRect(0, y, 64, 1.4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 });
}

// Soft grounded warm Contact Ambient Occlusion (AO) shadow disc — glues EVERY object physically onto paper!
let aoTexCache = null;
export function makeContactAO(rx = 0.65, rz = 0.45, opacity = 0.38) {
  if (!aoTexCache) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(46, 30, 14, 0.95)');
    g.addColorStop(0.52, 'rgba(54, 36, 18, 0.48)');
    g.addColorStop(1, 'rgba(54, 36, 18, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    aoTexCache = new THREE.CanvasTexture(c);
  }
  const geo = new THREE.PlaneGeometry(rx * 2, rz * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: aoTexCache,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.y = 0.006;
  return m;
}

// Carved crimson square ink seal texture ('渡' / '丰') stamped flat on 3D page margin
export function makeSealMesh(char) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(246, 238, 216, 0.78)';
  ctx.beginPath();
  ctx.roundRect(18, 18, 220, 220, 22);
  ctx.fill();

  ctx.strokeStyle = '#c43427';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(24, 24, 208, 208, 18);
  ctx.stroke();

  ctx.fillStyle = '#c43427';
  ctx.font = '900 132px "STKaiti", "KaiTi", "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const geo = new THREE.PlaneGeometry(0.95, 0.95);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

/**
 * Create a high-craft 3D Papercraft Cutout Card with grounded Contact AO + optional thick cardstock back + paper strut!
 */
export function createPopupCard(url, height, {
  aspect = 1.0,
  strut = true,
  thickBack = false,
  yaw = 0,
  aoScale = 1.0,
} = {}) {
  const group = new THREE.Group();
  const tex = loadTex(url);
  const w = height * aspect;

  // Contact AO stays strictly FLAT on the page plane — NEVER rotates vertical when the card folds!
  let aoMesh = null;
  const aoBaseOpacity = 0.34;
  if (aoScale > 0) {
    aoMesh = makeContactAO(w * 0.46 * aoScale, Math.max(0.24, w * 0.22 * aoScale), aoBaseOpacity);
    group.add(aoMesh);
  }

  // Inner foldGroup hinges strictly around the card's OWN bottom crease (local X axis),
  // so yawed cards NEVER dip a corner below y=0 through the page!
  const foldGroup = new THREE.Group();
  group.add(foldGroup);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.42,
    transparent: false,
    side: thickBack ? THREE.FrontSide : THREE.DoubleSide,
    roughness: 0.88,
    metalness: 0.0,
  });

  const geo = new THREE.PlaneGeometry(w, height);
  geo.translate(0, height * 0.5, 0);
  const frontMesh = new THREE.Mesh(geo, mat);
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  foldGroup.add(frontMesh);

  // Version B Museum Paper Theater: crisp cream-white cardstock backing offset cleanly behind artwork!
  let backCardMat = null;
  let backMesh = null;
  let midMesh = null;
  if (thickBack) {
    backCardMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0x1e1a14,
      emissive: 0xf0e4c8,
      emissiveIntensity: 0.94,
      alphaTest: 0.42,
      side: THREE.BackSide,
      roughness: 0.95,
    });
    backMesh = new THREE.Mesh(geo, backCardMat);
    backMesh.position.z = -0.026;
    backMesh.castShadow = true;
    foldGroup.add(backMesh);

    // Subtle mid cardstock core layer for tangible thickness from 3/4 angles
    const edgeCardMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0x24201a,
      emissive: 0xf7eed8,
      emissiveIntensity: 0.95,
      alphaTest: 0.42,
      side: THREE.FrontSide,
      roughness: 0.95,
    });
    midMesh = new THREE.Mesh(geo, edgeCardMat);
    midMesh.position.z = -0.014;
    foldGroup.add(midMesh);
    group.userData.edgeCardMat = edgeCardMat;
  }

  let strutMesh = null;
  if (strut) {
    const sShape = new THREE.Shape();
    const sh = Math.min(height * 0.40, 0.58);
    const sd = Math.min(height * 0.26, 0.36);
    sShape.moveTo(0, 0);
    sShape.lineTo(sd, 0);
    sShape.lineTo(0, sh);
    sShape.closePath();
    const sGeo = new THREE.ShapeGeometry(sShape);
    sGeo.rotateY(Math.PI / 2);
    strutMesh = new THREE.Mesh(sGeo, makePaperMat('#efe4c6', { side: THREE.DoubleSide }));
    strutMesh.position.set(0, 0.005, thickBack ? -0.032 : -0.016);
    strutMesh.castShadow = true;
    foldGroup.add(strutMesh);
  }

  group.rotation.y = yaw;
  group.userData.cardMat = mat;
  group.userData.foldGroup = foldGroup;
  group.userData.applyFold = (openAmt, foldDir = -1) => {
    const a = Math.max(0, Math.min(1, openAmt));
    const closeT = 1 - a;
    // Hinge face-UP backward (-1) toward the sky/camera so artwork stays vibrant (never flashing blank white card backs!),
    // with smooth height tuck in the lower 52% so even tall buildings stay 100% inside the book edges.
    foldGroup.rotation.x = closeT * (Math.PI * 0.38) * foldDir;
    const tScale = Math.min(1, a / 0.52);
    const yScale = tScale * tScale * (3 - 2 * tScale);
    foldGroup.scale.set(1, Math.max(0.01, yScale), 1);
    // Tiny upward lift while hinging backward (-Z) so card backing thickness stays strictly above y=0
    foldGroup.position.y = foldDir < 0 ? 0.022 * a * closeT : 0;

    if (backMesh) backMesh.position.z = -0.026 * a * a;
    if (midMesh) midMesh.position.z = -0.014 * a * a;
    if (strutMesh) {
      strutMesh.visible = a > 0.22;
      strutMesh.scale.z = Math.max(0.01, a);
      strutMesh.position.z = (thickBack ? -0.032 : -0.016) * a * a;
    }
    if (aoMesh) {
      aoMesh.visible = a > 0.04;
      aoMesh.material.opacity = aoBaseOpacity * a;
    }
  };
  group.userData.setTexture = (newUrl) => {
    const nextTex = loadTex(newUrl);
    mat.map = nextTex;
    mat.needsUpdate = true;
    if (backCardMat) {
      backCardMat.map = nextTex;
      backCardMat.needsUpdate = true;
    }
    if (group.userData.edgeCardMat) {
      group.userData.edgeCardMat.map = nextTex;
      group.userData.edgeCardMat.needsUpdate = true;
    }
  };
  return group;
}

// =========================================================================
// TRUE 3D VOLUMETRIC SCULPTURAL BUILDERS FOR VERSION A (SURPASS THE ORIGINAL!)
// =========================================================================

// 3D Sculptural Low-Poly Origami Pink Peach-Blossom Tree (lush multi-tiered sakura clusters + green leaf sprigs!)
export function build3DPeachTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunkMat = makePaperMat('#7c4d2b', { flat: true });
  const pinkDeep = makePaperMat('#ed88a2', { flat: true });
  const pinkMid = makePaperMat('#f6afc0', { flat: true });
  const creamBlossom = makePaperMat('#fde1e8', { flat: true });
  const leafMat = makePaperMat('#4a8452', { flat: true });

  // Tapered sculptural trunk with subtle root flare
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.20, 0.22, 6), trunkMat);
  rootFlare.position.y = 0.11;
  rootFlare.castShadow = true;
  g.add(rootFlare);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.72, 6), trunkMat);
  trunk.position.y = 0.44;
  trunk.castShadow = true;
  g.add(trunk);

  // Three organic branching limbs
  [
    [-0.16, 0.68, 0.06, 0.56, 0.2],
    [0.17, 0.66, -0.05, -0.52, -0.15],
    [0.02, 0.72, 0.15, 0.12, 0.48],
  ].forEach(([bx, by, bz, rz, rx]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, 0.40, 5), trunkMat);
    br.position.set(bx, by, bz);
    br.rotation.set(rx, 0, rz);
    br.castShadow = true;
    g.add(br);
  });

  // 9 rich overlapping origami pink blossom clusters (matches spread_01_ferry cherry-blossom density!)
  const puffs = [
    [0.0, 1.14, 0.0, 0.44, pinkMid],
    [-0.34, 0.94, 0.14, 0.34, pinkDeep],
    [0.35, 0.96, -0.08, 0.35, pinkMid],
    [0.08, 0.98, 0.30, 0.30, creamBlossom],
    [-0.14, 1.32, -0.14, 0.30, creamBlossom],
    [0.20, 1.26, 0.18, 0.27, pinkDeep],
    [-0.28, 1.16, -0.22, 0.28, pinkMid],
    [0.24, 0.86, 0.24, 0.24, pinkMid],
    [-0.08, 0.92, -0.32, 0.26, pinkDeep],
  ];
  puffs.forEach(([px, py, pz, r, mat]) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    m.position.set(px, py, pz);
    m.rotation.set(px * 2.4, py * 3.1, pz * 2.2);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  // Crisp folded emerald paper leaf accents peeking out beneath the blossoms
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 4), leafMat);
    leaf.position.set(Math.cos(a) * 0.42, 0.78, Math.sin(a) * 0.42);
    leaf.rotation.set(Math.sin(a) * 1.1, a, -Math.cos(a) * 1.1);
    g.add(leaf);
  }

  g.add(makeContactAO(0.62, 0.54, 0.36));
  g.scale.setScalar(scale);
  return g;
}

// 3D Handcrafted Wooden Trail Signpost (木路标 — iconic miniature charm from spread_01_ferry!)
export function build3DSignpost() {
  const g = new THREE.Group();
  const postMat = makePaperMat('#87562d');
  const boardMat = makePaperMat('#a86e3b');
  const boardLight = makePaperMat('#bc824a');

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.86, 0.085), postMat);
  post.position.y = 0.43;
  post.castShadow = true;
  g.add(post);

  // Upper right-pointing wooden plank arrow
  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.15, 0.045), boardLight);
  topBoard.position.set(0.06, 0.70, 0.04);
  topBoard.rotation.z = 0.04;
  topBoard.castShadow = true;
  g.add(topBoard);

  // Lower left-pointing wooden plank arrow
  const lowBoard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.045), boardMat);
  lowBoard.position.set(-0.04, 0.50, -0.04);
  lowBoard.rotation.z = -0.05;
  lowBoard.castShadow = true;
  g.add(lowBoard);

  // Tiny moss base pebbles
  const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), makePaperMat('#8b8b72'));
  p1.position.set(0.11, 0.05, 0.06);
  p1.scale.y = 0.65;
  g.add(p1);

  g.add(makeContactAO(0.32, 0.24, 0.30));
  return g;
}

// 3D Faceted Mossy Origami Rock Cluster with tiny upright paper grass blades!
export function build3DMossRock(scale = 1.0, warm = false) {
  const g = new THREE.Group();
  const c1 = warm ? '#a59272' : '#7b8a6c';
  const c2 = warm ? '#8d7d62' : '#5e7356';
  const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), makePaperMat(c1, { flat: true }));
  r1.position.set(0, 0.14, 0);
  r1.scale.set(1.15, 0.78, 0.95);
  r1.rotation.set(0.3, 0.8, 0.2);
  r1.castShadow = true;
  r1.receiveShadow = true;
  g.add(r1);

  const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), makePaperMat(c2, { flat: true }));
  r2.position.set(0.20, 0.09, 0.10);
  r2.scale.set(1.0, 0.72, 0.9);
  r2.rotation.set(0.6, 0.2, 0.4);
  r2.castShadow = true;
  g.add(r2);

  // 3 dainty folded emerald paper grass blades sprouting beside the stone
  const grassMat = makePaperMat('#4f8b55', { side: THREE.DoubleSide });
  [-0.14, -0.08, -0.02].forEach((gx, i) => {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.22 + i * 0.04, 3), grassMat);
    blade.position.set(gx, 0.11, 0.14);
    blade.rotation.z = (1 - i) * 0.26;
    blade.castShadow = true;
    g.add(blade);
  });

  g.add(makeContactAO(0.36, 0.28, 0.30));
  g.scale.setScalar(scale);
  return g;
}

// 3D Cascading Turquoise-and-Foam Paper Millrace Waterfall Chute (iconic detail from spread_02_watermill!)
export function build3DMillraceChute() {
  const g = new THREE.Group();
  const wallMat = makePaperMat('#9f8760');
  const waterMat1 = makePaperMat('#5bb8ba', { flat: false, roughness: 0.75 });
  const waterMat2 = makePaperMat('#8ed6d4', { flat: false, roughness: 0.72 });
  const foamMat = makePaperMat('#eefaf6', { roughness: 0.8 });

  // Slanted stone trough walls descending from mill plaza down into the turquoise creek (all verts >= y=0)
  const chuteLen = 1.28;
  [-0.22, 0.22].forEach((wz) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(chuteLen, 0.18, 0.08), wallMat);
    wall.position.set(0, 0.25, wz);
    wall.rotation.z = 0.24; // High on right (+X toward mill), low on left (-X into creek)
    wall.castShadow = true;
    wall.receiveShadow = true;
    g.add(wall);
  });

  // Layered stepped turquoise paper water ribbon pouring down the trough
  const stream = new THREE.Mesh(new THREE.BoxGeometry(chuteLen + 0.06, 0.06, 0.38), waterMat1);
  stream.position.set(-0.02, 0.23, 0);
  stream.rotation.z = 0.24;
  stream.receiveShadow = true;
  g.add(stream);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(chuteLen * 0.85, 0.04, 0.20), waterMat2);
  crest.position.set(-0.04, 0.27, 0);
  crest.rotation.z = 0.24;
  g.add(crest);

  // Animated shimmering cut-paper foam curls cascading down the waterfall!
  const foamStrips = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.26 - i * 0.02), foamMat);
    f.userData = { phase: i * 0.25 };
    f.rotation.z = 0.24;
    g.add(f);
    foamStrips.push(f);
  }

  // White paper splash ripple ring at bottom creek entry
  const splash = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.03, 14), foamMat);
  splash.position.set(-0.68, 0.02, 0);
  g.add(splash);

  g.userData.foamStrips = foamStrips;
  g.userData.splash = splash;
  return g;
}

// 3D Sculptural Tiered Origami Pine Tree (4 stacked crisp folded emerald cones!)
export function build3DPineTree(scale = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.32, 6), makePaperMat('#7c502c'));
  trunk.position.y = 0.16;
  trunk.castShadow = true;
  g.add(trunk);

  const greens = ['#2c593e', '#346848', '#3c7753', '#488860'];
  const tiers = [
    { y: 0.48, r: 0.46, h: 0.50 },
    { y: 0.78, r: 0.38, h: 0.46 },
    { y: 1.06, r: 0.29, h: 0.42 },
    { y: 1.32, r: 0.19, h: 0.36 },
  ];
  tiers.forEach((t, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 6), makePaperMat(greens[i], { flat: true }));
    cone.position.y = t.y;
    cone.rotation.y = i * 0.28;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  });

  g.add(makeContactAO(0.46, 0.44, 0.35));
  g.scale.setScalar(scale);
  return g;
}

// 3D Sculpted Chinese Ferry Tea Pavilion (columns, tea table, balustrades, tiled coral upturned roof, lanterns!)
export function build3DFerryPavilion() {
  const g = new THREE.Group();
  const creamWood = makePaperMat('#f2e5c6');
  const railMat = makePaperMat('#c67d46');
  const roofMat = makeCoralRoofTileMat();

  // Raised wooden floor deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 1.56), makePaperMat('#d6b17b'));
  deck.position.y = 0.07;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // 4 corner columns + low railings
  const offs = [[-0.64, -0.64], [0.64, -0.64], [-0.64, 0.64], [0.64, 0.64]];
  offs.forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.06, 0.11), creamWood);
    col.position.set(px, 0.64, pz);
    col.castShadow = true;
    g.add(col);
  });
  // Back & side railings (open front for welcoming charm!)
  const rBack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.06), railMat);
  rBack.position.set(0, 0.28, -0.64);
  const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.36), railMat);
  rLeft.position.set(-0.64, 0.28, 0);
  const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 1.36), railMat);
  rRight.position.set(0.64, 0.28, 0);
  g.add(rBack, rLeft, rRight);

  // Mini tea table & 2 stools inside!
  const table = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.34), makePaperMat('#945d32'));
  table.position.set(0, 0.26, 0);
  g.add(table);

  // Sweeping concave square Chinese tiled roof (bottom-to-top LatheGeometry so V=0 eave trim sits on bottom lip!)
  const pts = [
    new THREE.Vector2(1.38, 1.24),
    new THREE.Vector2(1.26, 1.18),
    new THREE.Vector2(0.76, 1.38),
    new THREE.Vector2(0.32, 1.72),
    new THREE.Vector2(0.01, 2.02),
  ];
  const roofGeo = new THREE.LatheGeometry(pts, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  g.add(roof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), makePaperMat('#eab84c'));
  finial.position.y = 2.04;
  g.add(finial);

  // 2 glowing round red paper lanterns hanging under the front eaves!
  const lanMat = new THREE.MeshStandardMaterial({ color: 0xe64536, emissive: 0xff8a30, emissiveIntensity: 0.45, roughness: 0.7 });
  [-0.74, 0.74].forEach((lx) => {
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanMat);
    lan.position.set(lx, 1.02, 0.68);
    g.add(lan);
  });

  g.add(makeContactAO(1.05, 1.02, 0.36));
  return g;
}

// 3D Sculpted Hollow Circular Chinese Moon-Gate (ExtrudeGeometry with REAL see-through circular hole!)
export function build3DMoonGate() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-1.05, 0);
  shape.lineTo(1.05, 0);
  shape.lineTo(1.05, 1.48);
  shape.quadraticCurveTo(0, 1.66, -1.05, 1.48);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0.74, 0.58, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const wallGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  wallGeo.translate(0, 0, -0.12);
  const wall = new THREE.Mesh(wallGeo, makePaperMat('#f0e2c0', { flat: false }));
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Warm terracotta circular arch ring trim around hole
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.045, 8, 28), makePaperMat('#d85442'));
  ring.position.set(0, 0.74, 0.12);
  g.add(ring);
  const ringB = ring.clone();
  ringB.position.z = -0.12;
  g.add(ringB);

  // Curved coral tiled roof cap over Moon-Gate!
  const roofMat = makeCoralRoofTileMat();
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.56), roofMat);
  cap.position.set(0, 1.62, 0);
  cap.castShadow = true;
  g.add(cap);
  // Upturned wing eaves left & right
  [-1.24, 1.24].forEach((ex) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 0.54), roofMat);
    wing.position.set(ex, 1.68, 0);
    wing.rotation.z = ex > 0 ? 0.34 : -0.34;
    wing.castShadow = true;
    g.add(wing);
  });

  g.add(makeContactAO(1.18, 0.45, 0.36));
  return g;
}

// 3D Hollow Wooden Covered Sampan Boat (乌篷小舟 — true 3D hull + woven bamboo arched roof + lantern!)
export function build3DSampanBoat() {
  const g = new THREE.Group();
  const hullMat = makePaperMat('#8e592c');
  const insideMat = makePaperMat('#5d3719');

  // Tapered boat hull
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.18, 1.48, 6), hullMat);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.65, 1.0, 1.35);
  hull.position.y = 0.16;
  hull.castShadow = true;
  g.add(hull);

  // Dark boat interior floor
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.44), insideMat);
  deck.position.y = 0.24;
  g.add(deck);

  // Arched woven bamboo canopy (half-cylinder!)
  const canopyGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.72, 12, 1, true, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, makeBambooCanopyMat());
  canopy.position.set(-0.04, 0.24, 0);
  canopy.castShadow = true;
  g.add(canopy);

  // Tiny warm glowing bow lantern!
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.03), hullMat);
  pole.position.set(0.76, 0.42, 0);
  pole.rotation.z = 0.42;
  g.add(pole);
  const glowLan = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffc857, emissive: 0xffa028, emissiveIntensity: 0.9 })
  );
  glowLan.position.set(0.86, 0.38, 0);
  g.add(glowLan);

  g.add(makeContactAO(0.82, 0.36, 0.28));
  return g;
}

// 3D Striped Chinese Tea Cottage (4 walls + painted doors/windows + sweeping tiled coral roof + glowing lantern!)
export function build3DTeaCottage() {
  const g = new THREE.Group();
  const wallMat = makeTeaWallMat();
  const roofMat = makeCoralRoofTileMat();

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 1.24), makePaperMat('#cbb68c'));
  base.position.y = 0.07;
  base.receiveShadow = true;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.92, 1.08), wallMat);
  body.position.y = 0.58;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Solid gable triangles under double-slope roof so side views have zero gap!
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.54, 0);
  gableShape.lineTo(0.54, 0);
  gableShape.lineTo(0, 0.42);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.60, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-0.80, 1.02, 0);
  const gable = new THREE.Mesh(gableGeo, makePaperMat('#f0e2c0'));
  gable.castShadow = true;
  g.add(gable);

  // Pitched coral tiled double-slope roof with upturned ridges!
  const slopeL = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.10, 0.82), roofMat);
  slopeL.position.set(0, 1.24, -0.32);
  slopeL.rotation.x = -0.52;
  slopeL.castShadow = true;
  g.add(slopeL);

  const slopeR = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.10, 0.82), roofMat);
  slopeR.position.set(0, 1.24, 0.32);
  slopeR.rotation.x = 0.52;
  slopeR.castShadow = true;
  g.add(slopeR);

  // Top roof ridge beam + upturned ridge ends
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.10, 0.12), makePaperMat('#c64331'));
  ridge.position.y = 1.46;
  g.add(ridge);

  // Hanging red paper lantern under front-right eave
  const lanMat = new THREE.MeshStandardMaterial({ color: 0xe64536, emissive: 0xff8a26, emissiveIntensity: 0.45, roughness: 0.6 });
  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanMat);
  lan.position.set(0.68, 0.88, 0.62);
  g.add(lan);

  g.add(makeContactAO(1.12, 0.82, 0.36));
  g.userData.lanternMat = lanMat;
  return g;
}

// Paper-stick yellow sun + origami clouds + rounded sage hills
export function buildPaperStickSun() {
  const g = new THREE.Group();
  const stickMat = makePaperMat('#f2e6c8');
  const sunMat = makePaperMat('#f5be3b', { roughness: 0.86, side: THREE.DoubleSide });
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.055, 2.05, 0.03), stickMat);
  stick.position.y = 1.02;
  stick.castShadow = true;
  g.add(stick);

  const head = new THREE.Group();
  head.position.y = 2.05;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 24), sunMat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  head.add(disc);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.035), sunMat);
    ray.position.set(Math.cos(ang) * 0.66, Math.sin(ang) * 0.66, 0);
    ray.rotation.z = ang - Math.PI / 2;
    ray.castShadow = true;
    head.add(ray);
  }
  g.add(head);
  g.userData.sunHead = head;
  return g;
}

export function buildPaperStickCloud(height = 1.65, scale = 1.0) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.045, height, 0.025), makePaperMat('#f3ead2'));
  stick.position.y = height * 0.5;
  stick.castShadow = true;
  g.add(stick);
  const cloudMat = makePaperMat('#f8f1dc', { flat: true });
  const puff = new THREE.Group();
  puff.position.y = height;
  puff.scale.setScalar(scale);
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), cloudMat);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), cloudMat);
  c2.position.set(-0.26, -0.05, 0);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.21, 0), cloudMat);
  c3.position.set(0.26, -0.06, 0);
  [c1, c2, c3].forEach((m) => { m.scale.z = 0.42; m.castShadow = true; puff.add(m); });
  g.add(puff);
  return g;
}

export function buildRoundedHills(width, peaks, hex, depth = 0.12) {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  let prevX = -hw;
  peaks.forEach(([px, py], i) => {
    const mid = (prevX + px) * 0.5;
    shape.quadraticCurveTo(mid, py * (i === 0 ? 0.68 : 0.94), px, py);
    prevX = px;
  });
  shape.quadraticCurveTo((prevX + hw) * 0.5, peaks[peaks.length - 1][1] * 0.58, hw, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  const mesh = new THREE.Mesh(geo, makePaperMat(hex, { flat: false }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
