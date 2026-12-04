import * as THREE from 'three';
import {
  loadTex,
  makePaperMat,
  makeCoralRoofTileMat,
  makeMillWallMat,
  makeContactAO,
  makeSealMesh,
  createPopupCard,
  build3DPeachTree,
  build3DPineTree,
  build3DFerryPavilion,
  build3DMoonGate,
  build3DSampanBoat,
  build3DTeaCottage,
  build3DSignpost,
  build3DMossRock,
  build3DMillraceChute,
  buildPaperStickSun,
  buildPaperStickCloud,
  buildRoundedHills,
} from './textures.js';
import { sound } from './audio.js';

export const CHAPTER_META = [
  {
    id: 0,
    kicker: 'CHAPTER 01 / 02 · 桃源',
    plate: 'PLATE 01',
    title: '桃源古渡',
    place: '春风十里 · 桃花渡口',
    seal: '渡',
    taskInitial: '点开左页花瓣小径旁的火漆小信封，开启阿橘的摆渡信途。',
    taskStep2: '信封已拆开！按住右侧书边「红纸拉条」向右拖曳（或轻点），摆渡过溪！',
    taskDone: '阿橘乘乌篷小舟稳稳渡过桃花溪，已盖朱印「渡」！拖动右下角滑块或点 → 翻往下一折。',
    storyKicker: '🍃 阿橘的信途 · 卷一',
    storyInitial: '暖春三月，戴小竹笠的小赤狐阿橘带着火漆信来到桃花渡口，对岸圆月门前的玉兔渡夫正摇桨相候。',
    storySolved: '红纸拉条一拉，乌篷折纸小舟载着阿橘轻盈滑过碧溪，与对岸玉兔云芽欢快汇合！',
    modalP1: '多层剪纸春草落差间铺满野花与落英，木路标立在石板小径岔口，雕花茶亭与青苔圆月门隔溪相望。',
    modalP2: '点击右上角可随时秒切对比「版本 A · 真3D微缩」与「版本 B · 白边纸雕」两种视觉风格；拖曳绿桌可 360° 欣赏纸雕凹凸光影。',
    modalMech: '【真 3D 立体书机关】点击掀开 3D 火漆信封盖 → 向右拖拽（或轻点）书页边缘的 3D 红色纸拉条，驱动乌篷小舟渡溪！',
  },
  {
    id: 1,
    kicker: 'CHAPTER 02 / 02 · 稻香',
    plate: 'PLATE 02',
    title: '稻香大水坊',
    place: '金色麦浪 · 荷塘风轮',
    seal: '丰',
    taskInitial: '直接按住八角大水坊上的 3D 木格风轮绕轴拖转 3 圈（或轻点叶片），唤醒三朵粉荷！',
    taskDone: '三朵立体折纸粉荷在荷叶垫上全部绽放，阿橘跳过拱桥与团子欢庆——已盖朱印「丰」！',
    storyKicker: '🌾 阿橘的信途 · 卷二',
    storyInitial: '穿过圆月门便是五层阶梯金黄麦浪。青苔八角石台上的珊瑚飞檐大水坊伴着引水瀑布槽立在溪畔，小熊猫团子正盼着转起大风轮。',
    storySolved: '大风轮吱呀呀转满三圈，碧溪三片荷叶上的折纸粉荷依次盛开，阿橘蹦过红木拱桥与团子举杯同贺！',
    modalP1: '本折致敬《The Folded Atlas · The Signal Mill》：八角水坊稳坐青苔石砌广场，瀑布引水槽注入多层剪纸碧溪。',
    modalP2: '每转动满一圈，清泉唤醒荷叶上一朵立体粉荷；转满三圈后茶坊灯暖、阿橘蹦过红木拱桥奔向团子！',
    modalMech: '【真 3D 立体书机关】直接按住 3D 大风轮叶片拖转（带物理角动量惯性）或轻点叶片加速，累计转满 3 圈开花通关！',
  },
];

const ASPECTS = {
  flower_bush: 377 / 242,
  peach_shrub: 344 / 285,
  grass_tuft: 286 / 209,
  stone_lantern: 234 / 320,
  fence: 363 / 220,
  hills_card: 365 / 205,
  pavilion: 783 / 781,
  moongate: 354 / 329,
  sampan: 397 / 184,
  tea_cottage: 783 / 678,
  watermill_tower: 318 / 441,
  arch_bridge: 386 / 226,
  peach_tree: 354 / 384,
  pine_tree: 286 / 383,
  wheat_sheaf: 295 / 386,
  fox_hop: 393 / 431,
  fox_cheer: 348 / 438,
  rabbit: 233 / 384,
  panda_tea: 383 / 452,
  lotus_bud: 169 / 228,
  lotus_bloom: 299 / 246,
};

function addPopup(registry, parent, obj, { x, z, side, foldDir, foldScaleY = false, isFlatDecal = false }) {
  // Measure exact LOCAL 3D bounding height & horizontal footprint BEFORE parenting to pivot(x,y,z)!
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const height = isFlatDecal ? 0.04 : Math.max(0.22, Number.isFinite(box.max.y) ? box.max.y : 1.0);
  const halfW = Number.isFinite(box.max.x) ? (box.max.x - box.min.x) * 0.5 : 0.45;
  const halfD = Number.isFinite(box.max.z) ? (box.max.z - box.min.z) * 0.5 : 0.35;
  const radius = isFlatDecal ? 0.48 : Math.min(1.75, Math.max(0.22, Math.max(halfW, halfD * 0.55)));

  const pivot = new THREE.Group();
  pivot.position.set(x, 0.015, z);
  pivot.add(obj);
  parent.add(pivot);

  // Default all illustrated cards to face-UP backward hinge (-1) so artwork faces camera instead of blank white backs!
  // Back-rim cards (z < -2.75, i.e., rear hills) retract straight vertically (foldScaleY) so they never overhang z=-3.6!
  const useVerticalRetract = foldScaleY || (!isFlatDecal && z < -2.75);
  const resolvedFoldDir = foldDir !== undefined ? foldDir : -1;

  const item = {
    pivot,
    obj,
    side,
    baseX: x,
    baseZ: z,
    u: Math.abs(x),
    height,
    radius,
    foldDir: resolvedFoldDir,
    foldScaleY: useVerticalRetract,
    isFlatDecal,
  };
  pivot.userData.popupItem = item;
  registry.push(item);
  return pivot;
}

function populateFoliageList(list, { items, leftPopups, rightPopups, spriteUrl, isB, swayList }) {
  list.forEach((f, idx) => {
    const card = createPopupCard(spriteUrl(f.file), f.h, {
      aspect: ASPECTS[f.key],
      strut: f.strut !== false,
      thickBack: isB,
      yaw: f.yaw || 0,
      aoScale: f.aoScale ?? 0.90,
    });
    const parent = f.side === 'left' ? leftPopups : rightPopups;
    addPopup(items, parent, card, { x: f.x, z: f.z, side: f.side });
    if (f.sway) {
      swayList.push({
        obj: card,
        amp: f.sway,
        speed: 1.8 + (idx % 5) * 0.25,
        phase: idx * 1.13,
      });
    }
  });
}

// =========================================================================
// CHAPTER 1: 《桃源古渡》 — Calibrated to Museum Layered Cut-Paper Floor Map!
// =========================================================================
export function buildChapter1(mode = 'A') {
  const isB = mode === 'B';
  const spriteDir = isB ? './assets/sprites_diecut' : './assets/sprites';
  const sp = (name) => `${spriteDir}/${name}`;

  const root = new THREE.Group();
  const leftPopups = new THREE.Group();
  const rightPopups = new THREE.Group();
  root.add(leftPopups, rightPopups);

  const items = [];
  const interactables = [];
  const swayList = [];

  // 1) Back rolling sage origami hills (segmented narrower spans so they hug the curved turning leaf cleanly!) + paper-stick sun & clouds
  if (isB) {
    const hLBack = createPopupCard(sp('hills_card.webp'), 1.56, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, aoScale: 0.72 });
    addPopup(items, leftPopups, hLBack, { x: -3.05, z: -3.26, side: 'left', foldDir: 1 });

    const hLFront = createPopupCard(sp('hills_card.webp'), 1.16, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: 0.05, aoScale: 0.62 });
    addPopup(items, leftPopups, hLFront, { x: -1.48, z: -3.04, side: 'left', foldDir: 1 });

    const hRBack = createPopupCard(sp('hills_card.webp'), 1.62, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: -0.04, aoScale: 0.72 });
    addPopup(items, rightPopups, hRBack, { x: 2.95, z: -3.26, side: 'right', foldDir: 1 });

    const hRFront = createPopupCard(sp('hills_card.webp'), 1.12, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: -0.06, aoScale: 0.62 });
    addPopup(items, rightPopups, hRFront, { x: 1.52, z: -3.02, side: 'right', foldDir: 1 });
  } else {
    const hillL1a = buildRoundedHills(2.6, [[-0.7, 1.05], [0.5, 1.36]], '#95ab7e', 0.10);
    addPopup(items, leftPopups, hillL1a, { x: -3.85, z: -3.28, side: 'left', foldScaleY: true });

    const hillL1b = buildRoundedHills(2.5, [[-0.5, 1.24], [0.7, 0.94]], '#95ab7e', 0.10);
    addPopup(items, leftPopups, hillL1b, { x: -1.55, z: -3.26, side: 'left', foldScaleY: true });

    const hillL2 = buildRoundedHills(3.2, [[-0.9, 0.72], [0.5, 0.88]], '#adc093', 0.08);
    addPopup(items, leftPopups, hillL2, { x: -2.65, z: -2.92, side: 'left', foldScaleY: true });

    const hillR1a = buildRoundedHills(2.4, [[-0.6, 0.96], [0.5, 1.38]], '#8ca476', 0.10);
    addPopup(items, rightPopups, hillR1a, { x: 1.55, z: -3.26, side: 'right', foldScaleY: true });

    const hillR1b = buildRoundedHills(2.5, [[-0.5, 1.32], [0.7, 1.08]], '#8ca476', 0.10);
    addPopup(items, rightPopups, hillR1b, { x: 3.85, z: -3.28, side: 'right', foldScaleY: true });
  }

  // Sun & clouds retract vertically behind the hills (foldScaleY: true) so tall sticks never swing through roofs!
  const sun = buildPaperStickSun();
  addPopup(items, leftPopups, sun, { x: -2.95, z: -3.38, side: 'left', foldScaleY: true });

  const cloudL = buildPaperStickCloud(1.62, 0.85);
  addPopup(items, leftPopups, cloudL, { x: -4.18, z: -3.25, side: 'left', foldScaleY: true });

  const cloudR = buildPaperStickCloud(1.82, 0.80);
  addPopup(items, leftPopups, cloudR, { x: -1.62, z: -3.35, side: 'left', foldScaleY: true });

  // 2) Hero Architecture, Trees & Sampan Boat — ALIGNED TO CARVED STONE COURTYARDS ON FLOOR MAP!
  let sampanObj;
  let sampanPivot;

  if (isB) {
    // Tea Pavilion stands squarely on the carved square courtyard (-3.26, -1.62)!
    const pavilion = createPopupCard(sp('pavilion.webp?v=2'), 2.38, { aspect: ASPECTS.pavilion, strut: true, thickBack: true, yaw: 0.14 });
    addPopup(items, leftPopups, pavilion, { x: -3.26, z: -1.62, side: 'left' });

    // Moon-Gate stands squarely on the circular carved mossy stone pad (+3.52, -1.08)!
    const moonGate = createPopupCard(sp('moongate.webp'), 2.26, { aspect: ASPECTS.moongate, strut: true, thickBack: true, yaw: -0.26 });
    addPopup(items, rightPopups, moonGate, { x: 3.52, z: -1.08, side: 'right' });

    [
      { x: -4.45, z: -0.35, h: 1.68, side: 'left', yaw: 0.16 },
      { x: -3.88, z: -2.55, h: 1.54, side: 'left', yaw: 0.06 },
      { x: -1.58, z: -2.18, h: 1.44, side: 'left', yaw: -0.10 },
      { x: 4.52, z: -0.45, h: 1.64, side: 'right', yaw: -0.18 },
      { x: 2.38, z: -2.28, h: 1.52, side: 'right', yaw: -0.08 },
      { x: 3.92, z: 1.68, h: 1.42, side: 'right', yaw: -0.14 },
    ].forEach((p) => {
      const card = createPopupCard(sp('peach_tree.webp'), p.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: p.yaw });
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, card, { x: p.x, z: p.z, side: p.side });
    });

    [
      { x: -4.65, z: -2.32, h: 1.58, side: 'left', yaw: 0.14 },
      { x: -4.48, z: 2.38, h: 1.24, side: 'left', yaw: 0.12 },
      { x: 4.65, z: -2.22, h: 1.50, side: 'right', yaw: -0.15 },
    ].forEach((p) => {
      const card = createPopupCard(sp('pine_tree.webp'), p.h, { aspect: ASPECTS.pine_tree, strut: true, thickBack: true, yaw: p.yaw });
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, card, { x: p.x, z: p.z, side: p.side });
    });

    sampanObj = createPopupCard(sp('sampan.webp'), 0.88, { aspect: ASPECTS.sampan, strut: false, thickBack: true, yaw: -0.18, aoScale: 0.85 });
    sampanPivot = addPopup(items, rightPopups, sampanObj, { x: 0.36, z: 0.62, side: 'right' });
  } else {
    // Version A: Standalone high-res 3/4 sculpted-paper Ferry Pavilion standee + 3D Hollow Moon-Gate, 3D Boat & Volumetric Trees!
    const pavilion = createPopupCard(sp('pavilion.webp?v=2'), 2.38, { aspect: ASPECTS.pavilion, strut: true, thickBack: true, yaw: 0.14 });
    addPopup(items, leftPopups, pavilion, { x: -3.26, z: -1.62, side: 'left' });

    const moonGate = build3DMoonGate();
    moonGate.rotation.y = -0.34;
    addPopup(items, rightPopups, moonGate, { x: 3.52, z: -1.08, side: 'right', foldScaleY: true });

    [
      { x: -4.45, z: -0.35, s: 1.15, side: 'left' },
      { x: -3.88, z: -2.55, s: 1.04, side: 'left' },
      { x: -1.58, z: -2.18, s: 0.98, side: 'left' },
      { x: 4.52, z: -0.45, s: 1.10, side: 'right' },
      { x: 2.38, z: -2.28, s: 1.02, side: 'right' },
      { x: 3.92, z: 1.68, s: 0.96, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPeachTree(p.s);
      t.rotation.y = idx * 1.1;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    [
      { x: -4.65, z: -2.32, s: 1.08, side: 'left' },
      { x: -4.48, z: 2.38, s: 0.86, side: 'left' },
      { x: 4.65, z: -2.22, s: 1.02, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPineTree(p.s);
      t.rotation.y = idx * 0.9;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    sampanObj = build3DSampanBoat();
    sampanObj.rotation.y = -0.22;
    sampanPivot = addPopup(items, rightPopups, sampanObj, { x: 0.36, z: 0.62, side: 'right', foldScaleY: true });
  }

  // 3) NEW 3D MICRO GROUND DETAILS: Iconic Wooden Signpost + Faceted Mossy Origami Rocks!
  const signpost = build3DSignpost();
  signpost.rotation.y = 0.28;
  addPopup(items, leftPopups, signpost, { x: -2.18, z: 0.52, side: 'left', foldScaleY: true });

  [
    { x: -4.58, z: 0.26, s: 1.02, side: 'left' },
    { x: 3.38, z: -2.42, s: 1.05, side: 'right' },
    { x: 4.55, z: 2.52, s: 1.12, side: 'right' },
  ].forEach((rk, idx) => {
    const rObj = build3DMossRock(rk.s, false);
    rObj.rotation.y = idx * 1.4;
    addPopup(items, rk.side === 'left' ? leftPopups : rightPopups, rObj, { x: rk.x, z: rk.z, side: rk.side, foldScaleY: true });
  });

  // 4) LUSH 3D POP-UP FOLIAGE, TWIN MOON-GATE STONE LANTERNS & VILLAGE FENCES (harmonized with ground-cut beds!)
  populateFoliageList([
    // Left meadows — layered upright blooms growing cleanly from the ground-cut wildflower clusters!
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -2.02, z: -2.24, h: 0.68, yaw: 0.14, sway: 0.024 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -4.32, z: -0.84, h: 0.66, yaw: 0.22, sway: 0.024 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -4.38, z: 1.84, h: 0.72, yaw: 0.16, sway: 0.026 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -2.28, z: 2.48, h: 0.70, yaw: -0.08, sway: 0.025 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.16, z: -1.24, h: 0.76, yaw: -0.14, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.04, z: 1.54, h: 0.70, yaw: -0.14, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -3.22, z: 0.45, h: 0.48, yaw: 0.10, sway: 0.032, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -4.52, z: 0.78, h: 0.50, yaw: 0.18, sway: 0.032, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'left', x: -4.46, z: -1.16, h: 0.54, yaw: 0.24 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -1.48, z: 0.44, h: 0.80, yaw: 0.16 },

    // Right meadows + Twin Stone Lanterns flanking Moon-Gate just like spread_01_ferry!
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 2.04, z: 0.78, h: 0.70, yaw: -0.14, sway: 0.025 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 2.66, z: 2.42, h: 0.72, yaw: -0.12, sway: 0.026 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 4.52, z: 0.86, h: 0.66, yaw: -0.22, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 2.55, z: -1.36, h: 0.74, yaw: -0.16, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 4.32, z: 2.28, h: 0.72, yaw: -0.20, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 3.36, z: 0.48, h: 0.48, yaw: -0.14, sway: 0.030, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 4.46, z: -1.84, h: 0.48, yaw: -0.18, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'right', x: 4.36, z: -1.42, h: 0.55, yaw: -0.24 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 2.68, z: -0.45, h: 0.80, yaw: -0.22 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 3.74, z: -0.42, h: 0.76, yaw: -0.26 },
  ], { items, leftPopups, rightPopups, spriteUrl: sp, isB, swayList });

  // 5) Left & Right 3D Wooden Piers positioned right at BOTH riverbank cream-path landings!
  const woodMat = makePaperMat('#a87544');
  const buildPier = (dirSign) => {
    const pg = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.82), woodMat);
    deck.position.y = 0.12;
    deck.castShadow = true;
    deck.receiveShadow = true;
    pg.add(deck);
    [-0.36, 0.36].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.08), makePaperMat('#82552c'));
      post.position.set(dirSign * 0.38, 0.17, pz);
      post.castShadow = true;
      pg.add(post);
    });
    pg.add(makeContactAO(0.55, 0.45, 0.25));
    return pg;
  };
  addPopup(items, leftPopups, buildPier(1), { x: -0.52, z: -0.12, side: 'left', foldScaleY: true });
  addPopup(items, rightPopups, buildPier(-1), { x: 1.28, z: 0.02, side: 'right', foldScaleY: true });

  // 6) Interactive 3D Hinged Wax-Sealed Envelope on Left Meadow beside petal footpath!
  const envGroup = new THREE.Group();
  const envBase = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 0.62), makePaperMat('#f4e8ca'));
  envBase.position.y = 0.02;
  envBase.castShadow = true;
  envBase.receiveShadow = true;
  envGroup.add(envBase);
  envGroup.add(makeContactAO(0.56, 0.40, 0.26));

  const noteCard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.50),
    makePaperMat('#ffeab0', { side: THREE.DoubleSide })
  );
  noteCard.rotation.x = -Math.PI / 2;
  noteCard.position.y = 0.045;
  envGroup.add(noteCard);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, 0.046, -0.31);
  const fShape = new THREE.Shape();
  fShape.moveTo(-0.48, 0);
  fShape.lineTo(0.48, 0);
  fShape.lineTo(0, -0.38);
  fShape.closePath();
  const fGeo = new THREE.ShapeGeometry(fShape);
  fGeo.rotateX(Math.PI / 2);
  const flapMesh = new THREE.Mesh(fGeo, makePaperMat('#fbf2da', { side: THREE.DoubleSide }));
  flapMesh.castShadow = true;
  flapPivot.add(flapMesh);

  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.035, 16),
    makePaperMat('#cc3426', { roughness: 0.55 })
  );
  wax.position.set(0, 0.018, 0.32);
  wax.castShadow = true;
  flapPivot.add(wax);
  envGroup.add(flapPivot);

  const envRing = new THREE.Mesh(
    new THREE.RingGeometry(0.60, 0.68, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  envRing.rotation.x = -Math.PI / 2;
  envRing.position.y = 0.012;
  envGroup.add(envRing);

  envGroup.rotation.y = 0.28;
  addPopup(items, leftPopups, envGroup, { x: -2.62, z: 1.48, side: 'left', foldScaleY: true });

  const envHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.58, 1.08),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  envHit.position.y = 0.25;
  envHit.userData = { kind: 'ch1_envelope' };
  envGroup.add(envHit);
  interactables.push(envHit);

  // 7) Characters: Rabbit 玉兔 + Fox 阿橘 standing right at the calibrated ferry landings!
  const rabbit = createPopupCard(sp('rabbit.webp'), 1.32, { aspect: ASPECTS.rabbit, strut: true, thickBack: isB, yaw: -0.22 });
  addPopup(items, rightPopups, rabbit, { x: 1.98, z: 0.05, side: 'right' });

  const fox = createPopupCard(sp('fox_hop.webp'), 1.24, { aspect: ASPECTS.fox_hop, strut: true, thickBack: isB, yaw: 0.12 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -0.98, z: -0.02, side: 'left' });

  // 8) REAL 3D RED CARDSTOCK PULL-TAB anchored cleanly inside the right book margin
  const pullTabGroup = new THREE.Group();
  const tabMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.055, 0.62),
    makePaperMat('#d64738', { roughness: 0.82 })
  );
  tabMesh.position.set(0.18, 0.036, 0);
  tabMesh.castShadow = true;
  pullTabGroup.add(tabMesh);

  const tabEye = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.16, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff2cc, side: THREE.DoubleSide })
  );
  tabEye.rotation.x = -Math.PI / 2;
  tabEye.position.set(1.04, 0.068, 0);
  pullTabGroup.add(tabEye);

  const tabGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.54, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  tabGlow.rotation.x = -Math.PI / 2;
  tabGlow.position.set(0.86, 0.02, 0);
  pullTabGroup.add(tabGlow);

  const tabHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.65, 1.15),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  tabHit.position.set(0.55, 0.25, 0);
  tabHit.userData = { kind: 'ch1_pulltab' };
  pullTabGroup.add(tabHit);
  interactables.push(tabHit);

  pullTabGroup.position.set(4.92, 0.02, 0.65);
  rightPopups.add(pullTabGroup);

  // Carved Crimson Seal 「渡」 stamped on lower-right page corner (registered as flat decal so it rides cleanly with turning leaf!)
  const sealMesh = makeSealMesh('渡');
  sealMesh.position.set(0, 0.010, 0);
  sealMesh.rotation.y = 0.16;
  addPopup(items, rightPopups, sealMesh, { x: 4.25, z: 2.68, side: 'right', isFlatDecal: true });

  const sampanItem = sampanPivot.userData.popupItem;
  const foxItem = foxPivot.userData.popupItem;

  const state = {
    envelopeOpened: false,
    flapOpenAmt: 0,
    pullProgress: 0,
    solved: false,
    sealScale: 2.2,
  };

  function syncDynamicFoxAndBoat(now, reducedMotion, isTurning) {
    const p = state.pullProgress;
    const sx = 0.36 + p * 0.28;
    const sz = 0.62 - p * 0.54;
    sampanItem.baseX = sx;
    sampanItem.baseZ = sz;
    sampanItem.u = Math.abs(sx);

    const fx = p > 0.02 ? (-0.98 + p * 2.24) : -0.98;
    const fz = p > 0.02 ? (-0.02 + p * 0.02) : -0.02;
    const nextSide = fx >= 0 ? 'right' : 'left';
    if (foxItem.side !== nextSide) {
      foxItem.side = nextSide;
      (nextSide === 'right' ? rightPopups : leftPopups).add(foxPivot);
    }
    foxItem.baseX = fx;
    foxItem.baseZ = fz;
    foxItem.u = Math.abs(fx);

    if (!isTurning) {
      sampanPivot.position.set(sx, 0.015, sz);
      foxPivot.position.set(fx, 0.015, fz);
    }

    if (isTurning) {
      fox.position.y = 0;
      rabbit.position.y = 0;
      sampanObj.position.y = 0;
      sampanObj.rotation.z = 0;
    } else {
      sampanObj.position.y = reducedMotion ? 0 : Math.sin(now * 2.4) * 0.042;
      sampanObj.rotation.z = reducedMotion ? 0 : Math.sin(now * 1.9) * 0.032;
      if (p > 0.02) {
        const hopArc = Math.sin(p * Math.PI) * 0.58;
        fox.position.y = state.solved
          ? (reducedMotion ? 0 : Math.abs(Math.sin(now * 4.2)) * 0.13)
          : hopArc;
        if (state.solved) {
          rabbit.position.y = reducedMotion ? 0 : Math.abs(Math.sin(now * 4.2 + 0.8)) * 0.11;
        }
      } else {
        fox.position.y = 0;
        rabbit.position.y = 0;
      }
    }
  }

  function update(dt, now, reducedMotion = false, isTurning = false) {
    sun.userData.sunHead.rotation.z = reducedMotion ? 0 : Math.sin(now * 0.5) * 0.12;

    if (!reducedMotion && !isTurning) {
      for (const sw of swayList) {
        sw.obj.rotation.z = Math.sin(now * sw.speed + sw.phase) * sw.amp;
      }
    } else if (isTurning) {
      for (const sw of swayList) {
        sw.obj.rotation.z = 0;
      }
    }

    const targetFlap = state.envelopeOpened ? 1 : 0;
    state.flapOpenAmt += (targetFlap - state.flapOpenAmt) * Math.min(1, dt * 8);
    flapPivot.rotation.x = -state.flapOpenAmt * 2.35;
    noteCard.position.y = 0.045 + state.flapOpenAmt * 0.04;
    envRing.visible = !state.envelopeOpened && !isTurning;
    envRing.scale.setScalar(0.95 + 0.09 * Math.sin(now * 3.8));

    const showPull = state.envelopeOpened && !state.solved && !isTurning;
    tabGlow.material.opacity = showPull ? 0.55 + 0.35 * Math.sin(now * 4.2) : 0;
    pullTabGroup.position.x = 4.92 + state.pullProgress * 0.88;

    syncDynamicFoxAndBoat(now, reducedMotion, isTurning);

    if (state.solved) {
      sealMesh.visible = true;
      state.sealScale += (1.0 - state.sealScale) * Math.min(1, dt * 11);
      sealMesh.scale.setScalar(state.sealScale);
    }
  }

  function openEnvelope() {
    if (state.envelopeOpened) return false;
    state.envelopeOpened = true;
    sound.playFlapOpen(true);
    sound.playPluck(4, 0.13, 0.75);
    return true;
  }

  function setPull(val, onSolved) {
    if (!state.envelopeOpened || state.solved) return false;
    state.pullProgress = Math.max(0, Math.min(1, val));
    if (state.pullProgress >= 0.88 && !state.solved) {
      state.pullProgress = 1;
      state.solved = true;
      fox.userData.setTexture(sp('fox_cheer.webp'));
      sound.playSealStamp();
      if (onSolved) onSolved();
      return true;
    }
    return false;
  }

  function restoreState(saved) {
    if (!saved) return;
    state.envelopeOpened = !!saved.envelopeOpened;
    state.flapOpenAmt = saved.envelopeOpened ? 1 : 0;
    state.pullProgress = saved.pullProgress || 0;
    state.solved = !!saved.solved;
    state.sealScale = state.solved ? 1.0 : 2.2;
    sealMesh.visible = state.solved;
    sealMesh.scale.setScalar(state.sealScale);
    fox.userData.setTexture(sp(state.solved ? 'fox_cheer.webp' : 'fox_hop.webp'));
    update(0.016, 0, true);
  }

  function reset() {
    state.envelopeOpened = false;
    state.flapOpenAmt = 0;
    state.pullProgress = 0;
    state.solved = false;
    state.sealScale = 2.2;
    sealMesh.visible = false;
    fox.userData.setTexture(sp('fox_hop.webp'));
    if (foxItem.side !== 'left') {
      foxItem.side = 'left';
      leftPopups.add(foxPivot);
    }
    foxItem.baseX = -0.98;
    foxItem.baseZ = -0.02;
    foxItem.u = 0.98;
    sampanItem.baseX = 0.36;
    sampanItem.baseZ = 0.62;
    sampanItem.u = 0.36;
    foxPivot.position.set(-0.98, 0.015, -0.02);
    sampanPivot.position.set(0.36, 0.015, 0.62);
  }

  return { root, leftPopups, rightPopups, items, interactables, pullTabGroup, state, update, openEnvelope, setPull, restoreState, reset };
}

// =========================================================================
// CHAPTER 2: 《稻香大水坊》 — Calibrated to Museum Cut-Paper Terraces, Plaza & 3 Lily Pads!
// =========================================================================
export function buildChapter2(mode = 'A') {
  const isB = mode === 'B';
  const spriteDir = isB ? './assets/sprites_diecut' : './assets/sprites';
  const sp = (name) => `${spriteDir}/${name}`;

  const root = new THREE.Group();
  const leftPopups = new THREE.Group();
  const rightPopups = new THREE.Group();
  root.add(leftPopups, rightPopups);

  const items = [];
  const interactables = [];
  const swayList = [];

  // 1) Back folded sage hills (segmented spans so they hug the curved turning leaf cleanly!) + paper-stick sun & clouds
  if (isB) {
    const hL1 = createPopupCard(sp('hills_card.webp'), 1.54, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, aoScale: 0.72 });
    addPopup(items, leftPopups, hL1, { x: -3.02, z: -3.26, side: 'left', foldDir: 1 });

    const hL2 = createPopupCard(sp('hills_card.webp'), 1.12, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: 0.04, aoScale: 0.62 });
    addPopup(items, leftPopups, hL2, { x: -1.45, z: -3.05, side: 'left', foldDir: 1 });

    const hR1 = createPopupCard(sp('hills_card.webp'), 1.56, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: -0.05, aoScale: 0.72 });
    addPopup(items, rightPopups, hR1, { x: 2.85, z: -3.26, side: 'right', foldDir: 1 });
  } else {
    const hillL1a = buildRoundedHills(2.5, [[-0.6, 0.98], [0.5, 1.30]], '#98ae80', 0.10);
    addPopup(items, leftPopups, hillL1a, { x: -3.85, z: -3.28, side: 'left', foldScaleY: true });

    const hillL1b = buildRoundedHills(2.4, [[-0.5, 1.18], [0.7, 0.90]], '#98ae80', 0.10);
    addPopup(items, leftPopups, hillL1b, { x: -1.55, z: -3.26, side: 'left', foldScaleY: true });

    const hillR1a = buildRoundedHills(2.4, [[-0.6, 0.94], [0.5, 1.32]], '#8da376', 0.10);
    addPopup(items, rightPopups, hillR1a, { x: 1.55, z: -3.26, side: 'right', foldScaleY: true });

    const hillR1b = buildRoundedHills(2.5, [[-0.5, 1.26], [0.7, 1.04]], '#8da376', 0.10);
    addPopup(items, rightPopups, hillR1b, { x: 3.85, z: -3.28, side: 'right', foldScaleY: true });
  }

  const sun = buildPaperStickSun();
  addPopup(items, leftPopups, sun, { x: -3.15, z: -3.38, side: 'left', foldScaleY: true });

  const cloudL = buildPaperStickCloud(1.58, 0.82);
  addPopup(items, leftPopups, cloudL, { x: -4.25, z: -3.22, side: 'left', foldScaleY: true });

  const cloudR = buildPaperStickCloud(1.88, 0.78);
  addPopup(items, rightPopups, cloudR, { x: 1.55, z: -3.32, side: 'right', foldScaleY: true });

  // 2) Tea Cottage (aligned to left rectangular stone pad -3.18, -1.38) + Arched Bridge (1.34, -0.22) + Watermill (3.62, -1.82)
  const cottageLight = new THREE.PointLight(0xffb854, 0.0, 4.2);
  cottageLight.position.set(-2.35, 1.05, -0.85);
  leftPopups.add(cottageLight);

  let cottageLanternMat = null;
  let winMat = null;
  let flagMesh = null;
  let rotorSpinGroup = null;
  let rotorHintRing = null;

  if (isB) {
    const cottage = createPopupCard(sp('tea_cottage.webp?v=2'), 2.28, { aspect: ASPECTS.tea_cottage, strut: true, thickBack: true, yaw: 0.12 });
    addPopup(items, leftPopups, cottage, { x: -3.16, z: -1.36, side: 'left' });

    const bridgeCard = createPopupCard(sp('arch_bridge.webp'), 1.22, { aspect: ASPECTS.arch_bridge, strut: true, thickBack: true, yaw: 0.18, aoScale: 0.95 });
    addPopup(items, rightPopups, bridgeCard, { x: 1.34, z: -0.22, side: 'right' });

    [
      { x: -4.48, z: -0.88, h: 1.60, side: 'left', yaw: 0.16 },
      { x: -1.72, z: -1.62, h: 1.42, side: 'left', yaw: -0.08 },
      { x: 4.76, z: -0.82, h: 1.44, side: 'right', yaw: -0.18 },
    ].forEach((p) => {
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups,
        createPopupCard(sp('peach_tree.webp'), p.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: p.yaw }),
        { x: p.x, z: p.z, side: p.side }
      );
    });

    [
      { x: -4.65, z: -2.32, h: 1.56, side: 'left', yaw: 0.14 },
      { x: -3.88, z: 1.85, h: 1.28, side: 'left', yaw: 0.10 },
      { x: -0.48, z: -1.85, h: 1.32, side: 'left', yaw: -0.10 },
      { x: 2.32, z: -2.52, h: 1.34, side: 'right', yaw: 0.10 },
      { x: 4.76, z: 0.62, h: 1.36, side: 'right', yaw: -0.14 },
    ].forEach((p) => {
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups,
        createPopupCard(sp('pine_tree.webp'), p.h, { aspect: ASPECTS.pine_tree, strut: true, thickBack: true, yaw: p.yaw }),
        { x: p.x, z: p.z, side: p.side }
      );
    });

    // HERO WATERMILL (Version B): Mounted smack on the mossy octagonal sandstone plaza (3.62, -1.82)!
    // Attach winGlow & rotorMount directly inside towerCard.userData.foldGroup so tower + sails hinge as ONE rigid unit!
    const towerCard = createPopupCard(sp('watermill_tower.webp'), 3.65, {
      aspect: ASPECTS.watermill_tower,
      strut: true,
      thickBack: true,
      yaw: -0.26,
      aoScale: 1.05,
    });
    const millFoldHost = towerCard.userData.foldGroup;

    winMat = new THREE.MeshStandardMaterial({
      color: 0xffd770,
      emissive: new THREE.Color(0xffbe42),
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0.0,
      roughness: 0.6,
    });
    const winGlow = new THREE.Mesh(new THREE.CircleGeometry(0.30, 8), winMat);
    winGlow.position.set(0, 1.56, 0.018);
    millFoldHost.add(winGlow);

    const rotorMount = new THREE.Group();
    rotorMount.position.set(0, 1.56, 0.14);

    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.28, 12), makePaperMat('#7a4e26'));
    axle.rotation.x = Math.PI / 2;
    rotorMount.add(axle);

    rotorSpinGroup = new THREE.Group();
    rotorSpinGroup.position.z = 0.13;
    const rotorMat = new THREE.MeshStandardMaterial({
      map: loadTex(sp('windmill_rotor.webp')),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88,
    });
    const rotorPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 2.04), rotorMat);
    rotorPlane.castShadow = true;
    rotorPlane.receiveShadow = true;
    rotorSpinGroup.add(rotorPlane);
    rotorMount.add(rotorSpinGroup);

    rotorHintRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 0.96, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    rotorHintRing.position.z = 0.08;
    rotorMount.add(rotorHintRing);

    const rotorHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.22, 0.45, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    rotorHit.rotation.x = Math.PI / 2;
    rotorHit.position.z = 0.14;
    rotorHit.userData = { kind: 'ch2_rotor', rotorMount };
    rotorMount.add(rotorHit);
    interactables.push(rotorHit);

    millFoldHost.add(rotorMount);
    addPopup(items, rightPopups, towerCard, { x: 3.62, z: -1.82, side: 'right' });
  } else {
    // Version A: Standalone high-res 3/4 sculpted-paper Tea House standee + warm lantern light + 3D Arched Bridge & Painted Octagonal Watermill!
    const cottage = createPopupCard(sp('tea_cottage.webp?v=2'), 2.28, { aspect: ASPECTS.tea_cottage, strut: true, thickBack: true, yaw: 0.12 });
    addPopup(items, leftPopups, cottage, { x: -3.16, z: -1.36, side: 'left' });

    // True 3D Curved Red-and-Timber Arched Bridge spanning the turquoise creek cleanly!
    const bridge = new THREE.Group();
    const plankMat = makePaperMat('#c88b4b');
    const railMat = makePaperMat('#d64838');
    for (let i = 0; i < 9; i++) {
      const f = (i / 8) * 2 - 1;
      const bx = f * 0.98;
      const by = (1 - f * f) * 0.36 + 0.08;
      const tilt = -f * 0.36;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.76), plankMat);
      plank.position.set(bx, by, 0);
      plank.rotation.z = tilt;
      plank.castShadow = true;
      plank.receiveShadow = true;
      bridge.add(plank);
      if (i % 2 === 0) {
        [-0.35, 0.35].forEach((rz) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.06), railMat);
          post.position.set(bx, by + 0.15, rz);
          post.castShadow = true;
          bridge.add(post);
        });
      }
    }
    [-0.35, 0.35].forEach((rz) => {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.98, 0.35, rz),
        new THREE.Vector3(0, 0.80, rz),
        new THREE.Vector3(0.98, 0.35, rz)
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.036, 6, false), railMat);
      tube.castShadow = true;
      bridge.add(tube);
    });
    bridge.add(makeContactAO(0.98, 0.44, 0.24));
    bridge.rotation.y = 0.20;
    addPopup(items, rightPopups, bridge, { x: 1.34, z: -0.22, side: 'right', foldScaleY: true });

    [
      { x: -4.48, z: -0.88, s: 1.08, side: 'left' },
      { x: -1.72, z: -1.62, s: 0.96, side: 'left' },
      { x: 4.76, z: -0.82, s: 0.98, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPeachTree(p.s);
      t.rotation.y = idx * 1.2;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    [
      { x: -4.65, z: -2.32, s: 1.08, side: 'left' },
      { x: -3.88, z: 1.85, s: 0.88, side: 'left' },
      { x: -0.48, z: -1.85, s: 0.92, side: 'left' },
      { x: 2.32, z: -2.52, s: 0.94, side: 'right' },
      { x: 4.76, z: 0.62, s: 0.96, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPineTree(p.s);
      t.rotation.y = idx * 0.85;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    // HERO WATERMILL (Version A): Painted-Masonry & Coral Tiled 3D Octagonal Tower centered on mossy stone plaza (3.62, -1.82)!
    const mill = new THREE.Group();
    const millWallMat = makeMillWallMat();
    const roofTileMat = makeCoralRoofTileMat();
    const trimMat = makePaperMat('#8f5d34', { flat: true });

    mill.add(makeContactAO(1.48, 1.42, 0.38));
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.28, 0.30, 8), makePaperMat('#c5af88', { flat: true }));
    plinth.position.y = 0.15;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    mill.add(plinth);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.14, 2.08, 8), millWallMat);
    tower.position.y = 1.32;
    tower.castShadow = true;
    tower.receiveShadow = true;
    mill.add(tower);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.08, 0.08), trimMat);
      post.position.set(Math.cos(a) * 0.99, 1.32, Math.sin(a) * 0.99);
      post.castShadow = true;
      mill.add(post);
    }

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.96, 0.14), makePaperMat('#d5be94'));
    doorFrame.position.set(0.32, 0.76, 0.96);
    doorFrame.rotation.y = 0.34;
    mill.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.86, 0.18), makePaperMat('#56331a'));
    door.position.set(0.33, 0.73, 0.97);
    door.rotation.y = 0.34;
    mill.add(door);

    winMat = new THREE.MeshStandardMaterial({
      color: 0x4ba59e,
      emissive: new THREE.Color(0xffcf64),
      emissiveIntensity: 0.0,
      roughness: 0.65,
    });
    const winFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.12, 8), makePaperMat('#3f908a'));
    winFrame.rotation.z = Math.PI / 2;
    winFrame.position.set(0.96, 1.48, 0.35);
    winFrame.rotation.y = 0.38;
    mill.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 8), winMat);
    winPane.rotation.z = Math.PI / 2;
    winPane.position.set(0.96, 1.48, 0.35);
    winPane.rotation.y = 0.38;
    mill.add(winPane);

    const roofPts = [
      new THREE.Vector2(1.66, 2.46),
      new THREE.Vector2(1.54, 2.38),
      new THREE.Vector2(1.18, 2.52),
      new THREE.Vector2(0.70, 2.86),
      new THREE.Vector2(0.30, 3.22),
      new THREE.Vector2(0.01, 3.50),
    ];
    const roofGeo = new THREE.LatheGeometry(roofPts, 8);
    roofGeo.rotateY(Math.PI / 8);
    const roofMesh = new THREE.Mesh(roofGeo, roofTileMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    mill.add(roofMesh);

    const ridgeMat = makePaperMat('#c6402e');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const ca = Math.cos(a), sa = Math.sin(a);
      const rc = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(ca * 0.08, 3.48, sa * 0.08),
        new THREE.Vector3(ca * 0.92, 2.66, sa * 0.92),
        new THREE.Vector3(ca * 1.69, 2.50, sa * 1.69)
      );
      const ridgeTube = new THREE.Mesh(new THREE.TubeGeometry(rc, 10, 0.042, 5, false), ridgeMat);
      ridgeTube.castShadow = true;
      mill.add(ridgeTube);
    }

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), makePaperMat('#eab84c'));
    finial.position.y = 3.52;
    mill.add(finial);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.68, 8), makePaperMat('#d9a95c'));
    mast.position.y = 3.84;
    mill.add(mast);
    flagMesh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.48, 3), makePaperMat('#d84536', { side: THREE.DoubleSide }));
    flagMesh.rotation.z = -Math.PI / 2;
    flagMesh.position.set(0.23, 4.04, 0);
    flagMesh.castShadow = true;
    mill.add(flagMesh);

    const rotorMount = new THREE.Group();
    rotorMount.position.set(-0.62, 1.34, 0.98);
    rotorMount.rotation.y = -0.52;

    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.30, 12), makePaperMat('#7a4e26'));
    axle.rotation.x = Math.PI / 2;
    rotorMount.add(axle);

    rotorSpinGroup = new THREE.Group();
    rotorSpinGroup.position.z = 0.14;
    const rotorMat = new THREE.MeshStandardMaterial({
      map: loadTex(sp('windmill_rotor.webp')),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88,
    });
    const rotorPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 1.98), rotorMat);
    rotorPlane.castShadow = true;
    rotorPlane.receiveShadow = true;
    rotorSpinGroup.add(rotorPlane);
    rotorMount.add(rotorSpinGroup);

    rotorHintRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 0.96, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    rotorHintRing.position.z = 0.09;
    rotorMount.add(rotorHintRing);

    const rotorHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.20, 1.20, 0.45, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    rotorHit.rotation.x = Math.PI / 2;
    rotorHit.position.z = 0.14;
    rotorHit.userData = { kind: 'ch2_rotor', rotorMount };
    rotorMount.add(rotorHit);
    interactables.push(rotorHit);

    mill.add(rotorMount);
    mill.userData.rotorMount = rotorMount;
    addPopup(items, rightPopups, mill, { x: 3.62, z: -1.82, side: 'right', foldScaleY: true });
  }

  // 3) NEW 3D MICRO GROUND DETAILS: Cascading Paper Millrace Waterfall Chute + Faceted Mossy Origami Boulders!
  const millraceChute = build3DMillraceChute();
  millraceChute.rotation.y = -0.34;
  addPopup(items, rightPopups, millraceChute, { x: 2.78, z: -0.92, side: 'right', foldScaleY: true });

  [
    { x: -4.62, z: -1.32, s: 0.95, side: 'left' },
    { x: -1.42, z: 0.25, s: 1.04, side: 'left' },
    { x: -4.62, z: 2.25, s: 0.98, side: 'left' },
    { x: 4.48, z: 0.05, s: 0.96, side: 'right' },
  ].forEach((rk, idx) => {
    const rObj = build3DMossRock(rk.s, true);
    rObj.rotation.y = idx * 1.3;
    addPopup(items, rk.side === 'left' ? leftPopups : rightPopups, rObj, { x: rk.x, z: rk.z, side: rk.side, foldScaleY: true });
  });

  // 4) 11 SWAYING WHEAT BEDS ALIGNED TO THE 3 RIBBED WHEAT TERRACES + WILDFLOWERS + FENCES + LANTERNS!
  populateFoliageList([
    // Upper-left ribbed wheat field (-2.8..0, z=-3.0..-1.8)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -2.48, z: -2.58, h: 0.92, yaw: 0.08, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -1.62, z: -2.68, h: 0.88, yaw: -0.05, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -0.78, z: -2.42, h: 0.86, yaw: -0.10, sway: 0.042 },
    // Mid-left ribbed oval wheat field (-4.9..-2.4, z=-0.4..+1.0)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -4.48, z: 0.08, h: 0.92, yaw: 0.16, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -3.65, z: 0.35, h: 0.94, yaw: 0.10, sway: 0.042 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -2.85, z: 0.22, h: 0.88, yaw: 0.06, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -4.15, z: 0.95, h: 0.90, yaw: 0.14, sway: 0.040 },

    // Left wildflowers, shrubs, grass, cottage fence & bridge lantern
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -4.48, z: 2.52, h: 0.72, yaw: 0.18, sway: 0.025 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -2.12, z: 1.85, h: 0.72, yaw: 0.12, sway: 0.024 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -0.62, z: 1.48, h: 0.68, yaw: -0.10, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -4.45, z: -1.85, h: 0.70, yaw: 0.16, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.42, z: -0.78, h: 0.72, yaw: -0.10, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -2.68, z: 1.25, h: 0.48, yaw: 0.08, sway: 0.032, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -3.32, z: 2.55, h: 0.50, yaw: 0.10, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'left', x: -2.02, z: -0.92, h: 0.52, yaw: 0.18 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -0.22, z: -0.58, h: 0.80, yaw: 0.18 },

    // Bottom-right ribbed harvest wheat field (+3.0..+5.0, z=+1.4..+3.0)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 3.28, z: 2.45, h: 0.94, yaw: -0.08, sway: 0.042 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 4.08, z: 2.12, h: 0.90, yaw: -0.14, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 4.72, z: 2.42, h: 0.88, yaw: -0.18, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 4.52, z: 1.52, h: 0.86, yaw: -0.16, sway: 0.038 },

    // Right wildflowers, shrubs, grass, mill garden fence & stone lantern
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 2.18, z: 2.48, h: 0.74, yaw: -0.10, sway: 0.026 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 4.58, z: 0.35, h: 0.68, yaw: -0.22, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 2.55, z: 1.28, h: 0.72, yaw: -0.12, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 3.25, z: 1.15, h: 0.48, yaw: -0.12, sway: 0.030, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 2.02, z: -1.55, h: 0.48, yaw: 0.14, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'right', x: 4.58, z: -1.05, h: 0.54, yaw: -0.26 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 2.38, z: -0.22, h: 0.78, yaw: -0.22 },
  ], { items, leftPopups, rightPopups, spriteUrl: sp, isB, swayList });

  // 5) Three Origami Lotuses sitting DEAD CENTER on the 3 cut-paper emerald lily pads in the creek!
  const lotusCoords = [
    { x: 1.68, z: 0.92 },
    { x: 1.22, z: 1.85 },
    { x: 0.36, z: 2.65 },
  ];
  const lotuses = lotusCoords.map((pos) => {
    const card = createPopupCard(sp('lotus_bud.webp'), 0.68, {
      aspect: ASPECTS.lotus_bud,
      strut: false,
      thickBack: isB,
      yaw: -0.16,
      aoScale: 0.70,
    });
    const pivot = addPopup(items, rightPopups, card, { x: pos.x, z: pos.z, side: 'right' });
    return { card, pivot, bloomed: false, popScale: 1 };
  });

  // 6) Characters: Fox 阿橘 (left cream footpath) + Panda 团子 (unobstructed sunlit terrace front of mill!)
  const fox = createPopupCard(sp('fox_hop.webp'), 1.26, { aspect: ASPECTS.fox_hop, strut: true, thickBack: isB, yaw: 0.16 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -1.25, z: 0.85, side: 'left' });

  const panda = createPopupCard(sp('panda_tea.webp'), 1.30, { aspect: ASPECTS.panda_tea, strut: true, thickBack: isB, yaw: -0.20 });
  addPopup(items, rightPopups, panda, { x: 3.68, z: 0.18, side: 'right' });

  // Carved Crimson Seal 「丰」 stamped on lower-right page corner (flat decal synced with turning state)
  const sealMesh = makeSealMesh('丰');
  sealMesh.position.set(0, 0.010, 0);
  sealMesh.rotation.y = 0.14;
  addPopup(items, rightPopups, sealMesh, { x: 4.25, z: 2.75, side: 'right', isFlatDecal: true });

  const foxItem = foxPivot.userData.popupItem;

  const state = {
    rotorAngle: 0,
    rotorVel: 0,
    totalRad: 0,
    lastTickAngle: 0,
    bloomCount: 0,
    solved: false,
    foxCrossT: 0,
    sealScale: 2.2,
  };

  function syncFoxSideAndPos(fx, fz, isTurning) {
    const nextSide = fx >= 0 ? 'right' : 'left';
    if (foxItem.side !== nextSide) {
      foxItem.side = nextSide;
      (nextSide === 'right' ? rightPopups : leftPopups).add(foxPivot);
    }
    foxItem.baseX = fx;
    foxItem.baseZ = fz;
    foxItem.u = Math.abs(fx);
    if (!isTurning) {
      foxPivot.position.set(fx, 0.015, fz);
    }
  }

  function applyBloomVisuals(count, isSolved) {
    lotuses.forEach((l, i) => {
      if (i < count) {
        l.bloomed = true;
        l.card.userData.setTexture(sp('lotus_bloom.webp'));
        l.card.scale.set(1.26, 1.06, 1.26);
      }
    });
    if (count >= 2) {
      cottageLight.intensity = isSolved ? 2.5 : 1.8;
      if (winMat) {
        winMat.emissiveIntensity = isSolved ? 1.35 : 0.90;
        if (isB) winMat.opacity = isSolved ? 0.58 : 0.42;
      }
      if (cottageLanternMat) cottageLanternMat.emissiveIntensity = isSolved ? 1.15 : 0.85;
    }
  }

  function advanceRotor(deltaRad, onProgress, onSolved) {
    state.rotorAngle += deltaRad;
    rotorSpinGroup.rotation.z = state.rotorAngle;

    if (Math.abs(state.rotorAngle - state.lastTickAngle) >= 0.62) {
      state.lastTickAngle = state.rotorAngle;
      sound.playWoodTick(330 + Math.min(180, Math.abs(state.rotorVel) * 28), 0.085);
    }

    if (state.solved) return;
    state.totalRad = Math.min(Math.PI * 6, state.totalRad + Math.abs(deltaRad));
    const turns = state.totalRad / (Math.PI * 2);

    [1, 2, 3].forEach((th, i) => {
      if (!lotuses[i].bloomed && turns >= th) {
        lotuses[i].bloomed = true;
        lotuses[i].popScale = 0.35;
        lotuses[i].card.userData.setTexture(sp('lotus_bloom.webp'));
        lotuses[i].card.scale.set(1.26, 1.06, 1.26);
        state.bloomCount = i + 1;
        sound.playPluck(3 + i * 2, 0.15, 0.95);
        setTimeout(() => sound.playPluck(5 + i * 2, 0.13, 1.0), 85);

        if (i === 1) {
          applyBloomVisuals(2, false);
        }
        if (i === 2 && !state.solved) {
          state.solved = true;
          applyBloomVisuals(3, true);
          fox.userData.setTexture(sp('fox_cheer.webp'));
          sound.playSealStamp();
          if (onSolved) onSolved();
        }
      }
    });
    if (onProgress) onProgress(turns, state.bloomCount);
  }

  function update(dt, now, isDraggingRotor, onProgress, onSolved, reducedMotion = false, isTurning = false) {
    sun.userData.sunHead.rotation.z = reducedMotion ? 0 : Math.sin(now * 0.5) * 0.12;
    if (flagMesh) flagMesh.rotation.y = reducedMotion ? 0 : Math.sin(now * 4.5) * 0.25;

    // Gentle animated cascading paper foam strips pouring down the 3D millrace waterfall chute!
    if (millraceChute.userData.foamStrips) {
      const flowSpeed = 0.45 + Math.min(1.8, Math.abs(state.rotorVel) * 0.25) + (state.solved ? 0.35 : 0);
      millraceChute.userData.foamStrips.forEach((f) => {
        const t = reducedMotion ? f.userData.phase : (now * flowSpeed + f.userData.phase) % 1;
        const xOff = 0.52 - t * 1.08;
        const yOff = 0.41 - t * 0.26;
        f.position.set(xOff, yOff, 0);
      });
      if (millraceChute.userData.splash) {
        const sc = reducedMotion ? 1.0 : 0.92 + 0.12 * Math.sin(now * 4.5);
        millraceChute.userData.splash.scale.set(sc, 1, sc);
      }
    }

    if (!reducedMotion && !isTurning) {
      for (const sw of swayList) {
        sw.obj.rotation.z = Math.sin(now * sw.speed + sw.phase) * sw.amp;
      }
    } else if (isTurning) {
      for (const sw of swayList) {
        sw.obj.rotation.z = 0;
      }
    }

    rotorHintRing.visible = !state.solved && !isTurning;
    rotorHintRing.scale.setScalar(0.96 + 0.06 * Math.sin(now * 3.6));

    if (!isDraggingRotor && !isTurning) {
      if (Math.abs(state.rotorVel) > 0.04) {
        advanceRotor(state.rotorVel * dt, onProgress, onSolved);
        state.rotorVel *= Math.pow(0.24, dt);
      } else if (state.solved && !reducedMotion) {
        state.rotorAngle -= 0.65 * dt;
        rotorSpinGroup.rotation.z = state.rotorAngle;
      } else {
        state.rotorVel = 0;
      }
    }

    lotuses.forEach((l, idx) => {
      if (l.bloomed) {
        l.popScale += (1.0 - l.popScale) * Math.min(1, dt * 9);
        l.card.scale.set(1.26 * l.popScale, 1.06 * l.popScale, 1.26 * l.popScale);
        l.card.position.y = (reducedMotion || isTurning) ? 0 : Math.sin(now * 2.3 + idx) * 0.03;
      }
    });

    if (state.solved) {
      state.foxCrossT = Math.min(1, state.foxCrossT + dt * 0.68);
      const f = state.foxCrossT;
      if (f < 1) {
        const bx = (1 - f) * (1 - f) * (-1.25) + 2 * (1 - f) * f * 1.34 + f * f * 2.62;
        const bz = (1 - f) * (1 - f) * 0.85 + 2 * (1 - f) * f * (-0.22) + f * f * 0.28;
        const archY = Math.sin(f * Math.PI) * 0.56 + Math.abs(Math.sin(f * Math.PI * 5)) * 0.22;
        syncFoxSideAndPos(bx, bz, isTurning);
        fox.position.y = isTurning ? 0 : archY;
      } else {
        syncFoxSideAndPos(2.62, 0.28, isTurning);
        fox.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.2)) * 0.13;
        panda.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.2 + 0.9)) * 0.11;
      }

      sealMesh.visible = true;
      state.sealScale += (1.0 - state.sealScale) * Math.min(1, dt * 11);
      sealMesh.scale.setScalar(state.sealScale);
    } else if (isTurning) {
      fox.position.y = 0;
      panda.position.y = 0;
    }
  }

  function restoreState(saved) {
    if (!saved) return;
    state.rotorAngle = saved.rotorAngle || 0;
    state.rotorVel = 0;
    state.totalRad = saved.totalRad || 0;
    state.lastTickAngle = saved.lastTickAngle || 0;
    state.bloomCount = saved.bloomCount || 0;
    state.solved = !!saved.solved;
    state.foxCrossT = state.solved ? 1 : 0;
    state.sealScale = state.solved ? 1.0 : 2.2;
    rotorSpinGroup.rotation.z = state.rotorAngle;
    applyBloomVisuals(state.bloomCount, state.solved);
    if (state.solved) {
      fox.userData.setTexture(sp('fox_cheer.webp'));
      syncFoxSideAndPos(2.62, 0.28, false);
      sealMesh.visible = true;
      sealMesh.scale.setScalar(1.0);
    }
  }

  function reset() {
    state.rotorAngle = 0;
    state.rotorVel = 0;
    state.totalRad = 0;
    state.lastTickAngle = 0;
    state.bloomCount = 0;
    state.solved = false;
    state.foxCrossT = 0;
    state.sealScale = 2.2;
    rotorSpinGroup.rotation.z = 0;
    cottageLight.intensity = 0;
    if (winMat) {
      winMat.emissiveIntensity = 0;
      if (isB) winMat.opacity = 0;
    }
    if (cottageLanternMat) cottageLanternMat.emissiveIntensity = 0.45;
    sealMesh.visible = false;
    fox.userData.setTexture(sp('fox_hop.webp'));
    syncFoxSideAndPos(-1.25, 0.85, false);
    fox.position.y = 0;
    panda.position.y = 0;
    lotuses.forEach((l) => {
      l.bloomed = false;
      l.popScale = 1;
      l.pivot.scale.setScalar(1);
      l.card.scale.set(1, 1, 1);
      l.card.userData.setTexture(sp('lotus_bud.webp'));
      l.card.position.y = 0;
    });
  }

  return { root, leftPopups, rightPopups, items, interactables, state, advanceRotor, update, restoreState, reset };
}
