import { Metronome } from './engine.js';
import { PRESETS, GLYPH, nextStroke, nextFinger, fingersOf, countsOf } from './patterns.js';

// Versão mostrada no rodapé. Ao lançar atualização, mude aqui e no android/app/build.gradle.
const VERSION = '1.0.3';

// ---------------- estado (salvo no celular) ----------------
const DEFAULTS = {
  // primeira abertura: já começa com o compasso e andamento da 1ª batida
  bpm: PRESETS[0].bpm, beats: PRESETS[0].beats, subdiv: PRESETS[0].subdiv, follow: true,
  sound: 3, volume: 80, accent: true, countIn: true,
  progressive: false, progStart: 60, progStep: 5, progEvery: 8, progMax: 100,
  reminderOn: true, reminderMin: 30,
  patternsVersion: 3, soundsVersion: 2,
  pattern: PRESETS[0],
  custom: [],
};
const state = load();

function load() {
  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('metronomo') || '{}') }; }
  catch (_) { s = { ...DEFAULTS }; }
  // versões antigas guardavam 0 = desligado e permitiam 40 min
  if (s.reminderMin === 0) { s.reminderOn = false; s.reminderMin = 30; }
  s.reminderMin = Math.min(30, Math.max(1, s.reminderMin));
  // batidas antigas (antes da apostila): volta para a primeira da lista nova
  if (s.patternsVersion !== 3) { s.pattern = PRESETS[0]; s.patternsVersion = 3; }
  // a bateria saiu e a viola virou o som padrão
  if (s.soundsVersion !== 2) { s.sound = 3; s.soundsVersion = 2; }
  return s;
}
function save() {
  try { localStorage.setItem('metronomo', JSON.stringify(state)); } catch (_) { /* sem espaço */ }
}
const config = () => ({
  bpm: state.bpm, beats: state.beats, subdiv: state.subdiv, accent: state.accent, countIn: state.countIn,
  sound: state.sound, volume: state.volume / 100, progressive: state.progressive,
  follow: state.follow, strokes: state.pattern.strokes,
  progStart: state.progStart, progStep: state.progStep, progEvery: state.progEvery, progMax: state.progMax,
});

// ---------------- utilidades ----------------
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ARROW = {
  d: '<svg width="22" height="28" viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v21M5 17l7 7 7-7"/></svg>',
  u: '<svg width="22" height="28" viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 25V4M5 11l7-7 7 7"/></svg>',
  x: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  '.': '<span aria-hidden="true" style="font-size:20px">·</span>',
};
// Setas compridas para a tela principal: crescem com a altura do quadrado.
const ARROW_BIG = {
  d: '<svg viewBox="0 0 24 96" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v87M4 82l8 9 8-9"/></svg>',
  u: '<svg viewBox="0 0 24 96" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 92V5M4 14l8-9 8 9"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  '.': '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>',
};
const NAME = { d: 'Para baixo', u: 'Para cima', x: 'Abafar', '.': 'Pausa' };
const CLS = { d: '', u: 'u', x: 'x', '.': 'r' };
const PLAY_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>';
const PAUSE_ICON = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>';


function chips(el, items, selected, onPick) {
  el.innerHTML = items.map(([v, label]) =>
    `<button class="chip${v === selected ? ' sel' : ''}" data-v="${v}">${esc(label)}</button>`).join('');
  el.onclick = (e) => {
    const b = e.target.closest('.chip');
    if (b) onPick(items.find(([v]) => String(v) === b.dataset.v)[0]);
  };
}

/** Colunas da grade conforme a batida: preenche a largura toda, sem sobrar espaço. */
function gridCols(n) {
  if (n <= 9) return n;                 // até 9 quadrados: uma linha só
  if (n % 2 === 0 && n / 2 <= 9) return n / 2;  // 12 → 2 linhas de 6, 16 → 2 de 8
  return 8;
}

/** Desenha a grade de setas dentro de el. */
function renderGrid(el, p, current = -1, editable = false) {
  el.style.gridTemplateColumns = `repeat(${gridCols(p.strokes.length)}, minmax(0, 1fr))`;
  el.innerHTML = gridHtml(p, current, editable);
}

/** Cada seta: letra do dedo em cima, a seta, e a contagem embaixo (1 e 2 e…). */
function gridHtml(p, current = -1, editable = false) {
  const fingers = fingersOf(p);
  const hasLetters = fingers.trim() !== '';
  const counts = countsOf(p.strokes);
  return [...p.strokes].map((c, i) => {
    const on = i === current;
    const f = fingers[i].trim();
    const finger = editable
      ? `<button class="finger edit" data-f="${i}" aria-label="Letra do movimento ${i + 1}">${esc(f) || '+'}</button>`
      : (hasLetters ? `<span class="finger${on ? ' on' : ''}">${esc(f) || '&nbsp;'}</span>` : '');
    const tag = editable ? 'button' : 'div';
    const attrs = editable ? ` data-i="${i}" aria-label="${NAME[c]}, movimento ${i + 1}"` : '';
    return `<div class="cell">${finger}<${tag} class="box ${CLS[c]}${on ? ' on' : ''}"${attrs}>${(editable ? ARROW : ARROW_BIG)[c]}</${tag}>` +
      `<span class="count${on ? ' on' : ''}">${counts[i] || '&nbsp;'}</span></div>`;
  }).join('');
}

// ---------------- navegação (o botão Voltar do Android funciona) ----------------
const screens = { main: $('screen-main'), patterns: $('screen-patterns'), settings: $('screen-settings') };
function show(name, push = true) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
  if (name === 'patterns') { editing = { ...state.pattern }; renderPatterns(); }
  if (name === 'settings') renderSettings();
  if (name === 'main') renderMain();
  if (push && name !== 'main') {
    try { history.pushState({ screen: name }, ''); pushed = true; } catch (_) { pushed = false; }
  }
  window.scrollTo(0, 0);
}
let pushed = false;
/** Volta para a tela principal (usa o histórico, para o botão Voltar do Android funcionar). */
function goBack() {
  if (pushed) history.back();
  else show('main', false);
}
window.addEventListener('popstate', () => { pushed = false; show(history.state?.screen || 'main', false); });
document.querySelectorAll('.back').forEach((b) => (b.onclick = goBack));
$('go-settings').onclick = () => show('settings');
$('go-patterns').onclick = () => show('patterns');
document.querySelectorAll('.ver').forEach((el) => (el.textContent = VERSION));

// ---------------- janela (digitar / avisos) ----------------
function ask({ title, text = '', value = null, numeric = false }) {
  const dlg = $('dialog');
  $('dlg-title').textContent = title;
  $('dlg-text').textContent = text;
  $('dlg-text').hidden = !text;
  const input = $('dlg-input');
  input.hidden = value === null;
  $('dlg-cancel').hidden = value === null;
  input.value = value ?? '';
  input.inputMode = numeric ? 'numeric' : 'text';
  return new Promise((resolve) => {
    dlg.onclose = () => resolve(dlg.returnValue === 'ok' ? input.value : null);
    dlg.returnValue = '';
    dlg.showModal();
    if (value !== null) setTimeout(() => input.select(), 50);
  });
}

// ---------------- TELA 1: METRÔNOMO ----------------
const engine = new Metronome();
let playing = false;
let tick = null;
let studySeconds = 0;
let studyTimer = null;
let wakeLock = null;
let taps = [];

function setMeter(beats, subdiv) {
  state.beats = beats;
  state.subdiv = subdiv;
  changed();
}
function setBpm(v) { state.bpm = clamp(Math.round(v), 40, 220); changed(); }

/** Qualquer mudança: salva, avisa o som e redesenha. */
function changed() {
  save();
  if (playing) engine.config = config();
  renderMain();
}

function renderMain() {
  // cada clique anda uma seta; a batida se repete em ciclo
  const cur = playing && tick && !tick.countIn && tick.step >= 0 ? tick.step % state.pattern.strokes.length : -1;
  const curBeat = playing && tick ? Math.floor(tick.slot / state.subdiv) : -1;

  $('beats').innerHTML = Array.from({ length: state.beats }, (_, i) =>
    `<div class="beat${i === 0 ? ' first' : ''}${i === curBeat ? ' on' : ''}"></div>`).join('');

  const shown = playing && state.progressive && tick ? tick.bpm : state.bpm;
  $('bpm-num').textContent = shown;
  $('bpm-hint').textContent = playing && state.progressive ? 'bpm · treino progressivo' : 'bpm · toque para digitar';
  $('bpm-range').value = state.bpm;

  chips($('meter'), [[2, '2/4'], [3, '3/4'], [4, '4/4']], state.beats, (b) => setMeter(b, state.subdiv));
  chips($('subdiv'), [[1, '1'], [2, '2'], [3, '3'], [4, '4']], state.subdiv, (s) => setMeter(state.beats, s));

  $('pattern-name').textContent = state.pattern.name;
  $('follow').checked = state.follow;
  $('follow-area').hidden = !state.follow;
  $('follow-card').classList.toggle('big', state.follow);
  $('main-spacer').hidden = state.follow;
  renderGrid($('grid'), state.pattern, cur);
  // só aparece durante a contagem inicial
  $('arrow-hint').hidden = !(playing && tick?.countIn);

  let info = 'Parado';
  if (playing && tick) {
    const beatTxt = `Tempo ${curBeat + 1} de ${state.beats}`;
    info = tick.countIn ? `Contagem<br>${beatTxt}` : `Compasso ${tick.bar + (state.countIn ? 0 : 1)}<br>${beatTxt}`;
  }
  $('bar-info').innerHTML = info;
  $('play').innerHTML = playing ? PAUSE_ICON : PLAY_ICON;
  $('play').setAttribute('aria-label', playing ? 'Pausar' : 'Tocar');
  renderStudy();
}

function renderStudy() {
  const m = String(Math.floor(studySeconds / 60)).padStart(2, '0');
  const s = String(studySeconds % 60).padStart(2, '0');
  $('study').innerHTML = `Estudo<br>${m}:${s}`;
}

$('bpm-minus').onclick = () => setBpm(state.bpm - 1);
$('bpm-plus').onclick = () => setBpm(state.bpm + 1);
$('bpm-range').oninput = (e) => setBpm(Number(e.target.value));
$('bpm-edit').onclick = async () => {
  const v = await ask({ title: 'Andamento (bpm)', value: String(state.bpm), numeric: true });
  if (v !== null && Number(v) > 0) setBpm(Number(v));
};
$('tap').onclick = () => {
  const t = performance.now();
  if (taps.length && t - taps[taps.length - 1] > 2000) taps = [];
  taps.push(t);
  if (taps.length > 5) taps.shift();
  if (taps.length >= 2) setBpm(60000 / ((taps[taps.length - 1] - taps[0]) / (taps.length - 1)));
};
$('follow').onchange = (e) => { state.follow = e.target.checked; changed(); };
$('play').onclick = () => (playing ? stop() : start());

function start() {
  engine.start(config());
  playing = true;
  tick = null;
  keepAwake(true);
  studyTimer = setInterval(() => {
    studySeconds++;
    renderStudy();
    if (state.reminderOn && studySeconds % (state.reminderMin * 60) === 0) {
      ask({ title: 'Hora da pausa', text: `Você está tocando há ${state.reminderMin} minutos. Descanse as mãos por 5 minutos.` });
    }
  }, 1000);
  renderMain();
  requestAnimationFrame(frame);
}

function stop() {
  engine.stop();
  playing = false;
  tick = null;
  clearInterval(studyTimer);
  keepAwake(false);
  renderMain();
}

/** A cada quadro da tela: se o clique mudou, redesenha. */
function frame() {
  if (!playing) return;
  const t = engine.current();
  if (t && t !== tick) {
    tick = t;
    if (!screens.main.hidden) renderMain();
  }
  requestAnimationFrame(frame);
}

/** Mantém a tela acesa enquanto toca (plugin no app Android, Wake Lock no navegador). */
async function keepAwake(on) {
  try {
    const plugin = window.Capacitor?.Plugins?.KeepAwake;
    if (plugin) return on ? plugin.keepAwake() : plugin.allowSleep();
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (_) { /* sem suporte: segue sem manter a tela acesa */ }
}

// ---------------- TELA 2: BATIDAS ----------------
let editing = { ...state.pattern };

function renderPatterns() {
  const all = [...PRESETS, ...state.custom.map((p) => ({ ...p, custom: true }))];
  $('preset-list').innerHTML = all.map((p, i) => {
    const sel = p.name === editing.name && p.strokes === editing.strokes;
    return `<div class="preset${sel ? ' sel' : ''}" data-i="${i}" role="button" tabindex="0">` +
      `<div class="grow"><div class="name">${esc(p.name)}</div><small>${fingersOf(p).trim() ? esc(fingersOf(p).replace(/ /g, '·')) + ' · ' : ''}${p.beats ? `${p.beats}/4 · ${p.subdiv} por tempo · ${p.bpm} bpm` : `${p.strokes.length} movimentos`}</small></div>` +
      `<span class="glyphs">${[...p.strokes].map((c) => GLYPH[c]).join('')}</span>` +
      (p.custom ? `<button class="del link" data-del="${i - PRESETS.length}">Excluir</button>` : '') +
      `</div>`;
  }).join('');
  $('preset-list').onclick = (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      state.custom.splice(Number(del.dataset.del), 1);
      save();
      renderPatterns();
      return;
    }
    const row = e.target.closest('.preset');
    if (row) { const p = all[Number(row.dataset.i)]; editing = { name: p.name, strokes: p.strokes, fingers: fingersOf(p), beats: p.beats, subdiv: p.subdiv, bpm: p.bpm }; renderPatterns(); }
  };

  $('edit-name').textContent = editing.name;
  $('edit-count').textContent = `${editing.strokes.length} movimentos`;
  renderGrid($('edit-grid'), editing, -1, true);
  $('edit-grid').onclick = (e) => {
    const f = e.target.closest('[data-f]');
    if (f) {
      const arr = [...fingersOf(editing)];
      arr[Number(f.dataset.f)] = nextFinger(arr[Number(f.dataset.f)]);
      editing = { ...editing, fingers: arr.join('') };
      renderPatterns();
      return;
    }
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const i = Number(b.dataset.i);
    const arr = [...editing.strokes];
    arr[i] = nextStroke(arr[i]);
    editing = { ...editing, strokes: arr.join('') };
    renderPatterns();
  };
}

/** Muda a quantidade de movimentos da batida em edição. */
$('edit-less').onclick = () => {
  if (editing.strokes.length <= 1) return;
  editing = { ...editing, strokes: editing.strokes.slice(0, -1), fingers: fingersOf(editing).slice(0, -1) };
  renderPatterns();
};
$('edit-more').onclick = () => {
  if (editing.strokes.length >= 16) return;
  editing = { ...editing, strokes: editing.strokes + 'd', fingers: fingersOf(editing) + ' ' };
  renderPatterns();
};

$('save-new').onclick = async () => {
  const name = await ask({ title: 'Nome da batida', value: 'Minha batida' });
  if (name === null) return;
  const p = { name: name.trim().slice(0, 30) || 'Minha batida', strokes: editing.strokes, fingers: fingersOf(editing),
    beats: editing.beats ?? state.beats, subdiv: editing.subdiv ?? state.subdiv, bpm: editing.bpm ?? state.bpm };
  state.custom.push(p);
  editing = { ...p };
  save();
  renderPatterns();
};
$('use-pattern').onclick = () => {
  state.pattern = { name: editing.name, strokes: editing.strokes, fingers: fingersOf(editing) };
  // a batida já define compasso, notas por tempo e andamento
  if (editing.beats) { state.beats = editing.beats; state.subdiv = editing.subdiv; }
  if (editing.bpm) state.bpm = clamp(editing.bpm, 40, 220);
  changed();
  goBack();
};

// ---------------- TELA 3: SOM E TREINO ----------------
function renderSettings() {
  chips($('sound'), [[3, 'Viola'], [0, 'Madeira'], [1, 'Bip'], [2, 'Agudo']], state.sound, (s) => { state.sound = s; changed(); renderSettings(); preview(); });
  $('volume').value = state.volume;
  $('accent').checked = state.accent;
  $('countIn').checked = state.countIn;
  $('progressive').checked = state.progressive;

  const steps = [
    ['progStart', 'Começar em', `${state.progStart} bpm`, 5, 40, () => state.progMax],
    ['progStep', 'Subir', `+${state.progStep} bpm`, 1, 1, () => 20],
    ['progEvery', 'A cada', `${state.progEvery} compassos`, 1, 1, () => 64],
    ['progMax', 'Parar em', `${state.progMax} bpm`, 5, () => state.progStart, () => 220],
  ];
  $('steppers').innerHTML = steps.map(([k, label, v]) =>
    `<div class="stepper"><span class="label">${label}</span><span class="v">${v}</span>` +
    `<div class="chips"><button class="chip" data-k="${k}" data-d="-1" aria-label="Diminuir ${label}">−</button>` +
    `<button class="chip" data-k="${k}" data-d="1" aria-label="Aumentar ${label}">+</button></div></div>`).join('');
  $('steppers').onclick = (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const [k, , , step, min, max] = steps.find(([key]) => key === b.dataset.k);
    const lo = typeof min === 'function' ? min() : min;
    state[k] = clamp(state[k] + step * Number(b.dataset.d), lo, max());
    changed();
    renderSettings();
  };
  $('prog-text').textContent =
    `Começa em ${state.progStart} e sobe ${state.progStep} bpm a cada ${state.progEvery} compassos, até ${state.progMax}.`;

  $('reminderOn').checked = state.reminderOn;
  $('reminder').value = state.reminderMin;
  $('reminder-val').textContent = `${state.reminderMin} min`;
  $('reminder-row').hidden = !state.reminderOn;
}

$('volume').oninput = (e) => { state.volume = Number(e.target.value); changed(); };
$('accent').onchange = (e) => { state.accent = e.target.checked; changed(); };
$('countIn').onchange = (e) => { state.countIn = e.target.checked; changed(); };
$('progressive').onchange = (e) => { state.progressive = e.target.checked; changed(); };
$('reminderOn').onchange = (e) => { state.reminderOn = e.target.checked; changed(); renderSettings(); };
$('reminder').oninput = (e) => {
  state.reminderMin = Number(e.target.value);
  $('reminder-val').textContent = `${state.reminderMin} min`;
  save();
};

/** Toca um clique para você ouvir o som escolhido. */
function preview() {
  if (playing) return;
  engine.ensureAudio();
  const set = engine.sounds[state.sound];
  const when = engine.ctx.currentTime + 0.02;
  if (set.viola) engine.strum(set, { follow: false, volume: state.volume / 100 }, 0, when);
  else engine.play(set, 0, when, state.volume / 100);
}

// ---------------- app instalável (PWA) ----------------
// No navegador, registra o service worker (funciona offline e pode ser instalado).
// Dentro do app Android (Capacitor) não precisa.
if ('serviceWorker' in navigator && !window.Capacitor) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* sem suporte: segue normal */ });
  });
}

// ---------------- início ----------------
try { history.replaceState({ screen: 'main' }, ''); } catch (_) { /* navegador sem histórico */ }
show('main', false);
