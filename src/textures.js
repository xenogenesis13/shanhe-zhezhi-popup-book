import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const texCache = new Map();

export function loadTex(url, { flipX = false, linear = false } = {}) {
  const key = `${url}|${flipX}|${linear}`;
  if (texCache.has(key)) return texCache.get(key);
  const tex = loader.load(url);
  tex.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (flipX) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
  }
  texCache.set(key, tex);
  return tex;
}

// Deterministic fast pseudo-random for consistent handcrafted variation
function seededRng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// =========================================================================
// SHARED TACTILE HANDMADE COTTON-KRAFT PAPER GRAIN + BUMP MATERIAL
// =========================================================================
function addPaperGrain(ctx, w, h, strength = 1.0, seed = 42) {
  const rnd = seededRng(seed);
  const count = Math.floor((w * h) / 28);
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const a = rnd() * 0.06 * strength;
    ctx.fillStyle = rnd() > 0.48 ? `rgba(255,250,238,${a})` : `rgba(52,34,16,${a * 0.92})`;
    ctx.fillRect(x, y, 1 + rnd() * 2.6, 1 + rnd() * 1.5);
  }
  // Subtle organic cotton-paper fibers
  ctx.lineWidth = 0.8;
  for (let i = 0; i < Math.floor(count / 14); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const ang = rnd() * Math.PI * 2;
    const len = 4 + rnd() * 9;
    ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,252,244,0.045)' : 'rgba(68,46,24,0.04)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

let sharedPaperColorTex = null;
let sharedPaperBumpTex = null;
let sharedSculptPaperMat = null;

function ensureSharedPaperTextures() {
  if (sharedPaperColorTex) return;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fcfaf4';
  ctx.fillRect(0, 0, 256, 256);
  addPaperGrain(ctx, 256, 256, 1.25, 101);
  sharedPaperColorTex = new THREE.CanvasTexture(c);
  sharedPaperColorTex.colorSpace = THREE.SRGBColorSpace;
  sharedPaperColorTex.wrapS = sharedPaperColorTex.wrapT = THREE.RepeatWrapping;

  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  const rnd = seededRng(202);
  for (let i = 0; i < 4200; i++) {
    const v = Math.floor(104 + rnd() * 48);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2.4, 1 + rnd() * 2.0);
  }
  sharedPaperBumpTex = new THREE.CanvasTexture(bc);
  sharedPaperBumpTex.colorSpace = THREE.NoColorSpace;
  sharedPaperBumpTex.wrapS = sharedPaperBumpTex.wrapT = THREE.RepeatWrapping;
}

export function getSculptPaperMat() {
  if (sharedSculptPaperMat) return sharedSculptPaperMat;
  ensureSharedPaperTextures();
  sharedSculptPaperMat = new THREE.MeshStandardMaterial({
    map: sharedPaperColorTex,
    bumpMap: sharedPaperBumpTex,
    bumpScale: 0.022,
    roughness: 0.87,
    metalness: 0.0,
    vertexColors: true,
  });
  return sharedSculptPaperMat;
}

const paperGrainCache = new Map();
export function makePaperMat(hex, { roughness = 0.90, side = THREE.FrontSide, flat = true } = {}) {
  const key = `${hex}|${roughness}|${side}|${flat}`;
  if (paperGrainCache.has(key)) return paperGrainCache.get(key);
  ensureSharedPaperTextures();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    map: sharedPaperColorTex,
    bumpMap: sharedPaperBumpTex,
    bumpScale: 0.014,
    roughness,
    metalness: 0.0,
    flatShading: flat,
    side,
  });
  paperGrainCache.set(key, mat);
  return mat;
}

// =========================================================================
// SINGLE-DRAW-CALL VERTEX-COLORED PAPERCRAFT GEOMETRY BATCHER
// Combines dozens of roof tiles, rafters, walls, mullions, petals & stalks
// into ONE single BufferGeometry + ONE shared tactile cotton-paper material!
// =========================================================================
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();
const _tmpCol = new THREE.Color();

class PaperSculptBuilder {
  constructor() {
    this.posChunks = [];
    this.normChunks = [];
    this.uvChunks = [];
    this.colChunks = [];
    this.totalVerts = 0;
  }

  addGeo(srcGeo, hex, {
    pos = null,
    rot = null,
    quat = null,
    scale = null,
    matrix = null,
    faceted = true,
    aoBottom = 0.81,
    aoTop = 1.06,
    uvScale = 1.2,
  } = {}) {
    let g;
    if (faceted) {
      g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
    } else {
      const tmp = srcGeo.clone();
      if (!tmp.attributes.normal) tmp.computeVertexNormals();
      g = tmp.index ? tmp.toNonIndexed() : tmp;
    }

    if (matrix) {
      g.applyMatrix4(matrix);
    } else if (pos || rot || quat || scale) {
      _tmpPos.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0);
      if (quat) {
        _tmpQuat.copy(quat);
      } else if (rot) {
        _tmpEuler.set(rot[0] || 0, rot[1] || 0, rot[2] || 0, 'XYZ');
        _tmpQuat.setFromEuler(_tmpEuler);
      } else {
        _tmpQuat.identity();
      }
      if (typeof scale === 'number') _tmpScale.setScalar(scale);
      else if (scale) _tmpScale.set(scale[0], scale[1], scale[2]);
      else _tmpScale.set(1, 1, 1);
      _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
      g.applyMatrix4(_tmpMat4);
    }

    if (faceted) g.computeVertexNormals();

    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const count = pAttr.count;

    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < count; i++) {
      const py = pAttr.getY(i);
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    const spanY = Math.max(0.05, maxY - minY);

    _tmpCol.set(hex);
    const cr = _tmpCol.r;
    const cg = _tmpCol.g;
    const cb = _tmpCol.b;

    const posArr = new Float32Array(pAttr.array);
    const normArr = new Float32Array(nAttr.array);
    const uvArr = new Float32Array(count * 2);
    const colArr = new Float32Array(count * 3);

    const srcUv = g.attributes.uv;
    for (let i = 0; i < count; i++) {
      const px = posArr[i * 3];
      const py = posArr[i * 3 + 1];
      const pz = posArr[i * 3 + 2];
      const ny = normArr[i * 3 + 1];

      if (srcUv) {
        uvArr[i * 2] = srcUv.getX(i) * uvScale;
        uvArr[i * 2 + 1] = srcUv.getY(i) * uvScale;
      } else {
        uvArr[i * 2] = (px + pz) * uvScale;
        uvArr[i * 2 + 1] = py * uvScale;
      }

      // Bake gentle tactile miniature crease & vertical contact shading into vertex colors!
      const tY = (py - minY) / spanY;
      const shade = (aoBottom + (aoTop - aoBottom) * tY) * (0.95 + 0.05 * Math.max(-1, Math.min(1, ny)));
      colArr[i * 3] = Math.min(1, cr * shade);
      colArr[i * 3 + 1] = Math.min(1, cg * shade);
      colArr[i * 3 + 2] = Math.min(1, cb * shade);
    }

    this.posChunks.push(posArr);
    this.normChunks.push(normArr);
    this.uvChunks.push(uvArr);
    this.colChunks.push(colArr);
    this.totalVerts += count;
    g.dispose();
  }

  addBox(w, h, d, hex, opts = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    this.addGeo(geo, hex, opts);
    geo.dispose();
  }

  addCyl(rTop, rBot, h, segs, hex, opts = {}) {
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, segs);
    this.addGeo(geo, hex, opts);
    geo.dispose();
  }

  addCone(r, h, segs, hex, opts = {}) {
    const geo = new THREE.ConeGeometry(r, h, segs);
    this.addGeo(geo, hex, opts);
    geo.dispose();
  }

  buildGeometry() {
    const total = this.totalVerts;
    const posOut = new Float32Array(total * 3);
    const normOut = new Float32Array(total * 3);
    const uvOut = new Float32Array(total * 2);
    const colOut = new Float32Array(total * 3);

    let vOff = 0;
    for (let c = 0; c < this.posChunks.length; c++) {
      const p = this.posChunks[c];
      const n = this.normChunks[c];
      const u = this.uvChunks[c];
      const cl = this.colChunks[c];
      posOut.set(p, vOff * 3);
      normOut.set(n, vOff * 3);
      uvOut.set(u, vOff * 2);
      colOut.set(cl, vOff * 3);
      vOff += p.length / 3;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(posOut, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normOut, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvOut, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colOut, 3));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  }

  buildMesh({ castShadow = true, receiveShadow = true } = {}) {
    const mesh = new THREE.Mesh(this.buildGeometry(), getSculptPaperMat());
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }
}

// =========================================================================
// ARCHITECTURAL SUB-COMPONENT HELPERS (3D RIBBED ROOFS, WINDOWS, LANTERNS)
// =========================================================================

// Add a curved Chinese double-slope gable roof (悬山/歇山瓦顶) with REAL 3D cylindrical barrel-tile ribs & flying eaves!
function addSculptedGableRoof(b, {
  width = 2.08,
  halfSpan = 0.78,
  baseY = 1.06,
  peakY = 1.56,
  tileHex = '#d96148',
  tileAltHex = '#cb533c',
  tileLightHex = null,
  ridgeHex = '#bd4630',
  trimHex = '#efd8b2',
  rafterHex = '#8d592e',
  ribCount = 13,
} = {}) {
  const ribAltHex = tileLightHex || (tileHex === '#d96148' ? '#e27056' : tileAltHex);
  const segZ = 6;
  // Curved front (+Z) & back (-Z) roof decks
  [-1, 1].forEach((sideSign) => {
    for (let s = 0; s < segZ; s++) {
      const t0 = s / segZ;
      const t1 = (s + 1) / segZ;
      // Concave Chinese roof curve: steep near ridge, gently flaring upward near eave!
      const z0 = t0 * halfSpan * sideSign;
      const z1 = t1 * halfSpan * sideSign;
      const y0 = peakY - (peakY - baseY) * Math.pow(t0, 0.78);
      const y1 = peakY - (peakY - baseY) * Math.pow(t1, 0.78);
      const dz = z1 - z0;
      const dy = y1 - y0;
      const segLen = Math.hypot(dz, dy) + 0.026;
      // Positive downhill pitch angle; negate ONCE for back (-Z) slope so both slopes pitch smoothly downward!
      const slopeAng = Math.atan2(-dy, Math.abs(dz));
      const rotX = slopeAng * sideSign;
      b.addBox(width, 0.055, segLen, s === segZ - 1 ? trimHex : tileAltHex, {
        pos: [0, (y0 + y1) * 0.5, (z0 + z1) * 0.5],
        rot: [rotX, 0, 0],
        aoBottom: 0.86,
        aoTop: 1.03,
      });
      if (s === segZ - 1) {
        // Top tile skin above the cream fascia board
        b.addBox(width + 0.02, 0.032, segLen, tileHex, {
          pos: [0, (y0 + y1) * 0.5 + 0.022, (z0 + z1) * 0.5],
          rot: [rotX, 0, 0],
        });
      }
      // Exposed timber rafter tails under eave
      if (s === segZ - 1) {
        for (let r = 0; r < ribCount; r++) {
          const rx = ((r / (ribCount - 1)) - 0.5) * (width - 0.16);
          b.addBox(0.034, 0.034, 0.14, rafterHex, {
            pos: [rx, baseY - 0.025, (halfSpan - 0.04) * sideSign],
            rot: [rotX * 0.6, 0, 0],
          });
        }
      }
      // Individual 3D raised barrel-tile ribs (筒瓦垄)!
      for (let r = 0; r < ribCount; r++) {
        const rx = ((r / (ribCount - 1)) - 0.5) * (width - 0.12);
        b.addCyl(0.028, 0.030, segLen + 0.01, 6, r % 2 === 0 ? tileHex : ribAltHex, {
          pos: [rx, (y0 + y1) * 0.5 + 0.034, (z0 + z1) * 0.5],
          rot: [Math.PI / 2 + rotX, 0, 0],
          faceted: false,
        });
        // Round tile end-caps (瓦当) along the bottom eave lip!
        if (s === segZ - 1) {
          b.addCyl(0.036, 0.036, 0.026, 8, trimHex, {
            pos: [rx, y1 + 0.028, z1 + 0.012 * sideSign],
            rot: [Math.PI / 2, 0, 0],
            faceted: false,
          });
        }
      }
    }
  });

  // Sculpted layered main top ridge (正脊) + cream decorative band + upturned swallowtail horns (鸱吻)!
  b.addBox(width + 0.06, 0.09, 0.13, ridgeHex, { pos: [0, peakY + 0.03, 0] });
  b.addBox(width + 0.02, 0.032, 0.145, trimHex, { pos: [0, peakY + 0.03, 0] });
  [-1, 1].forEach((sx) => {
    b.addCone(0.085, 0.24, 4, ridgeHex, {
      pos: [sx * (width * 0.5 + 0.05), peakY + 0.11, 0],
      rot: [0, Math.PI / 4, -sx * 0.45],
    });
    // 4 upturned corner flying-eave horns (飞檐翘角)
    [-1, 1].forEach((sz) => {
      b.addCone(0.075, 0.26, 4, ridgeHex, {
        pos: [sx * (width * 0.5 + 0.04), baseY + 0.07, sz * (halfSpan + 0.04)],
        rot: [sz * 0.55, Math.PI / 4, -sx * 0.45],
      });
    });
  });
}

// Add a sweeping concave N-sided polygonal Chinese pavilion/mill/pagoda roof with REAL 3D radial barrel-tile ribs & flying eaves!
function addSculptedPolygonalRoof(b, {
  sides = 8,
  yBase = 2.40,
  rEave = 1.66,
  rTop = 0.06,
  height = 1.08,
  tileHex = '#d96148',
  tileLightHex = '#e37158',
  ridgeHex = '#be4530',
  soffitHex = '#ecd4ac',
  ribsPerFace = 3,
  yawOffset = null,
} = {}) {
  const rotOff = yawOffset !== null ? yawOffset : (Math.PI / sides);

  // Exact unified concave roof curve so BOTH shell & 3D barrel-tile ribs match 100%!
  const evalR = (u) => rTop + (rEave - rTop) * u;
  const evalY = (u) => yBase + height * Math.pow(1 - u, 1.42) + (u > 0.80 ? (u - 0.80) * 0.20 : 0);

  // 1) Concave Lathe shell + chunky cream-and-timber eave fascia collar
  const shellSteps = 8;
  const pts = [new THREE.Vector2(rEave * 0.90, yBase - 0.035)];
  for (let k = shellSteps; k >= 0; k--) {
    const u = k / shellSteps;
    pts.push(new THREE.Vector2(Math.max(0.02, evalR(u)), evalY(u)));
  }
  const shellGeo = new THREE.LatheGeometry(pts, sides);
  shellGeo.rotateY(rotOff);
  b.addGeo(shellGeo, '#c95038', { faceted: true, aoBottom: 0.84, aoTop: 1.04 });
  shellGeo.dispose();

  // Warm cream under-eave fascia & timber drip ring
  const soffitGeo = new THREE.CylinderGeometry(rEave * 0.99, rEave * 0.91, 0.065, sides);
  soffitGeo.rotateY(rotOff);
  b.addGeo(soffitGeo, soffitHex, { pos: [0, yBase - 0.012, 0], faceted: true });
  soffitGeo.dispose();

  // 2) Corner hip ridges (戗脊) + dramatic upturned flying-eave horns (翘角) at all N corners!
  const curveSegs = 5;
  for (let i = 0; i < sides; i++) {
    const a0 = (i / sides) * Math.PI * 2 + rotOff;
    const a1 = ((i + 1) / sides) * Math.PI * 2 + rotOff;
    const c0x = Math.cos(a0), c0z = Math.sin(a0);

    for (let s = 0; s < curveSegs; s++) {
      const u0 = s / curveSegs;
      const u1 = (s + 1) / curveSegs;
      const r0 = evalR(u0), y0 = evalY(u0);
      const r1 = evalR(u1), y1 = evalY(u1);
      const p0 = new THREE.Vector3(c0x * r0, y0 + 0.038, c0z * r0);
      const p1 = new THREE.Vector3(c0x * r1, y1 + 0.042, c0z * r1);
      const dir = p1.clone().sub(p0);
      const len = dir.length() + 0.02;
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      _tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      b.addCyl(0.036, 0.044, len, 5, ridgeHex, {
        pos: [mid.x, mid.y, mid.z],
        quat: _tmpQuat,
        faceted: false,
      });
    }

    // Upturned flying eave tip at corner!
    const hornPos = new THREE.Vector3(c0x * (rEave + 0.06), yBase + 0.11, c0z * (rEave + 0.06));
    const hornDir = new THREE.Vector3(c0x * 0.62, 0.78, c0z * 0.62).normalize();
    _tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), hornDir);
    b.addCone(0.074, 0.28, 4, ridgeHex, {
      pos: [hornPos.x, hornPos.y, hornPos.z],
      quat: _tmpQuat,
    });

    // 3) Prominent 3D radial barrel-tile ribs (立体筒瓦垄) sitting proud above every polygonal face!
    const actualRibs = Math.max(ribsPerFace, sides <= 4 ? 7 : 4);
    for (let rb = 1; rb <= actualRibs; rb++) {
      const f = rb / (actualRibs + 1);
      const faceDirX = c0x * (1 - f) + Math.cos(a1) * f;
      const faceDirZ = c0z * (1 - f) + Math.sin(a1) * f;
      for (let s = 0; s < curveSegs; s++) {
        const u0 = Math.max(0.12, s / curveSegs);
        const u1 = (s + 1) / curveSegs;
        if (u1 <= u0) continue;
        const r0 = evalR(u0), y0 = evalY(u0);
        const r1 = evalR(u1), y1 = evalY(u1);
        const p0 = new THREE.Vector3(faceDirX * r0, y0 + 0.036, faceDirZ * r0);
        const p1 = new THREE.Vector3(faceDirX * r1, y1 + 0.038, faceDirZ * r1);
        const dir = p1.clone().sub(p0);
        const len = dir.length() + 0.012;
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        _tmpQuat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        b.addCyl(0.028, 0.034, len, 5, rb % 2 === 0 ? tileLightHex : tileHex, {
          pos: [mid.x, mid.y, mid.z],
          quat: _tmpQuat,
          faceted: false,
        });
      }
      // Crisp cream round tile end-cap (瓦当) along the eave drip line!
      b.addCyl(0.038, 0.038, 0.028, 7, soffitHex, {
        pos: [faceDirX * (rEave + 0.01), evalY(1.0) + 0.024, faceDirZ * (rEave + 0.01)],
        rot: [Math.PI / 2, -Math.atan2(faceDirZ, faceDirX) + Math.PI / 2, 0],
        faceted: false,
      });
    }
  }
}

// Helper: add a 3D recessed lattice window frame (with real 3D outer frame & crossbars!) into builder
function add3DLatticeWindowFrame(b, {
  w = 0.42,
  h = 0.44,
  frameHex = '#589e95',
  pos = [0, 0.7, 0.55],
  rotY = 0,
} = {}) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  g.updateMatrixWorld(true);

  const parts = [
    // Top, bottom, left, right frame bars
    [w, 0.048, 0.06, [0, h * 0.5, 0]],
    [w + 0.04, 0.055, 0.08, [0, -h * 0.5, 0.01]],
    [0.048, h, 0.06, [-w * 0.5, 0, 0]],
    [0.048, h, 0.06, [w * 0.5, 0, 0]],
    // 2 vertical + 2 horizontal inner lattice mullions (3x3 格栅窗棂!)
    [0.024, h - 0.04, 0.04, [-w * 0.17, 0, 0.005]],
    [0.024, h - 0.04, 0.04, [w * 0.17, 0, 0.005]],
    [w - 0.04, 0.024, 0.04, [0, -h * 0.17, 0.005]],
    [w - 0.04, 0.024, 0.04, [0, h * 0.17, 0.005]],
  ];
  for (const [bw, bh, bd, lp] of parts) {
    const box = new THREE.BoxGeometry(bw, bh, bd);
    box.translate(lp[0], lp[1], lp[2]);
    b.addGeo(box, frameHex, { matrix: g.matrixWorld });
    box.dispose();
  }
}

// Helper: add non-emissive caps/tassels of a 3D red lantern to PaperSculptBuilder, and return sphere pos
function addLanternHardware(b, x, y, z, scale = 1.0) {
  b.addBox(0.018 * scale, 0.12 * scale, 0.018 * scale, '#7c4c28', { pos: [x, y + 0.14 * scale, z] });
  b.addCyl(0.065 * scale, 0.075 * scale, 0.032 * scale, 8, '#eab84c', { pos: [x, y + 0.095 * scale, z], faceted: false });
  b.addCyl(0.065 * scale, 0.055 * scale, 0.032 * scale, 8, '#eab84c', { pos: [x, y - 0.095 * scale, z], faceted: false });
  b.addCone(0.028 * scale, 0.13 * scale, 5, '#e2a83b', { pos: [x, y - 0.16 * scale, z], rot: [Math.PI, 0, 0] });
}

// =========================================================================
// PAGE EDGES, CONTACT AO, SEALS & VERSION B DIE-CUT POPUP CARDS
// =========================================================================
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

let aoTexCache = null;
const aoPlaneGeo = new THREE.PlaneGeometry(2, 2);
aoPlaneGeo.rotateX(-Math.PI / 2);

export function makeContactAO(rx = 0.65, rz = 0.45, opacity = 0.36) {
  if (!aoTexCache) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(44, 28, 12, 0.92)');
    g.addColorStop(0.52, 'rgba(52, 34, 16, 0.46)');
    g.addColorStop(1, 'rgba(52, 34, 16, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    aoTexCache = new THREE.CanvasTexture(c);
  }
  const mat = new THREE.MeshBasicMaterial({
    map: aoTexCache,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const m = new THREE.Mesh(aoPlaneGeo, mat);
  m.scale.set(rx, 1, rz);
  m.position.y = 0.006;
  return m;
}

let glowTexCache = null;
export function makeWarmGlowPool(rx = 0.8, rz = 0.8, colorHex = '#ffbe55', opacity = 0.34) {
  if (!glowTexCache) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(255, 246, 205, 1.0)');
    g.addColorStop(0.35, 'rgba(255, 198, 102, 0.58)');
    g.addColorStop(0.72, 'rgba(255, 150, 56, 0.16)');
    g.addColorStop(1.0, 'rgba(255, 130, 40, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    glowTexCache = new THREE.CanvasTexture(c);
    glowTexCache.colorSpace = THREE.SRGBColorSpace;
  }
  const mat = new THREE.MeshBasicMaterial({
    map: glowTexCache,
    color: new THREE.Color(colorHex),
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const m = new THREE.Mesh(aoPlaneGeo, mat);
  m.scale.set(rx, 1, rz);
  m.position.y = 0.011;
  return m;
}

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
  tex.anisotropy = 4;

  const geo = new THREE.PlaneGeometry(0.95, 0.95);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.9, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.visible = false;
  return mesh;
}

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

  let aoMesh = null;
  const aoBaseOpacity = 0.38;
  if (aoScale > 0) {
    aoMesh = makeContactAO(w * 0.48 * aoScale, Math.max(0.26, w * 0.24 * aoScale), aoBaseOpacity);
    group.add(aoMesh);
  }

  const foldGroup = new THREE.Group();
  group.add(foldGroup);

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    alphaTest: 0.48,
    transparent: false,
    side: thickBack ? THREE.FrontSide : THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.0,
  });

  const geo = new THREE.PlaneGeometry(w, height);
  geo.translate(0, height * 0.5, 0);
  const frontMesh = new THREE.Mesh(geo, mat);
  frontMesh.position.z = thickBack ? 0.016 : 0;
  frontMesh.castShadow = true;
  frontMesh.receiveShadow = true;
  foldGroup.add(frontMesh);

  let backCardMat = null;
  let backMesh = null;
  let plyA = null;
  let plyB = null;
  if (thickBack) {
    // Full-color double-sided printed cardstock back face (ZERO unlit white emissive!)
    backCardMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xf4ebda,
      alphaTest: 0.48,
      side: THREE.BackSide,
      roughness: 0.87,
      metalness: 0.0,
    });
    backMesh = new THREE.Mesh(geo, backCardMat);
    backMesh.position.z = -0.018;
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    foldGroup.add(backMesh);

    // Multi-ply cotton-cardstock inner core layers for genuine 3D paper thickness from side angles
    const edgeCardMat = new THREE.MeshStandardMaterial({
      map: tex,
      color: 0xece0c6,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      roughness: 0.92,
      metalness: 0.0,
    });
    plyA = new THREE.Mesh(geo, edgeCardMat);
    plyA.position.z = 0.005;
    plyA.receiveShadow = true;
    plyB = new THREE.Mesh(geo, edgeCardMat);
    plyB.position.z = -0.006;
    plyB.receiveShadow = true;
    foldGroup.add(plyA, plyB);
    group.userData.edgeCardMat = edgeCardMat;
  }

  let strutMesh = null;
  if (strut) {
    // Low-profile folded paper foot-gusset at the very bottom so character backs remain 100% clean & colorful!
    const sShape = new THREE.Shape();
    const sh = Math.min(height * 0.13, 0.16);
    const sd = Math.min(height * 0.15, 0.18);
    sShape.moveTo(0, 0);
    sShape.lineTo(sd, 0);
    sShape.lineTo(0, sh);
    sShape.closePath();
    const sGeo = new THREE.ShapeGeometry(sShape);
    sGeo.rotateY(Math.PI / 2);
    strutMesh = new THREE.Mesh(sGeo, makePaperMat('#eadcc0', { side: THREE.DoubleSide }));
    strutMesh.castShadow = true;
    strutMesh.receiveShadow = true;
    strutMesh.position.set(0, 0.005, thickBack ? -0.020 : -0.012);
    foldGroup.add(strutMesh);
  }

  group.rotation.y = yaw;
  group.userData.cardMat = mat;
  group.userData.foldGroup = foldGroup;
  group.userData.applyFold = (openAmt, foldDir = -1) => {
    const a = Math.max(0, Math.min(1, openAmt));
    const closeT = 1 - a;
    foldGroup.rotation.x = closeT * (Math.PI * 0.38) * foldDir;
    const tScale = Math.min(1, a / 0.52);
    const yScale = tScale * tScale * (3 - 2 * tScale);
    foldGroup.scale.set(1, Math.max(0.01, yScale), 1);
    foldGroup.position.y = foldDir < 0 ? 0.022 * a * closeT : 0;

    if (thickBack) {
      frontMesh.position.z = 0.016 * a * a;
      backMesh.position.z = -0.018 * a * a;
      plyA.position.z = 0.005 * a * a;
      plyB.position.z = -0.006 * a * a;
    }
    if (strutMesh) {
      strutMesh.visible = a > 0.22;
      strutMesh.scale.z = Math.max(0.01, a);
      strutMesh.position.z = (thickBack ? -0.020 : -0.012) * a * a;
    }
    if (aoMesh) {
      aoMesh.visible = a > 0.04;
      aoMesh.material.opacity = aoBaseOpacity * a;
    }
  };
  group.userData.setTexture = (newUrl) => {
    const nextTex = loadTex(newUrl);
    mat.map = nextTex;
    if (backCardMat) backCardMat.map = nextTex;
    if (group.userData.edgeCardMat) group.userData.edgeCardMat.map = nextTex;
  };
  return group;
}

// =========================================================================
// SKY ELEMENTS: THICK LAYERED CARDSTOCK SUN, SCULPTED CH.4 MOON & CLOUDS!
// =========================================================================
let cachedSunHeadGeo = null;
export function buildPaperStickSun() {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.068, 2.08, 0.045), makePaperMat('#f5ebd0'));
  stick.position.y = 1.04;
  stick.castShadow = false;
  g.add(stick);

  if (!cachedSunHeadGeo) {
    const b = new PaperSculptBuilder();
    // Chunky beveled golden cardstock sun disc + raised warm center medallion
    b.addCyl(0.48, 0.48, 0.085, 24, '#f7c33e', { rot: [Math.PI / 2, 0, 0], faceted: false, aoBottom: 0.96, aoTop: 1.05 });
    b.addCyl(0.35, 0.35, 0.115, 20, '#ffd859', { rot: [Math.PI / 2, 0, 0], faceted: false, aoBottom: 0.98, aoTop: 1.06 });
    // 12 thick alternating rectangular & tapered cardstock sunbeams!
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const isLong = i % 2 === 0;
      const len = isLong ? 0.26 : 0.19;
      const rMid = 0.65 + (isLong ? 0.03 : 0);
      b.addBox(isLong ? 0.092 : 0.078, len, 0.068, isLong ? '#fad048' : '#f2bc38', {
        pos: [Math.cos(ang) * rMid, Math.sin(ang) * rMid, 0],
        rot: [0, 0, ang - Math.PI / 2],
        aoBottom: 0.95,
        aoTop: 1.05,
      });
    }
    cachedSunHeadGeo = b.buildGeometry();
  }

  ensureSharedPaperTextures();
  const sunSculptMat = new THREE.MeshStandardMaterial({
    map: sharedPaperColorTex,
    bumpMap: sharedPaperBumpTex,
    bumpScale: 0.015,
    vertexColors: true,
    emissive: new THREE.Color(0xffbd2e),
    emissiveIntensity: 0.32,
    roughness: 0.78,
  });

  const head = new THREE.Mesh(cachedSunHeadGeo, sunSculptMat);
  head.position.y = 2.08;
  head.castShadow = false;
  g.add(head);

  // Soft radiant golden sun-halo around the sun disc!
  const halo = makeWarmGlowPool(2.35, 2.35, '#ffda6b', 0.42);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 2.08, -0.06);
  g.add(halo);

  g.userData.sunHead = head;
  return g;
}

// Upgraded 3-Layer Thick Beveled Cardstock Crescent Moon + Origami Cloud Cradle + Hanging 3D Star (ZERO sun spikes!)
let cachedMoonHeadGeo = null;
export function buildPaperStickMoon() {
  const g = new THREE.Group();
  // Anchor mounting stick behind the solid right belly of the crescent so it never pokes through the hollow C-opening!
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.060, 1.98, 0.042), makePaperMat('#efe3c6'));
  stick.position.set(0.22, 0.99, -0.02);
  stick.castShadow = false;
  g.add(stick);

  if (!cachedMoonHeadGeo) {
    const b = new PaperSculptBuilder();

    // Exact circle-circle intersection C-Crescent Shape -> razor-sharp tapered crescent horns!
    const makeCrescentShape = (rOut, rIn, cxOff) => {
      const d = Math.abs(cxOff);
      // Circle 1: x^2 + y^2 = rOut^2 ; Circle 2: (x - cxOff)^2 + y^2 = rIn^2 (with cxOff < 0)
      const xInt = (rIn * rIn - rOut * rOut - d * d) / (2 * d);
      const yInt = Math.sqrt(Math.max(0.0004, rOut * rOut - xInt * xInt));
      const angOut = Math.atan2(yInt, xInt);
      const angIn = Math.atan2(yInt, xInt - cxOff);

      const sh = new THREE.Shape();
      // Start at bottom horn (xInt, -yInt), sweep CCW along outer right belly to top horn (xInt, +yInt)
      sh.absarc(0, 0, rOut, -angOut, angOut, false);
      // Sweep CW along inner cutout arc back down to bottom horn (xInt, -yInt)
      sh.absarc(cxOff, 0, rIn, angIn, -angIn, true);
      sh.closePath();
      return { sh, xInt, yInt };
    };

    const tiltZ = -0.34;

    // Layer 1: Warm Honey-Gold Thick Cardstock Backing Rim (depth = 0.095)
    const outer = makeCrescentShape(0.60, 0.52, -0.25);
    const outerGeo = new THREE.ExtrudeGeometry(outer.sh, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.020,
      bevelSegments: 2,
    });
    outerGeo.translate(0, 0, -0.0475);
    outerGeo.rotateZ(tiltZ);
    b.addGeo(outerGeo, '#e4ae42', { faceted: false, aoBottom: 0.92, aoTop: 1.04 });
    outerGeo.dispose();

    // Layer 2: Plump Moonlight-Gold Main Crescent Body (depth = 0.145)
    const mid = makeCrescentShape(0.56, 0.50, -0.22);
    const midGeo = new THREE.ExtrudeGeometry(mid.sh, {
      depth: 0.145,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    midGeo.translate(0, 0, -0.0725);
    midGeo.rotateZ(tiltZ);
    b.addGeo(midGeo, '#ffe78e', { faceted: false, aoBottom: 0.95, aoTop: 1.05 });
    midGeo.dispose();

    // Layer 3: Raised Luminous Pearl-Ivory Inner Relief Crest (depth = 0.185)
    const inner = makeCrescentShape(0.51, 0.47, -0.18);
    const innerGeo = new THREE.ExtrudeGeometry(inner.sh, {
      depth: 0.185,
      bevelEnabled: true,
      bevelThickness: 0.010,
      bevelSize: 0.008,
      bevelSegments: 1,
    });
    innerGeo.translate(0, 0, -0.0925);
    innerGeo.rotateZ(tiltZ);
    b.addGeo(innerGeo, '#fff9e6', { faceted: false, aoBottom: 0.97, aoTop: 1.06 });
    innerGeo.dispose();

    // Crisp Faceted 3D Origami Cloud Cradle (流云托月) tucked cleanly at the lower crescent curve
    const c1 = new THREE.IcosahedronGeometry(0.18, 0);
    const c2 = new THREE.IcosahedronGeometry(0.14, 0);
    const c3 = new THREE.IcosahedronGeometry(0.13, 0);
    b.addGeo(c1, '#f7f3e8', { pos: [-0.14, -0.44, 0.07], scale: [1.28, 0.80, 0.65], aoBottom: 0.90, aoTop: 1.05 });
    b.addGeo(c2, '#ebeef5', { pos: [-0.34, -0.47, 0.06], scale: [1.15, 0.76, 0.60], rot: [0.2, 0.4, 0.1] });
    b.addGeo(c3, '#f2eee2', { pos: [0.06, -0.48, 0.06], scale: [1.15, 0.74, 0.60], rot: [-0.2, 0.5, -0.2] });
    [c1, c2, c3].forEach((x) => x.dispose());

    // Dangling 3D 5-Pointed Golden Paper Star Charm suspended directly from the upper crescent horn tip!
    const cosT = Math.cos(tiltZ), sinT = Math.sin(tiltZ);
    const tipX = outer.xInt * cosT - outer.yInt * sinT;
    const tipY = outer.xInt * sinT + outer.yInt * cosT;
    const cordLen = 0.30;
    b.addCyl(0.009, 0.009, cordLen, 5, '#e8c468', { pos: [tipX, tipY - cordLen * 0.5, 0.02] });

    const starSh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.125 : 0.054;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) starSh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starSh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starSh.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starSh, {
      depth: 0.058,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 1,
    });
    starGeo.translate(tipX, tipY - cordLen - 0.04, -0.01);
    b.addGeo(starGeo, '#ffdf70', { faceted: true, aoBottom: 0.94, aoTop: 1.06 });
    starGeo.dispose();

    cachedMoonHeadGeo = b.buildGeometry();
  }

  ensureSharedPaperTextures();
  const moonSculptMat = new THREE.MeshStandardMaterial({
    map: sharedPaperColorTex,
    bumpMap: sharedPaperBumpTex,
    bumpScale: 0.014,
    vertexColors: true,
    emissive: new THREE.Color(0xffca58),
    emissiveIntensity: 0.28,
    roughness: 0.80,
  });

  const head = new THREE.Mesh(cachedMoonHeadGeo, moonSculptMat);
  head.position.y = 2.28;
  head.castShadow = false;
  g.add(head);

  const moonHalo = makeWarmGlowPool(1.85, 1.85, '#ffe89c', 0.30);
  moonHalo.rotation.x = Math.PI / 2;
  moonHalo.position.set(0.06, 2.28, -0.12);
  g.add(moonHalo);

  g.userData.moonHead = head;
  return g;
}

let cachedCloudPuffGeo = null;
export function buildPaperStickCloud(height = 1.65, scale = 1.0) {
  const g = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.BoxGeometry(0.048, height, 0.032), makePaperMat('#f3ead2'));
  stick.position.y = height * 0.5;
  stick.castShadow = false;
  g.add(stick);

  if (!cachedCloudPuffGeo) {
    const b = new PaperSculptBuilder();
    const d1 = new THREE.IcosahedronGeometry(0.30, 0);
    const d2 = new THREE.IcosahedronGeometry(0.23, 0);
    const d3 = new THREE.IcosahedronGeometry(0.22, 0);
    const d4 = new THREE.IcosahedronGeometry(0.18, 0);
    b.addGeo(d1, '#fbf4e2', { pos: [0, 0.04, 0], scale: [1.08, 0.95, 0.48], aoBottom: 0.88, aoTop: 1.05 });
    b.addGeo(d2, '#f5ecd4', { pos: [-0.27, -0.04, 0.01], scale: [1.0, 0.90, 0.46], rot: [0.3, 0.5, 0.2] });
    b.addGeo(d3, '#f5ecd4', { pos: [0.27, -0.05, -0.01], scale: [1.0, 0.88, 0.46], rot: [-0.2, 0.8, -0.3] });
    b.addGeo(d4, '#efe4c8', { pos: [0.0, -0.10, 0.03], scale: [1.5, 0.65, 0.44] });
    [d1, d2, d3, d4].forEach((x) => x.dispose());
    cachedCloudPuffGeo = b.buildGeometry();
  }

  const puff = new THREE.Mesh(cachedCloudPuffGeo, getSculptPaperMat());
  puff.position.y = height;
  puff.scale.setScalar(scale);
  puff.castShadow = false;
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

  const b = new PaperSculptBuilder();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -depth * 0.5);
  b.addGeo(geo, hex, { faceted: false, aoBottom: 0.88, aoTop: 1.05 });
  geo.dispose();
  return b.buildMesh({ castShadow: false, receiveShadow: true });
}

// =========================================================================
// CACHED 1-DRAW-CALL 3D TREES, FLOWER BUSHES, WHEAT, GRASS, FENCES & ROCKS!
// =========================================================================
let cachedPeachTreeGeo = null;
export function build3DPeachTree(scale = 1.0) {
  if (!cachedPeachTreeGeo) {
    const b = new PaperSculptBuilder();
    // Sculpted faceted bark trunk + branches (just like reference image!)
    b.addCyl(0.10, 0.19, 0.24, 6, '#7b4c2a', { pos: [0, 0.12, 0] });
    b.addCyl(0.075, 0.12, 0.72, 6, '#875530', { pos: [0, 0.46, 0] });
    [
      [-0.17, 0.70, 0.06, 0.56, 0.20],
      [0.18, 0.68, -0.05, -0.52, -0.15],
      [0.02, 0.74, 0.16, 0.12, 0.48],
    ].forEach(([bx, by, bz, rz, rx]) => {
      b.addCyl(0.035, 0.065, 0.42, 5, '#7b4c2a', { pos: [bx, by, bz], rot: [rx, 0, rz] });
    });

    // Crisp low-poly folded origami sakura crown clusters (icosahedra & dodecahedra)
    const puffs = [
      [0.0, 1.16, 0.0, 0.44, '#f6afc0'],
      [-0.35, 0.96, 0.14, 0.35, '#ec8aa2'],
      [0.36, 0.98, -0.08, 0.35, '#f7b8c7'],
      [0.08, 1.00, 0.31, 0.31, '#fde0e7'],
      [-0.14, 1.34, -0.14, 0.31, '#fbd4de'],
      [0.21, 1.28, 0.18, 0.28, '#ec8aa2'],
      [-0.29, 1.18, -0.22, 0.29, '#f6afc0'],
      [0.25, 0.88, 0.24, 0.25, '#f5a8ba'],
      [-0.08, 0.94, -0.32, 0.27, '#ec8aa2'],
    ];
    puffs.forEach(([px, py, pz, r, hex], idx) => {
      const ico = idx % 2 === 0 ? new THREE.IcosahedronGeometry(r, 0) : new THREE.DodecahedronGeometry(r, 0);
      b.addGeo(ico, hex, {
        pos: [px, py, pz],
        rot: [px * 2.4, py * 3.1, pz * 2.2],
        aoBottom: 0.87,
        aoTop: 1.06,
      });
      ico.dispose();
    });

    // Folded emerald leaf accents
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      b.addCone(0.11, 0.28, 4, '#4e8a56', {
        pos: [Math.cos(a) * 0.42, 0.79, Math.sin(a) * 0.42],
        rot: [Math.sin(a) * 1.1, a, -Math.cos(a) * 1.1],
      });
    }
    cachedPeachTreeGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedPeachTreeGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.62, 0.54, 0.34));
  g.scale.setScalar(scale);
  return g;
}

let cachedPineTreeGeo = null;
export function build3DPineTree(scale = 1.0) {
  if (!cachedPineTreeGeo) {
    const b = new PaperSculptBuilder();
    b.addCyl(0.065, 0.10, 0.34, 6, '#7c502c', { pos: [0, 0.17, 0] });
    // Pleated 8-ridge origami pine tiers just like the deep-green pleated pines in the reference photo!
    const tiers = [
      { y: 0.48, r: 0.48, h: 0.52, c: '#2b5a3f' },
      { y: 0.79, r: 0.39, h: 0.47, c: '#336949' },
      { y: 1.08, r: 0.30, h: 0.43, c: '#3d7955' },
      { y: 1.34, r: 0.20, h: 0.38, c: '#488a62' },
    ];
    tiers.forEach((t, i) => {
      // Star-pleated cone for crisp accordion paper folds!
      const cone = new THREE.ConeGeometry(t.r, t.h, 10, 1);
      const pAttr = cone.attributes.position;
      for (let v = 0; v < pAttr.count; v++) {
        const vy = pAttr.getY(v);
        if (vy < 0) {
          const vx = pAttr.getX(v);
          const vz = pAttr.getZ(v);
          const ang = Math.atan2(vz, vx);
          const idx = Math.round(((ang + Math.PI) / (Math.PI * 2)) * 10);
          if (idx % 2 === 0) {
            pAttr.setX(v, vx * 0.80);
            pAttr.setZ(v, vz * 0.80);
          }
        }
      }
      b.addGeo(cone, t.c, { pos: [0, t.y, 0], rot: [0, i * 0.31, 0], aoBottom: 0.84, aoTop: 1.06 });
      cone.dispose();
    });
    cachedPineTreeGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedPineTreeGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.46, 0.44, 0.34));
  g.scale.setScalar(scale);
  return g;
}

let cachedBambooGeo = null;
export function build3DBambooCluster(scale = 1.0) {
  if (!cachedBambooGeo) {
    const b = new PaperSculptBuilder();
    const stalks = [
      { x: 0.0, z: 0.0, h: 1.76, r: 0.058, tz: 0.04, tx: 0.02, c: '#62a254' },
      { x: -0.19, z: 0.08, h: 1.46, r: 0.050, tz: 0.11, tx: -0.04, c: '#4b8844' },
      { x: 0.18, z: -0.07, h: 1.32, r: 0.046, tz: -0.09, tx: 0.05, c: '#69a95a' },
      { x: -0.07, z: -0.16, h: 1.16, r: 0.042, tz: 0.06, tx: -0.08, c: '#54924b' },
    ];
    stalks.forEach((st) => {
      const host = new THREE.Group();
      host.position.set(st.x, 0, st.z);
      host.rotation.set(st.tx, 0, st.tz);
      host.updateMatrixWorld(true);

      const cyl = new THREE.CylinderGeometry(st.r * 0.84, st.r, st.h, 7);
      cyl.translate(0, st.h * 0.5, 0);
      b.addGeo(cyl, st.c, { matrix: host.matrixWorld, faceted: false });
      cyl.dispose();

      for (let i = 1; i <= 4; i++) {
        const ny = (i / 4.3) * st.h;
        const ring = new THREE.CylinderGeometry(st.r * 1.16, st.r * 1.16, 0.024, 7);
        ring.translate(0, ny, 0);
        b.addGeo(ring, '#b8d78e', { matrix: host.matrixWorld });
        ring.dispose();

        if (i >= 2) {
          for (let k = 0; k < 2; k++) {
            const dir = (i + k) % 2 === 0 ? 1 : -1;
            const leaf = new THREE.ConeGeometry(0.056, 0.36, 4);
            leaf.scale(1.0, 1.0, 0.25);
            const lg = new THREE.Group();
            lg.position.set(dir * 0.15, ny + 0.04, (k - 0.5) * 0.08);
            lg.rotation.set(0.15, k * 0.7, -dir * 1.12);
            host.add(lg);
            lg.updateMatrixWorld(true);
            b.addGeo(leaf, k === 0 ? '#3d7b47' : '#4f8f54', { matrix: lg.matrixWorld });
            host.remove(lg);
            leaf.dispose();
          }
        }
      }
    });
    const rock = new THREE.DodecahedronGeometry(0.17, 0);
    b.addGeo(rock, '#7f8c70', { pos: [0.06, 0.09, 0.14], scale: [1.1, 0.65, 1.0] });
    rock.dispose();
    cachedBambooGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedBambooGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.48, 0.44, 0.32));
  g.scale.setScalar(scale);
  return g;
}

// Botanical Origami Helper: V-folded creased lanceolate paper leaf + cupped 5-petal paper blossom!
function addCreasedPaperLeaf(b, { pos, yaw = 0, pitch = 0.65, len = 0.22, wid = 0.075, colL = '#4d8c52', colR = '#5fa05f' }) {
  const host = new THREE.Group();
  host.position.set(pos[0], pos[1], pos[2]);
  host.rotation.order = 'YXZ';
  host.rotation.y = yaw;
  host.rotation.x = pitch;
  host.updateMatrixWorld(true);

  const halfSh = new THREE.Shape();
  halfSh.moveTo(0, 0);
  halfSh.quadraticCurveTo(wid, len * 0.42, 0, len);
  halfSh.closePath();
  const halfGeo = new THREE.ExtrudeGeometry(halfSh, { depth: 0.012, bevelEnabled: false });

  [-1, 1].forEach((side) => {
    const wing = new THREE.Group();
    if (side < 0) wing.scale.x = -1;
    wing.rotation.y = side * 0.28; // Crisp V-fold dihedral along the leaf midrib!
    host.add(wing);
    wing.updateMatrixWorld(true);
    b.addGeo(halfGeo, side < 0 ? colL : colR, { matrix: wing.matrixWorld, aoBottom: 0.86, aoTop: 1.05 });
    host.remove(wing);
  });
  halfGeo.dispose();
}

function addCuppedOrigamiBlossom(b, { pos, rot = [0, 0, 0], radius = 0.125, col = '#f5887a', innerCol = '#fde2dc', coreCol = '#f5bd38', petals = 5 }) {
  const host = new THREE.Group();
  host.position.set(pos[0], pos[1], pos[2]);
  host.rotation.set(rot[0], rot[1], rot[2]);
  host.updateMatrixWorld(true);

  // Slender green flower stem + tiny green sepal calyx cup
  const stem = new THREE.CylinderGeometry(0.015, 0.019, 0.12, 5);
  stem.translate(0, -0.06, 0);
  b.addGeo(stem, '#447c48', { matrix: host.matrixWorld });
  stem.dispose();

  const petSh = new THREE.Shape();
  petSh.moveTo(0, 0);
  petSh.quadraticCurveTo(radius * 0.62, radius * 0.50, 0, radius);
  petSh.quadraticCurveTo(-radius * 0.62, radius * 0.50, 0, 0);
  const petGeo = new THREE.ExtrudeGeometry(petSh, { depth: 0.018, bevelEnabled: false });
  petGeo.translate(0, 0, -0.009);

  // Outer cupped 5-petal corolla (MUST call host.updateMatrixWorld so pg.rotation.y fans out all 5 petals!)
  for (let p = 0; p < petals; p++) {
    const pa = (p / petals) * Math.PI * 2;
    const pg = new THREE.Group();
    pg.rotation.y = pa;
    const tilt = new THREE.Group();
    tilt.position.z = radius * 0.12;
    tilt.rotation.x = Math.PI * 0.38;
    pg.add(tilt);
    host.add(pg);
    host.updateMatrixWorld(true);
    b.addGeo(petGeo, col, { matrix: tilt.matrixWorld, aoBottom: 0.92, aoTop: 1.06 });
    host.remove(pg);
  }

  // Delicate inner offset mini-petals for lush double-layered depth
  for (let p = 0; p < petals; p++) {
    const pa = ((p + 0.5) / petals) * Math.PI * 2;
    const pg = new THREE.Group();
    pg.rotation.y = pa;
    const tilt = new THREE.Group();
    tilt.position.set(0, 0.015, radius * 0.07);
    tilt.rotation.x = Math.PI * 0.28;
    tilt.scale.setScalar(0.66);
    pg.add(tilt);
    host.add(pg);
    host.updateMatrixWorld(true);
    b.addGeo(petGeo, innerCol, { matrix: tilt.matrixWorld, aoBottom: 0.95, aoTop: 1.06 });
    host.remove(pg);
  }
  petGeo.dispose();

  // Golden pollen stamen cluster in the center
  const core = new THREE.IcosahedronGeometry(radius * 0.26, 0);
  core.translate(0, 0.028, 0);
  b.addGeo(core, coreCol, { matrix: host.matrixWorld });
  core.dispose();
}

// Finely Detailed Botanical Origami Wildflower Bush (organic multi-tuft creased leaves + 7 cupped blossoms + 3 buds!)
let cachedFlowerBushGeo = null;
export function build3DFlowerBush(scale = 1.0) {
  if (!cachedFlowerBushGeo) {
    const b = new PaperSculptBuilder();

    // 1) Organic asymmetric cluster of 5 soft mossy-leaf cushions (NO flat pentagonal block!)
    const tufts = [
      [0.0, 0.11, 0.0, 0.19, 1.25, 0.72, 1.15, '#46824c'],
      [-0.17, 0.09, 0.08, 0.15, 1.18, 0.70, 1.05, '#3b7343'],
      [0.18, 0.10, 0.06, 0.15, 1.15, 0.72, 1.08, '#528f56'],
      [-0.10, 0.10, -0.13, 0.14, 1.15, 0.74, 1.05, '#427b48'],
      [0.12, 0.09, -0.12, 0.14, 1.12, 0.68, 1.05, '#5b995d'],
    ];
    tufts.forEach(([tx, ty, tz, r, sx, sy, sz, col], idx) => {
      const ico = new THREE.IcosahedronGeometry(r, 1);
      b.addGeo(ico, col, { pos: [tx, ty, tz], scale: [sx, sy, sz], rot: [idx * 0.5, idx * 1.1, 0], aoBottom: 0.78, aoTop: 1.04 });
      ico.dispose();
    });

    // 2) 16 V-folded creased paper leaves fanning out in lower skirt + upper lively shoots!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.18;
      const r = 0.18 + (i % 3) * 0.04;
      addCreasedPaperLeaf(b, {
        pos: [Math.cos(a) * r, 0.06, Math.sin(a) * r * 0.88],
        yaw: -a + Math.PI / 2,
        pitch: 1.08 - (i % 2) * 0.14,
        len: 0.22 + (i % 2) * 0.04,
        wid: 0.082,
        colL: i % 2 === 0 ? '#3d7644' : '#4a8850',
        colR: i % 2 === 0 ? '#589859' : '#68a864',
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.52;
      addCreasedPaperLeaf(b, {
        pos: [Math.cos(a) * 0.10, 0.15, Math.sin(a) * 0.09],
        yaw: -a + Math.PI / 2,
        pitch: 0.52 + (i % 2) * 0.12,
        len: 0.20,
        wid: 0.070,
        colL: '#559658',
        colR: '#72b46a',
      });
    }

    // 3) 7 Crisp 5-Petaled Cupped Origami Blossoms in Coral, Blush, Buttercup & Warm Ivory!
    const blooms = [
      { pos: [0.01, 0.29, 0.02], r: 0.138, col: '#f47e72', inCol: '#fde0da', rot: [0.14, 0.2, -0.06] },
      { pos: [-0.20, 0.23, 0.11], r: 0.122, col: '#fad056', inCol: '#fff3be', rot: [0.30, 0.5, 0.22] },
      { pos: [0.21, 0.22, 0.09], r: 0.118, col: '#fff1d6', inCol: '#ffffff', rot: [0.28, -0.4, -0.24] },
      { pos: [-0.12, 0.25, -0.15], r: 0.120, col: '#f59cb0', inCol: '#fde6ec', rot: [-0.24, 0.3, 0.18] },
      { pos: [0.15, 0.24, -0.13], r: 0.114, col: '#f8ba58', inCol: '#ffeec2', rot: [-0.22, -0.3, -0.20] },
      { pos: [-0.27, 0.18, -0.04], r: 0.102, col: '#f7a8b8', inCol: '#fff0f4', rot: [0.10, 0.8, 0.38] },
      { pos: [0.04, 0.21, 0.20], r: 0.106, col: '#f68b7e', inCol: '#fde4de', rot: [0.38, -0.1, -0.06] },
    ];
    blooms.forEach((bl) => {
      addCuppedOrigamiBlossom(b, {
        pos: bl.pos,
        rot: bl.rot,
        radius: bl.r,
        col: bl.col,
        innerCol: bl.inCol,
      });
    });

    // 4) 3 Dainty Unopened Rosebuds peeking around the edges
    [
      [-0.06, 0.24, 0.18, 0.35, 0.15, '#f5887a'],
      [0.25, 0.18, -0.02, -0.10, -0.42, '#fad056'],
      [-0.21, 0.19, -0.14, -0.32, 0.30, '#f59cb0'],
    ].forEach(([bx, by, bz, rx, rz, bcol]) => {
      b.addCone(0.034, 0.085, 5, bcol, { pos: [bx, by, bz], rot: [rx, 0, rz] });
    });

    cachedFlowerBushGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedFlowerBushGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.42, 0.36, 0.26));
  g.scale.setScalar(scale);
  return g;
}

// Finely Detailed Origami Flowering Peach Shrub (branching woody twigs + creased leaves + cupped pink peach blossoms!)
let cachedPeachShrubGeo = null;
export function build3DPeachShrub(scale = 1.0) {
  if (!cachedPeachShrubGeo) {
    const b = new PaperSculptBuilder();

    // Branching woody shrub stems
    [
      [0, 0.11, 0, 0, 0],
      [-0.08, 0.10, 0.04, 0.15, 0.35],
      [0.08, 0.10, -0.03, -0.12, -0.35],
    ].forEach(([sx, sy, sz, rx, rz]) => {
      b.addCyl(0.024, 0.038, 0.22, 5, '#7c5030', { pos: [sx, sy, sz], rot: [rx, 0, rz] });
    });

    // Soft layered blossom-and-leaf clouds + 10 creased leaves + 6 cupped 5-petal pink peach blossoms!
    const puffs = [
      [0, 0.24, 0, 0.16, '#569458'],
      [-0.16, 0.18, 0.07, 0.14, '#48844c'],
      [0.16, 0.19, 0.05, 0.14, '#5fa05e'],
      [-0.07, 0.18, -0.12, 0.13, '#4c8950'],
      [0.11, 0.17, -0.10, 0.13, '#58985a'],
    ];
    puffs.forEach(([px, py, pz, r, hex], i) => {
      const ico = new THREE.IcosahedronGeometry(r, 1);
      b.addGeo(ico, hex, { pos: [px, py, pz], scale: [1.15, 0.82, 1.08], rot: [i, i * 0.7, 0], aoBottom: 0.82, aoTop: 1.05 });
      ico.dispose();
    });

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      addCreasedPaperLeaf(b, {
        pos: [Math.cos(a) * 0.18, 0.09, Math.sin(a) * 0.16],
        yaw: -a + Math.PI / 2,
        pitch: 0.96,
        len: 0.21,
        wid: 0.074,
        colL: '#447e49',
        colR: '#64a662',
      });
    }

    [
      { pos: [0.0, 0.34, 0.03], r: 0.132, col: '#f495ad', inCol: '#fde2ea', rot: [0.16, 0.1, 0] },
      { pos: [-0.19, 0.26, 0.09], r: 0.118, col: '#ec7c98', inCol: '#fbd6e0', rot: [0.28, 0.4, 0.24] },
      { pos: [0.19, 0.27, 0.07], r: 0.120, col: '#f9b8c8', inCol: '#fff0f4', rot: [0.26, -0.3, -0.22] },
      { pos: [-0.10, 0.28, -0.13], r: 0.114, col: '#f495ad', inCol: '#fde2ea', rot: [-0.24, 0.2, 0.16] },
      { pos: [0.14, 0.25, -0.12], r: 0.112, col: '#ec7c98', inCol: '#fbd6e0', rot: [-0.22, -0.3, -0.20] },
      { pos: [0.02, 0.22, 0.18], r: 0.105, col: '#f9b8c8', inCol: '#fff0f4', rot: [0.38, 0.0, 0.0] },
    ].forEach((bl) => {
      addCuppedOrigamiBlossom(b, {
        pos: bl.pos,
        rot: bl.rot,
        radius: bl.r,
        col: bl.col,
        innerCol: bl.inCol,
        coreCol: '#f6c94c',
      });
    });

    cachedPeachShrubGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedPeachShrubGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.40, 0.35, 0.26));
  g.scale.setScalar(scale);
  return g;
}

// NEW Point 2: True 3D Golden Harvest Wheat Clump (modeled 1:1 after the wheat beds in the reference image!)
let cachedWheatClumpGeo = null;
export function build3DWheatClump(scale = 1.0) {
  if (!cachedWheatClumpGeo) {
    const b = new PaperSculptBuilder();
    const stalks = [
      [0.0, 0.0, 0.72, 0.03, 0.02],
      [-0.16, 0.06, 0.66, 0.08, 0.22],
      [0.16, 0.05, 0.68, 0.07, -0.22],
      [-0.26, -0.04, 0.60, -0.06, 0.34],
      [0.26, -0.03, 0.62, -0.05, -0.34],
      [-0.08, -0.12, 0.64, -0.18, 0.10],
      [0.09, 0.12, 0.63, 0.20, -0.10],
    ];
    stalks.forEach(([sx, sz, h, rx, rz], idx) => {
      const host = new THREE.Group();
      host.position.set(sx, 0, sz);
      host.rotation.set(rx, idx * 0.4, rz);
      host.updateMatrixWorld(true);

      // Golden straw stem
      const stem = new THREE.CylinderGeometry(0.014, 0.020, h * 0.68, 5);
      stem.translate(0, h * 0.34, 0);
      b.addGeo(stem, '#d8a642', { matrix: host.matrixWorld });
      stem.dispose();

      // Plump chevron wheat grain kernels along the upper ear!
      const earBase = h * 0.52;
      for (let k = 0; k < 5; k++) {
        const ky = earBase + k * 0.062;
        [-1, 1].forEach((side) => {
          const kern = new THREE.DodecahedronGeometry(0.036 - k * 0.003, 0);
          kern.scale(0.85, 1.45, 0.68);
          const kg = new THREE.Group();
          kg.position.set(side * 0.026, ky, 0);
          kg.rotation.z = -side * 0.42;
          host.add(kg);
          kg.updateMatrixWorld(true);
          b.addGeo(kern, k % 2 === 0 ? '#f4c44e' : '#e6b13c', { matrix: kg.matrixWorld, aoBottom: 0.90, aoTop: 1.06 });
          host.remove(kg);
          kern.dispose();
        });
      }
      const tip = new THREE.ConeGeometry(0.024, 0.09, 4);
      tip.translate(0, earBase + 0.33, 0);
      b.addGeo(tip, '#f7cf63', { matrix: host.matrixWorld });
      tip.dispose();
    });

    // Basal warm-green & golden folded blades at bottom of wheat clump
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      b.addCone(0.048, 0.26, 4, i % 2 === 0 ? '#8aa153' : '#cfa246', {
        pos: [Math.cos(a) * 0.18, 0.11, Math.sin(a) * 0.14],
        rot: [Math.sin(a) * 0.55, a, -Math.cos(a) * 0.55],
        scale: [1, 1, 0.35],
      });
    }
    cachedWheatClumpGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedWheatClumpGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.42, 0.32, 0.26));
  g.scale.setScalar(scale);
  return g;
}

// NEW Point 2: True 3D Folded Cardstock Grass Tuft (zero shadow-cast cost, grounded AO!)
let cachedGrassTuftGeo = null;
export function build3DGrassTuft(scale = 1.0) {
  if (!cachedGrassTuftGeo) {
    const b = new PaperSculptBuilder();
    const blades = [
      [0, 0, 0.36, 0.04, 0.0, '#4f8e55'],
      [-0.09, 0.03, 0.31, 0.12, 0.34, '#5fa060'],
      [0.09, 0.02, 0.32, 0.10, -0.34, '#46804c'],
      [-0.15, -0.03, 0.25, -0.10, 0.52, '#69aa67'],
      [0.15, -0.02, 0.26, -0.08, -0.50, '#559659'],
      [0.02, -0.07, 0.28, -0.26, 0.12, '#46804c'],
    ];
    blades.forEach(([bx, bz, h, rx, rz, col]) => {
      b.addCone(0.045, h, 4, col, {
        pos: [bx, h * 0.46, bz],
        rot: [rx, 0, rz],
        scale: [1.0, 1.0, 0.36],
        aoBottom: 0.82,
        aoTop: 1.05,
      });
    });
    cachedGrassTuftGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedGrassTuftGeo, getSculptPaperMat());
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.24, 0.20, 0.22));
  g.scale.setScalar(scale);
  return g;
}

// NEW Point 2: Chunky 3D Wooden Post-and-Rail Fence (matches the miniature fences in reference image 1:1!)
let cachedFenceGeo = null;
export function build3DWoodenFence(scale = 1.0) {
  if (!cachedFenceGeo) {
    const b = new PaperSculptBuilder();
    [-0.36, 0.0, 0.36].forEach((px) => {
      b.addBox(0.078, 0.46, 0.078, '#9b6839', { pos: [px, 0.23, 0], aoBottom: 0.82, aoTop: 1.04 });
      b.addCone(0.062, 0.065, 4, '#b07a47', { pos: [px, 0.49, 0], rot: [0, Math.PI / 4, 0] });
    });
    b.addBox(0.92, 0.068, 0.042, '#b37d49', { pos: [0, 0.34, 0.025] });
    b.addBox(0.92, 0.068, 0.042, '#a87240', { pos: [0, 0.17, 0.025] });
    cachedFenceGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedFenceGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.50, 0.22, 0.26));
  g.scale.setScalar(scale);
  return g;
}

// NEW Point 2: Sculpted 3D Classical Garden Stone Lantern (石灯笼)
let cachedStoneLanternGeo = null;
let sharedLanternGlowMat = null;
export function build3DStoneLantern(scale = 1.0) {
  if (!cachedStoneLanternGeo) {
    const b = new PaperSculptBuilder();
    b.addCyl(0.16, 0.20, 0.10, 6, '#b8b09c', { pos: [0, 0.05, 0] });
    b.addCyl(0.075, 0.095, 0.32, 6, '#c7bfab', { pos: [0, 0.26, 0] });
    b.addCyl(0.17, 0.12, 0.07, 6, '#b5ad99', { pos: [0, 0.44, 0] });
    // 6 stone corner struts framing the glowing firebox
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.addBox(0.028, 0.18, 0.028, '#9e9684', { pos: [Math.cos(a) * 0.12, 0.56, Math.sin(a) * 0.12] });
    }
    // Sweeping 6-sided stone eave roof + lotus finial
    addSculptedPolygonalRoof(b, {
      sides: 6,
      yBase: 0.65,
      rEave: 0.26,
      rTop: 0.02,
      height: 0.18,
      tileHex: '#9d9788',
      tileLightHex: '#b2ac9c',
      ridgeHex: '#858072',
      soffitHex: '#d5cebc',
      ribsPerFace: 1,
    });
    b.addCone(0.045, 0.09, 6, '#c7bfab', { pos: [0, 0.87, 0] });
    cachedStoneLanternGeo = b.buildGeometry();
  }
  if (!sharedLanternGlowMat) {
    sharedLanternGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffe49c,
      emissive: new THREE.Color(0xffaa33),
      emissiveIntensity: 0.75,
      roughness: 0.55,
    });
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedStoneLanternGeo, getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.16, 6), sharedLanternGlowMat);
  core.position.y = 0.56;
  g.add(core);
  g.add(makeContactAO(0.28, 0.28, 0.28));
  g.add(makeWarmGlowPool(0.62, 0.62, '#ffc35c', 0.34));
  g.scale.setScalar(scale);
  return g;
}

let cachedSignpostGeo = null;
export function build3DSignpost() {
  if (!cachedSignpostGeo) {
    const b = new PaperSculptBuilder();
    b.addBox(0.085, 0.86, 0.085, '#87562d', { pos: [0, 0.43, 0] });
    b.addCone(0.068, 0.08, 4, '#9c6638', { pos: [0, 0.90, 0], rot: [0, Math.PI / 4, 0] });
    b.addBox(0.56, 0.15, 0.048, '#bc824a', { pos: [0.06, 0.70, 0.045], rot: [0, 0, 0.04] });
    b.addBox(0.48, 0.14, 0.048, '#a86e3b', { pos: [-0.04, 0.50, -0.045], rot: [0, 0, -0.05] });
    const p1 = new THREE.DodecahedronGeometry(0.09, 0);
    b.addGeo(p1, '#8b8b72', { pos: [0.11, 0.05, 0.06], scale: [1, 0.65, 1] });
    p1.dispose();
    cachedSignpostGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedSignpostGeo, getSculptPaperMat());
  mesh.castShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.32, 0.24, 0.28));
  return g;
}

const cachedRockGeos = new Map();
export function build3DMossRock(scale = 1.0, warm = false) {
  const key = warm ? 'warm' : 'cool';
  if (!cachedRockGeos.has(key)) {
    const b = new PaperSculptBuilder();
    const c1 = warm ? '#a59272' : '#7b8a6c';
    const c2 = warm ? '#8d7d62' : '#5e7356';
    const r1 = new THREE.DodecahedronGeometry(0.24, 0);
    const r2 = new THREE.DodecahedronGeometry(0.15, 0);
    b.addGeo(r1, c1, { pos: [0, 0.14, 0], scale: [1.15, 0.78, 0.95], rot: [0.3, 0.8, 0.2] });
    b.addGeo(r2, c2, { pos: [0.20, 0.09, 0.10], scale: [1.0, 0.72, 0.9], rot: [0.6, 0.2, 0.4] });
    r1.dispose();
    r2.dispose();
    [-0.14, -0.08, -0.02].forEach((gx, i) => {
      b.addCone(0.032, 0.22 + i * 0.04, 3, '#4f8b55', {
        pos: [gx, 0.11, 0.14],
        rot: [0, 0, (1 - i) * 0.26],
      });
    });
    cachedRockGeos.set(key, b.buildGeometry());
  }
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(cachedRockGeos.get(key), getSculptPaperMat());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);
  g.add(makeContactAO(0.36, 0.28, 0.28));
  g.scale.setScalar(scale);
  return g;
}

// =========================================================================
// REFERENCE-GRADE 3D PAPERCRAFT ARCHITECTURE ACROSS ALL 4 CHAPTERS (Point 2 & 3!)
// =========================================================================

// 1) CHAPTER 1: 3D Peach Blossom Ferry Tea Pavilion (桃花渡亭)
export function build3DFerryPavilion() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Two-stepped carved stone & warm timber terrace plinth
  b.addBox(1.86, 0.11, 1.86, '#cfc2a6', { pos: [0, 0.055, 0], aoBottom: 0.82, aoTop: 1.02 });
  b.addBox(1.66, 0.10, 1.66, '#d8b480', { pos: [0, 0.16, 0] });
  // Front welcoming stone steps
  b.addBox(0.68, 0.08, 0.24, '#dfd3b8', { pos: [0, 0.04, 0.96] });
  b.addBox(0.60, 0.07, 0.18, '#eae0c8', { pos: [0, 0.11, 0.86] });

  // 4 crimson-lacquer round columns on carved stone drum bases + upper teal/gold tie beams
  const colOffs = [[-0.66, -0.66], [0.66, -0.66], [-0.66, 0.66], [0.66, 0.66]];
  colOffs.forEach(([px, pz]) => {
    b.addCyl(0.11, 0.13, 0.10, 10, '#dfd4bc', { pos: [px, 0.25, pz], faceted: false });
    b.addCyl(0.068, 0.074, 1.06, 10, '#bd4232', { pos: [px, 0.82, pz], faceted: false });
  });

  // Top painted architrave beams (额枋) + decorative brackets
  b.addBox(1.48, 0.11, 0.09, '#55998f', { pos: [0, 1.28, -0.66] });
  b.addBox(1.48, 0.11, 0.09, '#55998f', { pos: [0, 1.28, 0.66] });
  b.addBox(0.09, 0.11, 1.48, '#55998f', { pos: [-0.66, 1.28, 0] });
  b.addBox(0.09, 0.11, 1.48, '#55998f', { pos: [0.66, 1.28, 0] });

  // Carved wooden balustrades (美人靠) on back, left, and right
  const addRailSide = (rx, rz, len, rotY) => {
    const rg = new THREE.Group();
    rg.position.set(rx, 0, rz);
    rg.rotation.y = rotY;
    rg.updateMatrixWorld(true);

    const topR = new THREE.BoxGeometry(len, 0.055, 0.075);
    topR.translate(0, 0.49, 0);
    const seat = new THREE.BoxGeometry(len, 0.048, 0.15);
    seat.translate(0, 0.31, -0.02);
    b.addGeo(topR, '#c87e46', { matrix: rg.matrixWorld });
    b.addGeo(seat, '#d8965c', { matrix: rg.matrixWorld });
    topR.dispose();
    seat.dispose();

    for (let k = -2; k <= 2; k++) {
      const post = new THREE.BoxGeometry(0.036, 0.28, 0.036);
      post.translate(k * 0.24, 0.35, 0);
      b.addGeo(post, '#a56232', { matrix: rg.matrixWorld });
      post.dispose();
    }
  };
  addRailSide(0, -0.66, 1.28, 0);
  addRailSide(-0.66, 0, 1.28, Math.PI / 2);
  addRailSide(0.66, 0, 1.28, Math.PI / 2);

  // Miniature stone/wood tea table + celadon teapot + 2 teacups + 2 stools inside!
  b.addCyl(0.28, 0.24, 0.05, 10, '#9a6034', { pos: [0, 0.44, 0], faceted: false });
  b.addCyl(0.08, 0.13, 0.22, 8, '#804d26', { pos: [0, 0.31, 0], faceted: false });
  b.addCyl(0.055, 0.065, 0.08, 8, '#7ab8ad', { pos: [-0.04, 0.50, -0.02], faceted: false });
  b.addCyl(0.028, 0.024, 0.04, 7, '#eef4e8', { pos: [0.09, 0.48, 0.05], faceted: false });
  b.addCyl(0.028, 0.024, 0.04, 7, '#eef4e8', { pos: [0.05, 0.48, -0.09], faceted: false });
  [-0.34, 0.34].forEach((sx) => {
    b.addCyl(0.09, 0.08, 0.16, 8, '#b67843', { pos: [sx, 0.29, 0], faceted: false });
  });

  // Sweeping concave 4-sided ribbed coral-tile roof + flying eaves + golden gourd finial!
  addSculptedPolygonalRoof(b, {
    sides: 4,
    yBase: 1.34,
    rEave: 1.42,
    rTop: 0.04,
    height: 0.86,
    ribsPerFace: 5,
  });
  b.addCyl(0.05, 0.11, 0.12, 8, '#eab84c', { pos: [0, 2.24, 0], faceted: false });
  b.addCone(0.055, 0.16, 8, '#f5cc64', { pos: [0, 2.36, 0], faceted: false });

  // Lantern caps & tassels under front eaves
  addLanternHardware(b, -0.78, 1.12, 0.78, 0.95);
  addLanternHardware(b, 0.78, 1.12, 0.78, 0.95);

  g.add(b.buildMesh());

  const lanMat = new THREE.MeshStandardMaterial({
    color: 0xe84836,
    emissive: new THREE.Color(0xff8a2c),
    emissiveIntensity: 0.55,
    roughness: 0.65,
  });
  [-0.78, 0.78].forEach((lx) => {
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), lanMat);
    lan.scale.set(1, 0.88, 1);
    lan.position.set(lx, 1.12, 0.78);
    g.add(lan);
  });

  g.add(makeContactAO(1.12, 1.08, 0.36));
  const pavGlow = makeWarmGlowPool(1.45, 1.15, '#ffbe55', 0.28);
  pavGlow.position.z = 0.55;
  g.add(pavGlow);
  return g;
}

// 2) CHAPTER 1: 3D Hollow Circular Garden Moon-Gate (圆月洞门 — extruded wall + brick arch + 3D ribbed tile coping!)
export function build3DMoonGate() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Stepped mossy bluestone threshold base
  b.addBox(2.42, 0.10, 0.58, '#b8b29d', { pos: [0, 0.05, 0] });
  b.addBox(1.36, 0.12, 0.70, '#cdc6b0', { pos: [0, 0.06, 0] });

  // Cream whitewashed garden wall with real circular Moon-Gate hole + teal-grey dado base!
  const shape = new THREE.Shape();
  shape.moveTo(-1.08, 0.08);
  shape.lineTo(1.08, 0.08);
  shape.lineTo(1.08, 1.54);
  shape.quadraticCurveTo(0, 1.70, -1.08, 1.54);
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0.78, 0.58, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const wallGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  wallGeo.translate(0, 0, -0.13);
  b.addGeo(wallGeo, '#f3e6c6', { faceted: false, aoBottom: 0.86, aoTop: 1.04 });
  wallGeo.dispose();

  // Lower celadon-slate dado skirts left & right of circular opening
  [-0.84, 0.84].forEach((dx) => {
    b.addBox(0.48, 0.28, 0.30, '#6a8e88', { pos: [dx, 0.22, 0] });
  });

  // Sculpted 16-segment terracotta arch bricks framing the circular moon opening!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.addBox(0.11, 0.24, 0.31, i % 2 === 0 ? '#d85c46' : '#c64c38', {
      pos: [Math.cos(a) * 0.61, 0.78 + Math.sin(a) * 0.61, 0],
      rot: [0, 0, a],
    });
  }

  // Overhanging 3D ribbed coral-tile coping roof atop the Moon-Gate!
  addSculptedGableRoof(b, {
    width: 2.48,
    halfSpan: 0.38,
    baseY: 1.56,
    peakY: 1.84,
    ribCount: 15,
  });

  g.add(b.buildMesh());
  g.add(makeContactAO(1.24, 0.48, 0.36));
  return g;
}

// 3) CHAPTER 1: 3D Covered Wooden Sampan Boat (乌篷小舟)
export function build3DSampanBoat() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Faceted wooden boat hull + upturned bow & stern prows + wooden floorboards
  b.addBox(1.16, 0.14, 0.48, '#8d582b', { pos: [0, 0.11, 0], aoBottom: 0.80, aoTop: 1.02 });
  b.addBox(1.06, 0.04, 0.40, '#633b1b', { pos: [0, 0.19, 0] });
  // Bow & stern tapered prows
  b.addCone(0.26, 0.46, 4, '#9d6636', { pos: [0.74, 0.18, 0], rot: [Math.PI / 4, 0, -Math.PI / 2 + 0.22], scale: [0.55, 1, 1] });
  b.addCone(0.24, 0.40, 4, '#835025', { pos: [-0.72, 0.17, 0], rot: [Math.PI / 4, 0, Math.PI / 2 - 0.20], scale: [0.55, 1, 1] });
  // Gunwale side rails
  [-0.24, 0.24].forEach((gz) => {
    b.addBox(1.22, 0.065, 0.045, '#ae7440', { pos: [0, 0.21, gz] });
  });

  // Woven arched bamboo canopy with 5 3D bamboo hoop ribs!
  const canopyGeo = new THREE.CylinderGeometry(0.30, 0.30, 0.74, 10, 1, false, 0, Math.PI);
  canopyGeo.rotateZ(Math.PI / 2);
  b.addGeo(canopyGeo, '#d7aa69', { pos: [-0.04, 0.21, 0], faceted: false });
  canopyGeo.dispose();

  for (let i = -2; i <= 2; i++) {
    const hoop = new THREE.CylinderGeometry(0.318, 0.318, 0.032, 10, 1, true, 0, Math.PI);
    hoop.rotateZ(Math.PI / 2);
    b.addGeo(hoop, '#9e6b38', { pos: [-0.04 + i * 0.16, 0.21, 0], faceted: false });
    hoop.dispose();
  }
  // Wooden sculling oar resting along stern + bow lantern pole
  b.addCyl(0.018, 0.022, 0.92, 6, '#7a4b24', { pos: [-0.45, 0.25, 0.22], rot: [0.18, 0.25, 1.32] });
  b.addBox(0.28, 0.03, 0.03, '#7c4c28', { pos: [0.76, 0.40, 0], rot: [0, 0, 0.42] });

  g.add(b.buildMesh());

  const glowLan = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffcf66, emissive: 0xff9e24, emissiveIntensity: 0.95, roughness: 0.5 })
  );
  glowLan.position.set(0.86, 0.36, 0);
  g.add(glowLan);

  g.add(makeContactAO(0.84, 0.38, 0.28));
  const boatGlow = makeWarmGlowPool(0.55, 0.45, '#ffc85c', 0.36);
  boatGlow.position.x = 0.78;
  g.add(boatGlow);
  return g;
}

// 4) CHAPTER 2: Reference-Grade 3D Tea Cottage (听香茶舍 — modeled 1:1 after left house in user's photo!)
export function build3DTeaCottage() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Stepped sandstone courtyard foundation + front stone threshold step
  b.addBox(2.26, 0.12, 1.56, '#d4c19a', { pos: [0, 0.06, 0], aoBottom: 0.80, aoTop: 1.02 });
  b.addBox(2.04, 0.08, 1.38, '#e3d2ae', { pos: [0, 0.15, 0] });
  b.addBox(0.68, 0.08, 0.26, '#dfd0b0', { pos: [0, 0.05, 0.84] });

  // Main warm cream cardstock house body
  const W = 1.84, H = 0.96, D = 1.18;
  b.addBox(W, H, D, '#f3e6c5', { pos: [0, 0.19 + H * 0.5, 0], aoBottom: 0.85, aoTop: 1.03 });

  // Solid triangular gable walls under double-slope roof
  const gShape = new THREE.Shape();
  gShape.moveTo(-D * 0.5, 0);
  gShape.lineTo(D * 0.5, 0);
  gShape.lineTo(0, 0.48);
  gShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: W + 0.01, bevelEnabled: false });
  gGeo.rotateY(Math.PI / 2);
  gGeo.translate(-(W + 0.01) * 0.5, 0.19 + H, 0);
  b.addGeo(gGeo, '#efe0bc', { aoBottom: 0.90, aoTop: 1.02 });
  gGeo.dispose();

  // Teal-jade vertical timber framing studs, corner pillars & dado rail (signature detail from user's photo!)
  const teal = '#589e95';
  const tealDark = '#46857d';
  // 4 chunky corner pillars
  [[-W * 0.5, -D * 0.5], [W * 0.5, -D * 0.5], [-W * 0.5, D * 0.5], [W * 0.5, D * 0.5]].forEach(([cx, cz]) => {
    b.addBox(0.09, H + 0.04, 0.09, tealDark, { pos: [cx, 0.19 + H * 0.5, cz] });
  });
  // Horizontal top frieze & lower wainscoting rail around all 4 walls
  b.addBox(W + 0.05, 0.075, D + 0.05, '#8f5b32', { pos: [0, 0.19 + H - 0.02, 0] });
  b.addBox(W + 0.04, 0.06, D + 0.04, teal, { pos: [0, 0.44, 0] });
  b.addBox(W + 0.05, 0.08, D + 0.05, '#b8a37c', { pos: [0, 0.22, 0] });

  // Vertical teal studs framing panels on front, back & side walls
  [-0.34, 0.34].forEach((sx) => {
    b.addBox(0.055, H, 0.05, teal, { pos: [sx, 0.19 + H * 0.5, D * 0.5 + 0.008] });
    b.addBox(0.055, H, 0.05, teal, { pos: [sx, 0.19 + H * 0.5, -D * 0.5 - 0.008] });
  });
  [-0.26, 0.26].forEach((sz) => {
    b.addBox(0.05, H, 0.055, teal, { pos: [-W * 0.5 - 0.008, 0.19 + H * 0.5, sz] });
    b.addBox(0.05, H, 0.055, teal, { pos: [W * 0.5 + 0.008, 0.19 + H * 0.5, sz] });
  });

  // Recessed 3D double wooden lattice doors in center of front facade!
  b.addBox(0.54, 0.74, 0.07, '#7c4924', { pos: [0, 0.56, D * 0.5 + 0.01] });
  b.addBox(0.44, 0.68, 0.05, '#5d3418', { pos: [0, 0.55, D * 0.5 + 0.025] });
  b.addBox(0.032, 0.68, 0.065, '#8f582e', { pos: [0, 0.55, D * 0.5 + 0.03] });
  [-0.11, 0.11].forEach((dx) => {
    b.addBox(0.16, 0.26, 0.062, '#9e6638', { pos: [dx, 0.70, D * 0.5 + 0.028] });
    b.addCyl(0.022, 0.022, 0.03, 8, '#eab84c', { pos: [dx * 0.42, 0.52, D * 0.5 + 0.06], rot: [Math.PI / 2, 0, 0], faceted: false });
  });

  // 3D Teal-Jade 3x3 Lattice Windows on front-left, front-right, and left/right gables!
  add3DLatticeWindowFrame(b, { w: 0.36, h: 0.36, frameHex: tealDark, pos: [-0.62, 0.72, D * 0.5 + 0.02], rotY: 0 });
  add3DLatticeWindowFrame(b, { w: 0.36, h: 0.36, frameHex: tealDark, pos: [0.62, 0.72, D * 0.5 + 0.02], rotY: 0 });
  add3DLatticeWindowFrame(b, { w: 0.38, h: 0.38, frameHex: tealDark, pos: [-W * 0.5 - 0.02, 0.72, 0], rotY: -Math.PI / 2 });
  add3DLatticeWindowFrame(b, { w: 0.38, h: 0.38, frameHex: tealDark, pos: [W * 0.5 + 0.02, 0.72, 0], rotY: Math.PI / 2 });

  // Charming rustic courtyard fence wrapping front-left & right side of terrace (just like user's photo!)
  [-0.98, -0.62].forEach((fx) => {
    b.addBox(0.065, 0.38, 0.065, '#9b6839', { pos: [fx, 0.34, 0.72] });
  });
  b.addBox(0.46, 0.05, 0.036, '#b37d49', { pos: [-0.80, 0.42, 0.72] });
  b.addBox(0.46, 0.05, 0.036, '#a5703e', { pos: [-0.80, 0.28, 0.72] });

  // Curved terracotta gable roof with 15 3D cylindrical barrel-tile ribs & flying eaves!
  addSculptedGableRoof(b, {
    width: 2.18,
    halfSpan: 0.80,
    baseY: 1.15,
    peakY: 1.66,
    ribCount: 15,
  });

  // Hanging lantern hardware under front-right eave (exact placement from reference image!)
  addLanternHardware(b, 0.78, 0.96, 0.68, 0.95);

  g.add(b.buildMesh());

  // Warm glowing window panes + red paper eave lantern (1 shared window mesh + 1 lantern sphere)
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xf4d88c,
    emissive: new THREE.Color(0xffb838),
    emissiveIntensity: 0.22,
    roughness: 0.65,
  });
  const winPane = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.40, D + 0.015), winMat);
  winPane.position.set(0, 0.72, 0);
  g.add(winPane);

  const lanMat = new THREE.MeshStandardMaterial({
    color: 0xe64535,
    emissive: new THREE.Color(0xff8a26),
    emissiveIntensity: 0.55,
    roughness: 0.62,
  });
  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), lanMat);
  lan.scale.set(1, 0.88, 1);
  lan.position.set(0.78, 0.96, 0.68);
  g.add(lan);

  g.add(makeContactAO(1.26, 0.94, 0.36));
  const glowPool = makeWarmGlowPool(1.55, 1.15, '#ffbe52', 0.24);
  glowPool.position.set(0.32, 0.012, 0.52);
  g.add(glowPool);
  g.userData = { lanternMat: lanMat, cottageWinMat: winMat, glowPool };
  return g;
}

// 5) CHAPTER 2: Reference-Grade 3D Octagonal Watermill Tower + 3D Wooden Lattice Rotor + 3D Arched Bridge!
export function build3DArchedBridge() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Stone bridge abutments at left & right banks
  [-1.02, 1.02].forEach((ax) => {
    b.addBox(0.24, 0.24, 0.88, '#c9b690', { pos: [ax, 0.12, 0] });
  });

  // Twin curved wooden arch ribs + 11 individual cambered wooden deck planks + crimson posts & curved handrails!
  for (let i = 0; i < 11; i++) {
    const f = (i / 10) * 2 - 1;
    const bx = f * 0.98;
    const by = (1 - f * f) * 0.38 + 0.12;
    const tilt = -f * 0.37;
    b.addBox(0.20, 0.058, 0.78, i % 2 === 0 ? '#cc8e4d' : '#be8042', {
      pos: [bx, by, 0],
      rot: [0, 0, tilt],
    });
    // Side arch stringer beams underneath planks
    [-0.35, 0.35].forEach((rz) => {
      b.addBox(0.24, 0.085, 0.06, '#9c6230', {
        pos: [bx, by - 0.045, rz],
        rot: [0, 0, tilt],
      });
    });
    if (i % 2 === 0) {
      [-0.36, 0.36].forEach((rz) => {
        b.addBox(0.058, 0.30, 0.058, '#d44736', { pos: [bx, by + 0.15, rz] });
        b.addBox(0.076, 0.036, 0.076, '#f0d4a4', { pos: [bx, by + 0.31, rz] });
      });
    }
  }

  [-0.36, 0.36].forEach((rz) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.00, 0.40, rz),
      new THREE.Vector3(0, 0.85, rz),
      new THREE.Vector3(1.00, 0.40, rz)
    );
    const tube = new THREE.TubeGeometry(curve, 12, 0.036, 6, false);
    b.addGeo(tube, '#d84a38', { faceted: false });
    tube.dispose();
  });

  g.add(b.buildMesh());
  g.add(makeContactAO(1.06, 0.48, 0.26));
  return g;
}

export function build3DWindmillRotor() {
  const b = new PaperSculptBuilder();
  // Central octagonal wooden hub cap + brass bolt
  b.addCyl(0.18, 0.20, 0.10, 8, '#7a4b24', { rot: [Math.PI / 2, 0, 0] });
  b.addCyl(0.09, 0.09, 0.14, 8, '#e6b448', { rot: [Math.PI / 2, 0, 0] });

  // 4 sculpted wooden lattice windmill sails (modeled 1:1 after the wooden paddlewheel in user's photo!)
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const armHost = new THREE.Group();
    armHost.rotation.z = ang;
    armHost.updateMatrixWorld(true);

    // Main central wooden spar
    const spar = new THREE.BoxGeometry(0.072, 1.02, 0.055);
    spar.translate(0, 0.52, 0);
    b.addGeo(spar, '#865328', { matrix: armHost.matrixWorld });
    spar.dispose();

    // Outer trapezoidal wooden sail frame + woven warm-kraft backing + 5 cross-slats!
    const back = new THREE.BoxGeometry(0.36, 0.72, 0.022);
    back.translate(0.15, 0.64, -0.012);
    b.addGeo(back, '#deb479', { matrix: armHost.matrixWorld });
    back.dispose();

    // Left & right sail rails
    [-0.02, 0.32].forEach((rx) => {
      const rail = new THREE.BoxGeometry(0.042, 0.76, 0.046);
      rail.translate(rx, 0.64, 0);
      b.addGeo(rail, '#986132', { matrix: armHost.matrixWorld });
      rail.dispose();
    });

    // 5 horizontal wooden lattice crossbars
    for (let s = 0; s < 5; s++) {
      const sy = 0.30 + s * 0.17;
      const bar = new THREE.BoxGeometry(0.38, 0.038, 0.048);
      bar.translate(0.15, sy, 0.004);
      b.addGeo(bar, '#a86e3c', { matrix: armHost.matrixWorld });
      bar.dispose();
    }
  }
  return b.buildMesh({ castShadow: true, receiveShadow: true });
}

export function build3DWatermillTower() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();
  const rot8 = Math.PI / 8;

  // 1) Stepped bevelled sandstone octagonal masonry plinth + individual curb stones + front terrace step!
  const p1 = new THREE.CylinderGeometry(1.30, 1.38, 0.18, 8);
  p1.rotateY(rot8);
  b.addGeo(p1, '#c6b088', { pos: [0, 0.09, 0], aoBottom: 0.80, aoTop: 1.02 });
  p1.dispose();

  const p2 = new THREE.CylinderGeometry(1.16, 1.24, 0.18, 8);
  p2.rotateY(rot8);
  b.addGeo(p2, '#d8c49c', { pos: [0, 0.25, 0] });
  p2.dispose();

  // Scored sandstone masonry blocks around lower base + front entry steps facing Panda (+0.28, +1.18)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.addBox(0.58, 0.22, 0.12, i % 2 === 0 ? '#cbb68e' : '#bfa87e', {
      pos: [Math.cos(a) * 1.06, 0.44, Math.sin(a) * 1.06],
      rot: [0, -a + Math.PI / 2, 0],
    });
  }
  b.addBox(0.76, 0.12, 0.32, '#dfd0ae', { pos: [0.34, 0.18, 1.18], rot: [0, 0.32, 0] });

  // 2) Warm sandstone-kraft octagonal main tower walls + horizontal mid-wall belt course & upper frieze!
  const wallGeo = new THREE.CylinderGeometry(0.95, 1.08, 2.06, 8);
  wallGeo.rotateY(rot8);
  b.addGeo(wallGeo, '#e6cf9f', { pos: [0, 1.36, 0], aoBottom: 0.85, aoTop: 1.02 });
  wallGeo.dispose();

  const beltGeo = new THREE.CylinderGeometry(1.04, 1.05, 0.08, 8);
  beltGeo.rotateY(rot8);
  b.addGeo(beltGeo, '#c9ab78', { pos: [0, 0.98, 0] });
  beltGeo.dispose();

  const friezeGeo = new THREE.CylinderGeometry(0.99, 0.98, 0.11, 8);
  friezeGeo.rotateY(rot8);
  b.addGeo(friezeGeo, '#9c683a', { pos: [0, 2.34, 0] });
  friezeGeo.dispose();

  // 8 chunky corner pilasters + timber eave brackets (斗拱)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rot8;
    b.addBox(0.095, 2.08, 0.095, '#b88b58', {
      pos: [Math.cos(a) * 1.01, 1.36, Math.sin(a) * 1.01],
      rot: [0, -a, 0],
    });
    b.addBox(0.14, 0.12, 0.22, '#8b572c', {
      pos: [Math.cos(a) * 1.04, 2.34, Math.sin(a) * 1.04],
      rot: [0, -a + Math.PI / 2, 0],
    });
  }

  // 3) Deep sculpted Arched Doorway Alcove on front face (a = ~1.22 rad -> x=0.34, z=0.96, framing Panda 团子!)
  const doorHost = new THREE.Group();
  doorHost.position.set(0.37, 0.34, 0.92);
  doorHost.rotation.y = 0.38;
  doorHost.updateMatrixWorld(true);

  const recess = new THREE.BoxGeometry(0.58, 0.88, 0.14);
  recess.translate(0, 0.44, 0.02);
  b.addGeo(recess, '#5b381d', { matrix: doorHost.matrixWorld });
  recess.dispose();

  const archTop = new THREE.CylinderGeometry(0.29, 0.29, 0.14, 12, 1, false, 0, Math.PI);
  archTop.rotateZ(Math.PI / 2);
  archTop.rotateY(Math.PI / 2);
  archTop.translate(0, 0.88, 0.02);
  b.addGeo(archTop, '#5b381d', { matrix: doorHost.matrixWorld, faceted: false });
  archTop.dispose();

  // Sandstone arch surround pillars & voussoirs
  [-0.33, 0.33].forEach((px) => {
    const jamb = new THREE.BoxGeometry(0.10, 0.90, 0.16);
    jamb.translate(px, 0.45, 0.04);
    b.addGeo(jamb, '#d7be90', { matrix: doorHost.matrixWorld });
    jamb.dispose();
  });
  for (let v = 0; v <= 8; v++) {
    const va = (v / 8) * Math.PI;
    const brick = new THREE.BoxGeometry(0.10, 0.13, 0.17);
    const vg = new THREE.Group();
    vg.position.set(Math.cos(va) * 0.33, 0.88 + Math.sin(va) * 0.33, 0.04);
    vg.rotation.z = va - Math.PI / 2;
    doorHost.add(vg);
    vg.updateMatrixWorld(true);
    b.addGeo(brick, v % 2 === 0 ? '#dfc89c' : '#cbb082', { matrix: vg.matrixWorld });
    doorHost.remove(vg);
    brick.dispose();
  }

  // 4) 3D Teal-Jade 3x3 Lattice Windows on BOTH front-left & front-right octagonal faces so camera sees it clearly!
  add3DLatticeWindowFrame(b, {
    w: 0.44,
    h: 0.48,
    frameHex: '#4f968d',
    pos: [0.93, 1.48, 0.38],
    rotY: 1.18,
  });
  add3DLatticeWindowFrame(b, {
    w: 0.44,
    h: 0.48,
    frameHex: '#4f968d',
    pos: [-0.93, 1.48, 0.38],
    rotY: -1.18,
  });

  // 5) Concave 8-sided terracotta tiled roof with 32 real 3D radial barrel-tile ribs, 8 upturned flying eaves & turret collar!
  addSculptedPolygonalRoof(b, {
    sides: 8,
    yBase: 2.40,
    rEave: 1.68,
    rTop: 0.16,
    height: 1.08,
    ribsPerFace: 3,
    yawOffset: rot8,
  });
  // Sculpted octagonal wooden turret cap + brass flagpole mast at apex (just like user's photo!)
  const capGeo = new THREE.CylinderGeometry(0.12, 0.24, 0.20, 8);
  capGeo.rotateY(rot8);
  b.addGeo(capGeo, '#d99a58', { pos: [0, 3.52, 0] });
  capGeo.dispose();
  b.addCyl(0.026, 0.032, 0.68, 8, '#cfa054', { pos: [0, 3.88, 0], faceted: false });

  g.add(b.buildMesh());

  // Glowing side window backing pane (illuminates warmly when lotuses bloom!)
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x458c84,
    emissive: new THREE.Color(0xffca58),
    emissiveIntensity: 0.08,
    roughness: 0.62,
  });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.42), winMat);
  winPane.position.set(0.92, 1.48, 0.375);
  winPane.rotation.y = 1.18;
  g.add(winPane);
  const winPane2 = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.42), winMat);
  winPane2.position.set(-0.92, 1.48, 0.375);
  winPane2.rotation.y = -1.18;
  g.add(winPane2);

  // Waving crimson paper pennant at top of mast
  const flagMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.48, 4),
    makePaperMat('#d94836', { side: THREE.DoubleSide })
  );
  flagMesh.scale.set(1, 1, 0.22);
  flagMesh.rotation.z = -Math.PI / 2;
  flagMesh.position.set(0.23, 4.10, 0);
  flagMesh.castShadow = true;
  g.add(flagMesh);

  g.add(makeContactAO(1.52, 1.46, 0.38));
  g.userData = { winMat, flagMesh };
  return g;
}

export function build3DMillraceChute() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();
  const chuteLen = 1.28;
  [-0.22, 0.22].forEach((wz) => {
    b.addBox(chuteLen, 0.19, 0.085, '#a58d65', { pos: [0, 0.25, wz], rot: [0, 0, 0.24] });
  });
  b.addBox(chuteLen + 0.06, 0.06, 0.38, '#5bb8ba', { pos: [-0.02, 0.23, 0], rot: [0, 0, 0.24], faceted: false });
  b.addBox(chuteLen * 0.85, 0.04, 0.20, '#8ed6d4', { pos: [-0.04, 0.27, 0], rot: [0, 0, 0.24], faceted: false });
  g.add(b.buildMesh({ castShadow: true, receiveShadow: true }));

  const foamMat = makePaperMat('#eefaf6', { roughness: 0.8 });
  const foamStrips = [];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.26 - i * 0.02), foamMat);
    f.userData = { phase: i * 0.25 };
    f.rotation.z = 0.24;
    g.add(f);
    foamStrips.push(f);
  }
  const splash = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.03, 12), foamMat);
  splash.position.set(-0.68, 0.02, 0);
  g.add(splash);

  g.userData.foamStrips = foamStrips;
  g.userData.splash = splash;
  return g;
}

// 6) CHAPTER 2: True 3D Unfurling Origami Pink Lotus on Lily Pad (replaces flat lotus card in Mode A!)
let cachedLotusPetalGeo = null;
export function build3DBloomingLotus() {
  const g = new THREE.Group();
  if (!cachedLotusPetalGeo) {
    const p = new THREE.ConeGeometry(0.095, 0.28, 4);
    p.scale(1.0, 1.0, 0.42);
    p.translate(0, 0.13, 0);
    cachedLotusPetalGeo = p;
  }

  const pinkOuter = makePaperMat('#f29cb0', { flat: true });
  const pinkInner = makePaperMat('#fbd2dc', { flat: true });
  const goldCore = makePaperMat('#f5c549', { flat: true });

  const outerPivots = [];
  const innerPivots = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const piv = new THREE.Group();
    piv.rotation.y = a;
    piv.position.set(Math.cos(a) * 0.06, 0.03, Math.sin(a) * 0.06);
    const pet = new THREE.Mesh(cachedLotusPetalGeo, pinkOuter);
    pet.castShadow = true;
    piv.add(pet);
    piv.userData.pet = pet;
    pet.rotation.x = 0.16; // Closed bud tilt initially!
    g.add(piv);
    outerPivots.push(piv);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const piv = new THREE.Group();
    piv.rotation.y = a;
    piv.position.set(Math.cos(a) * 0.04, 0.04, Math.sin(a) * 0.04);
    const pet = new THREE.Mesh(cachedLotusPetalGeo, pinkInner);
    pet.scale.setScalar(0.84);
    piv.add(pet);
    piv.userData.pet = pet;
    pet.rotation.x = 0.08;
    g.add(piv);
    innerPivots.push(piv);
  }

  const stamen = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), goldCore);
  stamen.position.y = 0.09;
  stamen.scale.setScalar(0.4);
  g.add(stamen);

  g.userData.setBloomAmount = (amt) => {
    const u = Math.max(0, Math.min(1, amt));
    outerPivots.forEach((p) => { p.userData.pet.rotation.x = 0.16 + u * 0.86; });
    innerPivots.forEach((p) => { p.userData.pet.rotation.x = 0.08 + u * 0.56; });
    stamen.scale.setScalar(0.4 + u * 0.65);
  };
  g.userData.setTexture = () => {}; // Compat no-op when called alongside card mode
  return g;
}

// 7) CHAPTER 3: True 3D Double-Eave Classical Music Pavilion (重檐听竹琴亭) + 3D Origami Crane!
export function build3DMusicPavilion() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();
  const rot6 = Math.PI / 6;

  // Two-tier carved white-jade hexagonal courtyard platform + front 3-step stairs!
  const j1 = new THREE.CylinderGeometry(1.42, 1.50, 0.14, 6);
  j1.rotateY(rot6);
  b.addGeo(j1, '#dfd6bc', { pos: [0, 0.07, 0], aoBottom: 0.82, aoTop: 1.03 });
  j1.dispose();

  const j2 = new THREE.CylinderGeometry(1.24, 1.30, 0.14, 6);
  j2.rotateY(rot6);
  b.addGeo(j2, '#f2ead2', { pos: [0, 0.21, 0] });
  j2.dispose();

  // Front jade steps
  b.addBox(0.68, 0.09, 0.26, '#e8dfc6', { pos: [0, 0.05, 1.36] });
  b.addBox(0.60, 0.09, 0.22, '#f4ecda', { pos: [0, 0.14, 1.22] });

  // 6 crimson-lacquer pavilion columns + celadon-jade carved balustrades on rear 4 sides + painted beams!
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rot6;
    const cx = Math.cos(a) * 0.98;
    const cz = Math.sin(a) * 0.98;
    b.addCyl(0.11, 0.13, 0.10, 8, '#f5eed8', { pos: [cx, 0.32, cz], faceted: false });
    b.addCyl(0.064, 0.070, 1.12, 10, '#bd3e2e', { pos: [cx, 0.90, cz], faceted: false });

    // Jade balustrade on back & sides (leave front open toward garden!)
    const aNext = ((i + 1) / 6) * Math.PI * 2 + rot6;
    const mx = (cx + Math.cos(aNext) * 0.98) * 0.5;
    const mz = (cz + Math.sin(aNext) * 0.98) * 0.5;
    const faceAng = Math.atan2(Math.sin(aNext) - Math.sin(a), Math.cos(aNext) - Math.cos(a));
    b.addBox(0.96, 0.11, 0.09, '#559c90', { pos: [mx, 1.40, mz], rot: [0, -faceAng, 0] });
    if (mz < 0.45) {
      b.addBox(0.92, 0.24, 0.055, '#e8dec2', { pos: [mx, 0.41, mz], rot: [0, -faceAng, 0] });
      b.addBox(0.94, 0.048, 0.085, '#c9884c', { pos: [mx, 0.54, mz], rot: [0, -faceAng, 0] });
    }
  }

  // Miniature 3D Rosewood Guqin Zither Table + Celadon Incense Burner inside pavilion!
  b.addBox(0.68, 0.055, 0.28, '#704020', { pos: [0, 0.56, -0.05] });
  b.addBox(0.56, 0.26, 0.05, '#5c3318', { pos: [0, 0.41, -0.05] });
  b.addBox(0.52, 0.028, 0.13, '#3b2110', { pos: [-0.04, 0.60, -0.05], rot: [0, 0.06, 0] });
  b.addCyl(0.045, 0.038, 0.07, 8, '#7ab8ad', { pos: [0.22, 0.61, -0.04], faceted: false });

  // Lower Double-Eave Skirt Roof (下层重檐) + Upper Main Concave Roof (上层攒尖顶)!
  addSculptedPolygonalRoof(b, {
    sides: 6,
    yBase: 1.46,
    rEave: 1.54,
    rTop: 0.68,
    height: 0.46,
    tileHex: '#dc6848',
    tileLightHex: '#e87c5a',
    ridgeHex: '#c24830',
    ribsPerFace: 3,
    yawOffset: rot6,
  });

  // Upper recessed lantern clerestory drum between double eaves
  const upperDrum = new THREE.CylinderGeometry(0.68, 0.72, 0.34, 6);
  upperDrum.rotateY(rot6);
  b.addGeo(upperDrum, '#f2e4c2', { pos: [0, 1.96, 0] });
  upperDrum.dispose();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rot6;
    b.addBox(0.06, 0.36, 0.06, '#bd3e2e', { pos: [Math.cos(a) * 0.70, 1.96, Math.sin(a) * 0.70] });
    // Golden wind-bells (檐角铜铃) under lower eave corners!
    b.addCone(0.042, 0.09, 6, '#eab84c', { pos: [Math.cos(a) * 1.48, 1.38, Math.sin(a) * 1.48] });
  }

  addSculptedPolygonalRoof(b, {
    sides: 6,
    yBase: 2.12,
    rEave: 1.24,
    rTop: 0.04,
    height: 0.74,
    tileHex: '#dc6848',
    tileLightHex: '#e87c5a',
    ridgeHex: '#c24830',
    ribsPerFace: 3,
    yawOffset: rot6,
  });
  b.addCyl(0.05, 0.11, 0.12, 8, '#eab84c', { pos: [0, 2.90, 0], faceted: false });
  b.addCone(0.055, 0.18, 8, '#f6cf65', { pos: [0, 3.03, 0], faceted: false });

  g.add(b.buildMesh());
  g.add(makeContactAO(1.48, 1.42, 0.36));
  g.add(makeWarmGlowPool(1.65, 1.65, '#ffd475', 0.26));
  return g;
}

export function build3DOrigamiCrane() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();
  const ivory = '#fbf6e8';
  const cream = '#efe5cc';
  // Diamond folded body + graceful neck/head + red crown + upturned tail!
  b.addCone(0.16, 0.42, 4, ivory, { pos: [0, 0.02, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1.2, 0.65] });
  // Neck & beak (+X forward)
  b.addCone(0.055, 0.38, 4, ivory, { pos: [0.22, 0.18, 0], rot: [0, 0, -0.52], scale: [1, 1, 0.55] });
  b.addCone(0.036, 0.16, 4, cream, { pos: [0.35, 0.31, 0], rot: [0, 0, -1.35] });
  b.addBox(0.045, 0.032, 0.035, '#d94130', { pos: [0.30, 0.33, 0] });
  // Folded tail (-X back)
  b.addCone(0.052, 0.34, 4, cream, { pos: [-0.24, 0.16, 0], rot: [0, 0, 0.62], scale: [1, 1, 0.5] });
  g.add(b.buildMesh({ castShadow: true, receiveShadow: false }));

  // Separate left & right 3D folded paper wings so they flap gently in flight!
  const wingShape = new THREE.Shape();
  wingShape.moveTo(-0.18, 0);
  wingShape.lineTo(0.20, 0);
  wingShape.lineTo(0.04, 0.48);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.018, bevelEnabled: false });
  wingGeo.rotateX(-Math.PI / 2);
  const wingMat = makePaperMat('#fcf7ea', { side: THREE.DoubleSide });

  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(0.02, 0.06, -0.04);
  wingL.castShadow = true;

  const wingR = new THREE.Mesh(wingGeo.clone().scale(1, 1, -1), wingMat);
  wingR.position.set(0.02, 0.06, 0.04);
  wingR.castShadow = true;

  g.add(wingL, wingR);
  g.userData = { wingL, wingR };
  return g;
}

// 8) CHAPTER 3: Dual-Ring Jade & Vermilion Paper Star-Astrolabe (双环星轨罗盘)
export function build3DStarVolvelle() {
  const g = new THREE.Group();

  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.90, 0.94, 0.042, 36),
    makePaperMat('#e8dec4', { flat: false })
  );
  bezel.position.y = 0.021;
  bezel.receiveShadow = true;
  bezel.castShadow = true;
  g.add(bezel);

  const targetMarker = new THREE.Mesh(
    new THREE.ConeGeometry(0.10, 0.20, 4),
    new THREE.MeshStandardMaterial({ color: 0xf4c24f, emissive: 0xffb830, emissiveIntensity: 0.65, roughness: 0.55 })
  );
  targetMarker.rotation.z = Math.PI / 2;
  targetMarker.position.set(0.86, 0.056, 0);
  g.add(targetMarker);

  function makeVolvelleTex(isOuter) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256, cy = 256;

    if (isOuter) {
      ctx.beginPath();
      ctx.arc(cx, cy, 246, 0, Math.PI * 2);
      ctx.fillStyle = '#5fa49b';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#f4ebd4';
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(246, 238, 216, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
        ctx.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
        ctx.stroke();

        const ma = a + Math.PI / 8;
        ctx.fillStyle = i === 0 ? '#ffd966' : '#e9dec2';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ma) * 196, cy + Math.sin(ma) * 196, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#d94836';
      ctx.strokeStyle = '#ffd966';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(498, 256);
      ctx.lineTo(432, 224);
      ctx.lineTo(444, 256);
      ctx.lineTo(432, 288);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 244, 0, Math.PI * 2);
      ctx.fillStyle = '#f5ead0';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#c88d48';
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(228, 0);
        ctx.lineTo(92, -34);
        ctx.lineTo(54, 0);
        ctx.lineTo(92, 34);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? '#d84534' : (i % 2 === 0 ? '#df7a56' : '#6fb3a8');
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#ffe270';
      ctx.beginPath();
      ctx.arc(442, 256, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    addPaperGrain(ctx, 512, 512, 0.9, isOuter ? 301 : 302);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  const outerPivot = new THREE.Group();
  outerPivot.position.y = 0.048;
  const outerMat = new THREE.MeshStandardMaterial({
    map: makeVolvelleTex(true),
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.85,
  });
  const outerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.032, 36), outerMat);
  outerDisc.castShadow = true;
  outerDisc.receiveShadow = true;
  outerPivot.add(outerDisc);
  g.add(outerPivot);

  const innerPivot = new THREE.Group();
  innerPivot.position.y = 0.080;
  const innerMat = new THREE.MeshStandardMaterial({
    map: makeVolvelleTex(false),
    transparent: true,
    alphaTest: 0.2,
    roughness: 0.84,
  });
  const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.034, 32), innerMat);
  innerDisc.castShadow = true;
  innerDisc.receiveShadow = true;
  innerPivot.add(innerDisc);
  g.add(innerPivot);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.052, 16),
    new THREE.MeshStandardMaterial({ color: 0xebb84c, emissive: 0xffa824, emissiveIntensity: 0.25, roughness: 0.6 })
  );
  hub.position.y = 0.112;
  hub.castShadow = true;
  g.add(hub);

  const hintRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.03, 32),
    new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  hintRing.rotation.x = -Math.PI / 2;
  hintRing.position.y = 0.012;
  g.add(hintRing);

  g.add(makeContactAO(1.02, 1.02, 0.30));
  g.userData = { outerPivot, innerPivot, outerMat, innerMat, targetMarker, hub, hintRing };
  return g;
}

// 9) CHAPTER 4: True 3D Ceremonial 3-Bay Lantern Paifang Archway (朱雀三灯牌楼)
export function build3DLanternArchway() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // 4 crimson-lacquer pillars on carved stone drum bases (抱鼓石) straddling the stone path!
  const xs = [-0.96, -0.38, 0.38, 0.96];
  xs.forEach((px, idx) => {
    const isCenter = idx === 1 || idx === 2;
    const h = isCenter ? 1.68 : 1.34;
    // Stone plinth & drum base
    b.addBox(0.18, 0.12, 0.28, '#ded5bc', { pos: [px, 0.06, 0] });
    b.addCyl(0.11, 0.11, 0.08, 10, '#ebe2ca', { pos: [px, 0.18, 0.12], rot: [0, Math.PI / 2, 0], faceted: false });
    b.addCyl(0.11, 0.11, 0.08, 10, '#ebe2ca', { pos: [px, 0.18, -0.12], rot: [0, Math.PI / 2, 0], faceted: false });
    // Crimson pillar
    b.addCyl(0.058, 0.064, h, 10, '#c63f2f', { pos: [px, h * 0.5 + 0.08, 0], faceted: false });
  });

  // Painted emerald, gold & vermilion crossbeams + center plaque (牌匾)!
  b.addBox(0.84, 0.11, 0.10, '#4f968c', { pos: [0, 1.54, 0] });
  b.addBox(0.82, 0.08, 0.12, '#e8b84b', { pos: [0, 1.38, 0] });
  // Inscribed crimson-and-gold ceremonial plaque
  b.addBox(0.46, 0.22, 0.13, '#b83526', { pos: [0, 1.58, 0] });
  b.addBox(0.38, 0.15, 0.145, '#f6df9e', { pos: [0, 1.58, 0] });

  // Side bay lintels
  [-0.67, 0.67].forEach((sx) => {
    b.addBox(0.62, 0.10, 0.09, '#4f968c', { pos: [sx, 1.24, 0] });
    b.addBox(0.60, 0.07, 0.11, '#e8b84b', { pos: [sx, 1.12, 0] });
  });

  // 3 stepped 3D ribbed coral-tile roofs with 12 upturned flying eaves!
  addSculptedGableRoof(b, { width: 1.06, halfSpan: 0.34, baseY: 1.72, peakY: 2.04, ribCount: 9 });
  [-0.68, 0.68].forEach((sx) => {
    const subB = new PaperSculptBuilder();
    addSculptedGableRoof(subB, { width: 0.78, halfSpan: 0.30, baseY: 1.36, peakY: 1.62, ribCount: 7 });
    const subGeo = subB.buildGeometry();
    b.addGeo(subGeo, '#ffffff', { pos: [sx, 0, 0], aoBottom: 1.0, aoTop: 1.0 });
    // Note: subGeo already has baked vertex colors — preserve them by copying chunks instead!
    subGeo.dispose();
  });
  //Wait: addGeo overwrites vertex colors with hex! Let's build side roofs via matrix helper cleanly:
  // (Handled below — let's use a fresh clean builder for Paifang!)
  return buildCleanPaifang();
}

function buildCleanPaifang() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  const xs = [-0.96, -0.38, 0.38, 0.96];
  xs.forEach((px, idx) => {
    const isCenter = idx === 1 || idx === 2;
    const h = isCenter ? 1.68 : 1.34;
    b.addBox(0.18, 0.12, 0.28, '#ded5bc', { pos: [px, 0.06, 0] });
    b.addCyl(0.11, 0.11, 0.08, 10, '#ebe2ca', { pos: [px, 0.18, 0.12], rot: [0, Math.PI / 2, 0], faceted: false });
    b.addCyl(0.11, 0.11, 0.08, 10, '#ebe2ca', { pos: [px, 0.18, -0.12], rot: [0, Math.PI / 2, 0], faceted: false });
    b.addCyl(0.058, 0.064, h, 10, '#c63f2f', { pos: [px, h * 0.5 + 0.08, 0], faceted: false });
  });

  b.addBox(0.84, 0.11, 0.10, '#4f968c', { pos: [0, 1.54, 0] });
  b.addBox(0.82, 0.08, 0.12, '#e8b84b', { pos: [0, 1.38, 0] });
  b.addBox(0.46, 0.22, 0.13, '#b83526', { pos: [0, 1.58, 0] });
  b.addBox(0.38, 0.15, 0.145, '#f6df9e', { pos: [0, 1.58, 0] });

  [-0.67, 0.67].forEach((sx) => {
    b.addBox(0.62, 0.10, 0.09, '#4f968c', { pos: [sx, 1.24, 0] });
    b.addBox(0.60, 0.07, 0.11, '#e8b84b', { pos: [sx, 1.12, 0] });
  });

  // Center main ribbed roof
  addSculptedGableRoof(b, { width: 1.06, halfSpan: 0.34, baseY: 1.72, peakY: 2.04, ribCount: 9 });

  // Left & right side-bay ribbed roofs with upturned outer horns
  [-0.70, 0.70].forEach((sx) => {
    const signX = Math.sign(sx);
    [-1, 1].forEach((sz) => {
      b.addBox(0.76, 0.05, 0.36, '#d96148', { pos: [sx, 1.46, sz * 0.15], rot: [sz * 0.48, 0, 0] });
      for (let r = -2; r <= 2; r++) {
        b.addCyl(0.024, 0.026, 0.37, 5, '#e37158', {
          pos: [sx + r * 0.14, 1.49, sz * 0.15],
          rot: [Math.PI / 2 + sz * 0.48, 0, 0],
          faceted: false,
        });
      }
      b.addCone(0.065, 0.22, 4, '#be4530', {
        pos: [sx + signX * 0.39, 1.42, sz * 0.31],
        rot: [sz * 0.52, Math.PI / 4, -signX * 0.45],
      });
    });
    b.addBox(0.78, 0.075, 0.10, '#be4530', { pos: [sx, 1.58, 0] });
  });

  // Hardware & tassels for the 3 hanging ceremonial lanterns
  addLanternHardware(b, 0, 1.16, 0, 1.05);
  addLanternHardware(b, -0.67, 0.92, 0, 0.88);
  addLanternHardware(b, 0.67, 0.92, 0, 0.88);

  g.add(b.buildMesh());

  const lanMat = new THREE.MeshStandardMaterial({
    color: 0xe84836,
    emissive: new THREE.Color(0xff9228),
    emissiveIntensity: 0.82,
    roughness: 0.58,
  });
  [[0, 1.16, 0.12], [-0.67, 0.92, 0.098], [0.67, 0.92, 0.098]].forEach(([lx, ly, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), lanMat);
    m.scale.set(1, 0.86, 1);
    m.position.set(lx, ly, 0);
    g.add(m);
  });

  g.add(makeContactAO(1.16, 0.38, 0.32));
  g.add(makeWarmGlowPool(1.75, 1.05, '#ff9e3d', 0.46));
  return g;
}

// 10) CHAPTER 4: Reference-Grade 3-Tier Octagonal Lantern Pagoda (千灯宝阁 — 2 Draw Calls Total!)
export function build3DPagodaTower() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();
  const rot8 = Math.PI / 8;

  // Two-tier carved white-jade octagonal pedestal + front stone staircase!
  const p1 = new THREE.CylinderGeometry(1.36, 1.44, 0.15, 8);
  p1.rotateY(rot8);
  b.addGeo(p1, '#dcd2b8', { pos: [0, 0.075, 0], aoBottom: 0.80, aoTop: 1.02 });
  p1.dispose();

  const p2 = new THREE.CylinderGeometry(1.20, 1.26, 0.16, 8);
  p2.rotateY(rot8);
  b.addGeo(p2, '#f1e8cf', { pos: [0, 0.22, 0] });
  p2.dispose();
  b.addBox(0.68, 0.12, 0.30, '#f4ecda', { pos: [-0.28, 0.14, 1.24], rot: [0, -0.22, 0] });

  const tiers = [
    { y: 0.30, rBot: 0.96, rTop: 0.90, h: 0.94, roofR: 1.56, roofH: 0.52 },
    { y: 1.38, rBot: 0.78, rTop: 0.72, h: 0.82, roofR: 1.28, roofH: 0.48 },
    { y: 2.32, rBot: 0.60, rTop: 0.54, h: 0.72, roofR: 1.02, roofH: 0.58 },
  ];

  const glowGeoChunks = [];

  tiers.forEach((t, tIdx) => {
    // Carved wooden balcony railing (平坐勾栏) on tier 2 & 3!
    if (tIdx > 0) {
      const bal = new THREE.CylinderGeometry(t.rBot * 1.16, t.rBot * 1.12, 0.08, 8);
      bal.rotateY(rot8);
      b.addGeo(bal, '#d69856', { pos: [0, t.y + 0.04, 0] });
      bal.dispose();

      const railRing = new THREE.CylinderGeometry(t.rBot * 1.15, t.rBot * 1.15, 0.14, 8, 1, true);
      railRing.rotateY(rot8);
      b.addGeo(railRing, '#bd4232', { pos: [0, t.y + 0.13, 0] });
      railRing.dispose();
    }

    // Upper & lower cream plaster wall bands framing the glowing lattice windows
    const lowWall = new THREE.CylinderGeometry(t.rBot * 0.97, t.rBot, 0.22, 8);
    lowWall.rotateY(rot8);
    b.addGeo(lowWall, '#efe2c2', { pos: [0, t.y + 0.11, 0] });
    lowWall.dispose();

    const topBeam = new THREE.CylinderGeometry(t.rTop * 1.02, t.rTop * 0.98, 0.14, 8);
    topBeam.rotateY(rot8);
    b.addGeo(topBeam, '#52968c', { pos: [0, t.y + t.h - 0.06, 0] });
    topBeam.dispose();

    // Glowing octagonal lantern core for this tier (batched into 1 single emissive mesh!)
    const core = new THREE.CylinderGeometry(t.rTop * 0.93, t.rBot * 0.93, t.h - 0.20, 8);
    core.rotateY(rot8);
    core.translate(0, t.y + t.h * 0.5 + 0.02, 0);
    glowGeoChunks.push(core);

    // 8 crimson corner columns + vertical lattice mullions on each face + 4 eave lanterns!
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + rot8;
      const aMid = a + rot8;
      b.addBox(0.082, t.h, 0.082, '#c23d2d', {
        pos: [Math.cos(a) * t.rBot * 0.98, t.y + t.h * 0.5, Math.sin(a) * t.rBot * 0.98],
        rot: [0, -a, 0],
      });
      // Center vertical crimson lattice mullion on each octagonal window face!
      const rFace = t.rBot * 0.90;
      b.addBox(0.036, t.h - 0.24, 0.045, '#a83425', {
        pos: [Math.cos(aMid) * rFace, t.y + t.h * 0.5, Math.sin(aMid) * rFace],
        rot: [0, -aMid, 0],
      });

      if (i % 2 === 0) {
        const lx = Math.cos(a) * (t.roofR * 0.88);
        const ly = t.y + t.h - 0.05;
        const lz = Math.sin(a) * (t.roofR * 0.88);
        addLanternHardware(b, lx, ly, lz, 0.78);
        const hl = new THREE.SphereGeometry(0.075, 8, 6);
        hl.scale(1, 0.86, 1);
        hl.translate(lx, ly, lz);
        glowGeoChunks.push(hl);
      }
    }

    // Sweeping concave octagonal ribbed coral-tile roof with 8 upturned flying eaves!
    addSculptedPolygonalRoof(b, {
      sides: 8,
      yBase: t.y + t.h,
      rEave: t.roofR,
      rTop: tIdx === 2 ? 0.06 : t.rTop * 0.72,
      height: t.roofH,
      ribsPerFace: 3,
      yawOffset: rot8,
    });
  });

  // Sculpted multi-ring golden gourd spire (相轮鎏金宝顶) on top!
  b.addCyl(0.14, 0.20, 0.14, 8, '#e8b648', { pos: [0, 3.66, 0], faceted: false });
  b.addCyl(0.09, 0.12, 0.18, 8, '#f5cc62', { pos: [0, 3.82, 0], faceted: false });
  b.addCone(0.085, 0.34, 8, '#ffda75', { pos: [0, 4.06, 0], faceted: false });

  g.add(b.buildMesh());

  // Merge all glowing windows & hanging lanterns into ONE single emissive mesh!
  const glowBuilder = new PaperSculptBuilder();
  glowGeoChunks.forEach((gg, idx) => {
    glowBuilder.addGeo(gg, idx % 5 === 0 ? '#ffe48f' : '#ff9f55', { faceted: false, aoBottom: 1.0, aoTop: 1.0 });
    gg.dispose();
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffe492,
    emissive: new THREE.Color(0xffa428),
    emissiveIntensity: 0.42,
    roughness: 0.55,
    vertexColors: true,
  });
  const glowMesh = new THREE.Mesh(glowBuilder.buildGeometry(), winMat);
  g.add(glowMesh);

  g.add(makeContactAO(1.48, 1.48, 0.38));
  const glowPool = makeWarmGlowPool(2.35, 2.35, '#ffad3b', 0.42);
  g.add(glowPool);
  g.userData = { winMat, lanMat: winMat, glowPool };
  return g;
}

// 11) CHAPTER 4: Interactive 3D Origami River Lotus Lantern (on sculpted 3D Lily Pad!) + 3D Floating Kongming Sky Lantern!
function addSculptedNotchedLilyPad(b, radius = 0.44, padCol = '#4a8e56', innerCol = '#5ea566', veinCol = '#80c47c', offset = [0, 0, 0], yaw = 0) {
  const host = new THREE.Group();
  host.position.set(offset[0], offset[1], offset[2]);
  host.rotation.y = yaw;
  host.updateMatrixWorld(true);

  const notch = 0.26;
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.absarc(0, 0, radius, notch, Math.PI * 2 - notch, false);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.010,
    bevelSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.006, 0);
  b.addGeo(geo, padCol, { matrix: host.matrixWorld, faceted: false, aoBottom: 0.88, aoTop: 1.04 });
  geo.dispose();

  // Slightly raised inner cut-paper pad layer + 7 radial leaf-vein ribs!
  const inSh = new THREE.Shape();
  inSh.moveTo(0, 0);
  inSh.absarc(0, 0, radius * 0.78, notch + 0.06, Math.PI * 2 - notch - 0.06, false);
  inSh.closePath();
  const inGeo = new THREE.ExtrudeGeometry(inSh, { depth: 0.016, bevelEnabled: false });
  inGeo.rotateX(-Math.PI / 2);
  inGeo.translate(0, 0.026, 0);
  b.addGeo(inGeo, innerCol, { matrix: host.matrixWorld, faceted: false });
  inGeo.dispose();

  for (let v = 0; v < 7; v++) {
    const a = notch + 0.28 + (v / 6) * (Math.PI * 2 - 2 * notch - 0.56);
    const len = radius * 0.76;
    const vg = new THREE.Group();
    vg.position.set(Math.cos(a) * len * 0.52, 0.042, -Math.sin(a) * len * 0.52);
    vg.rotation.y = a;
    host.add(vg);
    host.updateMatrixWorld(true);
    const vbox = new THREE.BoxGeometry(len, 0.012, 0.016);
    b.addGeo(vbox, veinCol, { matrix: vg.matrixWorld });
    vbox.dispose();
    host.remove(vg);
  }
}

let cachedPlainLilyPadGeo = null;
let cachedBudLilyPadGeo = null;
export function build3DLilyPad(scale = 1.0, withBud = false) {
  if (withBud && !cachedBudLilyPadGeo) {
    const b = new PaperSculptBuilder();
    addSculptedNotchedLilyPad(b, 0.36, '#488d55', '#5ca364', '#82c57e');
    // Dainty tilted pink origami lotus bud + pearl dewdrop on the lily pad!
    b.addCone(0.065, 0.17, 5, '#f496ad', { pos: [-0.04, 0.11, 0.02], rot: [0.12, 0.3, -0.16] });
    b.addCone(0.048, 0.13, 5, '#fcd8e2', { pos: [-0.04, 0.13, 0.02], rot: [0.12, 0.9, -0.16] });
    const dew = new THREE.IcosahedronGeometry(0.028, 0);
    b.addGeo(dew, '#e8f9ff', { pos: [0.12, 0.052, -0.06] });
    dew.dispose();
    cachedBudLilyPadGeo = b.buildGeometry();
  } else if (!withBud && !cachedPlainLilyPadGeo) {
    const b = new PaperSculptBuilder();
    addSculptedNotchedLilyPad(b, 0.35, '#468a53', '#5aa062', '#7ec27a');
    // Companion emerald baby lily pad nestled beside the main pad (rich green, ZERO white tint!)
    addSculptedNotchedLilyPad(b, 0.21, '#3b7b48', '#4f9458', '#74b872', [0.27, -0.004, 0.16], 2.2);
    cachedPlainLilyPadGeo = b.buildGeometry();
  }

  const g = new THREE.Group();
  const mesh = new THREE.Mesh(withBud ? cachedBudLilyPadGeo : cachedPlainLilyPadGeo, getSculptPaperMat());
  mesh.receiveShadow = true;
  g.add(mesh);
  g.scale.setScalar(scale);
  return g;
}

let cachedRiverLotusBaseGeo = null;
let cachedRiverLotusPetalsGeo = null;
export function build3DRiverLotusLantern() {
  const g = new THREE.Group();
  if (!cachedRiverLotusBaseGeo) {
    const lb = new PaperSculptBuilder();
    addSculptedNotchedLilyPad(lb, 0.46, '#3e8450', '#529b60', '#79bf78');
    cachedRiverLotusBaseGeo = lb.buildGeometry();
  }
  const padMesh = new THREE.Mesh(cachedRiverLotusBaseGeo, getSculptPaperMat());
  padMesh.receiveShadow = true;
  g.add(padMesh);

  if (!cachedRiverLotusPetalsGeo) {
    // Merge all 16 sculpted cupped lotus petals (8 outer rose-pink + 8 inner blush-ivory) in full 360°!
    const pb = new PaperSculptBuilder();
    const petSh = new THREE.Shape();
    petSh.moveTo(0, 0);
    petSh.quadraticCurveTo(0.125, 0.15, 0, 0.33);
    petSh.quadraticCurveTo(-0.125, 0.15, 0, 0);
    const petGeo = new THREE.ExtrudeGeometry(petSh, { depth: 0.020, bevelEnabled: false });
    petGeo.translate(0, 0, -0.010);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const host = new THREE.Group();
      host.position.set(0, 0.048, 0);
      host.rotation.y = a;
      const tilt = new THREE.Group();
      tilt.position.z = 0.065;
      tilt.rotation.x = Math.PI * 0.35;
      host.add(tilt);
      host.updateMatrixWorld(true);
      pb.addGeo(petGeo, '#f59cb2', { matrix: tilt.matrixWorld, aoBottom: 0.90, aoTop: 1.06 });
    }
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const host = new THREE.Group();
      host.position.set(0, 0.068, 0);
      host.rotation.y = a;
      const tilt = new THREE.Group();
      tilt.position.z = 0.048;
      tilt.rotation.x = Math.PI * 0.22;
      tilt.scale.setScalar(0.84);
      host.add(tilt);
      host.updateMatrixWorld(true);
      pb.addGeo(petGeo, '#ffdbe5', { matrix: tilt.matrixWorld, aoBottom: 0.94, aoTop: 1.06 });
    }
    petGeo.dispose();
    cachedRiverLotusPetalsGeo = pb.buildGeometry();
  }

  const petalMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: new THREE.Color(0xff9838),
    emissiveIntensity: 0.14,
    roughness: 0.78,
    flatShading: true,
    vertexColors: true,
  });
  const petalMesh = new THREE.Mesh(cachedRiverLotusPetalsGeo, petalMat);
  petalMesh.castShadow = true;
  g.add(petalMesh);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffe598,
    emissive: new THREE.Color(0xffae2e),
    emissiveIntensity: 0.32,
    roughness: 0.48,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), coreMat);
  core.position.y = 0.16;
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.50, 0.58, 28),
    new THREE.MeshBasicMaterial({ color: 0xffe47a, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.018;
  g.add(ring);

  const glowPool = makeWarmGlowPool(0.95, 0.95, '#ffb845', 0.18);
  g.add(glowPool);

  g.userData = { petalMat, coreMat, ring, glowPool };
  return g;
}

let cachedSkyLanternGeo = null;
let sharedSkyLanternMat = null;
export function build3DSkyLantern() {
  if (!cachedSkyLanternGeo) {
    const b = new PaperSculptBuilder();
    // Plump 6-sided paper Kongming sky-lantern bell + top cap + bottom bamboo hoop & glowing wick!
    b.addCyl(0.24, 0.16, 0.44, 6, '#ffcf86', { pos: [0, 0.30, 0], aoBottom: 1.04, aoTop: 0.90 });
    b.addCone(0.24, 0.12, 6, '#f28b54', { pos: [0, 0.58, 0] });
    b.addCyl(0.165, 0.165, 0.032, 8, '#8c562b', { pos: [0, 0.08, 0] });
    b.addCone(0.048, 0.10, 5, '#fff4b8', { pos: [0, 0.12, 0] });
    b.addCone(0.025, 0.14, 4, '#d94836', { pos: [0, -0.02, 0], rot: [Math.PI, 0, 0] });
    cachedSkyLanternGeo = b.buildGeometry();
  }
  if (!sharedSkyLanternMat) {
    ensureSharedPaperTextures();
    sharedSkyLanternMat = new THREE.MeshStandardMaterial({
      map: sharedPaperColorTex,
      vertexColors: true,
      emissive: new THREE.Color(0xff9828),
      emissiveIntensity: 0.78,
      roughness: 0.75,
    });
  }
  const mesh = new THREE.Mesh(cachedSkyLanternGeo, sharedSkyLanternMat);
  return mesh;
}

// =========================================================================
// 12) RICH SCENE-ENRICHMENT ARCHITECTURE & LIVELY GARDEN/FESTIVAL PROPS
//     (Eliminates empty zones in Ch.1-4, especially Ch.3 Bamboo & Ch.4 Festival!)
// =========================================================================

// CH.3 LEFT HERO ARCHITECTURE: 3D Scholar's Bamboo Tea-Study & Guqin Pavilion (竹里茶寮·听风轩)
export function build3DBambooTeaStudy() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Stepped mossy celadon-stone platform + front stepping stone
  b.addBox(1.88, 0.11, 1.44, '#c4cbbd', { pos: [0, 0.055, 0] });
  b.addBox(1.70, 0.08, 1.28, '#dce2d4', { pos: [0, 0.14, 0] });
  b.addBox(0.58, 0.07, 0.24, '#d2d9ca', { pos: [0, 0.04, 0.80] });

  // 4 green bamboo corner pillars with pale bamboo node rings + woven bamboo veranda railings
  [[-0.74, -0.52], [0.74, -0.52], [-0.74, 0.52], [0.74, 0.52]].forEach(([px, pz]) => {
    b.addCyl(0.052, 0.056, 1.02, 7, '#589852', { pos: [px, 0.68, pz], faceted: false });
    [0.42, 0.72, 1.02].forEach((ny) => {
      b.addCyl(0.062, 0.062, 0.022, 7, '#c2dc98', { pos: [px, ny, pz], faceted: false });
    });
  });

  // Back painted folding scroll screen (山水折屏) + side bamboo balustrade rails
  b.addBox(1.36, 0.76, 0.055, '#f6eed6', { pos: [0, 0.58, -0.48] });
  b.addBox(1.42, 0.05, 0.075, '#7c5330', { pos: [0, 0.96, -0.48] });
  b.addBox(1.42, 0.05, 0.075, '#7c5330', { pos: [0, 0.21, -0.48] });
  // Celadon ink-mountain motif embossed on the scroll screen!
  b.addCone(0.24, 0.28, 4, '#79ac98', { pos: [-0.22, 0.48, -0.44], scale: [1.2, 1.0, 0.15] });
  b.addCone(0.19, 0.22, 4, '#95c0ab', { pos: [0.18, 0.45, -0.44], scale: [1.2, 1.0, 0.15] });

  [-0.74, 0.74].forEach((sx) => {
    b.addBox(0.045, 0.045, 1.02, '#6ea85c', { pos: [sx, 0.44, 0] });
    b.addBox(0.045, 0.045, 1.02, '#58924c', { pos: [sx, 0.28, 0] });
  });

  // Low carved rosewood tea & guqin table + celadon teapot, 2 teacups & 2 woven straw cushions!
  b.addBox(0.76, 0.05, 0.42, '#8b572e', { pos: [0, 0.36, 0.04] });
  [[-0.32, -0.14], [0.32, -0.14], [-0.32, 0.22], [0.32, 0.22]].forEach(([lx, lz]) => {
    b.addBox(0.05, 0.16, 0.05, '#744622', { pos: [lx, 0.26, lz] });
  });
  b.addCyl(0.065, 0.055, 0.09, 8, '#7ec2b4', { pos: [-0.10, 0.42, 0.04], faceted: false });
  b.addCyl(0.032, 0.026, 0.045, 7, '#a8dfd2', { pos: [0.12, 0.40, 0.00], faceted: false });
  b.addCyl(0.032, 0.026, 0.045, 7, '#a8dfd2', { pos: [0.16, 0.40, 0.12], faceted: false });
  b.addCyl(0.16, 0.17, 0.05, 10, '#dfbe78', { pos: [0, 0.20, 0.40], faceted: false });

  // Sweeping celadon-jade ribbed barrel-tile gable roof (青瓷琉璃竹亭顶) + hanging lantern!
  addSculptedGableRoof(b, {
    width: 2.08,
    halfSpan: 0.86,
    baseY: 1.18,
    peakY: 1.72,
    tileHex: '#4f9688',
    tileAltHex: '#418276',
    tileLightHex: '#5ca89a',
    ridgeHex: '#356d63',
    trimHex: '#f2e8ce',
    rafterHex: '#5b9652',
    ribCount: 11,
  });
  addLanternHardware(b, 0.78, 1.04, 0.62, 0.90);

  g.add(b.buildMesh());

  const lanMat = new THREE.MeshStandardMaterial({
    color: 0xffe49c,
    emissive: new THREE.Color(0xffb438),
    emissiveIntensity: 0.78,
    roughness: 0.55,
  });
  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), lanMat);
  lan.scale.set(1, 0.88, 1);
  lan.position.set(0.78, 1.04, 0.62);
  g.add(lan);

  g.add(makeContactAO(1.16, 0.92, 0.34));
  g.add(makeWarmGlowPool(1.45, 1.15, '#ffd478', 0.28));
  return g;
}

// CH.3 GARDEN WATER FEATURE: 3D Bamboo Spring Spout & Carved Mossy Stone Basin (竹涧清泉·添水石钵)
let cachedSpringBasinGeo = null;
export function build3DBambooSpringBasin() {
  if (!cachedSpringBasinGeo) {
    const b = new PaperSculptBuilder();
    // Mossy stone bed & pebbles
    const r1 = new THREE.DodecahedronGeometry(0.24, 0);
    const r2 = new THREE.DodecahedronGeometry(0.16, 0);
    b.addGeo(r1, '#7c8b78', { pos: [-0.26, 0.14, -0.10], scale: [1.1, 0.9, 1.0] });
    b.addGeo(r2, '#588c58', { pos: [0.28, 0.08, 0.14], scale: [1.1, 0.6, 1.0] });
    r1.dispose();
    r2.dispose();

    // Carved octagonal bluestone water basin filled with jade spring water!
    b.addCyl(0.28, 0.22, 0.24, 8, '#adb5a6', { pos: [0.06, 0.12, 0.06] });
    b.addCyl(0.22, 0.22, 0.04, 10, '#62c4cc', { pos: [0.06, 0.23, 0.06], faceted: false });

    // Upright bamboo post + angled bamboo spout pouring a turquoise paper water ribbon into the basin!
    b.addCyl(0.042, 0.046, 0.62, 7, '#589850', { pos: [-0.22, 0.31, -0.06], faceted: false });
    b.addCyl(0.032, 0.032, 0.44, 7, '#6cac5c', { pos: [-0.08, 0.46, 0.0], rot: [0.12, 0, -1.15], faceted: false });
    b.addBox(0.038, 0.24, 0.038, '#8be4ec', { pos: [0.08, 0.33, 0.04], rot: [0, 0, 0.12] });

    cachedSpringBasinGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedSpringBasinGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.add(makeContactAO(0.52, 0.44, 0.28));
  return g;
}

// CH.1 & CH.3 COURTYARD PROP: 3D Carved White-Jade Go/Tea Table & Stone Drum Stools (白石弈棋茶桌凳)
let cachedStoneTableGeo = null;
export function build3DStoneChessTable(scale = 1.0) {
  if (!cachedStoneTableGeo) {
    const b = new PaperSculptBuilder();
    // Pedestal & round white-jade tabletop with inlaid celadon chessboard square
    b.addCyl(0.14, 0.20, 0.30, 8, '#d4d0c4', { pos: [0, 0.15, 0] });
    b.addCyl(0.38, 0.36, 0.065, 12, '#ede8da', { pos: [0, 0.32, 0], faceted: false });
    b.addBox(0.34, 0.015, 0.34, '#8db8a8', { pos: [0, 0.358, 0] });
    // Tiny teapot / weiqi bowls on tabletop
    b.addCyl(0.052, 0.044, 0.065, 8, '#d96b52', { pos: [-0.09, 0.39, -0.05], faceted: false });
    b.addCyl(0.038, 0.032, 0.042, 8, '#f6efe0', { pos: [0.09, 0.38, 0.06], faceted: false });

    // 3 carved barrel-shaped stone drum stools (石鼓凳) around the table!
    [0.45, 2.55, 4.65].forEach((a) => {
      const sx = Math.cos(a) * 0.54;
      const sz = Math.sin(a) * 0.54;
      b.addCyl(0.12, 0.10, 0.21, 8, '#e2ddd0', { pos: [sx, 0.105, sz], faceted: false });
      b.addCyl(0.13, 0.13, 0.035, 8, '#f2ede0', { pos: [sx, 0.21, sz], faceted: false });
    });
    cachedStoneTableGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedStoneTableGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.add(makeContactAO(0.75, 0.75, 0.26));
  g.scale.setScalar(scale);
  return g;
}

// CH.3 BAMBOO FENCE: 3D Woven Green-Bamboo Lattice Garden Fence (青竹篱笆)
let cachedBambooFenceGeo = null;
export function build3DBambooFence(scale = 1.0) {
  if (!cachedBambooFenceGeo) {
    const b = new PaperSculptBuilder();
    [-0.42, 0.0, 0.42].forEach((px) => {
      b.addCyl(0.042, 0.046, 0.50, 6, '#4f8e4c', { pos: [px, 0.25, 0], faceted: false });
      b.addCyl(0.050, 0.050, 0.022, 6, '#c2dc96', { pos: [px, 0.48, 0], faceted: false });
    });
    b.addCyl(0.026, 0.026, 0.98, 6, '#6ab05e', { pos: [0, 0.38, 0.02], rot: [0, 0, Math.PI / 2], faceted: false });
    b.addCyl(0.026, 0.026, 0.98, 6, '#5c9e54', { pos: [0, 0.19, 0.02], rot: [0, 0, Math.PI / 2], faceted: false });
    for (let i = -3; i <= 3; i++) {
      b.addBox(0.022, 0.38, 0.016, '#84c272', { pos: [i * 0.12, 0.26, -0.01], rot: [0, 0, (i % 2 === 0 ? 1 : -1) * 0.24] });
    }
    cachedBambooFenceGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedBambooFenceGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.add(makeContactAO(0.52, 0.20, 0.24));
  g.scale.setScalar(scale);
  return g;
}

// CH.4 UPPER-CENTER HERO ARCHITECTURE: 3D Two-Story Waterside Lantern Loft (临水望月二层灯楼)
export function build3DWatersideLoft() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Carved stone waterfront terrace
  b.addBox(1.56, 0.14, 1.24, '#e6decb', { pos: [0, 0.07, 0] });
  b.addBox(1.40, 0.08, 1.10, '#f4ecda', { pos: [0, 0.17, 0] });

  // Ground floor cream plaster walls + crimson corner columns
  b.addBox(1.22, 0.78, 0.92, '#f2e4c4', { pos: [0, 0.58, 0] });
  [[-0.60, -0.45], [0.60, -0.45], [-0.60, 0.45], [0.60, 0.45]].forEach(([px, pz]) => {
    b.addBox(0.075, 1.56, 0.075, '#bf3d2d', { pos: [px, 0.96, pz] });
  });

  // Second-story wooden wrap-around moon-viewing balcony (凭栏望月台) + upper chamber
  b.addBox(1.44, 0.07, 1.14, '#d49452', { pos: [0, 0.98, 0] });
  b.addBox(1.42, 0.16, 0.04, '#b83c2c', { pos: [0, 1.09, 0.55] });
  b.addBox(1.42, 0.16, 0.04, '#b83c2c', { pos: [0, 1.09, -0.55] });
  b.addBox(0.04, 0.16, 1.10, '#b83c2c', { pos: [-0.69, 1.09, 0] });
  b.addBox(0.04, 0.16, 1.10, '#b83c2c', { pos: [0.69, 1.09, 0] });

  b.addBox(1.06, 0.68, 0.80, '#f4e8ca', { pos: [0, 1.35, 0] });
  add3DLatticeWindowFrame(b, { w: 0.48, h: 0.40, frameHex: '#4f968d', pos: [0, 1.36, 0.41], rotY: 0 });
  add3DLatticeWindowFrame(b, { w: 0.48, h: 0.40, frameHex: '#4f968d', pos: [0, 0.58, 0.47], rotY: 0 });

  // Lower skirt eave + sweeping double-slope coral barrel-tile upper roof!
  b.addBox(1.58, 0.055, 1.26, '#d96148', { pos: [0, 1.02, 0] });
  addSculptedGableRoof(b, {
    width: 1.62,
    halfSpan: 0.68,
    baseY: 1.68,
    peakY: 2.18,
    ribCount: 11,
  });

  addLanternHardware(b, -0.66, 1.54, 0.52, 0.82);
  addLanternHardware(b, 0.66, 1.54, 0.52, 0.82);

  g.add(b.buildMesh());

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe492,
    emissive: new THREE.Color(0xff9e2c),
    emissiveIntensity: 0.92,
    roughness: 0.52,
  });
  const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.36, 0.82), glowMat);
  w1.position.set(0, 1.36, 0);
  const w2 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.94), glowMat);
  w2.position.set(0, 0.58, 0);
  g.add(w1, w2);

  [-0.66, 0.66].forEach((lx) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), glowMat);
    l.scale.set(1, 0.86, 1);
    l.position.set(lx, 1.54, 0.52);
    g.add(l);
  });

  g.add(makeContactAO(0.96, 0.80, 0.34));
  g.add(makeWarmGlowPool(1.55, 1.35, '#ffaa3b', 0.44));
  return g;
}

// CH.4 LEFT-BANK NIGHT MARKET: 3D Festive Lantern-Maker's Stall (元夕花灯铺)
export function build3DLanternMarketStall() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Wooden platform + festive red-and-timber display counter
  b.addBox(1.42, 0.08, 0.96, '#c89b62', { pos: [0, 0.04, 0] });
  b.addBox(1.24, 0.42, 0.44, '#9b5c30', { pos: [0, 0.28, 0.16] });
  b.addBox(1.30, 0.055, 0.52, '#dfc496', { pos: [0, 0.50, 0.16] });
  b.addBox(1.16, 0.28, 0.03, '#cf4434', { pos: [0, 0.28, 0.39] });

  // 4 crimson bamboo-wood posts + rear lattice display rack
  [[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]].forEach(([px, pz]) => {
    b.addCyl(0.044, 0.048, 1.08, 6, '#bd3d2d', { pos: [px, 0.58, pz], faceted: false });
  });
  b.addBox(1.18, 0.65, 0.04, '#b37640', { pos: [0, 0.72, -0.36] });

  // Ribbed coral-tile market awning with flying eaves!
  addSculptedGableRoof(b, {
    width: 1.58,
    halfSpan: 0.62,
    baseY: 1.10,
    peakY: 1.48,
    ribCount: 9,
  });

  // Miniature colorful rabbit, lotus & golden-carp lanterns sitting on the counter!
  b.addCyl(0.08, 0.07, 0.13, 8, '#fff4dc', { pos: [-0.34, 0.59, 0.16], faceted: false });
  b.addCone(0.08, 0.12, 5, '#f598b0', { pos: [0.0, 0.60, 0.18] });
  b.addCyl(0.075, 0.075, 0.12, 6, '#ffd468', { pos: [0.34, 0.59, 0.15] });

  g.add(b.buildMesh());

  const lanMat = new THREE.MeshStandardMaterial({
    color: 0xffdf88,
    emissive: new THREE.Color(0xff9828),
    emissiveIntensity: 1.05,
    roughness: 0.5,
  });
  [[-0.42, 0.98, 0.42], [0.0, 1.02, 0.44], [0.42, 0.98, 0.42]].forEach(([lx, ly, lz]) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), lanMat);
    l.scale.set(1, 0.86, 1);
    l.position.set(lx, ly, lz);
    g.add(l);
  });

  g.add(makeContactAO(0.90, 0.66, 0.30));
  g.add(makeWarmGlowPool(1.45, 1.15, '#ffa638', 0.48));
  return g;
}

// CH.4 CANAL CENTERPIECE: 3D Painted Festival Lantern-Barge (流光画舫花船)
export function build3DFestivalLanternBoat() {
  const g = new THREE.Group();
  const b = new PaperSculptBuilder();

  // Gracefully upturned carved wooden hull with crimson-and-gold gunwale trim!
  b.addBox(1.48, 0.14, 0.64, '#7d4c27', { pos: [0, 0.09, 0] });
  b.addBox(1.66, 0.06, 0.68, '#c84232', { pos: [0, 0.18, 0] });
  b.addCone(0.32, 0.42, 4, '#8d572e', { pos: [0.92, 0.21, 0], rot: [0, Math.PI / 4, -1.18], scale: [1, 1, 0.85] });
  b.addCone(0.30, 0.38, 4, '#8d572e', { pos: [-0.90, 0.20, 0], rot: [0, Math.PI / 4, 1.18], scale: [1, 1, 0.85] });

  // Ornate central cabin + 4 crimson pavilion columns + concave coral-tile canopy roof!
  b.addBox(0.84, 0.42, 0.48, '#f5e8ca', { pos: [0, 0.40, 0] });
  [[-0.44, -0.24], [0.44, -0.24], [-0.44, 0.24], [0.44, 0.24]].forEach(([px, pz]) => {
    b.addCyl(0.032, 0.035, 0.50, 6, '#bd3c2c', { pos: [px, 0.44, pz], faceted: false });
  });
  addSculptedGableRoof(b, {
    width: 1.14,
    halfSpan: 0.42,
    baseY: 0.64,
    peakY: 0.96,
    ribCount: 7,
  });

  g.add(b.buildMesh());

  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe492,
    emissive: new THREE.Color(0xff9e28),
    emissiveIntensity: 1.12,
    roughness: 0.48,
  });
  const cabinGlow = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.50), glowMat);
  cabinGlow.position.set(0, 0.42, 0);
  g.add(cabinGlow);

  [[-0.54, 0.58, 0.28], [0.54, 0.58, 0.28], [1.04, 0.34, 0], [-1.02, 0.32, 0]].forEach(([lx, ly, lz]) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), glowMat);
    l.scale.set(1, 0.86, 1);
    l.position.set(lx, ly, lz);
    g.add(l);
  });

  // Warm golden reflection shimmering on the dark-blue canal water around the barge!
  g.add(makeWarmGlowPool(1.75, 1.05, '#ffad3b', 0.52));
  return g;
}

// CH.4 BRIDGE BALUSTRADE: 3D White-Jade & Crimson Palace-Lantern Pillar (白玉朱栏宫灯柱)
let cachedBridgePostGeo = null;
let sharedBridgeLanMat = null;
export function build3DBridgeLanternPost() {
  if (!cachedBridgePostGeo) {
    const b = new PaperSculptBuilder();
    b.addBox(0.22, 0.10, 0.22, '#e8e2d2', { pos: [0, 0.05, 0] });
    b.addBox(0.14, 0.36, 0.14, '#f4efe2', { pos: [0, 0.28, 0] });
    b.addCyl(0.036, 0.040, 0.42, 6, '#bd3c2c', { pos: [0, 0.65, 0], faceted: false });
    b.addBox(0.26, 0.036, 0.04, '#d99b52', { pos: [0.09, 0.84, 0] });
    b.addCone(0.11, 0.08, 6, '#bd3c2c', { pos: [0.18, 0.80, 0] });
    cachedBridgePostGeo = b.buildGeometry();
  }
  if (!sharedBridgeLanMat) {
    sharedBridgeLanMat = new THREE.MeshStandardMaterial({
      color: 0xffdf88,
      emissive: new THREE.Color(0xff9628),
      emissiveIntensity: 1.08,
      roughness: 0.50,
    });
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedBridgePostGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);

  const lan = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), sharedBridgeLanMat);
  lan.scale.set(1, 0.92, 1);
  lan.position.set(0.18, 0.70, 0);
  g.add(lan);

  g.add(makeContactAO(0.24, 0.24, 0.24));
  g.add(makeWarmGlowPool(0.72, 0.72, '#ffb244', 0.38));
  return g;
}

// CH.2 HARVEST LIVELINESS: 3D Woven Grain Baskets & Golden Rice Sacks (丰收竹篓粮袋)
let cachedHarvestBasketsGeo = null;
export function build3DHarvestBaskets(scale = 1.0) {
  if (!cachedHarvestBasketsGeo) {
    const b = new PaperSculptBuilder();
    // Large woven bamboo basket overflowing with golden grain
    b.addCyl(0.22, 0.17, 0.26, 8, '#c69252', { pos: [-0.16, 0.13, 0.04] });
    b.addCyl(0.235, 0.235, 0.035, 8, '#9e6b36', { pos: [-0.16, 0.25, 0.04] });
    const heap1 = new THREE.IcosahedronGeometry(0.19, 0);
    b.addGeo(heap1, '#f4c84b', { pos: [-0.16, 0.28, 0.04], scale: [1.05, 0.65, 1.05] });
    heap1.dispose();

    // Smaller front grain basket + plump tied burlap rice sack
    b.addCyl(0.16, 0.13, 0.20, 8, '#ba8648', { pos: [0.18, 0.10, 0.14] });
    const heap2 = new THREE.IcosahedronGeometry(0.13, 0);
    b.addGeo(heap2, '#fad662', { pos: [0.18, 0.21, 0.14], scale: [1.0, 0.62, 1.0] });
    heap2.dispose();

    const sack = new THREE.IcosahedronGeometry(0.20, 1);
    b.addGeo(sack, '#e6d4b2', { pos: [0.14, 0.16, -0.14], scale: [1.05, 0.92, 0.95] });
    sack.dispose();
    b.addCyl(0.06, 0.08, 0.05, 6, '#c84434', { pos: [0.14, 0.33, -0.14] });
    b.addCone(0.08, 0.08, 6, '#ebe0c6', { pos: [0.14, 0.38, -0.14], rot: [Math.PI, 0, 0] });

    cachedHarvestBasketsGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedHarvestBasketsGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.add(makeContactAO(0.52, 0.46, 0.28));
  g.scale.setScalar(scale);
  return g;
}

// CH.1 & CH.2 WATER LIVELINESS: Pair of Cute Origami Swimming White Ducks (溪间折纸白鹅)
let cachedWaterBirdsGeo = null;
export function build3DWaterBirds(scale = 1.0) {
  if (!cachedWaterBirdsGeo) {
    const b = new PaperSculptBuilder();
    const addDuck = (ox, oz, yaw, s) => {
      const host = new THREE.Group();
      host.position.set(ox, 0, oz);
      host.rotation.y = yaw;
      host.scale.setScalar(s);
      host.updateMatrixWorld(true);

      const body = new THREE.ConeGeometry(0.11, 0.28, 4);
      body.rotateX(-Math.PI / 2);
      body.scale(0.95, 0.72, 1.0);
      body.translate(0, 0.06, 0);
      b.addGeo(body, '#fcf8ee', { matrix: host.matrixWorld });
      body.dispose();

      const neck = new THREE.CylinderGeometry(0.028, 0.042, 0.16, 5);
      neck.translate(0, 0.14, 0.08);
      b.addGeo(neck, '#fffcf4', { matrix: host.matrixWorld });
      neck.dispose();

      const head = new THREE.IcosahedronGeometry(0.048, 0);
      head.translate(0, 0.22, 0.10);
      b.addGeo(head, '#fffcf4', { matrix: host.matrixWorld });
      head.dispose();

      const beak = new THREE.ConeGeometry(0.024, 0.065, 4);
      beak.rotateX(Math.PI / 2);
      beak.translate(0, 0.21, 0.16);
      b.addGeo(beak, '#f29b38', { matrix: host.matrixWorld });
      beak.dispose();
    };
    addDuck(-0.12, 0.04, 0.35, 1.0);
    addDuck(0.16, -0.10, 0.55, 0.78);
    cachedWaterBirdsGeo = b.buildGeometry();
  }
  const g = new THREE.Group();
  const m = new THREE.Mesh(cachedWaterBirdsGeo, getSculptPaperMat());
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  g.scale.setScalar(scale);
  return g;
}
