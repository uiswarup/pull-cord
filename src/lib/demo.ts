/* The 14 s demo: a virtual cursor path and the presses it makes.
   Points are offsets from anchors the component reports, so the script fits any container:
   'tag'  — top of the pull handle at rest,  'card' — centre of the card,  'sw0' — the first mode button. */
export const T = 14;
export const STEP = 1 / 120;

export type Anchor = 'tag' | 'card' | 'sw0';
export const PATH: [number, Anchor, number, number][] = [
  [0, 'card', 290, 84], [.35, 'card', 290, 84],
  [1.25, 'tag', -80, 85], [1.5, 'tag', -80, 85],
  [2.05, 'tag', 2, 52], [2.25, 'tag', 2, 52], [2.95, 'tag', 10, 144], [3.35, 'tag', 10, 144],      // pull → Dawn
  [4.3, 'tag', 160, 130], [5, 'tag', 160, 130],
  [5.5, 'tag', 2, 52], [6, 'tag', 2, 52],                                                        // tap → Day
  [6.9, 'tag', -160, 170], [8, 'tag', -160, 170],
  [8.45, 'tag', -2, 52], [8.6, 'tag', -2, 52], [9.15, 'tag', -44, 140], [9.5, 'tag', -44, 140],    // pull at an angle → Dusk
  [10.3, 'card', -250, 144], [10.5, 'card', -250, 144],
  [11.3, 'sw0', 2, 3], [12.2, 'sw0', 2, 3],                                                      // mode button → Night
  [12.9, 'card', 10, 289], [13.7, 'card', 290, 84], [14, 'card', 290, 84],
];
export const EVENTS: [number, 'down' | 'up'][] = [[2.25, 'down'], [3.2, 'up'], [5.6, 'down'], [5.72, 'up'], [8.6, 'down'], [9.3, 'up'], [11.6, 'down'], [11.72, 'up']];

const smooth = (p: number) => { p = Math.min(1, Math.max(0, p)); return p * p * (3 - 2 * p); };
export function cursorAt(t: number, anchor: (a: Anchor) => [number, number]): [number, number] {
  const wp = (p: (typeof PATH)[number]): [number, number] => { const a = anchor(p[1]); return [a[0] + p[2], a[1] + p[3]]; };
  for (let i = 1; i < PATH.length; i++) if (t <= PATH[i][0]) {
    const a = PATH[i - 1], b = PATH[i], p = smooth((t - a[0]) / (b[0] - a[0])), A = wp(a), B = wp(b);
    return [A[0] + (B[0] - A[0]) * p, A[1] + (B[1] - A[1]) * p];
  }
  return wp(PATH[PATH.length - 1]);
}
