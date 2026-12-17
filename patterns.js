// Batidas: cada letra de "strokes" é um movimento da mão direita.
//   d = ↓ baixo   u = ↑ cima   x = abafar (●)   . = pausa (~)
// "fingers" tem a letra mostrada em cima de cada seta (P, i, R, D…), na mesma posição.
// Cada seta dura um clique do metrônomo e a batida se repete em ciclo.
// Fonte: apostila do professor (ritmos 2º a 7º). "ab" = abafar.

// beats = tempos do compasso (2/4, 3/4, 4/4) · subdiv = notas por tempo · bpm = andamento inicial.
// Ao escolher a batida, o app já ajusta compasso, notas por tempo e andamento.
export const PRESETS = [
  { name: 'Toada',                 strokes: 'dudd',     fingers: '', beats: 4, subdiv: 1, bpm: 80 },
  // Cateretê (videoaula, 4/4, ♩=99): ↓ semínima, ↓ colcheia, ↑ semínima, ↑ colcheia, ↓ semínima
  { name: 'Cateretê',              strokes: 'd.du.ud.', fingers: '', beats: 4, subdiv: 2, bpm: 99 },
  // Cururu (apostila: ↓ ✕ ↑ ↓ ✕), 2/4: ↓ colcheia, ✕ semicolcheia, ↑ semicolcheia, ↓ colcheia, ✕ colcheia
  { name: 'Cururu',                strokes: 'd.xud.x.', fingers: '', beats: 2, subdiv: 4, bpm: 85 },
  { name: 'Pagode de viola',       strokes: 'duxuxu',   fingers: '', beats: 2, subdiv: 3, bpm: 90 },
  { name: 'Valsa / Valsa caipira', strokes: 'ddd',      fingers: '', beats: 3, subdiv: 1, bpm: 110 },
  { name: 'Xote',                  strokes: 'dddud',    fingers: '', beats: 2, subdiv: 2, bpm: 90 },
  // Guarânia (partitura "Chalana", 3/4, ♩=85): ↓↑↓↑ colcheias + ↓ semínima (a pausa segura o som)
  { name: 'Guarânia',              strokes: 'dudud.',   fingers: '', beats: 3, subdiv: 2, bpm: 85 },
  // Pop / Balada (partitura "Deixaria Tudo", 4/4, ♩=72): ↓ semínima, ↓ colch. pontuada, ↑ colcheia, ↑ colcheia, ↑ semicolcheia, ↓ semínima
  { name: 'Pop / Balada',          strokes: 'd...d..u.u.ud...', fingers: '', beats: 4, subdiv: 4, bpm: 72 },
];

const NEXT = { d: 'u', u: 'x', x: '.', '.': 'd' };
/** Ordem ao tocar no quadradinho: ↓ → ↑ → ✕ → · */
export const nextStroke = (c) => NEXT[c] ?? 'd';

const FINGERS = [' ', 'P', 'i', 'R', 'D'];
/** Ordem ao tocar na letra: (nada) → P → i → R → D */
export const nextFinger = (c) => FINGERS[(FINGERS.indexOf(c) + 1) % FINGERS.length] ?? ' ';

/** Garante que fingers tem o mesmo tamanho de strokes. */
export const fingersOf = (p) => (p.fingers ?? '').padEnd(p.strokes.length, ' ').slice(0, p.strokes.length);

/** Contagem embaixo das setas: número no ↓ e no abafado, "e" no ↑, vazio na pausa. */
export function countsOf(strokes) {
  let n = 0;
  return [...strokes].map((c) => (c === 'd' || c === 'x' ? String(++n) : c === 'u' ? 'e' : ''));
}

export const GLYPH = { d: '↓', u: '↑', x: '✕', '.': '·' };
