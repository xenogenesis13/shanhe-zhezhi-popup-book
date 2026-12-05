// Procedural Web Audio Engine + Interactive Dual-Chapter Chinese Papercraft Soundtrack
// For 《山河折纸集 · 小狐游记》
// Instruments: Karplus-Strong Plucked Guzheng, Breathy Vibrato Bamboo Dizi Flute,
// Warm Miniature Wood Music-Box / Marimba, Silk Guqin Bass, Tea-House Stereo Convolution Reverb.
// Zero external audio files — 100% Web Audio API, sample-accurate look-ahead scheduler.

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// =========================================================================
// COMPOSED 16-BAR SCORES (128 EIGHTH-NOTE STEPS PER MOVEMENT)
// =========================================================================

// Chapter 1: 《桃源古渡 · 春风纸页》 (D Major Pentatonic, 82 BPM — bright, healing spring breeze)
const CH1_BARS = [
  // Bars 1-4 (A: Sunlit peach ferry opening)
  { bass: 50, arp: [57, 62, 66, 69, 66, 62, 57, 64] }, // D(add9)
  { bass: 47, arp: [54, 59, 62, 66, 62, 59, 54, 57] }, // Bm7
  { bass: 43, arp: [50, 55, 59, 62, 66, 62, 59, 55] }, // Gmaj9
  { bass: 45, arp: [52, 57, 62, 64, 62, 57, 52, 57] }, // Asus4
  // Bars 5-8 (A': Lyrical bloom)
  { bass: 50, arp: [57, 62, 66, 69, 74, 69, 66, 62] }, // D
  { bass: 40, arp: [52, 59, 62, 64, 67, 64, 62, 59] }, // Em7
  { bass: 43, arp: [50, 55, 59, 62, 66, 62, 59, 55] }, // Gmaj7
  { bass: 50, arp: [57, 62, 66, 69, 66, 62, null, 69] }, // D (breath)
  // Bars 9-12 (B: Floating across turquoise creek)
  { bass: 43, arp: [50, 59, 62, 66, 69, 66, 62, 59] }, // Gmaj9
  { bass: 42, arp: [50, 57, 62, 66, 69, 66, 62, 57] }, // D/F#
  { bass: 40, arp: [52, 59, 62, 67, 64, 62, 59, 52] }, // Em7
  { bass: 45, arp: [52, 57, 62, 64, 69, 64, 62, 57] }, // Asus4
  // Bars 13-16 (A'': Warm cadence + pentatonic guazou sweep)
  { bass: 47, arp: [54, 59, 62, 66, 69, 66, 62, 59] }, // Bm7
  { bass: 43, arp: [50, 55, 59, 62, 66, 62, 59, 55] }, // Gmaj9
  { bass: 40, arp: [52, 59, 62, 64, 57, 62, 64, 69], bass2: 45 }, // Em7 -> A
  { bass: 50, arp: [57, 62, 66, null, null, null, null, null], sweep: [62, 64, 66, 69, 71, 74] }, // D cadence
];

// [step (0..127), midi, durSteps, vel]
const CH1_FLUTE = [
  // Gentle poetic entrance on bar 2 pickup
  [12, 69, 2, 0.55], [14, 71, 2, 0.62],
  [16, 74, 4, 0.72], [20, 76, 2, 0.68], [22, 74, 2, 0.62],
  [24, 71, 3, 0.64], [27, 69, 5, 0.58],
  // Phrase 2 (bars 5-8)
  [32, 74, 3, 0.74], [35, 76, 1, 0.64], [36, 78, 4, 0.82],
  [40, 81, 3, 0.84], [43, 78, 1, 0.70], [44, 76, 2, 0.68], [46, 74, 2, 0.64],
  [48, 71, 2, 0.68], [50, 74, 2, 0.72], [52, 76, 3, 0.75], [55, 74, 1, 0.62],
  [56, 74, 6, 0.66],
  // Bridge (bars 9-12)
  [64, 71, 2, 0.70], [66, 74, 2, 0.74], [68, 76, 2, 0.78], [70, 78, 2, 0.80],
  [72, 81, 4, 0.85], [76, 78, 2, 0.74], [78, 76, 2, 0.70],
  [80, 79, 2, 0.76], [82, 78, 2, 0.72], [84, 76, 2, 0.68], [86, 74, 2, 0.66],
  [88, 76, 6, 0.64],
  // Warm climax & homecoming (bars 13-16)
  [96, 78, 2, 0.78], [98, 81, 2, 0.84], [100, 83, 4, 0.86],
  [104, 81, 2, 0.78], [106, 78, 2, 0.74], [108, 74, 4, 0.72],
  [112, 76, 2, 0.72], [114, 78, 2, 0.76], [116, 76, 2, 0.68], [118, 71, 2, 0.64],
  [120, 74, 6, 0.70],
];

// Delicate miniature wooden music-box sparkle counter-melody (Ch.1 — awakens as story unfolds!)
const CH1_WOODBOX = [
  [2, 81, 0.48], [6, 78, 0.42], [10, 74, 0.44], [14, 78, 0.40],
  [18, 83, 0.50], [22, 81, 0.45], [26, 76, 0.42], [30, 81, 0.46],
  [34, 86, 0.54], [38, 81, 0.46], [42, 79, 0.46], [46, 76, 0.42],
  [50, 83, 0.50], [54, 78, 0.46], [58, 81, 0.48], [62, 86, 0.44],
  [66, 83, 0.50], [70, 81, 0.46], [74, 86, 0.54], [78, 81, 0.45],
  [82, 79, 0.46], [86, 76, 0.42], [90, 81, 0.48], [94, 76, 0.42],
  [98, 86, 0.54], [102, 83, 0.50], [106, 81, 0.48], [110, 78, 0.44],
  [114, 83, 0.48], [118, 81, 0.46], [122, 86, 0.52],
];

// Chapter 2: 《稻香大水坊 · 金秋水轮》 (G Major Pentatonic, 88 BPM — golden harvest & turning mill)
const CH2_BARS = [
  // Bars 1-4 (A: Sunlit terraced wheat & gently turning mill)
  { bass: 43, arp: [50, 55, 59, 62, 64, 62, 59, 55] }, // G(add9)
  { bass: 42, arp: [50, 57, 62, 66, 62, 57, 50, 57] }, // D/F#
  { bass: 40, arp: [52, 55, 59, 62, 64, 62, 59, 55] }, // Em7
  { bass: 47, arp: [54, 59, 62, 66, 62, 59, 54, 59] }, // Bm7
  // Bars 5-8 (A': Golden valley warmth)
  { bass: 48, arp: [55, 60, 62, 64, 67, 64, 62, 60] }, // Cmaj9
  { bass: 47, arp: [55, 59, 62, 67, 64, 62, 59, 55] }, // G/B
  { bass: 45, arp: [52, 55, 60, 64, 62, 60, 55, 52] }, // Am7
  { bass: 50, arp: [57, 62, 64, 67, 66, 62, 57, 62] }, // D7sus4 -> D
  // Bars 9-12 (B: Lotus creek celebration)
  { bass: 40, arp: [52, 59, 64, 67, 64, 62, 59, 55] }, // Em7
  { bass: 47, arp: [54, 59, 62, 67, 66, 62, 59, 54] }, // Bm7
  { bass: 48, arp: [55, 60, 64, 67, 71, 67, 64, 60] }, // Cmaj9
  { bass: 43, arp: [50, 55, 59, 62, 67, 62, 59, 55] }, // G
  // Bars 13-16 (A'': Joyful harvest resolution)
  { bass: 45, arp: [52, 57, 60, 64, 67, 64, 60, 57] }, // Am7
  { bass: 50, arp: [57, 62, 66, 69, 67, 66, 62, 57] }, // D
  { bass: 40, arp: [52, 59, 62, 64, 57, 62, 66, 69], bass2: 50 }, // Em7 -> D
  { bass: 43, arp: [50, 55, 59, null, null, null, null, null], sweep: [67, 69, 71, 74, 76, 79] }, // G cadence
];

const CH2_FLUTE = [
  // Lilting pastoral opening
  [4, 74, 2, 0.64], [6, 76, 2, 0.70],
  [8, 79, 3, 0.78], [11, 78, 1, 0.66], [12, 74, 4, 0.70],
  [16, 76, 2, 0.74], [18, 79, 2, 0.80], [20, 81, 4, 0.82],
  [24, 78, 3, 0.72], [27, 74, 5, 0.64],
  // Phrase 2 (bars 5-8)
  [32, 76, 2, 0.76], [34, 79, 2, 0.80], [36, 81, 2, 0.84], [38, 79, 2, 0.76],
  [40, 74, 4, 0.74], [44, 71, 2, 0.66], [46, 74, 2, 0.70],
  [48, 76, 3, 0.74], [51, 74, 1, 0.64], [52, 72, 2, 0.66], [54, 71, 2, 0.64],
  [56, 74, 6, 0.68],
  // Golden chorus (bars 9-12)
  [64, 79, 2, 0.80], [66, 81, 2, 0.84], [68, 83, 4, 0.86],
  [72, 81, 2, 0.78], [74, 79, 2, 0.74], [76, 74, 4, 0.72],
  [80, 76, 2, 0.76], [82, 79, 2, 0.80], [84, 81, 2, 0.84], [86, 83, 2, 0.86],
  [88, 79, 6, 0.78],
  // Warm homecoming (bars 13-16)
  [96, 81, 2, 0.80], [98, 79, 2, 0.76], [100, 76, 4, 0.74],
  [104, 78, 2, 0.76], [106, 81, 2, 0.82], [108, 79, 2, 0.76], [110, 74, 2, 0.70],
  [112, 76, 2, 0.74], [114, 79, 2, 0.78], [116, 78, 2, 0.72], [118, 74, 2, 0.68],
  [120, 79, 6, 0.76],
];

const CH2_WOODBOX = [
  [0, 79, 0.46], [4, 74, 0.44], [6, 76, 0.42], [10, 81, 0.46], [14, 78, 0.42],
  [16, 79, 0.48], [20, 83, 0.50], [22, 79, 0.44], [26, 78, 0.44], [30, 74, 0.40],
  [32, 84, 0.50], [36, 79, 0.46], [38, 76, 0.42], [42, 83, 0.48], [46, 79, 0.44],
  [48, 81, 0.48], [52, 76, 0.44], [54, 79, 0.42], [58, 78, 0.44], [62, 74, 0.42],
  [64, 83, 0.52], [68, 79, 0.48], [70, 81, 0.46], [74, 83, 0.50], [78, 78, 0.44],
  [80, 84, 0.54], [84, 81, 0.48], [86, 79, 0.46], [90, 83, 0.50], [94, 79, 0.44],
  [96, 81, 0.48], [100, 76, 0.44], [104, 81, 0.50], [108, 78, 0.46],
  [112, 83, 0.50], [116, 81, 0.48], [120, 86, 0.54],
];

function buildStepMap(events) {
  const map = new Map();
  for (const ev of events) {
    const step = ev[0];
    if (!map.has(step)) map.set(step, []);
    map.get(step).push(ev);
  }
  return map;
}

const CH1_FLUTE_MAP = buildStepMap(CH1_FLUTE);
const CH1_BOX_MAP = buildStepMap(CH1_WOODBOX);
const CH2_FLUTE_MAP = buildStepMap(CH2_FLUTE);
const CH2_BOX_MAP = buildStepMap(CH2_WOODBOX);

// Chapter 3: 《幽篁星盘 · 清风听竹》 (A Minor / C Major Pentatonic, 76 BPM — serene bamboo & jade star-compass)
const CH3_BARS = [
  { bass: 45, arp: [52, 57, 60, 64, 67, 64, 60, 57] }, // Am7
  { bass: 41, arp: [48, 55, 57, 60, 64, 60, 57, 55] }, // Fmaj9
  { bass: 48, arp: [55, 60, 62, 64, 67, 64, 62, 60] }, // C(add9)
  { bass: 43, arp: [50, 55, 59, 62, 64, 62, 59, 55] }, // G6
  { bass: 45, arp: [52, 57, 60, 64, 69, 64, 60, 57] }, // Am
  { bass: 40, arp: [52, 55, 59, 64, 67, 64, 59, 55] }, // Em7
  { bass: 41, arp: [48, 53, 57, 60, 64, 60, 57, 53] }, // Fmaj7
  { bass: 43, arp: [50, 55, 60, 62, 60, 55, null, 64] }, // Gsus4
  { bass: 48, arp: [55, 60, 64, 67, 69, 67, 64, 60] }, // C6
  { bass: 43, arp: [50, 55, 59, 64, 67, 64, 59, 55] }, // G6
  { bass: 45, arp: [52, 57, 60, 64, 67, 64, 60, 52] }, // Am7
  { bass: 40, arp: [52, 55, 59, 62, 64, 62, 59, 55] }, // Em7
  { bass: 41, arp: [48, 53, 57, 60, 64, 67, 64, 60] }, // Fmaj7
  { bass: 43, arp: [50, 55, 59, 62, 67, 64, 62, 59] }, // G6
  { bass: 45, arp: [52, 57, 60, 64, 60, 64, 67, 69], bass2: 43 },
  { bass: 45, arp: [52, 57, 60, null, null, null, null, null], sweep: [64, 67, 69, 72, 74, 76] },
];

const CH3_FLUTE = [
  [8, 76, 4, 0.62], [12, 74, 2, 0.58], [14, 72, 2, 0.56],
  [16, 69, 5, 0.64], [22, 72, 2, 0.60],
  [24, 74, 3, 0.68], [27, 76, 1, 0.60], [28, 79, 4, 0.72],
  [32, 76, 6, 0.66],
  [40, 81, 3, 0.76], [43, 79, 1, 0.66], [44, 76, 4, 0.70],
  [48, 74, 2, 0.66], [50, 76, 2, 0.70], [52, 72, 4, 0.64],
  [56, 69, 6, 0.62],
  [64, 76, 2, 0.70], [66, 79, 2, 0.74], [68, 81, 4, 0.80],
  [72, 79, 2, 0.72], [74, 76, 2, 0.68], [76, 74, 4, 0.66],
  [80, 76, 3, 0.72], [83, 74, 1, 0.64], [84, 72, 4, 0.66],
  [88, 74, 6, 0.64],
  [96, 76, 2, 0.72], [98, 79, 2, 0.76], [100, 84, 4, 0.82],
  [104, 81, 2, 0.76], [106, 79, 2, 0.72], [108, 76, 4, 0.70],
  [112, 74, 2, 0.68], [114, 76, 2, 0.72], [116, 72, 4, 0.66],
  [120, 69, 6, 0.68],
];

const CH3_WOODBOX = [
  [4, 81, 0.44], [12, 76, 0.42], [20, 84, 0.48], [28, 79, 0.44],
  [36, 81, 0.46], [44, 84, 0.50], [52, 76, 0.42], [60, 81, 0.46],
  [68, 88, 0.52], [76, 84, 0.48], [84, 81, 0.46], [92, 79, 0.44],
  [100, 88, 0.54], [108, 84, 0.48], [116, 81, 0.46], [122, 84, 0.50],
];

// Chapter 4: 《万家灯楼 · 星河千灯》 (F Major Pentatonic, 92 BPM — warm glowing festival & rising sky lanterns)
const CH4_BARS = [
  { bass: 41, arp: [48, 53, 57, 60, 62, 60, 57, 53] }, // F(add9)
  { bass: 38, arp: [45, 50, 53, 57, 60, 57, 53, 50] }, // Dm7
  { bass: 46, arp: [53, 58, 60, 62, 65, 62, 60, 58] }, // Bb(add9)
  { bass: 48, arp: [55, 60, 62, 65, 64, 60, 55, 60] }, // Csus4 -> C
  { bass: 41, arp: [48, 53, 57, 60, 65, 60, 57, 53] }, // F
  { bass: 45, arp: [52, 57, 60, 65, 64, 60, 57, 52] }, // Am7
  { bass: 46, arp: [53, 58, 62, 65, 69, 65, 62, 58] }, // Bbmaj7
  { bass: 48, arp: [55, 60, 62, 67, 65, 62, 60, 55] }, // C9
  { bass: 38, arp: [50, 57, 60, 65, 69, 65, 60, 57] }, // Dm7
  { bass: 45, arp: [52, 57, 60, 64, 67, 64, 60, 57] }, // Am7
  { bass: 46, arp: [53, 58, 62, 65, 69, 65, 62, 58] }, // Bbmaj7
  { bass: 48, arp: [55, 60, 64, 67, 65, 64, 60, 55] }, // C
  { bass: 46, arp: [53, 58, 62, 65, 69, 72, 69, 65] }, // Bbmaj9
  { bass: 48, arp: [55, 60, 64, 67, 72, 69, 67, 64] }, // C6
  { bass: 38, arp: [50, 57, 60, 65, 55, 60, 64, 67], bass2: 48 },
  { bass: 41, arp: [48, 53, 57, null, null, null, null, null], sweep: [65, 67, 69, 72, 74, 77] },
];

const CH4_FLUTE = [
  [0, 72, 2, 0.68], [2, 74, 2, 0.72], [4, 77, 4, 0.80],
  [8, 81, 3, 0.82], [11, 79, 1, 0.70], [12, 77, 4, 0.76],
  [16, 74, 2, 0.74], [18, 77, 2, 0.78], [20, 79, 4, 0.80],
  [24, 77, 6, 0.72],
  [32, 77, 2, 0.78], [34, 79, 2, 0.82], [36, 81, 3, 0.86], [39, 84, 1, 0.80],
  [40, 81, 2, 0.78], [42, 79, 2, 0.74], [44, 77, 4, 0.74],
  [48, 74, 2, 0.72], [50, 77, 2, 0.76], [52, 79, 4, 0.80],
  [56, 77, 6, 0.74],
  [64, 81, 2, 0.82], [66, 84, 2, 0.86], [68, 86, 4, 0.88],
  [72, 84, 2, 0.80], [74, 81, 2, 0.78], [76, 77, 4, 0.76],
  [80, 79, 2, 0.78], [82, 81, 2, 0.82], [84, 84, 4, 0.86],
  [88, 81, 6, 0.80],
  [96, 84, 2, 0.84], [98, 86, 2, 0.88], [100, 89, 4, 0.90],
  [104, 86, 2, 0.84], [106, 84, 2, 0.80], [108, 81, 4, 0.78],
  [112, 79, 2, 0.76], [114, 81, 2, 0.80], [116, 77, 4, 0.76],
  [120, 77, 6, 0.82],
];

const CH4_WOODBOX = [
  [0, 81, 0.50], [4, 84, 0.48], [8, 89, 0.54], [12, 84, 0.46],
  [16, 86, 0.50], [20, 81, 0.46], [24, 84, 0.48], [28, 77, 0.44],
  [32, 89, 0.54], [36, 86, 0.50], [40, 84, 0.48], [44, 81, 0.46],
  [48, 86, 0.52], [52, 84, 0.48], [56, 89, 0.54], [60, 84, 0.46],
  [64, 93, 0.56], [68, 89, 0.52], [72, 86, 0.50], [76, 84, 0.48],
  [80, 89, 0.54], [84, 86, 0.50], [88, 93, 0.56], [92, 89, 0.50],
  [96, 93, 0.56], [100, 89, 0.54], [104, 86, 0.50], [108, 84, 0.48],
  [112, 89, 0.54], [116, 86, 0.50], [120, 93, 0.58], [124, 89, 0.52],
];

const CH3_FLUTE_MAP = buildStepMap(CH3_FLUTE);
const CH3_BOX_MAP = buildStepMap(CH3_WOODBOX);
const CH4_FLUTE_MAP = buildStepMap(CH4_FLUTE);
const CH4_BOX_MAP = buildStepMap(CH4_WOODBOX);
const CHAPTER_BPMS = [82, 88, 76, 92];

// =========================================================================
// MAIN AUDIO ENGINE CLASS
// =========================================================================
class AtlasAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmRunning = false;
    this.masterGain = null;
    this.bgmBus = null;
    this.sfxBus = null;
    this.reverbSend = null;
    this.reverbNode = null;
    this.noiseBuffer = null;
    this.guzhengCache = new Map();

    // Dynamic interactive soundtrack state
    this.musicState = {
      chapter: 0,       // 0..3 across the 4 pop-up spreads
      turnSin: 0,       // 0..1 mid-page-turn ducking factor
      ch1Envelope: false,
      ch1Solved: false,
      ch2Blooms: 0,     // 0..3 lotuses bloomed
      ch2Solved: false,
      rotorEnergy: 0,   // 0..1 current windmill spin intensity
      ch3Aligned: 0,    // 0..2 star rings aligned
      ch3Solved: false,
      ch4Lanterns: 0,   // 0..3 river lanterns lit
      ch4Solved: false,
    };

    // Sample-accurate look-ahead sequencer state
    this.seqTimer = null;
    this.nextNoteTime = 0;
    this.currentStep = 0;
    this.lastFluteFreq = null;
    this.notesPlayed = 0;
    this.barPulse = 0;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._initStudioBus();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _initStudioBus() {
    const ctx = this.ctx;
    // Master limiter + warm wooden tone EQ
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 150;
    lowShelf.gain.value = 2.2;

    const silkyLP = ctx.createBiquadFilter();
    silkyLP.type = 'lowpass';
    silkyLP.frequency.value = 7200;
    silkyLP.Q.value = 0.6;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.012;
    comp.release.value = 0.22;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0.0001 : 0.92;

    this.bgmBus = ctx.createGain();
    this.bgmBus.gain.value = 0.0001; // Gently fades in when startBGM() runs!

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = 1.0;

    // 2.1s warm stereo tea-house wooden hall reverb impulse response
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = this._createWarmReverbIR(2.1, 2.8);

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.34;

    const reverbLP = ctx.createBiquadFilter();
    reverbLP.type = 'lowpass';
    reverbLP.frequency.value = 3600;

    // Routing
    this.bgmBus.connect(lowShelf);
    this.bgmBus.connect(this.reverbSend);
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(reverbLP);
    reverbLP.connect(lowShelf);

    this.sfxBus.connect(comp);
    lowShelf.connect(silkyLP);
    silkyLP.connect(comp);
    comp.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Pre-generate shared 1.5s soft white noise buffer (for dizi breath & paper Foley)
    const nLen = Math.floor(ctx.sampleRate * 1.5);
    this.noiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const nd = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      nd[i] = Math.random() * 2 - 1;
    }
  }

  _createWarmReverbIR(durationSec = 2.1, decayPow = 2.8) {
    const ctx = this.ctx;
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, len, sr);
    const preDelay = Math.floor(sr * 0.018);

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = preDelay; i < len; i++) {
        const t = (i - preDelay) / (len - preDelay);
        const env = Math.pow(1 - t, decayPow);
        // Gentle early wooden reflections around 28ms, 52ms, 78ms
        let sample = (Math.random() * 2 - 1) * env;
        // One-pole lowpass so high freqs damp faster like cedar wood & rice paper
        const alpha = 0.24 - 0.14 * t;
        lp += alpha * (sample - lp);
        data[i] = lp * 0.72;
      }
      // Crisp subtle early reflections
      [0.026, 0.049, 0.074].forEach((ms, idx) => {
        const pos = Math.floor(sr * (ms + ch * 0.004));
        if (pos < len) data[pos] += (ch === 0 ? 1 : -1) * (0.14 / (idx + 1));
      });
    }
    return ir;
  }

  // =========================================================================
  // PHYSICAL-MODELING ACOUSTIC INSTRUMENTS (GUZHENG, DIZI, WOODBOX, BASS)
  // =========================================================================

  // 1) Karplus-Strong Plucked Guzheng String Buffer (cached per MIDI note!)
  _getGuzhengBuffer(midi) {
    if (this.guzhengCache.has(midi)) return this.guzhengCache.get(midi);
    const ctx = this.ctx;
    const sr = ctx.sampleRate;
    const freq = midiToFreq(midi);
    const dur = midi < 55 ? 2.8 : 2.1;
    const len = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);

    const period = Math.max(4, Math.round(sr / freq));
    const ring = new Float32Array(period);
    const pluckRatio = 0.23; // Natural silk-string pluck distance from bridge!
    const pluckOffset = Math.max(1, Math.floor(period * pluckRatio));

    // Seed plucked string with soft pink-ish burst + pluck-position comb cancellation
    const raw = new Float32Array(period);
    let smooth = 0;
    for (let i = 0; i < period; i++) {
      const n = Math.random() * 2 - 1;
      smooth = smooth * 0.52 + n * 0.48;
      raw[i] = smooth;
    }
    let dc = 0;
    for (let i = 0; i < period; i++) {
      ring[i] = raw[i] - 0.65 * raw[(i + pluckOffset) % period];
      dc += ring[i];
    }
    dc /= period;
    for (let i = 0; i < period; i++) ring[i] -= dc;

    // Karplus-Strong damping loop tuned for warm paulownia-wood guzheng sustain
    const damping = midi < 58 ? 0.9968 : 0.9952;
    const brightness = midi < 58 ? 0.42 : 0.48;
    let ptr = 0;
    let prev = ring[period - 1];
    for (let i = 0; i < len; i++) {
      const cur = ring[ptr];
      const next = (brightness * cur + (1 - brightness) * prev) * damping;
      ring[ptr] = next;
      prev = cur;
      // Smooth micro attack (2ms) so zero metallic click
      const atk = i < 90 ? i / 90 : 1.0;
      const tailFade = i > len - 4000 ? (len - i) / 4000 : 1.0;
      out[i] = cur * atk * tailFade;
      ptr = (ptr + 1) % period;
    }

    // Normalize peak gently
    let peak = 0.001;
    for (let i = 0; i < len; i++) {
      const a = Math.abs(out[i]);
      if (a > peak) peak = a;
    }
    const norm = 0.85 / peak;
    for (let i = 0; i < len; i++) out[i] *= norm;

    this.guzhengCache.set(midi, buf);
    return buf;
  }

  _playGuzheng(midi, time, vel = 0.22, pan = 0, targetBus = null) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._getGuzhengBuffer(midi);

    // Warm paulownia soundboard resonance shaping
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(5400, midiToFreq(midi) * 6.5), time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(900, midiToFreq(midi) * 2.1), time + 1.5);

    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, time);

    const dest = targetBus || this.bgmBus;
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, time);
      g.connect(panner);
      panner.connect(dest);
    } else {
      g.connect(dest);
    }

    src.connect(lp);
    lp.connect(g);
    src.start(time);
  }

  // 2) Expressive Breathy Chinese Bamboo Dizi Flute (with delayed vibrato & gentle legato glide!)
  _playDizi(midi, time, durSec, vel = 0.16) {
    const ctx = this.ctx;
    const targetFreq = midiToFreq(midi);
    const startFreq = (this.lastFluteFreq && Math.abs(this.lastFluteFreq - targetFreq) < targetFreq * 0.5)
      ? this.lastFluteFreq
      : targetFreq * 0.985;
    this.lastFluteFreq = targetFreq;

    // Warm fundamental + gentle bamboo membrane (笛膜) 2nd & 3rd overtones
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc3.type = 'sine';

    const glideEnd = time + Math.min(0.055, durSec * 0.16);
    osc1.frequency.setValueAtTime(startFreq, time);
    osc1.frequency.exponentialRampToValueAtTime(targetFreq, glideEnd);
    osc2.frequency.setValueAtTime(startFreq * 2, time);
    osc2.frequency.exponentialRampToValueAtTime(targetFreq * 2, glideEnd);
    osc3.frequency.setValueAtTime(startFreq * 3, time);
    osc3.frequency.exponentialRampToValueAtTime(targetFreq * 3, glideEnd);

    // Expressive vibrato (delayed fade-in 150ms like a real bamboo flutist!)
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 5.1;
    vibGain.gain.setValueAtTime(0.001, time);
    vibGain.gain.linearRampToValueAtTime(0.001, time + 0.14);
    vibGain.gain.linearRampToValueAtTime(targetFreq * 0.011, time + Math.min(0.45, durSec * 0.7));
    vibOsc.connect(vibGain);
    vibGain.connect(osc1.frequency);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.82;
    g2.gain.value = 0.15;
    g3.gain.value = 0.045;

    // Breathy bamboo air chiff at attack & sustain
    const breath = ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    breath.loop = true;
    const breathBP = ctx.createBiquadFilter();
    breathBP.type = 'bandpass';
    breathBP.frequency.value = targetFreq * 1.98;
    breathBP.Q.value = 5.5;
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.001, time);
    breathGain.gain.linearRampToValueAtTime(0.075, time + 0.045);
    breathGain.gain.exponentialRampToValueAtTime(0.022, time + Math.min(0.28, durSec * 0.5));

    // Flute phrase envelope (silky breath attack + gentle natural taper)
    const env = ctx.createGain();
    const atk = Math.min(0.11, durSec * 0.25);
    const rel = Math.min(0.22, durSec * 0.35);
    env.gain.setValueAtTime(0.0005, time);
    env.gain.linearRampToValueAtTime(vel, time + atk);
    env.gain.setValueAtTime(vel * 0.88, time + Math.max(atk + 0.02, durSec - rel));
    env.gain.exponentialRampToValueAtTime(0.0005, time + durSec + 0.08);

    const toneLP = ctx.createBiquadFilter();
    toneLP.type = 'lowpass';
    toneLP.frequency.value = Math.min(4400, targetFreq * 4.2);

    osc1.connect(g1).connect(toneLP);
    osc2.connect(g2).connect(toneLP);
    osc3.connect(g3).connect(toneLP);
    breath.connect(breathBP).connect(breathGain).connect(toneLP);
    toneLP.connect(env);

    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = -0.14;
      env.connect(panner).connect(this.bgmBus);
    } else {
      env.connect(this.bgmBus);
    }

    const stopAt = time + durSec + 0.12;
    osc1.start(time); osc2.start(time); osc3.start(time); vibOsc.start(time); breath.start(time);
    osc1.stop(stopAt); osc2.stop(stopAt); osc3.stop(stopAt); vibOsc.stop(stopAt); breath.stop(stopAt);
  }

  // 3) Warm Miniature Papercraft Wood Music-Box / Celesta
  _playWoodBox(midi, time, vel = 0.09, pan = 0.26) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(f, time);
    osc2.frequency.setValueAtTime(f * 3.98, time); // Woody marimba/celesta shimmer overtone

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0005, time);
    g1.gain.linearRampToValueAtTime(vel, time + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0005, time + 0.95);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0005, time);
    g2.gain.linearRampToValueAtTime(vel * 0.22, time + 0.004);
    g2.gain.exponentialRampToValueAtTime(0.0004, time + 0.14);

    const mix = ctx.createGain();
    osc1.connect(g1).connect(mix);
    osc2.connect(g2).connect(mix);

    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, time);
      mix.connect(panner).connect(this.bgmBus);
    } else {
      mix.connect(this.bgmBus);
    }

    osc1.start(time); osc2.start(time);
    osc1.stop(time + 1.0); osc2.stop(time + 0.18);
  }

  // 4) Soft Warm Guqin Silk Bass Root (anchors harmony gently on beat 1)
  _playSilkBass(midi, time, durSec = 2.4, vel = 0.15) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const osc = ctx.createOscillator();
    const oscSub = ctx.createOscillator();
    osc.type = 'triangle';
    oscSub.type = 'sine';
    osc.frequency.setValueAtTime(f, time);
    oscSub.frequency.setValueAtTime(f * 0.5, time);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * 3.2, time);
    lp.frequency.exponentialRampToValueAtTime(f * 1.15, time + durSec);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0005, time + durSec);

    const subG = ctx.createGain();
    subG.gain.value = 0.35;

    osc.connect(lp);
    oscSub.connect(subG).connect(lp);
    lp.connect(g).connect(this.bgmBus);

    osc.start(time); oscSub.start(time);
    osc.stop(time + durSec + 0.05); oscSub.stop(time + durSec + 0.05);
  }

  // 5) Gentle Wooden Watermill Clack (Chapter 2 pastoral pulse!)
  _playWoodPulse(time, accented = false, vol = 0.045) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const base = accented ? 310 : 420;
    osc.frequency.setValueAtTime(base, time);
    osc.frequency.exponentialRampToValueAtTime(base * 0.58, time + 0.032);

    g.gain.setValueAtTime(0.0005, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0005, time + 0.045);

    osc.connect(g).connect(this.bgmBus);
    osc.start(time);
    osc.stop(time + 0.055);
  }

  // =========================================================================
  // INTERACTIVE DUAL-CHAPTER SEQUENCER
  // =========================================================================
  setMusicContext(patch) {
    const prevChapter = this.musicState.chapter;
    Object.assign(this.musicState, patch);

    // Smooth BGM volume ducking mid-page-turn so cardstock page flip shines cleanly
    if (this.ctx && this.bgmBus && this.bgmRunning && !this.muted) {
      const targetGain = 0.76 * (1 - 0.24 * (this.musicState.turnSin || 0));
      if (this._lastBgmGain === undefined || Math.abs(targetGain - this._lastBgmGain) > 0.008) {
        this._lastBgmGain = targetGain;
        this.bgmBus.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.14);
      }
    }

    // Gentle phrase reset when arriving cleanly on a new chapter
    if (prevChapter !== this.musicState.chapter && this.bgmRunning && !this.muted) {
      this.lastFluteFreq = null;
    }
  }

  startBGM() {
    const ctx = this.ensure();
    if (!ctx) return false;
    if (this.bgmRunning) {
      if (!this.muted && this.bgmBus) {
        this._lastBgmGain = 0.76;
        this.bgmBus.gain.setTargetAtTime(0.76, ctx.currentTime, 0.25);
      }
      return true;
    }

    this.bgmRunning = true;
    this._lastBgmGain = 0.76;
    this.nextNoteTime = ctx.currentTime + 0.08;
    // Silky 1.5s fade-in — never jarring!
    this.bgmBus.gain.cancelScheduledValues(ctx.currentTime);
    this.bgmBus.gain.setValueAtTime(0.0005, ctx.currentTime);
    this.bgmBus.gain.linearRampToValueAtTime(0.76, ctx.currentTime + 1.5);

    this.seqTimer = window.setInterval(() => this._scheduleAhead(), 30);
    return true;
  }

  stopBGM() {
    this.bgmRunning = false;
    if (this.seqTimer) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    if (this.ctx && this.bgmBus) {
      this.bgmBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  _scheduleAhead() {
    if (!this.ctx || !this.bgmRunning || this.muted || this.ctx.state !== 'running') return;
    // Guard against note-bursting after unmuting or returning from a backgrounded browser tab!
    if (this.nextNoteTime < this.ctx.currentTime - 0.12) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }
    const lookAhead = 0.16;
    while (this.nextNoteTime < this.ctx.currentTime + lookAhead) {
      this._scheduleStep(this.currentStep, this.nextNoteTime);
      const bpm = CHAPTER_BPMS[this.musicState.chapter] || 84;
      const eighthDur = 60 / bpm / 2;
      this.nextNoteTime += eighthDur;
      this.currentStep = (this.currentStep + 1) % 128;
    }
  }

  _scheduleStep(step, time) {
    const ch = Math.max(0, Math.min(3, this.musicState.chapter || 0));
    const barsList = [CH1_BARS, CH2_BARS, CH3_BARS, CH4_BARS];
    const fluteMaps = [CH1_FLUTE_MAP, CH2_FLUTE_MAP, CH3_FLUTE_MAP, CH4_FLUTE_MAP];
    const boxMaps = [CH1_BOX_MAP, CH2_BOX_MAP, CH3_BOX_MAP, CH4_BOX_MAP];
    const bars = barsList[ch];
    const fluteMap = fluteMaps[ch];
    const boxMap = boxMaps[ch];
    const bpm = CHAPTER_BPMS[ch];
    const eighthDur = 60 / bpm / 2;

    const barIdx = Math.floor(step / 8);
    const subStep = step % 8;
    const bar = bars[barIdx];

    // 1) Silk Guqin Bass Root on beat 1 (and beat 3 on split cadence bars)
    if (subStep === 0 && bar.bass) {
      this._playSilkBass(bar.bass, time, eighthDur * 7.2, ch === 0 ? 0.14 : 0.16);
      this.notesPlayed++;
    } else if (subStep === 4 && bar.bass2) {
      this._playSilkBass(bar.bass2, time, eighthDur * 3.8, 0.13);
      this.notesPlayed++;
    }

    // 2) Flowing Physical-Modeled Guzheng Arpeggio (gentle human swing & stereo spread)
    const arpMidi = bar.arp[subStep];
    if (arpMidi !== null && arpMidi !== undefined) {
      const humanJitter = (subStep % 2 === 1 ? 0.008 : 0);
      const velAccent = subStep === 0 ? 0.21 : (subStep === 4 ? 0.17 : 0.135);
      const pan = ((subStep % 4) - 1.5) * 0.16;
      this._playGuzheng(arpMidi, time + humanJitter, velAccent, pan);
      this.notesPlayed++;
    }

    // Delicate cascading pentatonic guazou sweep on bar 16 turnaround!
    if (subStep === 3 && bar.sweep) {
      bar.sweep.forEach((m, i) => {
        this._playGuzheng(m, time + i * 0.068, 0.105 + i * 0.012, -0.28 + i * 0.11);
      });
      this.notesPlayed += bar.sweep.length;
    }

    // 3) Expressive Bamboo Dizi Flute Melody
    const fluteEvs = fluteMap.get(step);
    if (fluteEvs) {
      let flutePresence = 0.94;
      if (ch === 0) flutePresence = this.musicState.ch1Solved ? 1.08 : 0.94;
      else if (ch === 1) flutePresence = 0.62 + Math.min(3, this.musicState.ch2Blooms) * 0.15;
      else if (ch === 2) flutePresence = 0.72 + Math.min(2, this.musicState.ch3Aligned || 0) * 0.16;
      else if (ch === 3) flutePresence = 0.68 + Math.min(3, this.musicState.ch4Lanterns || 0) * 0.12 + (this.musicState.ch4Solved ? 0.12 : 0);

      for (const [, midi, durSteps, vel] of fluteEvs) {
        this._playDizi(midi, time, durSteps * eighthDur * 0.96, vel * 0.165 * flutePresence);
        this.notesPlayed++;
      }
    }

    // 4) Warm Miniature Wooden Music-Box Layer
    let boxUnlocked = barIdx >= 8;
    if (ch === 0) boxUnlocked = boxUnlocked || this.musicState.ch1Envelope || this.musicState.ch1Solved;
    else if (ch === 1) boxUnlocked = boxUnlocked || this.musicState.ch2Blooms >= 1 || this.musicState.ch2Solved || this.musicState.rotorEnergy > 0.15;
    else if (ch === 2) boxUnlocked = boxUnlocked || (this.musicState.ch3Aligned || 0) >= 1 || this.musicState.ch3Solved;
    else if (ch === 3) boxUnlocked = boxUnlocked || (this.musicState.ch4Lanterns || 0) >= 1 || this.musicState.ch4Solved;

    const chapterSolved = [this.musicState.ch1Solved, this.musicState.ch2Solved, this.musicState.ch3Solved, this.musicState.ch4Solved][ch];
    if (boxUnlocked) {
      const boxEvs = boxMap.get(step);
      if (boxEvs) {
        const boost = chapterSolved ? 1.25 : 0.88;
        for (const [, midi, vel] of boxEvs) {
          this._playWoodBox(midi, time + 0.005, vel * 0.145 * boost, 0.24 + (barIdx % 2) * 0.08);
          this.notesPlayed++;
        }
      }
    }

    // 5) Chapter 2 Gentle Wooden Waterwheel Pulse
    if (ch === 1) {
      const spin = this.musicState.rotorEnergy || 0;
      if (subStep === 0 || subStep === 4) {
        this._playWoodPulse(time, subStep === 0, 0.032 + spin * 0.028);
      } else if ((subStep === 2 || subStep === 6) && (spin > 0.25 || this.musicState.ch2Solved)) {
        this._playWoodPulse(time + 0.006, false, 0.020 + spin * 0.022);
      }
    }

    // 6) Celebratory Wind-Chime Sparkle on phrase ends once chapter is solved!
    if (chapterSolved && (step === 60 || step === 124)) {
      const chimeNotes = [[93, 90], [91, 88], [93, 88], [96, 93]][ch];
      this._playWoodBox(chimeNotes[0], time + 0.04, 0.065, -0.32);
      this._playWoodBox(chimeNotes[1], time + 0.16, 0.052, 0.34);
    }
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0.0001 : 0.92, now, 0.04);
      if (!this.muted && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    if (!this.muted && !this.bgmRunning) {
      this.startBGM();
    }
  }

  getBGMDebugState() {
    return {
      bgmRunning: this.bgmRunning,
      muted: this.muted,
      ctxState: this.ctx ? this.ctx.state : 'uninitialized',
      chapter: this.musicState.chapter,
      currentStep: this.currentStep,
      notesPlayed: this.notesPlayed,
      reverbReady: !!this.reverbNode,
      cachedStrings: this.guzhengCache.size,
    };
  }

  // =========================================================================
  // TACTILE FOLEY & INTERACTIVE SOUND EFFECTS (ROUTED THROUGH SFX BUS)
  // =========================================================================

  // Authentic thick cotton-paper book page turn swoosh
  playPageTurn() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.42;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * Math.PI * 3));
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.frequency.exponentialRampToValueAtTime(1950, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(760, now + dur);
    bp.Q.value = 1.25;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp).connect(g).connect(this.sfxBus || ctx.destination);
    src.start(now);
  }

  // Soft paper flap unfold sound when opening a mechanism drawer
  playFlapOpen(opening = true) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.24;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 950 : 1550, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 1650 : 880, now + dur);
    bp.Q.value = 1.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(bp).connect(g).connect(this.sfxBus || ctx.destination);
    src.start(now);
  }

  // Crisp wood / cardboard detent click (tiles, windmill axle, Volvelle rings)
  playWoodTick(pitch = 480, vol = 0.11) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.48, now + 0.045);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    osc.connect(g).connect(this.sfxBus || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Warm Chinese pentatonic guqin pluck (physical-modeled guzheng string routed to sfxBus + gentle hall send!)
  playPluck(index = 0, vol = 0.18, dur = 0.9) {
    const ctx = this.ensure();
    if (!ctx) return;
    const D_PENT = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
    const midi = D_PENT[Math.max(0, Math.min(D_PENT.length - 1, index))];
    this._playGuzheng(midi, ctx.currentTime, vol * 1.15, 0, this.sfxBus || ctx.destination);
  }

  // Shimmering bronze bamboo wind chime
  playWindChime(baseIdx = 5) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const f = PENTATONIC[Math.min(PENTATONIC.length - 1, baseIdx)] * 2;
    [1, 1.503, 2.756].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * mult, now + i * 0.02);
      g.gain.setValueAtTime(0.001, now + i * 0.02);
      g.gain.linearRampToValueAtTime(0.06 / (i + 1), now + i * 0.02 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0006, now + 1.15);
      osc.connect(g).connect(this.sfxBus || ctx.destination);
      osc.start(now + i * 0.02);
      osc.stop(now + 1.2);
    });
  }

  // Playful soft pop for ambient easter eggs
  playPop(pitch = 460) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 0.74, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.32, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.095, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(this.sfxBus || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Weighty carved crimson seal thump + pentatonic arpeggio celebration
  playSealStamp() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(g).connect(this.sfxBus || ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    [0, 2, 4, 5, 7, 9].forEach((n, i) => {
      setTimeout(() => this.playPluck(n, 0.14, 1.05), 110 + i * 85);
    });
  }
}

export const sound = new AtlasAudio();
// Expose read-only audio handle on window for easy debugging & verification
if (typeof window !== 'undefined') {
  window.__atlasAudio = sound;
}
