/* Everything a client would change: modes, copy, glyphs, and color palettes.
   Base Ultramarine tokens also live in src/styles/tokens.css under the same theme ids. */

export type Sky = 'moon' | 'rise' | 'sun' | 'set';

export interface Theme {
  id: string;
  name: string;
  sky: Sky;            // what the dot display draws
  time: string;        // shown in dotted digits, HH:MM
  span: string;        // hours the mode covers
  glow: string;
  warm: string;
  bg: string;          // page colour, also used by the flood ring, chip and cursor
  fg: string;
  ac: string;          // accent: the flood ring and the chip dot
  cord: string;        // cord colour
  knob: [string, string]; // pull handle gradient
  rim: string;         // pull handle edge
  dot: string;         // lit dots on the pull handle
  glyph: string[];     // 5 × 5 dot glyph, '#' = lit
}

export interface ModeTokens {
  bg: string;
  fg: string;
  mut: string;
  perf: string;
  card: string;
  line: string;
  panel: string;
  pfg: string;
  pmut: string;
  pill: string;
  knob: string;
  kfg: string;
  sh: string;
  dot: string;
  accent: string;
}

export interface PalettePreset {
  id: string;
  name: string;
  hex: string;
}

export interface BuiltPalette {
  id: string;
  name: string;
  hex: string;
  key: string;
  themes: Theme[];
  tokens: ModeTokens[];
}

export const PALETTES: PalettePreset[] = [
  { id: 'ultramarine', name: 'Ultramarine', hex: '#2B36FF' },
  { id: 'sky',         name: 'Sky',         hex: '#0284C7' },
  { id: 'teal',        name: 'Teal',        hex: '#0D9488' },
  { id: 'green',       name: 'Green',       hex: '#16A34A' },
  { id: 'matcha',      name: 'Matcha',      hex: '#65A30D' },
  { id: 'amber',       name: 'Amber',       hex: '#D97706' },
  { id: 'orange',      name: 'Orange',      hex: '#EA580C' },
  { id: 'red',         name: 'Red',         hex: '#DC2626' },
  { id: 'coral',       name: 'Coral',       hex: '#E11D48' },
  { id: 'pink',        name: 'Pink',        hex: '#DB2777' },
  { id: 'purple',      name: 'Purple',      hex: '#7C3AED' },
];

export const THEMES: Theme[] = [
  { id: 'night', name: 'Night', sky: 'moon', time: '23:40', span: '22:00 – 05:00', glow: '12%', warm: '2200 K',
    bg: '#0B0B0E', fg: '#F4F3F0', ac: '#2B36FF', cord: '#8B887F', knob: ['#FBFAF7', '#DAD8D1'], rim: '#FFFFFF', dot: '#141416',
    glyph: ['.##..', '##...', '##...', '##...', '.##..'] },
  { id: 'dawn', name: 'Dawn', sky: 'rise', time: '06:10', span: '05:00 – 08:00', glow: '46%', warm: '3400 K',
    bg: '#D6D7E4', fg: '#141416', ac: '#2B36FF', cord: '#141416', knob: ['#2A2A2F', '#141416'], rim: '#4A4A52', dot: '#F8F7F4',
    glyph: ['..#..', '.###.', '#####', '.....', '#####'] },
  { id: 'day', name: 'Day', sky: 'sun', time: '12:30', span: '08:00 – 18:00', glow: '100%', warm: '5600 K',
    bg: '#E7E5E0', fg: '#141416', ac: '#2B36FF', cord: '#141416', knob: ['#3A45FF', '#2B36FF'], rim: '#6F78FF', dot: '#FFFFFF',
    glyph: ['#.#.#', '.###.', '#####', '.###.', '#.#.#'] },
  { id: 'dusk', name: 'Dusk', sky: 'set', time: '19:45', span: '18:00 – 22:00', glow: '38%', warm: '2700 K',
    bg: '#17171D', fg: '#F4F3F0', ac: '#2B36FF', cord: '#B9B7C4', knob: ['#3440FF', '#12164F'], rim: '#6A73FF', dot: '#F4F3F0',
    glyph: ['.....', '.###.', '#####', '.....', '#.#.#'] },
];

export const DEFAULT_TOKENS: ModeTokens[] = [
  {
    bg: '#0B0B0E', fg: '#F4F3F0', mut: 'rgba(244,243,240,.55)', perf: 'rgba(255,255,255,0)',
    card: 'radial-gradient(260px 220px at 75% 15%, rgba(43,54,255,.55), transparent 70%), #121215',
    line: 'rgba(255,255,255,.07)',
    panel: 'linear-gradient(165deg, #2431D8 0%, #151A6E 48%, #0C0D26 100%)',
    pfg: '#F4F3F0', pmut: 'rgba(244,243,240,.62)', pill: 'rgba(255,255,255,.1)', knob: '#F4F3F0', kfg: '#141416',
    sh: '0 28px 60px -30px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.07)',
    dot: '#F4F3F0', accent: '#2B36FF',
  },
  {
    bg: '#D6D7E4', fg: '#141416', mut: '#7C7A88', perf: 'rgba(20,20,22,0)',
    card: '#F3F3F8', line: 'rgba(20,20,22,.06)',
    panel: 'linear-gradient(180deg, #E4E6FF 0%, #BFC5FF 100%)',
    pfg: '#141416', pmut: 'rgba(20,20,22,.58)', pill: 'rgba(20,20,22,.06)', knob: '#141416', kfg: '#FFFFFF',
    sh: 'inset 0 1px 0 #fff, 0 28px 46px -30px rgba(40,40,70,.38), 0 2px 4px rgba(40,40,70,.05)',
    dot: '#141416', accent: '#2B36FF',
  },
  {
    bg: '#E7E5E0', fg: '#141416', mut: '#8B887F', perf: 'rgba(20,20,22,0)',
    card: '#F8F7F4', line: 'rgba(20,20,22,.05)',
    panel: 'linear-gradient(180deg, #F0EFEA 0%, #E3E1DB 100%)',
    pfg: '#141416', pmut: 'rgba(20,20,22,.56)', pill: 'rgba(20,20,22,.06)', knob: '#141416', kfg: '#FFFFFF',
    sh: 'inset 0 1px 0 #fff, 0 28px 46px -30px rgba(40,34,20,.35), 0 2px 4px rgba(40,34,20,.04)',
    dot: '#141416', accent: '#2B36FF',
  },
  {
    bg: '#17171D', fg: '#F4F3F0', mut: 'rgba(244,243,240,.55)', perf: 'rgba(255,255,255,0)',
    card: 'radial-gradient(300px 190px at 22% 0%, rgba(43,54,255,.42), transparent 70%), #1D1D24',
    line: 'rgba(255,255,255,.07)',
    panel: 'linear-gradient(20deg, #2B36FF 0%, #1A2096 45%, #0F1245 100%)',
    pfg: '#F4F3F0', pmut: 'rgba(244,243,240,.66)', pill: 'rgba(8,10,40,.45)', knob: '#F4F3F0', kfg: '#141416',
    sh: '0 28px 60px -30px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.07)',
    dot: '#F4F3F0', accent: '#2B36FF',
  },
];

/* ---------- color math for preset & custom palettes ---------- */
type RGB3 = [number, number, number];
function parseHex(hex: string): RGB3 {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function toHex(c: RGB3): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + h(c[0]) + h(c[1]) + h(c[2]);
}
function mixHex(a: string, b: string, t: number): string {
  const A = parseHex(a), B = parseHex(b);
  return toHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
function relLuma(hex: string): number {
  const [r, g, b] = parseHex(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function clampDarkPanel(hex: string, maxLuma = 0.165): string {
  let cur = hex;
  for (let i = 0; i < 12; i++) {
    if (relLuma(cur) <= maxLuma) return cur;
    cur = mixHex(cur, '#09090D', 0.16);
  }
  return cur;
}
function ensureLightAccent(hex: string): string {
  let cur = hex;
  for (let i = 0; i < 12; i++) {
    if (relLuma(cur) <= 0.34) return cur;
    cur = mixHex(cur, '#141416', 0.16);
  }
  return cur;
}

export function buildPalette(id: string, customHex?: string): BuiltPalette {
  const preset = PALETTES.find(p => p.id === id);
  if (id === 'ultramarine' || (!preset && !customHex)) {
    return {
      id: 'ultramarine',
      name: 'Ultramarine',
      hex: '#2B36FF',
      key: 'ultramarine:#2B36FF',
      themes: THEMES.map(t => ({ ...t, knob: [t.knob[0], t.knob[1]] as [string, string] })),
      tokens: DEFAULT_TOKENS.map(t => ({ ...t })),
    };
  }

  const rawHex = toHex(parseHex(customHex || preset?.hex || '#2B36FF')).toUpperCase();
  const name = preset ? preset.name : 'Custom';
  const [r, g, b] = parseHex(rawHex);
  const acLight = ensureLightAccent(rawHex);
  const darkTop = clampDarkPanel(rawHex, 0.165);
  const nightDarkTop = clampDarkPanel(mixHex(rawHex, '#080914', 0.12), 0.15);
  const nightMid = mixHex(darkTop, '#080914', 0.56);
  const nightBot = mixHex(darkTop, '#07070D', 0.85);
  const duskMid = mixHex(darkTop, '#0B0B14', 0.48);
  const duskBot = mixHex(darkTop, '#07070F', 0.80);

  const dawnBg = mixHex('#D8D8E2', rawHex, 0.11);
  const dawnCard = mixHex('#F6F6FA', rawHex, 0.03);
  const duskBg = mixHex('#17171D', rawHex, 0.05);
  const nightBg = mixHex('#0B0B0E', rawHex, 0.03);

  const dayKnobTop = mixHex(rawHex, '#FFFFFF', 0.10);
  const dayKnobBot = rawHex;
  const dayDot = relLuma(rawHex) > 0.44 ? '#141416' : '#FFFFFF';
  const duskKnobTop = rawHex;
  const duskKnobBot = mixHex(rawHex, '#0B0B14', 0.66);
  const duskDot = relLuma(mixHex(duskKnobTop, duskKnobBot, 0.5)) > 0.48 ? '#141416' : '#F4F3F0';

  const themes: Theme[] = [
    {
      ...THEMES[0],
      bg: nightBg, ac: rawHex,
      knob: ['#FBFAF7', '#DAD8D1'], rim: '#FFFFFF', dot: '#141416',
    },
    {
      ...THEMES[1],
      bg: dawnBg, ac: acLight,
      knob: ['#2A2A2F', '#141416'], rim: '#4A4A52', dot: '#F8F7F4',
    },
    {
      ...THEMES[2],
      bg: '#E7E5E0', ac: acLight,
      knob: [dayKnobTop, dayKnobBot], rim: mixHex(rawHex, '#FFFFFF', 0.35), dot: dayDot,
    },
    {
      ...THEMES[3],
      bg: duskBg, ac: rawHex, cord: mixHex('#B9B7C4', rawHex, 0.16),
      knob: [duskKnobTop, duskKnobBot], rim: mixHex(rawHex, '#FFFFFF', 0.30), dot: duskDot,
    },
  ];

  const tokens: ModeTokens[] = [
    {
      bg: nightBg, fg: '#F4F3F0', mut: 'rgba(244,243,240,.55)', perf: 'rgba(255,255,255,0)',
      card: `radial-gradient(260px 220px at 75% 15%, rgba(${r},${g},${b},.52), transparent 70%), #121215`,
      line: 'rgba(255,255,255,.07)',
      panel: `linear-gradient(165deg, ${nightTopColor(nightDarkTop)} 0%, ${nightMid} 48%, ${nightBot} 100%)`,
      pfg: '#F4F3F0', pmut: 'rgba(244,243,240,.66)', pill: 'rgba(255,255,255,.11)', knob: '#F4F3F0', kfg: '#141416',
      sh: '0 28px 60px -30px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.07)',
      dot: '#F4F3F0', accent: rawHex,
    },
    {
      bg: dawnBg, fg: '#141416', mut: '#757480', perf: 'rgba(20,20,22,0)',
      card: dawnCard, line: 'rgba(20,20,22,.06)',
      panel: `linear-gradient(180deg, ${mixHex('#FFFFFF', rawHex, 0.13)} 0%, ${mixHex('#FFFFFF', rawHex, 0.29)} 100%)`,
      pfg: '#141416', pmut: 'rgba(20,20,22,.58)', pill: 'rgba(20,20,22,.06)', knob: '#141416', kfg: '#FFFFFF',
      sh: 'inset 0 1px 0 #fff, 0 28px 46px -30px rgba(40,40,70,.38), 0 2px 4px rgba(40,40,70,.05)',
      dot: '#141416', accent: acLight,
    },
    {
      bg: '#E7E5E0', fg: '#141416', mut: '#8B887F', perf: 'rgba(20,20,22,0)',
      card: '#F8F7F4', line: 'rgba(20,20,22,.05)',
      panel: `linear-gradient(180deg, ${mixHex('#F0EFEA', rawHex, 0.05)} 0%, ${mixHex('#E3E1DB', rawHex, 0.11)} 100%)`,
      pfg: '#141416', pmut: 'rgba(20,20,22,.56)', pill: 'rgba(20,20,22,.06)', knob: '#141416', kfg: '#FFFFFF',
      sh: 'inset 0 1px 0 #fff, 0 28px 46px -30px rgba(40,34,20,.35), 0 2px 4px rgba(40,34,20,.04)',
      dot: '#141416', accent: acLight,
    },
    {
      bg: duskBg, fg: '#F4F3F0', mut: 'rgba(244,243,240,.55)', perf: 'rgba(255,255,255,0)',
      card: `radial-gradient(300px 190px at 22% 0%, rgba(${r},${g},${b},.40), transparent 70%), #1D1D24`,
      line: 'rgba(255,255,255,.07)',
      panel: `linear-gradient(20deg, ${darkTop} 0%, ${duskMid} 45%, ${duskBot} 100%)`,
      pfg: '#F4F3F0', pmut: 'rgba(244,243,240,.68)', pill: 'rgba(8,10,24,.42)', knob: '#F4F3F0', kfg: '#141416',
      sh: '0 28px 60px -30px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.07)',
      dot: '#F4F3F0', accent: rawHex,
    },
  ];

  return { id: preset ? preset.id : 'custom', name, hex: rawHex, key: `${preset ? preset.id : 'custom'}:${rawHex}`, themes, tokens };
}

function nightTopColor(hex: string) {
  return hex;
}

export const NEXT_GLYPH = ['..#..', '...#.', '#####', '...#.', '..#..'];

export const COPY = {
  label: 'Light',
  glow: 'Glow',
  warm: 'Warmth',
  cap: 'Pull the cord',
  release: 'Release for ',
  group: 'Light',
  modes: 'Light mode',
  next: 'Next mode',
  colorLabel: 'Color',
  customColor: 'Custom color',
  mode: (name: string, key: number) => `${name}, key ${key}`,
  tag: (cur: string, next: string) => `Pull cord: ${cur}. Press to switch to ${next}, or pull down and release`,
};

export const STORE_KEY = 'pull-cord:theme';
export const STORE_PALETTE_KEY = 'pull-cord:palette';
export const STORE_CUSTOM_KEY = 'pull-cord:custom-color';

export interface Content { themes: Theme[]; copy: typeof COPY; nextGlyph: string[] }
export const CONTENT: Content = { themes: THEMES, copy: COPY, nextGlyph: NEXT_GLYPH };
