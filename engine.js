// Motor do metrônomo com Web Audio.
// Cada clique é agendado no relógio do áudio (precisão de amostra), alguns
// milissegundos antes de tocar. Por isso o tempo não oscila, mesmo se a tela travar.

const LOOKAHEAD = 0.12;   // segundos agendados à frente
const INTERVAL = 25;      // ms entre cada rodada do agendador

export class Metronome {
  constructor() {
    this.ctx = null;
    this.config = null;
    this.running = false;
    this.timer = null;
    this.queue = [];      // cliques agendados, esperando para aparecer na tela
    this.last = null;     // clique que está soando agora
    this.sources = [];
    this.sounds = null;
  }

  /** Cria o áudio. Precisa ser chamado dentro de um toque do usuário. */
  ensureAudio() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.sounds = makeSounds(this.ctx);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  start(config) {
    this.stop();
    this.ensureAudio();
    this.config = config;
    this.running = true;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.slot = 0;
    this.bar = 0;
    this.bpm = config.progressive ? config.progStart : config.bpm;
    this.barsAtBpm = 0;
    this.step = 0; // conta os cliques depois da contagem: é ele que anda pelas setas
    this.schedule();
    this.timer = setInterval(() => this.schedule(), INTERVAL);
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    this.timer = null;
    for (const s of this.sources) { try { s.stop(); } catch (_) { /* já parou */ } }
    this.sources = [];
    this.queue = [];
    this.last = null;
    this.lastStrum = null;
  }

  /** Agenda todos os cliques que caem dentro da janela à frente. */
  schedule() {
    if (!this.running) return;
    const c = this.config;
    const horizon = this.ctx.currentTime + LOOKAHEAD;
    while (this.nextTime < horizon) {
      if (!c.progressive) this.bpm = c.bpm;
      const slotsPerBar = Math.max(1, c.beats * c.subdiv);
      if (this.slot >= slotsPerBar) this.slot = 0;
      const countIn = c.countIn && this.bar === 0;
      const kind = this.slot === 0 && c.accent ? 0 : (this.slot % c.subdiv === 0 ? 1 : 2);

      const set = this.sounds[c.sound] ?? this.sounds[0];
      if (set.viola && !countIn) this.strum(set, c, kind, this.nextTime);
      else this.play(set.viola ? this.sounds[0] : set, kind, this.nextTime, c.volume); // contagem: clique de madeira
      this.queue.push({ time: this.nextTime, slot: this.slot, bar: this.bar, countIn, bpm: this.bpm, subdiv: c.subdiv, step: countIn ? -1 : this.step++ });

      this.slot++;
      if (this.slot >= slotsPerBar) {
        this.slot = 0;
        if (c.progressive && !countIn) {
          this.barsAtBpm++;
          if (this.barsAtBpm >= c.progEvery) {
            this.bpm = Math.min(this.bpm + c.progStep, c.progMax);
            this.barsAtBpm = 0;
          }
        }
        this.bar++;
      }
      this.nextTime += 60 / this.bpm / c.subdiv;
    }
  }

  /**
   * Som de viola: toca o movimento da seta da vez (↓ rasqueado para baixo, ↑ para cima,
   * ✕ abafado, · nada). Sem "seguir as setas": ↓ nos tempos e ↑ nas subdivisões.
   */
  strum(set, c, kind, when) {
    let stroke;
    if (c.follow && c.strokes) stroke = c.strokes[this.step % c.strokes.length];
    else stroke = kind === 2 ? 'u' : 'd';
    const buf = { d: set.down, u: set.up, x: set.mute }[stroke];
    if (!buf) return; // pausa: deixa a viola soar
    const accent = kind === 0 ? 1 : 0.75;
    // abafa o som anterior, como a mão faz na viola de verdade
    if (this.lastStrum) this.lastStrum.gain.setTargetAtTime(0, when, 0.04);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = c.volume * accent;
    src.connect(g).connect(this.master);
    src.start(when);
    this.lastStrum = g;
    this.sources.push(src);
    src.onended = () => { this.sources = this.sources.filter((s) => s !== src); };
  }

  play(set, kind, when, volume) {
    const src = this.ctx.createBufferSource();
    src.buffer = set[kind];
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(g).connect(this.master);
    src.start(when);
    this.sources.push(src);
    src.onended = () => { this.sources = this.sources.filter((s) => s !== src); };
  }

  /** O clique que está soando agora (desconta o atraso da saída de áudio). */
  current() {
    if (!this.running) return null;
    const now = this.ctx.currentTime - (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    while (this.queue.length && this.queue[0].time <= now) this.last = this.queue.shift();
    return this.last;
  }
}

/** Gera os sons: [acento, tempo, subdivisão] para madeira, bip e agudo; e a viola. */
function makeSounds(ctx) {
  const click = (freq, ms, amp, wood) => {
    const sr = ctx.sampleRate;
    const n = Math.floor((sr * ms) / 1000);
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const env = Math.exp(-t * (wood ? 90 : 45));
      let s = Math.sin(2 * Math.PI * freq * t);
      if (wood) s = 0.75 * s + 0.25 * Math.sin(2 * Math.PI * freq * 2.3 * t) + (i < 80 ? rnd() * 0.6 : 0);
      d[i] = s * env * amp;
    }
    return buf;
  };
  return [
    [click(1650, 60, 1.0, true), click(1150, 60, 0.8, true), click(900, 50, 0.45, true)],
    [click(1000, 70, 0.9, false), click(800, 70, 0.7, false), click(800, 50, 0.35, false)],
    [click(2500, 50, 0.9, false), click(2000, 50, 0.7, false), click(1600, 40, 0.35, false)],
    violaKit(ctx),
  ];
}

/**
 * Viola sintetizada (Karplus-Strong), afinação Cebolão Ré, cordas soltas = acorde de Ré.
 * 5ª Lá, 4ª Ré, 3ª Fá#, 2ª Lá, 1ª Ré. As 3 cordas graves têm o par uma oitava acima.
 */
function violaKit(ctx) {
  const sr = ctx.sampleRate;
  const COURSES = [110.0, 146.83, 185.0, 220.0, 293.66]; // 5ª → 1ª
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

  // uma corda beliscada: ruído que vai ficando "afinado" e se apagando
  const pluck = (freq, seconds, damp) => {
    const n = Math.floor(sr * seconds);
    const out = new Float32Array(n);
    const N = Math.max(2, Math.round(sr / freq));
    let prev = 0;
    for (let i = 0; i < N && i < n; i++) { const r = rnd(); out[i] = (r + prev) * 0.5; prev = r; }
    for (let i = N; i < n; i++) out[i] = damp * 0.5 * (out[i - N] + out[i - N + 1]);
    return out;
  };

  const strum = (order, spreadMs, seconds, damp, gain) => {
    const n = Math.floor(sr * seconds);
    const mix = new Float32Array(n);
    order.forEach((course, k) => {
      const f = COURSES[course];
      const start = Math.floor((k * spreadMs * sr) / 1000);
      const pair = course <= 2 ? f * 2 : f * 1.003; // oitava nas graves, unísono nas agudas
      const a = pluck(f, seconds, damp);
      const b = pluck(pair, seconds, damp);
      for (let i = 0; start + i < n; i++) mix[start + i] += a[i] * 0.6 + b[i] * (course <= 2 ? 0.35 : 0.5);
    });
    let peak = 0;
    for (const v of mix) peak = Math.max(peak, Math.abs(v));
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (mix[i] / (peak || 1)) * gain * Math.exp(-(i / sr) * 1.6);
    return buf;
  };

  return {
    viola: true,
    down: strum([0, 1, 2, 3, 4], 14, 1.6, 0.996, 0.85),   // ↓ da 5ª para a 1ª
    up: strum([4, 3, 2, 1], 11, 1.4, 0.995, 0.65),         // ↑ da 1ª para a 4ª
    mute: strum([0, 1, 2, 3, 4], 6, 0.12, 0.9, 0.7),       // ✕ abafado ("tchá")
  };
}
