import * as THREE from 'three';
import {
  loadTex,
  makePaperMat,
  makeContactAO,
  makeWarmGlowPool,
  makeSealMesh,
  createPopupCard,
  build3DPeachTree,
  build3DPineTree,
  build3DBambooCluster,
  build3DFlowerBush,
  build3DPeachShrub,
  build3DGrassTuft,
  build3DWheatClump,
  build3DWoodenFence,
  build3DStoneLantern,
  build3DFerryPavilion,
  build3DMoonGate,
  build3DSampanBoat,
  build3DTeaCottage,
  build3DArchedBridge,
  build3DWatermillTower,
  build3DWindmillRotor,
  build3DBloomingLotus,
  build3DSignpost,
  build3DMossRock,
  build3DMillraceChute,
  buildPaperStickSun,
  buildPaperStickCloud,
  buildRoundedHills,
  build3DMusicPavilion,
  build3DOrigamiCrane,
  build3DStarVolvelle,
  buildPaperStickMoon,
  build3DLanternArchway,
  build3DRiverLotusLantern,
  build3DPagodaTower,
  build3DSkyLantern,
  build3DLilyPad,
  build3DBambooTeaStudy,
  build3DBambooSpringBasin,
  build3DStoneChessTable,
  build3DBambooFence,
  build3DWatersideLoft,
  build3DLanternMarketStall,
  build3DFestivalLanternBoat,
  build3DBridgeLanternPost,
  build3DHarvestBaskets,
  build3DWaterBirds,
} from './textures.js?v=8';
import { sound } from './audio.js';

const diecutSp = (name) => `./assets/sprites_diecut/${name}`;

export const CHAPTER_META = [
  {
    id: 0,
    kicker: '第一折 · 共四折 · 桃源',
    plate: '第一折',
    title: '桃源古渡',
    place: '春风十里 · 桃花渡口',
    seal: '渡',
    taskInitial: '轻点左页花瓣小径旁的「火漆小信封」，开启阿橘的摆渡信途。',
    taskStep2: '信封已开启！向右拖动（或轻点）右侧书缘「红纸拉条」，摆渡过溪！',
    taskDone: '阿橘乘乌篷小舟渡过桃花溪，已盖朱印「渡」！点右下角 → 翻往第二折。',
    storyKicker: '🍃 阿橘的信途 · 卷一',
    storyInitial: '暖春三月，戴小竹笠的小赤狐阿橘带着火漆信来到桃花渡口，对岸圆月门前的玉兔渡夫正摇桨相候。',
    storySolved: '红纸拉条一拉，乌篷折纸小舟载着阿橘轻盈滑过碧溪，与对岸玉兔云芽欢快汇合！',
    modalP1: '多层剪纸春草落差间铺满野花与落英，木路标立在石板小径岔口，雕花茶亭与青苔圆月门隔溪相望。',
    modalP2: '点击右上角可秒切对比「真三维微缩」与「白边纸雕」两种视觉风格；拖曳空白绿桌或双指缩放可多角度细赏纸雕光影。',
    modalMech: '【本折立体机关】点击掀开火漆信封盖 → 向右拖拽（或轻点）书页右缘的红色纸拉条，驱动乌篷小舟渡溪。',
  },
  {
    id: 1,
    kicker: '第二折 · 共四折 · 稻香',
    plate: '第二折',
    title: '稻香大水坊',
    place: '金色麦浪 · 荷塘风轮',
    seal: '丰',
    taskInitial: '按住八角水坊上的「木格大风轮」绕轴拖转 3 圈（或连续轻点叶片加速），唤醒三朵粉荷！',
    taskDone: '三朵立体折纸粉荷在荷叶垫上全部绽放，阿橘跳过拱桥与团子欢庆——已盖朱印「丰」！',
    storyKicker: '🌾 阿橘的信途 · 卷二',
    storyInitial: '穿过圆月门便是五层阶梯金黄麦浪。青苔八角石台上的珊瑚飞檐大水坊伴着引水瀑布槽立在溪畔，小熊猫团子正盼着转起大风轮。',
    storySolved: '大风轮吱呀呀转满三圈，碧溪三片荷叶上的折纸粉荷依次盛开，阿橘蹦过红木拱桥与团子举杯同贺！',
    modalP1: '八角水坊稳坐青苔石砌广场，瀑布引水槽注入多层剪纸碧溪，风轮叶片随指尖角动量惯性悠悠转动。',
    modalP2: '每转动满一圈，清泉唤醒荷叶上一朵立体粉荷；转满三圈后茶坊灯暖、阿橘蹦过红木拱桥奔向团子！',
    modalMech: '【本折立体机关】按住木格大风轮绕轴拖转（带物理角动量惯性）或轻点叶片加速，累计转满 3 圈开花盖印。',
  },
  {
    id: 2,
    kicker: '第三折 · 共四折 · 幽篁',
    plate: '第三折',
    title: '幽篁星盘',
    place: '清风竹影 · 琴亭星轨',
    seal: '篁',
    taskInitial: '拨转（或轻点）右页中央「青玉外环」与「朱砂内星盘」，将两枚指针同时对准东侧金标刻度！',
    taskDone: '双环星轨严丝合缝！丹顶纸鹤振翅盘旋，阿橘拾级登临听竹琴亭——已盖朱印「篁」！',
    storyKicker: '🎋 阿橘的信途 · 卷三',
    storyInitial: '循着水坊竹径步入苍翠幽篁，石阶尽头的双檐琴亭里琵琶仙兔轻拢慢捻，唯待庭中双环星盘归位引路。',
    storySolved: '内外星盘同时咔哒锁入东向金槽，竹林清风拂动檐角铜铃，阿橘踏上白石圆阶与仙兔合奏清商！',
    modalP1: '层叠青瓷与苍翠卡纸拼出幽深竹海，庭院中镶嵌可独立拨转的「青玉外环」与「朱砂八角内星盘」双层纸雕转盘机关。',
    modalP2: '既可按住星盘内外环顺逆拖拽，也可直接轻点环面每次顺时针拨动一格（45°），靠近东侧金槽时自动磁吸归位。',
    modalMech: '【本折立体机关】分别拖动或轻点双环星轨罗盘的内环与外环，将两枚红色金边指针对齐右侧金色刻度三角。',
  },
  {
    id: 3,
    kicker: '第四折 · 共四折 · 华灯',
    plate: '第四折',
    title: '万家灯楼',
    place: '星河夜渠 · 千灯祈愿',
    seal: '明',
    taskInitial: '依次轻点前方夜渠荷叶上的 3 盏「祈愿河灯」点亮烛火，唤醒元夕灯会！',
    taskStep2: '三盏河灯已明！向右拖动（或轻点）右书缘「鎏金拉条」，点亮千灯宝阁并放飞孔明灯！',
    taskDone: '万家灯楼流光溢彩、漫天孔明灯冉冉升空！阿橘与布老虎跨桥团圆——四印圆满「明」！',
    storyKicker: '🏮 阿橘的信途 · 终卷',
    storyInitial: '暮色四合，明月高悬。穿过三灯朱雀牌坊便是流淌金波的夜渠与八角千灯宝阁，喜庆的布老虎已在宝阁石阶前招手相迎。',
    storySolved: '三盏莲花河灯映亮碧波，鎏金拉条轻轻一拽，三层宝阁万家灯火齐明，漫天孔明灯载着山河吉愿缓缓升空！',
    modalP1: '靛青多层剪纸水渠倒映金箔水纹，朱雀牌坊、白石长桥与三层八角千灯宝阁共同构筑元夕终章盛景。',
    modalP2: '先点亮水面三朵立体莲花河灯，再拉动右侧鎏金丝穗纸条触发宝阁掌灯与孔明灯升空连动机关。',
    modalMech: '【本折立体机关】轻点水面 3 盏莲花河灯逐一点亮 → 拉动（或轻点）右书缘鎏金纸拉条放飞漫天孔明灯！',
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
  bamboo_clump: 327 / 443,
  music_pavilion: 355 / 445,
  pipa_rabbit: 270 / 420,
  origami_crane: 371 / 340,
  lantern_arch: 391 / 408,
  lantern_pagoda: 257 / 468,
  tiger_guardian: 324 / 385,
  sky_lantern: 247 / 411,
};

function addPopup(registry, parent, obj, { x, z, side, foldDir, foldScaleY = false, isFlatDecal = false, isSpineBridge = false }) {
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
  // Back-rim cards (z < -2.35) retract straight vertically (foldScaleY) so tall cards never overhang z=-3.6!
  const useVerticalRetract = foldScaleY || (!isFlatDecal && z < -2.35);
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
    isSpineBridge,
  };
  pivot.userData.popupItem = item;
  registry.push(item);
  return pivot;
}

function populateFoliageList(list, { items, leftPopups, rightPopups, spriteUrl, isB, swayList }) {
  list.forEach((f, idx) => {
    const parent = f.side === 'left' ? leftPopups : rightPopups;
    let obj;
    if (isB) {
      obj = createPopupCard(spriteUrl(f.file), f.h, {
        aspect: ASPECTS[f.key],
        strut: f.strut !== false,
        thickBack: true,
        yaw: f.yaw || 0,
        aoScale: f.aoScale ?? 0.90,
      });
      if (f.key === 'stone_lantern') {
        obj.add(makeWarmGlowPool(0.62, 0.62, '#ffc35c', 0.34));
      }
      addPopup(items, parent, obj, { x: f.x, z: f.z, side: f.side });
    } else {
      if (f.key === 'flower_bush') obj = build3DFlowerBush(f.h / 0.66);
      else if (f.key === 'peach_shrub') obj = build3DPeachShrub(f.h / 0.70);
      else if (f.key === 'grass_tuft') obj = build3DGrassTuft(f.h / 0.48);
      else if (f.key === 'wheat_sheaf') obj = build3DWheatClump(f.h / 0.88);
      else if (f.key === 'fence') obj = build3DWoodenFence(f.h / 0.52);
      else if (f.key === 'stone_lantern') obj = build3DStoneLantern(f.h / 0.80);
      else obj = build3DFlowerBush(1.0);

      obj.rotation.y = (f.yaw || 0) + (f.key !== 'fence' ? (idx % 4) * 0.35 : 0);
      addPopup(items, parent, obj, { x: f.x, z: f.z, side: f.side, foldScaleY: true });
    }
    if (f.sway) {
      swayList.push({
        obj,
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

  // 2) Hero Architecture, Trees & Sampan Boat — ALIGNED TO CLEAN PURE-TERRAIN STONE COURTYARDS!
  let sampanObj;
  let sampanPivot;

  if (isB) {
    // Tea Pavilion stands squarely on the left square stone courtyard (-3.85, -2.02)!
    const pavilion = createPopupCard(sp('pavilion.webp?v=2'), 2.32, { aspect: ASPECTS.pavilion, strut: true, thickBack: true, yaw: 0.10 });
    addPopup(items, leftPopups, pavilion, { x: -3.85, z: -2.02, side: 'left' });

    // Moon-Gate stands squarely on the right circular stone pad (+3.95, -2.18)!
    const moonGate = createPopupCard(sp('moongate.webp'), 2.22, { aspect: ASPECTS.moongate, strut: true, thickBack: true, yaw: -0.26 });
    addPopup(items, rightPopups, moonGate, { x: 3.95, z: -2.18, side: 'right' });

    [
      { x: -4.78, z: -1.18, h: 1.62, side: 'left', yaw: 0.16 },
      { x: -2.55, z: -2.28, h: 1.50, side: 'left', yaw: -0.06 },
      { x: -4.35, z: 2.05, h: 1.46, side: 'left', yaw: 0.14 },
      { x: 2.48, z: -2.28, h: 1.52, side: 'right', yaw: -0.08 },
      { x: 4.78, z: -0.78, h: 1.60, side: 'right', yaw: -0.18 },
      { x: 4.18, z: 2.15, h: 1.44, side: 'right', yaw: -0.14 },
    ].forEach((p) => {
      const card = createPopupCard(sp('peach_tree.webp'), p.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: p.yaw });
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, card, { x: p.x, z: p.z, side: p.side });
    });

    [
      { x: -4.82, z: -2.62, h: 1.54, side: 'left', yaw: 0.14 },
      { x: -1.68, z: -2.68, h: 1.38, side: 'left', yaw: -0.06 },
      { x: 4.82, z: -2.68, h: 1.50, side: 'right', yaw: -0.15 },
    ].forEach((p) => {
      const card = createPopupCard(sp('pine_tree.webp'), p.h, { aspect: ASPECTS.pine_tree, strut: true, thickBack: true, yaw: p.yaw });
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, card, { x: p.x, z: p.z, side: p.side });
    });

    sampanObj = createPopupCard(sp('sampan.webp'), 0.88, { aspect: ASPECTS.sampan, strut: false, thickBack: true, yaw: -0.16, aoScale: 0.85 });
    sampanPivot = addPopup(items, rightPopups, sampanObj, { x: 0.34, z: 0.82, side: 'right' });
  } else {
    // Version A: True 3D Sculpted Ferry Pavilion + 3D Hollow Moon-Gate, 3D Sampan Boat & Volumetric Trees!
    const pavilion = build3DFerryPavilion();
    pavilion.rotation.y = 0.06;
    addPopup(items, leftPopups, pavilion, { x: -3.85, z: -2.02, side: 'left', foldScaleY: true });

    const moonGate = build3DMoonGate();
    moonGate.rotation.y = -0.32;
    addPopup(items, rightPopups, moonGate, { x: 3.95, z: -2.18, side: 'right', foldScaleY: true });

    [
      { x: -4.78, z: -1.18, s: 1.12, side: 'left' },
      { x: -2.55, z: -2.28, s: 1.04, side: 'left' },
      { x: -4.35, z: 2.05, s: 1.00, side: 'left' },
      { x: 2.48, z: -2.28, s: 1.04, side: 'right' },
      { x: 4.78, z: -0.78, s: 1.08, side: 'right' },
      { x: 4.18, z: 2.15, s: 0.98, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPeachTree(p.s);
      t.rotation.y = idx * 1.1;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    [
      { x: -4.82, z: -2.62, s: 1.06, side: 'left' },
      { x: -1.68, z: -2.68, s: 0.94, side: 'left' },
      { x: 4.82, z: -2.68, s: 1.02, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPineTree(p.s);
      t.rotation.y = idx * 0.9;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    sampanObj = build3DSampanBoat();
    sampanObj.rotation.y = -0.16;
    sampanPivot = addPopup(items, rightPopups, sampanObj, { x: 0.34, z: 0.82, side: 'right', foldScaleY: true });
  }

  // 3) 3D MICRO GROUND DETAILS: Wooden Signpost + Faceted Mossy Origami Rocks on pure green terraces!
  const signpost = build3DSignpost();
  signpost.rotation.y = 0.26;
  addPopup(items, leftPopups, signpost, { x: -2.42, z: 0.05, side: 'left', foldScaleY: true });

  [
    { x: -4.62, z: 0.55, s: 1.02, side: 'left' },
    { x: 2.75, z: -2.68, s: 1.04, side: 'right' },
    { x: 4.65, z: 2.55, s: 1.10, side: 'right' },
  ].forEach((rk, idx) => {
    const rObj = build3DMossRock(rk.s, false);
    rObj.rotation.y = idx * 1.4;
    addPopup(items, rk.side === 'left' ? leftPopups : rightPopups, rObj, { x: rk.x, z: rk.z, side: rk.side, foldScaleY: true });
  });

  // Outdoor stone tea table & stools + 3D floating stream lily pads & origami white ducks!
  const ch1TeaTable = build3DStoneChessTable(0.84);
  addPopup(items, rightPopups, ch1TeaTable, { x: 2.72, z: 0.05, side: 'right', foldScaleY: true });

  [
    { x: -0.32, z: -2.08, s: 0.96, bud: true, side: 'left', yaw: 0.4 },
    { x: 0.36, z: -1.18, s: 0.90, bud: false, side: 'right', yaw: 1.9 },
    { x: -0.34, z: 1.88, s: 0.95, bud: false, side: 'left', yaw: 2.7 },
    { x: 0.38, z: 2.38, s: 1.02, bud: true, side: 'right', yaw: -0.8 },
  ].forEach((lp) => {
    const pad = build3DLilyPad(lp.s, lp.bud);
    pad.rotation.y = lp.yaw;
    addPopup(items, lp.side === 'left' ? leftPopups : rightPopups, pad, { x: lp.x, z: lp.z, side: lp.side, foldScaleY: true });
  });

  const ch1Ducks = build3DWaterBirds(0.95);
  ch1Ducks.rotation.y = 0.42;
  addPopup(items, rightPopups, ch1Ducks, { x: 0.32, z: -1.82, side: 'right', foldScaleY: true });

  // 4) 3D POP-UP FOLIAGE, TWIN MOON-GATE STONE LANTERNS & VILLAGE FENCES (standing cleanly on pure green cut-paper meadows!)
  populateFoliageList([
    // Left pure-terrain meadows
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -2.72, z: -1.18, h: 0.68, yaw: 0.14, sway: 0.024 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -4.45, z: -0.18, h: 0.66, yaw: 0.20, sway: 0.024 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -3.55, z: 2.38, h: 0.70, yaw: 0.12, sway: 0.025 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -1.85, z: 2.25, h: 0.68, yaw: -0.08, sway: 0.025 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.52, z: -1.25, h: 0.74, yaw: -0.12, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.78, z: 1.68, h: 0.70, yaw: -0.14, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -3.05, z: -0.45, h: 0.48, yaw: 0.10, sway: 0.032, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -4.48, z: 1.18, h: 0.50, yaw: 0.18, sway: 0.032, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'left', x: -4.58, z: -0.78, h: 0.54, yaw: 0.22 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -1.62, z: 0.14, h: 0.80, yaw: 0.16 },

    // Right pure-terrain meadows + Twin Stone Lanterns flanking Moon-Gate (clear of red pull-tab at z=0.65!)
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 2.55, z: 1.25, h: 0.70, yaw: -0.14, sway: 0.025 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 3.12, z: 2.52, h: 0.72, yaw: -0.12, sway: 0.026 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 3.45, z: -0.68, h: 0.66, yaw: -0.20, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 2.25, z: -0.95, h: 0.74, yaw: -0.16, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 4.52, z: 1.48, h: 0.70, yaw: -0.20, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 3.55, z: 0.18, h: 0.48, yaw: -0.14, sway: 0.030, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 2.02, z: 2.05, h: 0.48, yaw: -0.10, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'right', x: 4.62, z: -0.22, h: 0.54, yaw: -0.24 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 3.18, z: -1.48, h: 0.80, yaw: -0.20 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 4.56, z: -1.42, h: 0.78, yaw: -0.26 },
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
  addPopup(items, leftPopups, buildPier(1), { x: -0.82, z: 0.72, side: 'left', foldScaleY: true });
  addPopup(items, rightPopups, buildPier(-1), { x: 1.36, z: 0.92, side: 'right', foldScaleY: true });

  // 6) Interactive 3D Hinged Wax-Sealed Envelope on Left Meadow beside footpath!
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
  flapPivot.position.set(0, 0.048, -0.31);
  const fShape = new THREE.Shape();
  fShape.moveTo(-0.48, 0);
  fShape.lineTo(0.48, 0);
  fShape.lineTo(0, -0.38);
  fShape.closePath();
  // Thick cardstock triangular flap rotated by -PI/2 so the tip extends FORWARD (+Z) over the envelope and lifts cleanly upward when opened!
  const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.014, bevelEnabled: false });
  fGeo.rotateX(-Math.PI / 2);
  const flapMesh = new THREE.Mesh(fGeo, makePaperMat('#fbf2da', { side: THREE.DoubleSide }));
  flapMesh.castShadow = true;
  flapMesh.receiveShadow = true;
  flapPivot.add(flapMesh);

  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.032, 16),
    makePaperMat('#cc3426', { roughness: 0.55 })
  );
  wax.position.set(0, 0.026, 0.30);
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
  addPopup(items, leftPopups, envGroup, { x: -2.85, z: 1.25, side: 'left', foldScaleY: true });

  const envHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 0.58, 1.08),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  envHit.position.y = 0.25;
  envHit.userData = { kind: 'ch1_envelope' };
  envGroup.add(envHit);
  interactables.push(envHit);

  // 7) Characters: Cream-bordered thick die-cut cardstock standees
  const rabbit = createPopupCard(diecutSp('rabbit.webp'), 1.32, { aspect: ASPECTS.rabbit, strut: true, thickBack: true, yaw: -0.22 });
  addPopup(items, rightPopups, rabbit, { x: 2.02, z: 0.64, side: 'right' });

  const fox = createPopupCard(diecutSp('fox_hop.webp'), 1.24, { aspect: ASPECTS.fox_hop, strut: true, thickBack: true, yaw: 0.12 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -1.36, z: 0.58, side: 'left' });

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
    const sx = 0.34 + p * 0.28;
    const sz = 0.82 + p * 0.06;
    sampanItem.baseX = sx;
    sampanItem.baseZ = sz;
    sampanItem.u = Math.abs(sx);

    const fx = p > 0.02 ? (-1.36 + p * 2.78) : -1.36;
    const fz = p > 0.02 ? (0.58 + p * 0.28) : 0.58;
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
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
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
    fox.userData.setTexture(diecutSp(state.solved ? 'fox_cheer.webp' : 'fox_hop.webp'));
    update(0.016, 0, true);
  }

  function reset() {
    state.envelopeOpened = false;
    state.flapOpenAmt = 0;
    state.pullProgress = 0;
    state.solved = false;
    state.sealScale = 2.2;
    sealMesh.visible = false;
    fox.userData.setTexture(diecutSp('fox_hop.webp'));
    if (foxItem.side !== 'left') {
      foxItem.side = 'left';
      leftPopups.add(foxPivot);
    }
    foxItem.baseX = -1.36;
    foxItem.baseZ = 0.58;
    foxItem.u = 1.36;
    sampanItem.baseX = 0.34;
    sampanItem.baseZ = 0.82;
    sampanItem.u = 0.34;
    foxPivot.position.set(-1.36, 0.015, 0.58);
    sampanPivot.position.set(0.34, 0.015, 0.82);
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

  // 2) Tea Cottage (aligned to left rectangular stone pad -2.06, -2.36) + Central Arched Bridge (-0.14, 0.36) + Watermill (3.42, -2.18)
  let cottageLanternMat = null;
  let cottageWinMat = null;
  let cottageGlowPool = null;
  let winMat = null;
  let flagMesh = null;
  let rotorSpinGroup = null;
  let rotorHintRing = null;

  if (isB) {
    const cottage = createPopupCard(sp('tea_cottage.webp?v=2'), 2.24, { aspect: ASPECTS.tea_cottage, strut: true, thickBack: true, yaw: 0.12 });
    addPopup(items, leftPopups, cottage, { x: -2.06, z: -2.36, side: 'left' });

    const bridgeCard = createPopupCard(sp('arch_bridge.webp'), 1.24, { aspect: ASPECTS.arch_bridge, strut: true, thickBack: true, yaw: 0.04, aoScale: 0.95 });
    addPopup(items, leftPopups, bridgeCard, { x: -0.14, z: 0.36, side: 'left', isSpineBridge: true });

    [
      { x: -3.12, z: -1.22, h: 1.56, side: 'left', yaw: 0.14 },
      { x: -0.92, z: -2.35, h: 1.42, side: 'left', yaw: -0.08 },
      { x: 4.72, z: -1.12, h: 1.48, side: 'right', yaw: -0.18 },
    ].forEach((p) => {
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups,
        createPopupCard(sp('peach_tree.webp'), p.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: p.yaw }),
        { x: p.x, z: p.z, side: p.side }
      );
    });

    [
      { x: -3.28, z: -2.92, h: 1.52, side: 'left', yaw: 0.10 },
      { x: -1.05, z: -3.05, h: 1.36, side: 'left', yaw: -0.08 },
      { x: -4.58, z: 1.85, h: 1.34, side: 'left', yaw: 0.14 },
      { x: 2.08, z: -2.72, h: 1.38, side: 'right', yaw: 0.08 },
      { x: 4.72, z: -2.65, h: 1.42, side: 'right', yaw: -0.14 },
    ].forEach((p) => {
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups,
        createPopupCard(sp('pine_tree.webp'), p.h, { aspect: ASPECTS.pine_tree, strut: true, thickBack: true, yaw: p.yaw }),
        { x: p.x, z: p.z, side: p.side }
      );
    });

    // HERO WATERMILL (Version B): Mounted smack on the octagonal stone plaza (3.42, -2.18)!
    const towerCard = createPopupCard(sp('watermill_tower.webp'), 3.60, {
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
    addPopup(items, rightPopups, towerCard, { x: 3.42, z: -2.18, side: 'right' });
  } else {
    // Version A: Reference-Grade 3D Tea Cottage + 3D Arched Bridge + 3D Octagonal Watermill & 3D Wooden Lattice Rotor!
    const cottage = build3DTeaCottage();
    cottage.rotation.y = 0.14;
    cottageLanternMat = cottage.userData.lanternMat;
    cottageWinMat = cottage.userData.cottageWinMat;
    cottageGlowPool = cottage.userData.glowPool;
    addPopup(items, leftPopups, cottage, { x: -2.06, z: -2.36, side: 'left', foldScaleY: true });

    const bridge = build3DArchedBridge();
    bridge.rotation.y = -0.04;
    addPopup(items, leftPopups, bridge, { x: -0.14, z: 0.36, side: 'left', foldScaleY: true, isSpineBridge: true });

    [
      { x: -3.12, z: -1.22, s: 1.08, side: 'left' },
      { x: -0.92, z: -2.35, s: 0.96, side: 'left' },
      { x: 4.72, z: -1.12, s: 1.00, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPeachTree(p.s);
      t.rotation.y = idx * 1.2;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    [
      { x: -3.28, z: -2.92, s: 1.04, side: 'left' },
      { x: -1.05, z: -3.05, s: 0.92, side: 'left' },
      { x: -4.58, z: 1.85, s: 0.94, side: 'left' },
      { x: 2.08, z: -2.72, s: 0.94, side: 'right' },
      { x: 4.72, z: -2.65, s: 0.98, side: 'right' },
    ].forEach((p, idx) => {
      const t = build3DPineTree(p.s);
      t.rotation.y = idx * 0.85;
      addPopup(items, p.side === 'left' ? leftPopups : rightPopups, t, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    });

    const mill = build3DWatermillTower();
    mill.rotation.y = -0.38;
    winMat = mill.userData.winMat;
    flagMesh = mill.userData.flagMesh;

    const rotorMount = new THREE.Group();
    rotorMount.position.set(-0.38, 1.36, 1.00);
    rotorMount.rotation.y = -0.38;

    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.30, 10), makePaperMat('#7a4e26'));
    axle.rotation.x = Math.PI / 2;
    rotorMount.add(axle);

    rotorSpinGroup = new THREE.Group();
    rotorSpinGroup.position.z = 0.15;
    rotorSpinGroup.add(build3DWindmillRotor());
    rotorMount.add(rotorSpinGroup);

    rotorHintRing = new THREE.Mesh(
      new THREE.RingGeometry(0.90, 0.98, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    rotorHintRing.position.z = 0.08;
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
    addPopup(items, rightPopups, mill, { x: 3.42, z: -2.18, side: 'right', foldScaleY: true });
  }

  // 3) 3D MICRO GROUND DETAILS: Cascading Paper Millrace Waterfall Chute + Faceted Mossy Origami Boulders!
  const millraceChute = build3DMillraceChute();
  millraceChute.rotation.y = -0.18;
  addPopup(items, rightPopups, millraceChute, { x: 1.32, z: -1.55, side: 'right', foldScaleY: true });

  [
    { x: -4.75, z: -1.12, s: 0.95, side: 'left' },
    { x: -1.35, z: -0.45, s: 1.00, side: 'left' },
    { x: -4.45, z: 2.38, s: 0.98, side: 'left' },
    { x: 4.55, z: 0.18, s: 0.96, side: 'right' },
  ].forEach((rk, idx) => {
    const rObj = build3DMossRock(rk.s, true);
    rObj.rotation.y = idx * 1.3;
    addPopup(items, rk.side === 'left' ? leftPopups : rightPopups, rObj, { x: rk.x, z: rk.z, side: rk.side, foldScaleY: true });
  });

  // Woven harvest grain baskets, rice sacks, floating 3D stream lily pads & origami white ducks!
  const basketL = build3DHarvestBaskets(0.96);
  basketL.rotation.y = 0.35;
  addPopup(items, leftPopups, basketL, { x: -1.28, z: -1.56, side: 'left', foldScaleY: true });

  const basketR = build3DHarvestBaskets(0.92);
  basketR.rotation.y = -0.55;
  addPopup(items, rightPopups, basketR, { x: 2.95, z: -0.62, side: 'right', foldScaleY: true });

  [
    { x: -0.28, z: -1.95, s: 0.92, bud: true, side: 'left', yaw: 0.6 },
    { x: 0.28, z: -0.92, s: 0.86, bud: false, side: 'right', yaw: 2.1 },
    { x: 0.34, z: 1.58, s: 0.90, bud: false, side: 'right', yaw: -1.1 },
  ].forEach((lp) => {
    const pad = build3DLilyPad(lp.s, lp.bud);
    pad.rotation.y = lp.yaw;
    addPopup(items, lp.side === 'left' ? leftPopups : rightPopups, pad, { x: lp.x, z: lp.z, side: lp.side, foldScaleY: true });
  });

  const ch2Ducks = build3DWaterBirds(0.92);
  ch2Ducks.rotation.y = -0.35;
  addPopup(items, rightPopups, ch2Ducks, { x: 0.26, z: -1.52, side: 'right', foldScaleY: true });

  // 4) 12 SWAYING WHEAT BEDS ALIGNED TO THE 3 RIBBED PLOWED TERRACES + CLEAN WILDFLOWERS + FENCES + LANTERNS!
  populateFoliageList([
    // Upper-left plowed wheat bed (-5.1..-3.3, z=-2.8..-1.5)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -4.65, z: -2.28, h: 0.92, yaw: 0.12, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -3.92, z: -2.42, h: 0.90, yaw: 0.08, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -4.25, z: -1.78, h: 0.88, yaw: 0.10, sway: 0.042 },
    // Mid-left plowed oval wheat bed (-4.8..-1.9, z=-0.6..+0.8)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -4.35, z: 0.12, h: 0.92, yaw: 0.16, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -3.52, z: -0.12, h: 0.94, yaw: 0.10, sway: 0.042 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -2.58, z: -0.05, h: 0.88, yaw: 0.06, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'left', x: -3.62, z: 0.58, h: 0.90, yaw: 0.14, sway: 0.040 },

    // Left golden terraces (outside plowed beds, off paths & clear of water)
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -3.65, z: 1.85, h: 0.70, yaw: 0.14, sway: 0.025 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -1.82, z: 2.28, h: 0.70, yaw: 0.10, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -1.08, z: -0.95, h: 0.72, yaw: -0.10, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -2.75, z: 1.48, h: 0.48, yaw: 0.08, sway: 0.032, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -2.68, z: 2.68, h: 0.50, yaw: 0.10, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'left', x: -2.72, z: -1.52, h: 0.52, yaw: 0.16 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -1.48, z: -0.12, h: 0.78, yaw: 0.16 },

    // Lower-right plowed harvest wheat bed (+2.0..+5.0, z=+0.7..+2.6)
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 2.65, z: 1.38, h: 0.92, yaw: -0.08, sway: 0.042 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 3.58, z: 1.28, h: 0.90, yaw: -0.12, sway: 0.040 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 4.48, z: 1.62, h: 0.88, yaw: -0.16, sway: 0.038 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 3.42, z: 2.18, h: 0.94, yaw: -0.10, sway: 0.042 },
    { key: 'wheat_sheaf', file: 'wheat_sheaf.webp', side: 'right', x: 4.38, z: 2.28, h: 0.88, yaw: -0.18, sway: 0.038 },

    // Right golden terraces (outside plowed bed & plaza)
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 1.62, z: 2.48, h: 0.70, yaw: -0.10, sway: 0.026 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 4.65, z: 0.42, h: 0.68, yaw: -0.22, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 1.68, z: 1.18, h: 0.72, yaw: -0.12, sway: 0.018 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 2.38, z: 0.25, h: 0.48, yaw: -0.12, sway: 0.030, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 1.85, z: -2.18, h: 0.48, yaw: 0.14, sway: 0.030, strut: false },
    { key: 'fence', file: 'fence.webp', side: 'right', x: 4.45, z: -0.82, h: 0.54, yaw: -0.24 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 1.68, z: -0.45, h: 0.78, yaw: -0.20 },
  ], { items, leftPopups, rightPopups, spriteUrl: sp, isB, swayList });

  // 5) Three Origami Lotuses sitting DEAD CENTER on 3D sculpted emerald lily pads in the creek!
  const lotusCoords = [
    { x: -0.46, z: 1.48 },
    { x: -0.82, z: 2.14 },
    { x: 0.26, z: 2.30 },
  ];
  const lotuses = lotusCoords.map((pos, idx) => {
    const side = pos.x < 0 ? 'left' : 'right';
    const parent = side === 'left' ? leftPopups : rightPopups;
    const pad3d = build3DLilyPad(0.95, false);
    pad3d.rotation.y = idx * 1.8;
    addPopup(items, parent, pad3d, { x: pos.x, z: pos.z, side, foldScaleY: true });
    const card = isB
      ? createPopupCard(sp('lotus_bud.webp'), 0.68, {
          aspect: ASPECTS.lotus_bud,
          strut: false,
          thickBack: true,
          yaw: side === 'left' ? 0.12 : -0.14,
          aoScale: 0.70,
        })
      : build3DBloomingLotus();
    card.position.y = 0.032;
    const pivot = addPopup(items, parent, card, { x: pos.x, z: pos.z, side, foldScaleY: !isB });
    return { card, pivot, bloomed: false, popScale: 1 };
  });

  // 6) Characters: Cream-bordered thick cardstock Fox 阿橘 & Panda 团子
  const fox = createPopupCard(diecutSp('fox_hop.webp'), 1.26, { aspect: ASPECTS.fox_hop, strut: true, thickBack: true, yaw: 0.16 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -1.42, z: 0.92, side: 'left' });

  const panda = createPopupCard(diecutSp('panda_tea.webp'), 1.30, { aspect: ASPECTS.panda_tea, strut: true, thickBack: true, yaw: -0.20 });
  addPopup(items, rightPopups, panda, { x: 2.48, z: -0.88, side: 'right' });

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
        if (isB) l.card.userData.setTexture(sp('lotus_bloom.webp'));
        else if (l.card.userData.setBloomAmount) l.card.userData.setBloomAmount(1.0);
        l.card.scale.set(1.26, 1.06, 1.26);
      }
    });
    if (count >= 2) {
      if (winMat) {
        winMat.emissiveIntensity = isSolved ? 1.35 : 0.90;
        if (isB) winMat.opacity = isSolved ? 0.58 : 0.42;
      }
      if (cottageWinMat) cottageWinMat.emissiveIntensity = isSolved ? 0.95 : 0.62;
      if (cottageLanternMat) cottageLanternMat.emissiveIntensity = isSolved ? 1.15 : 0.85;
      if (cottageGlowPool) cottageGlowPool.material.opacity = isSolved ? 0.52 : 0.36;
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
        if (isB) lotuses[i].card.userData.setTexture(sp('lotus_bloom.webp'));
        else if (lotuses[i].card.userData.setBloomAmount) lotuses[i].card.userData.setBloomAmount(1.0);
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
          fox.userData.setTexture(diecutSp('fox_cheer.webp'));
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
        const bx = (1 - f) * (1 - f) * (-1.42) + 2 * (1 - f) * f * (-0.14) + f * f * 1.78;
        const bz = (1 - f) * (1 - f) * 0.92 + 2 * (1 - f) * f * 0.36 + f * f * (-0.42);
        const archY = Math.sin(f * Math.PI) * 0.56 + Math.abs(Math.sin(f * Math.PI * 5)) * 0.22;
        syncFoxSideAndPos(bx, bz, isTurning);
        fox.position.y = isTurning ? 0 : archY;
      } else {
        syncFoxSideAndPos(1.78, -0.42, isTurning);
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
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
      syncFoxSideAndPos(1.78, -0.42, false);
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
    if (winMat) {
      winMat.emissiveIntensity = isB ? 0 : 0.08;
      if (isB) winMat.opacity = 0;
    }
    if (cottageWinMat) cottageWinMat.emissiveIntensity = 0.22;
    if (cottageLanternMat) cottageLanternMat.emissiveIntensity = 0.55;
    if (cottageGlowPool) cottageGlowPool.material.opacity = 0.24;
    sealMesh.visible = false;
    fox.userData.setTexture(diecutSp('fox_hop.webp'));
    syncFoxSideAndPos(-1.42, 0.92, false);
    fox.position.y = 0;
    panda.position.y = 0;
    lotuses.forEach((l) => {
      l.bloomed = false;
      l.popScale = 1;
      l.pivot.scale.setScalar(1);
      l.card.scale.set(1, 1, 1);
      if (isB) l.card.userData.setTexture(sp('lotus_bud.webp'));
      else if (l.card.userData.setBloomAmount) l.card.userData.setBloomAmount(0.0);
      l.card.position.y = 0;
    });
  }

  return { root, leftPopups, rightPopups, items, interactables, state, advanceRotor, update, restoreState, reset };
}

// =========================================================================
// CHAPTER 3: 《幽篁星盘》 — Bamboo Courtyard, Pipa Pavilion & Dual-Ring Star Volvelle!
// =========================================================================
export function buildChapter3(mode = 'A') {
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

  // 1) Rear celadon-emerald bamboo hills + clouds + soaring origami crane on bamboo wire!
  if (isB) {
    const hL = createPopupCard(sp('hills_card.webp'), 1.50, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, aoScale: 0.70 });
    addPopup(items, leftPopups, hL, { x: -2.95, z: -3.24, side: 'left', foldDir: 1 });
    const hR = createPopupCard(sp('hills_card.webp'), 1.48, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: -0.05, aoScale: 0.70 });
    addPopup(items, rightPopups, hR, { x: 1.55, z: -3.24, side: 'right', foldDir: 1 });
  } else {
    addPopup(items, leftPopups, buildRoundedHills(2.6, [[-0.6, 1.05], [0.5, 1.38]], '#6e9a78', 0.10), { x: -3.65, z: -3.28, side: 'left', foldScaleY: true });
    addPopup(items, leftPopups, buildRoundedHills(2.4, [[-0.5, 1.16], [0.6, 0.92]], '#85ae89', 0.10), { x: -1.45, z: -3.24, side: 'left', foldScaleY: true });
    addPopup(items, rightPopups, buildRoundedHills(2.4, [[-0.6, 1.12], [0.5, 1.32]], '#6b9674', 0.10), { x: 1.48, z: -3.26, side: 'right', foldScaleY: true });
  }

  addPopup(items, leftPopups, buildPaperStickCloud(1.68, 0.84), { x: -3.95, z: -3.20, side: 'left', foldScaleY: true });
  addPopup(items, rightPopups, buildPaperStickCloud(1.78, 0.80), { x: 1.65, z: -3.30, side: 'right', foldScaleY: true });

  // Pair of Origami White Cranes soaring on graceful bamboo wire sticks!
  const craneMount = new THREE.Group();
  const craneWire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 2.05, 6), makePaperMat('#dfd3b5'));
  craneWire.position.y = 1.02;
  craneMount.add(craneWire);

  const craneHead = new THREE.Group();
  craneHead.position.y = 2.05;
  const craneObj = isB
    ? createPopupCard(sp('origami_crane.webp'), 0.96, {
        aspect: ASPECTS.origami_crane,
        strut: false,
        thickBack: true,
        yaw: 0.18,
        aoScale: 0,
      })
    : build3DOrigamiCrane();
  if (!isB) craneObj.rotation.y = 0.24;
  craneHead.add(craneObj);
  craneMount.add(craneHead);
  addPopup(items, leftPopups, craneMount, { x: -1.85, z: -2.78, side: 'left', foldScaleY: true });

  const craneMount2 = new THREE.Group();
  const craneWire2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 1.82, 6), makePaperMat('#dfd3b5'));
  craneWire2.position.y = 0.91;
  craneMount2.add(craneWire2);
  const craneHead2 = new THREE.Group();
  craneHead2.position.y = 1.82;
  const craneObj2 = isB
    ? createPopupCard(sp('origami_crane.webp'), 0.82, {
        aspect: ASPECTS.origami_crane,
        strut: false,
        thickBack: true,
        yaw: -0.24,
        aoScale: 0,
      })
    : build3DOrigamiCrane();
  if (!isB) {
    craneObj2.scale.setScalar(0.86);
    craneObj2.rotation.y = -0.35;
  }
  craneHead2.add(craneObj2);
  craneMount2.add(craneHead2);
  addPopup(items, rightPopups, craneMount2, { x: 0.62, z: -2.82, side: 'right', foldScaleY: true });

  // 2) Left Scholar's Bamboo Tea-Study Pavilion (-3.18, -1.52) + Right Double-Eave Music Pavilion (+3.94, -2.42)!
  if (isB) {
    const studyCard = createPopupCard(sp('pavilion.webp?v=2'), 2.05, {
      aspect: ASPECTS.pavilion,
      strut: true,
      thickBack: true,
      yaw: 0.22,
      aoScale: 0.98,
    });
    studyCard.add(makeWarmGlowPool(1.35, 1.05, '#ffd478', 0.26));
    addPopup(items, leftPopups, studyCard, { x: -3.18, z: -1.52, side: 'left' });

    const pavilion = createPopupCard(sp('music_pavilion.webp'), 2.62, {
      aspect: ASPECTS.music_pavilion,
      strut: true,
      thickBack: true,
      yaw: -0.20,
      aoScale: 1.05,
    });
    addPopup(items, rightPopups, pavilion, { x: 3.94, z: -2.42, side: 'right' });
  } else {
    const teaStudy = build3DBambooTeaStudy();
    teaStudy.rotation.y = 0.24;
    addPopup(items, leftPopups, teaStudy, { x: -3.18, z: -1.52, side: 'left', foldScaleY: true });

    const pavilion = build3DMusicPavilion();
    pavilion.rotation.y = -0.06;
    addPopup(items, rightPopups, pavilion, { x: 3.94, z: -2.42, side: 'right', foldScaleY: true });
  }

  // Flowering Pink Peach/Camellia Trees adding warm pink contrast to the emerald bamboo garden!
  [
    { x: -1.98, z: -2.48, s: 0.95, h: 1.42, side: 'left', yaw: 0.12 },
    { x: 4.62, z: 0.52, s: 0.98, h: 1.46, side: 'right', yaw: -0.18 },
  ].forEach((pt, idx) => {
    const parent = pt.side === 'left' ? leftPopups : rightPopups;
    if (isB) {
      addPopup(items, parent, createPopupCard(sp('peach_tree.webp'), pt.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: pt.yaw }), { x: pt.x, z: pt.z, side: pt.side });
    } else {
      const tree = build3DPeachTree(pt.s);
      tree.rotation.y = idx * 1.4 + 0.5;
      addPopup(items, parent, tree, { x: pt.x, z: pt.z, side: pt.side, foldScaleY: true });
    }
  });

  // Bamboo Spring Water-Basin + Carved White-Jade Chess Table & Drum Stools + Woven Bamboo Fences!
  const springBasin = build3DBambooSpringBasin();
  springBasin.rotation.y = 0.35;
  addPopup(items, leftPopups, springBasin, { x: -1.42, z: -1.72, side: 'left', foldScaleY: true });

  const chessTable = build3DStoneChessTable(0.96);
  chessTable.rotation.y = 0.28;
  addPopup(items, rightPopups, chessTable, { x: 2.38, z: 1.28, side: 'right', foldScaleY: true });

  [
    { x: -3.72, z: -0.56, yaw: 0.28, side: 'left' },
    { x: -1.62, z: 1.82, yaw: 0.34, side: 'left' },
    { x: 4.35, z: -1.42, yaw: -0.22, side: 'right' },
  ].forEach((bf) => {
    const fObj = build3DBambooFence(0.95);
    fObj.rotation.y = bf.yaw;
    addPopup(items, bf.side === 'left' ? leftPopups : rightPopups, fObj, { x: bf.x, z: bf.z, side: bf.side, foldScaleY: true });
  });

  // 3) Rich Layered Bamboo Groves framing left, center-back, foreground & right terraces!
  const bambooSpots = [
    { x: -4.55, z: -2.25, s: 1.14, side: 'left', yaw: 0.16 },
    { x: -4.62, z: -0.68, s: 1.06, side: 'left', yaw: 0.22 },
    { x: -4.52, z: 0.85, s: 0.98, side: 'left', yaw: 0.18 },
    { x: -4.38, z: 2.18, s: 0.92, side: 'left', yaw: 0.14 },
    { x: -0.62, z: -2.68, s: 0.94, side: 'left', yaw: -0.06 },
    { x: -0.82, z: 2.52, s: 0.90, side: 'left', yaw: 0.08 },
    { x: 2.48, z: -2.75, s: 1.00, side: 'right', yaw: -0.08 },
    { x: 4.78, z: -0.65, s: 1.06, side: 'right', yaw: -0.20 },
    { x: 4.55, z: 1.75, s: 1.02, side: 'right', yaw: -0.16 },
    { x: 0.65, z: 2.48, s: 0.92, side: 'right', yaw: -0.08 },
  ];
  bambooSpots.forEach((b, idx) => {
    const parent = b.side === 'left' ? leftPopups : rightPopups;
    if (isB) {
      const card = createPopupCard(sp('bamboo_clump.webp'), 1.75 * b.s, {
        aspect: ASPECTS.bamboo_clump,
        strut: true,
        thickBack: true,
        yaw: b.yaw,
      });
      addPopup(items, parent, card, { x: b.x, z: b.z, side: b.side });
      swayList.push({ obj: card, amp: 0.020, speed: 1.5 + (idx % 3) * 0.2, phase: idx * 0.9 });
    } else {
      const bm = build3DBambooCluster(b.s);
      bm.rotation.y = idx * 0.95;
      addPopup(items, parent, bm, { x: b.x, z: b.z, side: b.side, foldScaleY: true });
      swayList.push({ obj: bm, amp: 0.018, speed: 1.5 + (idx % 3) * 0.2, phase: idx * 0.9 });
    }
  });

  // Ground moss rocks, lanterns & finely detailed wildflowers/peach shrubs
  [
    { x: -2.28, z: -0.85, s: 0.96, side: 'left' },
    { x: -2.85, z: 2.65, s: 1.04, side: 'left' },
    { x: 1.52, z: 2.55, s: 0.98, side: 'right' },
  ].forEach((rk, i) => {
    const r = build3DMossRock(rk.s, false);
    r.rotation.y = i * 1.5;
    addPopup(items, rk.side === 'left' ? leftPopups : rightPopups, r, { x: rk.x, z: rk.z, side: rk.side, foldScaleY: true });
  });

  populateFoliageList([
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -1.68, z: -0.62, h: 0.84, yaw: 0.18 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -2.28, z: 0.42, h: 0.78, yaw: 0.16 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 2.88, z: -1.35, h: 0.80, yaw: -0.20 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 1.55, z: 0.92, h: 0.78, yaw: -0.14 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -3.25, z: 0.12, h: 0.68, yaw: 0.12, sway: 0.022 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -1.85, z: 2.48, h: 0.68, yaw: 0.06, sway: 0.024 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -0.58, z: 1.62, h: 0.70, yaw: -0.08, sway: 0.018 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 3.55, z: 2.45, h: 0.70, yaw: -0.16, sway: 0.022 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 3.62, z: 0.32, h: 0.72, yaw: -0.14, sway: 0.018 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 2.55, z: 2.38, h: 0.68, yaw: -0.12, sway: 0.024 },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'left', x: -3.85, z: 0.65, h: 0.48, yaw: 0.14, sway: 0.028, strut: false },
    { key: 'grass_tuft', file: 'grass_tuft.webp', side: 'right', x: 3.18, z: 1.85, h: 0.48, yaw: -0.12, sway: 0.028, strut: false },
  ], { items, leftPopups, rightPopups, spriteUrl: sp, isB, swayList });

  // 4) Interactive Dual-Ring Jade & Vermilion Star-Volvelle inside the circular courtyard (+1.04, -0.68)!
  const volvelle = build3DStarVolvelle();
  addPopup(items, rightPopups, volvelle, { x: 1.04, z: -0.68, side: 'right', foldScaleY: true });

  // Flat coplanar disc + annulus hit meshes so oblique camera rays NEVER clip an outer cylinder wall when clicking the inner ring!
  const innerHit = new THREE.Mesh(
    new THREE.CircleGeometry(0.54, 32),
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  innerHit.rotation.x = -Math.PI / 2;
  innerHit.position.y = 0.11;
  innerHit.userData = { kind: 'ch3_volvelle', ring: 'inner', centerObj: volvelle };
  volvelle.add(innerHit);

  const outerHit = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 1.05, 36),
    new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })
  );
  outerHit.rotation.x = -Math.PI / 2;
  outerHit.position.y = 0.08;
  outerHit.userData = { kind: 'ch3_volvelle', ring: 'outer', centerObj: volvelle };
  volvelle.add(outerHit);
  interactables.push(innerHit, outerHit);

  // 5) Characters: Cream-bordered thick cardstock Pipa Rabbit & Fox 阿橘!
  const pipaRabbit = createPopupCard(diecutSp('pipa_rabbit.webp'), 1.32, { aspect: ASPECTS.pipa_rabbit, strut: true, thickBack: true, yaw: -0.20 });
  addPopup(items, rightPopups, pipaRabbit, { x: 3.36, z: -0.96, side: 'right' });

  const fox = createPopupCard(diecutSp('fox_hop.webp'), 1.24, { aspect: ASPECTS.fox_hop, strut: true, thickBack: true, yaw: 0.18 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -2.72, z: 1.08, side: 'left' });
  const foxItem = foxPivot.userData.popupItem;

  const sealMesh = makeSealMesh('篁');
  sealMesh.position.set(0, 0.010, 0);
  sealMesh.rotation.y = 0.12;
  addPopup(items, rightPopups, sealMesh, { x: 4.25, z: 2.72, side: 'right', isFlatDecal: true });

  const INIT_OUTER = Math.PI * 0.75;   // 135 deg
  const INIT_INNER = -Math.PI * 0.50;  // -90 deg

  const state = {
    outerAngle: INIT_OUTER,
    innerAngle: INIT_INNER,
    goalOuter: null,
    goalInner: null,
    outerAligned: false,
    innerAligned: false,
    solved: false,
    foxWalkT: 0,
    sealScale: 2.2,
    lastDetentOuter: Math.round(INIT_OUTER / (Math.PI / 4)),
    lastDetentInner: Math.round(INIT_INNER / (Math.PI / 4)),
  };

  function normSignedAngle(a) {
    let r = a % (Math.PI * 2);
    if (r > Math.PI) r -= Math.PI * 2;
    if (r < -Math.PI) r += Math.PI * 2;
    return r;
  }

  function applyAnglesAndCheck(onProgress, onSolved, snapNow = false) {
    if (snapNow) {
      if (Math.abs(normSignedAngle(state.outerAngle)) < 0.26) state.outerAngle = 0;
      if (Math.abs(normSignedAngle(state.innerAngle)) < 0.26) state.innerAngle = 0;
    }
    volvelle.userData.outerPivot.rotation.y = state.outerAngle;
    volvelle.userData.innerPivot.rotation.y = state.innerAngle;

    const prevO = state.outerAligned;
    const prevI = state.innerAligned;
    state.outerAligned = Math.abs(normSignedAngle(state.outerAngle)) < 0.20;
    state.innerAligned = Math.abs(normSignedAngle(state.innerAngle)) < 0.20;

    if ((!prevO && state.outerAligned) || (!prevI && state.innerAligned)) {
      sound.playWindChime(state.outerAligned && state.innerAligned ? 7 : 5);
    }

    if (state.outerAligned && state.innerAligned && !state.solved) {
      state.outerAngle = 0;
      state.innerAngle = 0;
      state.goalOuter = null;
      state.goalInner = null;
      volvelle.userData.outerPivot.rotation.y = 0;
      volvelle.userData.innerPivot.rotation.y = 0;
      state.solved = true;
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
      sound.playSealStamp();
      if (onSolved) onSolved();
    } else if (onProgress) {
      onProgress((state.outerAligned ? 1 : 0) + (state.innerAligned ? 1 : 0));
    }
  }
  volvelle.userData.outerPivot.rotation.y = state.outerAngle;
  volvelle.userData.innerPivot.rotation.y = state.innerAngle;

  function rotateRingBy(ring, deltaRad, onProgress, onSolved) {
    if (state.solved) return;
    if (ring === 'outer') {
      state.goalOuter = null;
      state.outerAngle += deltaRad;
      const det = Math.round(state.outerAngle / (Math.PI / 4));
      if (det !== state.lastDetentOuter) {
        state.lastDetentOuter = det;
        sound.playWoodTick(430, 0.09);
      }
    } else {
      state.goalInner = null;
      state.innerAngle += deltaRad;
      const det = Math.round(state.innerAngle / (Math.PI / 4));
      if (det !== state.lastDetentInner) {
        state.lastDetentInner = det;
        sound.playWoodTick(520, 0.09);
      }
    }
    applyAnglesAndCheck(onProgress, onSolved, false);
  }

  function stepRingClick(ring, onProgress, onSolved) {
    if (state.solved) return;
    sound.playWoodTick(ring === 'outer' ? 450 : 560, 0.11);
    const step = Math.PI / 4;
    if (ring === 'outer') {
      const cur = state.goalOuter !== null ? state.goalOuter : state.outerAngle;
      state.goalOuter = Math.round((cur - step) / step) * step;
    } else {
      const cur = state.goalInner !== null ? state.goalInner : state.innerAngle;
      state.goalInner = Math.round((cur - step) / step) * step;
    }
    state._onProg = onProgress;
    state._onSolved = onSolved;
  }

  function releaseSnap(onProgress, onSolved) {
    if (state.solved) return;
    applyAnglesAndCheck(onProgress, onSolved, true);
  }

  function syncFoxPos(fx, fz, isTurning) {
    const nextSide = fx >= 0 ? 'right' : 'left';
    if (foxItem.side !== nextSide) {
      foxItem.side = nextSide;
      (nextSide === 'right' ? rightPopups : leftPopups).add(foxPivot);
    }
    foxItem.baseX = fx;
    foxItem.baseZ = fz;
    foxItem.u = Math.abs(fx);
    if (!isTurning) foxPivot.position.set(fx, 0.015, fz);
  }

  function update(dt, now, reducedMotion = false, isTurning = false) {
    if (!reducedMotion && !isTurning) {
      for (const sw of swayList) {
        sw.obj.rotation.z = Math.sin(now * sw.speed + sw.phase) * sw.amp;
      }
      const soar = state.solved ? 0.36 : 0.08;
      craneHead.position.x = Math.sin(now * 1.5) * soar;
      craneHead.position.y = 2.05 + Math.sin(now * 2.4) * 0.12;
      craneHead.rotation.z = Math.cos(now * 1.5) * 0.14;
      if (craneObj.userData && craneObj.userData.wingL) {
        const flap = Math.sin(now * (state.solved ? 5.2 : 2.6)) * (state.solved ? 0.42 : 0.18);
        craneObj.userData.wingL.rotation.x = flap;
        craneObj.userData.wingR.rotation.x = -flap;
      }
      craneHead2.position.x = Math.cos(now * 1.35) * soar * 0.85;
      craneHead2.position.y = 1.82 + Math.cos(now * 2.2) * 0.10;
      craneHead2.rotation.z = -Math.sin(now * 1.35) * 0.12;
      if (craneObj2.userData && craneObj2.userData.wingL) {
        const flap2 = Math.cos(now * (state.solved ? 5.0 : 2.5)) * (state.solved ? 0.40 : 0.16);
        craneObj2.userData.wingL.rotation.x = flap2;
        craneObj2.userData.wingR.rotation.x = -flap2;
      }
    } else if (isTurning) {
      for (const sw of swayList) sw.obj.rotation.z = 0;
      craneHead.position.set(0, 2.05, 0);
      craneHead.rotation.z = 0;
      craneHead2.position.set(0, 1.82, 0);
      craneHead2.rotation.z = 0;
    }

    // Smooth click-step interpolation on Star-Volvelle rings
    if (!state.solved) {
      let moved = false;
      if (state.goalOuter !== null) {
        const d = state.goalOuter - state.outerAngle;
        if (Math.abs(d) < 0.01) { state.outerAngle = state.goalOuter; state.goalOuter = null; }
        else state.outerAngle += d * Math.min(1, dt * 14);
        moved = true;
      }
      if (state.goalInner !== null) {
        const d = state.goalInner - state.innerAngle;
        if (Math.abs(d) < 0.01) { state.innerAngle = state.goalInner; state.goalInner = null; }
        else state.innerAngle += d * Math.min(1, dt * 14);
        moved = true;
      }
      if (moved) {
        applyAnglesAndCheck(state._onProg, state._onSolved, state.goalOuter === null && state.goalInner === null);
      }
    }

    volvelle.userData.hintRing.visible = !state.solved && !isTurning;
    volvelle.userData.hintRing.scale.setScalar(0.96 + 0.05 * Math.sin(now * 3.6));
    volvelle.userData.hub.material.emissiveIntensity = state.solved ? 0.95 : 0.25 + ((state.outerAligned ? 0.25 : 0) + (state.innerAligned ? 0.25 : 0));

    if (state.solved) {
      state.foxWalkT = Math.min(1, state.foxWalkT + dt * 0.65);
      const f = state.foxWalkT;
      if (f < 1) {
        const bx = (1 - f) * (1 - f) * (-2.72) + 2 * (1 - f) * f * 0.25 + f * f * 2.62;
        const bz = (1 - f) * (1 - f) * 1.08 + 2 * (1 - f) * f * 0.42 + f * f * (-0.86);
        syncFoxPos(bx, bz, isTurning);
        fox.position.y = isTurning ? 0 : Math.abs(Math.sin(f * Math.PI * 5)) * 0.28;
      } else {
        syncFoxPos(2.62, -0.86, isTurning);
        fox.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.0)) * 0.12;
        pipaRabbit.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.0 + 0.8)) * 0.10;
      }
      sealMesh.visible = true;
      state.sealScale += (1.0 - state.sealScale) * Math.min(1, dt * 11);
      sealMesh.scale.setScalar(state.sealScale);
    } else if (isTurning) {
      fox.position.y = 0;
      pipaRabbit.position.y = 0;
    }
  }

  function restoreState(saved) {
    if (!saved) return;
    state.outerAngle = saved.outerAngle ?? INIT_OUTER;
    state.innerAngle = saved.innerAngle ?? INIT_INNER;
    state.outerAligned = !!saved.outerAligned;
    state.innerAligned = !!saved.innerAligned;
    state.solved = !!saved.solved;
    state.foxWalkT = state.solved ? 1 : 0;
    state.sealScale = state.solved ? 1.0 : 2.2;
    volvelle.userData.outerPivot.rotation.y = state.outerAngle;
    volvelle.userData.innerPivot.rotation.y = state.innerAngle;
    if (state.solved) {
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
      syncFoxPos(2.62, -0.86, false);
      sealMesh.visible = true;
      sealMesh.scale.setScalar(1.0);
    }
  }

  function reset() {
    state.outerAngle = INIT_OUTER;
    state.innerAngle = INIT_INNER;
    state.goalOuter = null;
    state.goalInner = null;
    state.outerAligned = false;
    state.innerAligned = false;
    state.solved = false;
    state.foxWalkT = 0;
    state.sealScale = 2.2;
    sealMesh.visible = false;
    volvelle.userData.outerPivot.rotation.y = INIT_OUTER;
    volvelle.userData.innerPivot.rotation.y = INIT_INNER;
    fox.userData.setTexture(diecutSp('fox_hop.webp'));
    syncFoxPos(-2.72, 1.08, false);
    fox.position.y = 0;
    pipaRabbit.position.y = 0;
  }

  return { root, leftPopups, rightPopups, items, interactables, state, rotateRingBy, stepRingClick, releaseSnap, update, restoreState, reset };
}

// =========================================================================
// CHAPTER 4: 《万家灯楼》 — Lantern Canal, 3-Tier Pagoda & Sky-Lantern Finale!
// =========================================================================
export function buildChapter4(mode = 'A') {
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

  // 1) Twilight indigo hills + glowing full moon on paper stick!
  if (isB) {
    const hL = createPopupCard(sp('hills_card.webp'), 1.48, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, aoScale: 0.70 });
    addPopup(items, leftPopups, hL, { x: -3.10, z: -3.25, side: 'left', foldDir: 1 });
    const hR = createPopupCard(sp('hills_card.webp'), 1.50, { aspect: ASPECTS.hills_card, strut: true, thickBack: true, yaw: -0.05, aoScale: 0.70 });
    addPopup(items, rightPopups, hR, { x: 1.55, z: -3.25, side: 'right', foldDir: 1 });
  } else {
    addPopup(items, leftPopups, buildRoundedHills(2.5, [[-0.6, 1.02], [0.5, 1.34]], '#476878', 0.10), { x: -3.75, z: -3.28, side: 'left', foldScaleY: true });
    addPopup(items, leftPopups, buildRoundedHills(2.3, [[-0.5, 1.15], [0.6, 0.90]], '#567a8a', 0.10), { x: -1.48, z: -3.24, side: 'left', foldScaleY: true });
    addPopup(items, rightPopups, buildRoundedHills(2.4, [[-0.6, 1.08], [0.5, 1.28]], '#4d6f80', 0.10), { x: 1.48, z: -3.26, side: 'right', foldScaleY: true });
  }

  const moon = buildPaperStickMoon();
  addPopup(items, leftPopups, moon, { x: -2.65, z: -3.35, side: 'left', foldScaleY: true });
  addPopup(items, leftPopups, buildPaperStickCloud(1.64, 0.80), { x: -4.05, z: -3.22, side: 'left', foldScaleY: true });
  addPopup(items, rightPopups, buildPaperStickCloud(1.74, 0.78), { x: 1.58, z: -3.30, side: 'right', foldScaleY: true });

  // 2) Bustling Lantern Festival Architecture: Archway + Lantern Market Stall + Waterside Loft + Festival Barge + 3-Tier Pagoda!
  let festivalBarge = null;
  if (isB) {
    const archCard = createPopupCard(sp('lantern_arch.webp'), 1.92, {
      aspect: ASPECTS.lantern_arch,
      strut: true,
      thickBack: true,
      yaw: -0.66,
      aoScale: 0.90,
    });
    archCard.add(makeWarmGlowPool(1.50, 0.88, '#ff9e3d', 0.46));
    addPopup(items, leftPopups, archCard, { x: -4.46, z: 2.86, side: 'left' });

    const stallCard = createPopupCard(sp('pavilion.webp?v=2'), 1.85, {
      aspect: ASPECTS.pavilion,
      strut: true,
      thickBack: true,
      yaw: 0.42,
      aoScale: 0.95,
    });
    stallCard.add(makeWarmGlowPool(1.35, 1.05, '#ffa638', 0.44));
    addPopup(items, leftPopups, stallCard, { x: -4.32, z: -0.05, side: 'left' });

    const loftCard = createPopupCard(sp('tea_cottage.webp?v=2'), 2.05, {
      aspect: ASPECTS.tea_cottage,
      strut: true,
      thickBack: true,
      yaw: -0.16,
      aoScale: 0.95,
    });
    loftCard.add(makeWarmGlowPool(1.45, 1.15, '#ffaa3b', 0.42));
    addPopup(items, rightPopups, loftCard, { x: 0.88, z: -2.35, side: 'right' });

    festivalBarge = createPopupCard(sp('sampan.webp'), 1.05, {
      aspect: ASPECTS.sampan,
      strut: false,
      thickBack: true,
      yaw: -0.35,
      aoScale: 0.85,
    });
    festivalBarge.add(makeWarmGlowPool(1.55, 0.95, '#ffad3b', 0.48));
    addPopup(items, leftPopups, festivalBarge, { x: -1.62, z: -1.48, side: 'left' });
  } else {
    const arch3D = build3DLanternArchway();
    arch3D.rotation.y = -0.66;
    arch3D.scale.setScalar(0.78);
    addPopup(items, leftPopups, arch3D, { x: -4.46, z: 2.86, side: 'left', foldScaleY: true });

    const stall3D = build3DLanternMarketStall();
    stall3D.rotation.y = 1.15;
    addPopup(items, leftPopups, stall3D, { x: -4.32, z: -0.05, side: 'left', foldScaleY: true });

    const loft3D = build3DWatersideLoft();
    loft3D.rotation.y = -0.18;
    addPopup(items, rightPopups, loft3D, { x: 0.88, z: -2.35, side: 'right', foldScaleY: true });

    festivalBarge = build3DFestivalLanternBoat();
    festivalBarge.rotation.y = -0.52;
    addPopup(items, leftPopups, festivalBarge, { x: -1.62, z: -1.48, side: 'left', foldScaleY: true });
  }

  let pagodaObj = null;
  if (isB) {
    pagodaObj = createPopupCard(sp('lantern_pagoda.webp'), 3.40, {
      aspect: ASPECTS.lantern_pagoda,
      strut: true,
      thickBack: true,
      yaw: -0.22,
      aoScale: 1.08,
    });
    const bPool = makeWarmGlowPool(2.25, 2.25, '#ffad3b', 0.42);
    pagodaObj.add(bPool);
    pagodaObj.userData.glowPool = bPool;
    addPopup(items, rightPopups, pagodaObj, { x: 3.15, z: -1.92, side: 'right', foldScaleY: true });
  } else {
    pagodaObj = build3DPagodaTower();
    pagodaObj.rotation.y = -0.22;
    addPopup(items, rightPopups, pagodaObj, { x: 3.15, z: -1.92, side: 'right', foldScaleY: true });
  }

  // 4 Carved White-Jade & Crimson Palace-Lantern Pillars lining the sweeping cobblestone bridge curbs!
  [
    { x: -1.28, z: 0.90, rotY: 0.72, side: 'left' },
    { x: -0.98, z: 1.26, rotY: -2.42, side: 'left' },
    { x: 0.56, z: -0.77, rotY: 0.72, side: 'right' },
    { x: 0.88, z: -0.39, rotY: -2.42, side: 'right' },
  ].forEach((bp) => {
    const post = build3DBridgeLanternPost();
    post.rotation.y = bp.rotY;
    addPopup(items, bp.side === 'left' ? leftPopups : rightPopups, post, { x: bp.x, z: bp.z, side: bp.side, foldScaleY: true });
  });

  // Pines, Night-Blooming Peach Trees & Detailed Flower Bushes strictly on the golden-ochre banks!
  const pineCoords = [
    { x: -4.72, z: -1.15, s: 0.96, side: 'left', yaw: 0.16 },
    { x: -4.65, z: 1.05, s: 0.92, side: 'left', yaw: 0.18 },
    { x: 4.78, z: -0.45, s: 0.98, side: 'right', yaw: -0.18 },
  ];
  pineCoords.forEach((p, idx) => {
    const parent = p.side === 'left' ? leftPopups : rightPopups;
    if (isB) {
      addPopup(items, parent, createPopupCard(sp('pine_tree.webp'), 1.42 * p.s, { aspect: ASPECTS.pine_tree, strut: true, thickBack: true, yaw: p.yaw }), { x: p.x, z: p.z, side: p.side });
    } else {
      const pt = build3DPineTree(p.s);
      pt.rotation.y = idx * 0.9;
      addPopup(items, parent, pt, { x: p.x, z: p.z, side: p.side, foldScaleY: true });
    }
  });

  [
    { x: -3.98, z: 0.72, s: 0.94, h: 1.42, side: 'left', yaw: 0.14 },
    { x: 4.58, z: 0.48, s: 0.98, h: 1.46, side: 'right', yaw: -0.18 },
  ].forEach((pt, idx) => {
    const parent = pt.side === 'left' ? leftPopups : rightPopups;
    if (isB) {
      addPopup(items, parent, createPopupCard(sp('peach_tree.webp'), pt.h, { aspect: ASPECTS.peach_tree, strut: true, thickBack: true, yaw: pt.yaw }), { x: pt.x, z: pt.z, side: pt.side });
    } else {
      const tree = build3DPeachTree(pt.s);
      tree.rotation.y = idx * 1.5 + 0.4;
      addPopup(items, parent, tree, { x: pt.x, z: pt.z, side: pt.side, foldScaleY: true });
    }
  });

  populateFoliageList([
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'left', x: -3.55, z: 2.88, h: 0.80, yaw: 0.22 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 1.45, z: -1.35, h: 0.80, yaw: -0.16 },
    { key: 'stone_lantern', file: 'stone_lantern.webp', side: 'right', x: 3.92, z: 0.28, h: 0.78, yaw: -0.22 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 3.68, z: 0.82, h: 0.70, yaw: -0.12, sway: 0.022 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'right', x: 4.52, z: -0.98, h: 0.68, yaw: -0.16, sway: 0.022 },
    { key: 'flower_bush', file: 'flower_bush.webp', side: 'left', x: -3.12, z: 2.95, h: 0.68, yaw: 0.14, sway: 0.022 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'left', x: -4.55, z: 1.68, h: 0.70, yaw: 0.16, sway: 0.018 },
    { key: 'peach_shrub', file: 'peach_shrub.webp', side: 'right', x: 2.85, z: 0.42, h: 0.68, yaw: -0.10, sway: 0.018 },
  ], { items, leftPopups, rightPopups, spriteUrl: sp, isB, swayList });

  // Lush 3D Sculpted Floating Lily Pads across BOTH upper-left & front-center night canals!
  [
    { x: -3.66, z: -2.32, s: 1.12, bud: true, side: 'left', yaw: 0.3 },
    { x: -2.70, z: -1.52, s: 1.10, bud: true, side: 'left', yaw: 1.4 },
    { x: -2.52, z: -0.46, s: 1.08, bud: true, side: 'left', yaw: 2.6 },
    { x: -0.42, z: 2.72, s: 0.96, bud: true, side: 'left', yaw: 0.9 },
    { x: -0.36, z: 1.42, s: 0.88, bud: false, side: 'left', yaw: -1.2 },
    { x: 1.18, z: 2.62, s: 0.98, bud: false, side: 'right', yaw: 1.8 },
    { x: 2.68, z: 1.55, s: 1.02, bud: true, side: 'right', yaw: -0.5 },
  ].forEach((lp) => {
    const pad = build3DLilyPad(lp.s, lp.bud);
    pad.rotation.y = lp.yaw;
    addPopup(items, lp.side === 'left' ? leftPopups : rightPopups, pad, { x: lp.x, z: lp.z, side: lp.side, foldScaleY: true });
  });

  // 3) Three Interactive 3D River Lotus Lanterns (each on its own lush 3D Lily Pad!) FRONT-AND-CENTER in the foreground canal!
  const riverSpots = [
    { x: -1.12, z: 2.12 },
    { x: 0.55, z: 1.42 },
    { x: 1.88, z: 2.08 },
  ];

  const riverLanterns = riverSpots.map((pos, idx) => {
    const side = pos.x < 0 ? 'left' : 'right';
    const parent = side === 'left' ? leftPopups : rightPopups;
    const rl = build3DRiverLotusLantern();
    addPopup(items, parent, rl, { x: pos.x, z: pos.z, side, foldScaleY: true });

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.60, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.25;
    hit.userData = { kind: 'ch4_lotus', index: idx };
    rl.add(hit);
    interactables.push(hit);

    return { obj: rl, lit: false, pop: 1.0 };
  });

  // 4) Seven 3D Sky Lanterns (孔明灯): positioned across the upper horizon so all 7 soar high into the starry night sky!
  const skyCoords = [
    { x: -1.15, z: -2.65, targetH: 2.85, ambientH: 1.95, side: 'left', phase: 0.2 },
    { x: 4.55, z: -2.55, targetH: 3.05, ambientH: 2.15, side: 'right', phase: 3.5 },
    { x: -3.55, z: -2.45, targetH: 2.75, ambientH: 0, side: 'left', phase: 1.9 },
    { x: -2.15, z: -2.85, targetH: 3.25, ambientH: 0, side: 'left', phase: 5.1 },
    { x: 0.25, z: -2.85, targetH: 3.15, ambientH: 0, side: 'right', phase: 1.3 },
    { x: 1.95, z: -2.75, targetH: 3.30, ambientH: 0, side: 'right', phase: 2.4 },
    { x: 4.65, z: -1.35, targetH: 2.65, ambientH: 0, side: 'right', phase: 4.6 },
  ];
  const skyLanterns = skyCoords.map((sc) => {
    const holder = new THREE.Group();
    const card = isB
      ? createPopupCard(sp('sky_lantern.webp'), 0.86, {
          aspect: ASPECTS.sky_lantern,
          strut: false,
          thickBack: true,
          yaw: sc.side === 'left' ? 0.14 : -0.16,
          aoScale: 0,
        })
      : build3DSkyLantern();
    holder.add(card);
    holder.visible = sc.ambientH > 0;
    addPopup(items, sc.side === 'left' ? leftPopups : rightPopups, holder, { x: sc.x, z: sc.z, side: sc.side, foldScaleY: true });
    return { holder, card, ...sc };
  });

  // 5) Right-Margin Golden Tassel Pull-Tab (鎏金升灯拉条)
  const pullTabGroup = new THREE.Group();
  const tabMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.058, 0.62),
    makePaperMat('#e6b244', { roughness: 0.74 })
  );
  tabMesh.position.set(0.18, 0.036, 0);
  tabMesh.castShadow = true;
  pullTabGroup.add(tabMesh);

  const tabTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.066, 0.64),
    makePaperMat('#d64535', { roughness: 0.80 })
  );
  tabTrim.position.set(1.12, 0.038, 0);
  pullTabGroup.add(tabTrim);

  const tabGlow = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.55, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe47a, transparent: true, opacity: 0, side: THREE.DoubleSide })
  );
  tabGlow.rotation.x = -Math.PI / 2;
  tabGlow.position.set(0.88, 0.02, 0);
  pullTabGroup.add(tabGlow);

  const tabHit = new THREE.Mesh(
    new THREE.BoxGeometry(2.18, 0.68, 1.18),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  tabHit.position.set(0.55, 0.25, 0);
  tabHit.userData = { kind: 'ch4_pulltab' };
  pullTabGroup.add(tabHit);
  interactables.push(tabHit);

  pullTabGroup.position.set(4.92, 0.02, 1.35);
  rightPopups.add(pullTabGroup);

  // 6) Characters: Cream-bordered thick cardstock Cloth-Tiger 布老虎 & Fox 阿橘!
  const tiger = createPopupCard(diecutSp('tiger_guardian.webp'), 1.34, { aspect: ASPECTS.tiger_guardian, strut: true, thickBack: true, yaw: -0.22 });
  addPopup(items, rightPopups, tiger, { x: 2.08, z: -0.82, side: 'right' });

  const fox = createPopupCard(diecutSp('fox_hop.webp'), 1.24, { aspect: ASPECTS.fox_hop, strut: true, thickBack: true, yaw: 0.22 });
  const foxPivot = addPopup(items, leftPopups, fox, { x: -2.18, z: 1.44, side: 'left' });
  const foxItem = foxPivot.userData.popupItem;

  const sealMesh = makeSealMesh('明');
  sealMesh.position.set(0, 0.010, 0);
  sealMesh.rotation.y = 0.14;
  addPopup(items, rightPopups, sealMesh, { x: 4.55, z: 2.02, side: 'right', isFlatDecal: true });

  const state = {
    litFlags: [false, false, false],
    litCount: 0,
    pullProgress: 0,
    solved: false,
    skyRise: 0,
    foxBridgeT: 0,
    sealScale: 2.2,
  };

  function applyLanternVisual(idx, lit) {
    const rl = riverLanterns[idx];
    rl.lit = lit;
    rl.obj.userData.petalMat.color.set(lit ? '#ffe298' : '#ffffff');
    rl.obj.userData.petalMat.emissiveIntensity = lit ? 0.98 : 0.10;
    rl.obj.userData.coreMat.emissiveIntensity = lit ? 1.65 : 0.24;
    rl.obj.userData.ring.visible = !lit;
    if (rl.obj.userData.glowPool) {
      rl.obj.userData.glowPool.material.opacity = lit ? 0.68 : 0.12;
    }
  }

  function lightLotus(idx, onProgress) {
    if (idx < 0 || idx >= 3 || state.litFlags[idx]) return false;
    state.litFlags[idx] = true;
    state.litCount = state.litFlags.filter(Boolean).length;
    riverLanterns[idx].pop = 1.32;
    applyLanternVisual(idx, true);
    sound.playPluck(3 + state.litCount * 2, 0.16, 0.95);
    if (state.litCount === 3) {
      setTimeout(() => sound.playWindChime(6), 120);
    }
    if (onProgress) onProgress(state.litCount);
    return true;
  }

  function setPull(val, onSolved) {
    if (state.litCount < 3 || state.solved) return false;
    state.pullProgress = Math.max(0, Math.min(1, val));
    if (pagodaObj.userData && pagodaObj.userData.winMat) {
      pagodaObj.userData.winMat.emissiveIntensity = 0.42 + state.pullProgress * 1.25;
    }
    if (pagodaObj.userData && pagodaObj.userData.glowPool) {
      pagodaObj.userData.glowPool.material.opacity = 0.42 + state.pullProgress * 0.45;
    }
    if (state.pullProgress >= 0.88 && !state.solved) {
      state.pullProgress = 1;
      state.solved = true;
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
      sound.playSealStamp();
      if (onSolved) onSolved();
      return true;
    }
    return false;
  }

  function syncFoxPos(fx, fz, isTurning) {
    const nextSide = fx >= 0 ? 'right' : 'left';
    if (foxItem.side !== nextSide) {
      foxItem.side = nextSide;
      (nextSide === 'right' ? rightPopups : leftPopups).add(foxPivot);
    }
    foxItem.baseX = fx;
    foxItem.baseZ = fz;
    foxItem.u = Math.abs(fx);
    if (!isTurning) foxPivot.position.set(fx, 0.015, fz);
  }

  function update(dt, now, reducedMotion = false, isTurning = false) {
    if (moon.userData.moonHead) {
      moon.userData.moonHead.rotation.z = reducedMotion ? 0 : Math.sin(now * 0.48) * 0.08;
    }
    if (festivalBarge) {
      festivalBarge.position.y = (reducedMotion || isTurning) ? 0 : Math.sin(now * 1.9) * 0.032;
      festivalBarge.rotation.z = (reducedMotion || isTurning) ? 0 : Math.sin(now * 1.4) * 0.024;
    }

    if (!reducedMotion && !isTurning) {
      for (const sw of swayList) sw.obj.rotation.z = Math.sin(now * sw.speed + sw.phase) * sw.amp;
    } else if (isTurning) {
      for (const sw of swayList) sw.obj.rotation.z = 0;
    }

    riverLanterns.forEach((rl, i) => {
      rl.pop += (1.0 - rl.pop) * Math.min(1, dt * 10);
      rl.obj.scale.setScalar(rl.pop);
      if (!rl.lit && !isTurning) {
        rl.obj.userData.ring.visible = true;
        rl.obj.userData.ring.scale.setScalar(0.92 + 0.10 * Math.sin(now * 3.8 + i));
      } else {
        rl.obj.userData.ring.visible = false;
      }
      rl.obj.position.y = (reducedMotion || isTurning) ? 0 : Math.sin(now * 2.2 + i * 1.1) * 0.025;
    });

    const showPull = state.litCount >= 3 && !state.solved && !isTurning;
    tabGlow.material.opacity = showPull ? 0.55 + 0.35 * Math.sin(now * 4.2) : 0;
    pullTabGroup.position.x = 4.92 + state.pullProgress * 0.88;

    // Ambient sky lanterns float gently from the start; remaining 5 ascend as pullProgress / solved advances!
    const targetRise = state.solved ? 1.0 : state.pullProgress * 0.65;
    state.skyRise += (targetRise - state.skyRise) * Math.min(1, dt * (state.solved ? 1.8 : 6.0));
    skyLanterns.forEach((sl) => {
      const baseH = Math.max(sl.ambientH || 0, state.skyRise * sl.targetH);
      if (baseH > 0.05 && !isTurning) {
        sl.holder.visible = true;
        const bob = reducedMotion ? 0 : Math.sin(now * 1.8 + sl.phase) * 0.08;
        sl.card.position.y = baseH + bob;
        sl.card.rotation.z = reducedMotion ? 0 : Math.sin(now * 1.3 + sl.phase) * 0.05;
      } else {
        sl.holder.visible = false;
        sl.card.position.y = 0;
      }
    });

    if (state.solved) {
      state.foxBridgeT = Math.min(1, state.foxBridgeT + dt * 0.62);
      const f = state.foxBridgeT;
      if (f < 1) {
        const bx = (1 - f) * (1 - f) * (-2.18) + 2 * (1 - f) * f * (-0.10) + f * f * 1.38;
        const bz = (1 - f) * (1 - f) * 1.44 + 2 * (1 - f) * f * 0.08 + f * f * (-0.56);
        syncFoxPos(bx, bz, isTurning);
        fox.position.y = isTurning ? 0 : Math.abs(Math.sin(f * Math.PI * 5)) * 0.26;
      } else {
        syncFoxPos(1.38, -0.56, isTurning);
        fox.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.2)) * 0.13;
        tiger.position.y = (reducedMotion || isTurning) ? 0 : Math.abs(Math.sin(now * 4.2 + 0.8)) * 0.11;
      }
      sealMesh.visible = true;
      state.sealScale += (1.0 - state.sealScale) * Math.min(1, dt * 11);
      sealMesh.scale.setScalar(state.sealScale);
    } else if (isTurning) {
      fox.position.y = 0;
      tiger.position.y = 0;
    }
  }

  function restoreState(saved) {
    if (!saved) return;
    state.litFlags = Array.isArray(saved.litFlags) ? [...saved.litFlags] : [false, false, false];
    state.litCount = saved.litCount || 0;
    state.pullProgress = saved.pullProgress || 0;
    state.solved = !!saved.solved;
    state.skyRise = state.solved ? 1.0 : 0;
    state.foxBridgeT = state.solved ? 1.0 : 0;
    state.sealScale = state.solved ? 1.0 : 2.2;
    state.litFlags.forEach((lit, i) => applyLanternVisual(i, lit));
    if (pagodaObj.userData && pagodaObj.userData.winMat) {
      pagodaObj.userData.winMat.emissiveIntensity = 0.42 + state.pullProgress * 1.25;
    }
    if (pagodaObj.userData && pagodaObj.userData.glowPool) {
      pagodaObj.userData.glowPool.material.opacity = 0.42 + state.pullProgress * 0.45;
    }
    if (state.solved) {
      fox.userData.setTexture(diecutSp('fox_cheer.webp'));
      syncFoxPos(1.38, -0.56, false);
      sealMesh.visible = true;
      sealMesh.scale.setScalar(1.0);
    }
  }

  function reset() {
    state.litFlags = [false, false, false];
    state.litCount = 0;
    state.pullProgress = 0;
    state.solved = false;
    state.skyRise = 0;
    state.foxBridgeT = 0;
    state.sealScale = 2.2;
    if (pagodaObj.userData && pagodaObj.userData.winMat) {
      pagodaObj.userData.winMat.emissiveIntensity = 0.42;
    }
    if (pagodaObj.userData && pagodaObj.userData.glowPool) {
      pagodaObj.userData.glowPool.material.opacity = 0.42;
    }
    riverLanterns.forEach((_, i) => applyLanternVisual(i, false));
    skyLanterns.forEach((sl) => {
      const amb = sl.ambientH || 0;
      sl.holder.visible = amb > 0.05;
      sl.card.position.y = amb;
    });
    sealMesh.visible = false;
    fox.userData.setTexture(diecutSp('fox_hop.webp'));
    syncFoxPos(-2.18, 1.44, false);
    fox.position.y = 0;
    tiger.position.y = 0;
  }

  return { root, leftPopups, rightPopups, items, interactables, pullTabGroup, state, lightLotus, setPull, update, restoreState, reset };
}
