// Procedural Web Audio engine for 《山河折纸集 · 小狐游记》
// Crisp cardstock page flip, pentatonic guqin plucks, wooden clicks, wind chimes, water rush, seal stamp

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

class AtlasAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(m) {
    this.muted = !!m;
  }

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

    src.connect(bp).connect(g).connect(ctx.destination);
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

    src.connect(bp).connect(g).connect(ctx.destination);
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

    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Warm Chinese pentatonic guqin pluck
  playPluck(index = 0, vol = 0.14, dur = 0.9) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = PENTATONIC[Math.max(0, Math.min(PENTATONIC.length - 1, index))];

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 5.0, now);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.4, now + dur);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(vol, now + 0.012);
    g1.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(vol * 0.32, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.48);

    osc1.connect(lp).connect(g1).connect(ctx.destination);
    osc2.connect(g2).connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur * 0.52);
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
      osc.connect(g).connect(ctx.destination);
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
    osc.connect(g).connect(ctx.destination);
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
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);

    [0, 2, 4, 5, 7, 9].forEach((n, i) => {
      setTimeout(() => this.playPluck(n, 0.12, 1.05), 110 + i * 85);
    });
  }
}

export const sound = new AtlasAudio();
