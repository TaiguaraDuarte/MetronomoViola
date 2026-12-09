// Batidas: cada letra de "strokes" é um movimento da mão direita.
//   d = ↓ baixo   u = ↑ cima   x = abafar (●)   . = pausa (~)
// "fingers" tem a letra mostrada em cima de cada seta (P, i, R, D…), na mesma posição.
// Cada seta dura um clique do metrônomo e a batida se repete em ciclo.
// Fonte: apostila do professor (ritmos 2º a 7º). "ab" = abafar.

export const PRESETS = [
  { name: 'Toada',                strokes: 'dudd',   fingers: '' },
  { name: 'Cateretê',             strokes: 'dduud',  fingers: '' },
  { name: 'Cururu',               strokes: 'dxudx',  fingers: '' },
  { name: 'Pagode de viola',      strokes: 'duxuxu', fingers: '' },
  { name: 'Valsa / Valsa caipira', strokes: 'ddd',   fingers: '' },
  { name: 'Xote',                 strokes: 'dddud',  fingers: '' },
  { name: 'Guarânia',             strokes: 'dudud.', fingers: '' }, // 3/4: ↓↑↓↑↓ + pausa = 6 cliques
];

const NEXT = { d: 'u', u: 'x', x: '.', '.': 'd' };
/** Ordem ao tocar no quadradinho: ↓ → ↑ → ✕ → · */
export const nextStroke = (c) => NEXT[c] ?? 'd';

const FINGERS = [' ', 'P', 'i', 'R', 'D'];
/** Ordem ao tocar na letra: (nada) → P → i → R → D */
export const nextFinger = (c) => FINGERS[(FINGERS.indexOf(c) + 1) % FINGERS.length] ?? ' ';

/** Garante que fingers tem o mesmo tamanho de strokes. */
export const fingersOf = (p) => (p.fingers ?? '').padEnd(p.strokes.length, ' ').slice(0, p.strokes.length);

export const GLYPH = { d: '↓', u: '↑', x: '✕', '.': '·' };
