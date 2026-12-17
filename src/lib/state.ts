/* The state machine. One model, two event sources (a person, the demo cursor).
   States: idle · dragging · armed (pulled past the threshold) · switching (floods in flight).
   Events: select, step, tagDown, dragTo, tagUp, ptrMove, setPalette. Time only moves through advance(t). */
import type { BuiltPalette, ModeTokens, Theme } from '../content';
import { Spring, clamp, lerp, rgb, smooth, type RGB } from './math';

export type Src = 'human' | 'demo';
export type How = 'pull' | 'click' | 'swatch' | 'key';

export const PULL = { threshold: 64, linear: 90, max: 132, slack: -8 };
export const TAG_CY = 45;            // centre of the handle below the cord end
export const DESIGN = { cardW: 400, cardH: 440, minW: 440, minH: 740 };

export interface Geo { k: number; w: number; h: number; ax: number; ay: number; L: number; cardX: number; cardY: number; rmax: number }
export interface Drag { gx: number; gy: number; sx: number; sy: number; t0: number; moved: boolean; src: Src; pid: number; lt: number; ps: number; pth: number; vs: number; vth: number }
export interface Pose { s: number; sv: number; th: number; thv: number; rot: number; len: number; x: number; y: number }
export interface Flood { theme: number; paletteKey: string; themes: Theme[]; tokens: ModeTokens[]; t0: number }
export interface State {
  t: number; theme: number; base: number;
  paletteKey: string; themes: Theme[]; tokens: ModeTokens[];
  baseKey: string; baseThemes: Theme[]; baseTokens: ModeTokens[];
  floods: Flood[];
  flip: { from: number; to: number; fromKey: string; toKey: string; fromThemes: Theme[]; toThemes: Theme[]; t0: number };
  cord: { from: RGB; to: number; t0: number };
  s: Spring; th: Spring; wob: Spring;
  drag: Drag | null; armed: boolean; armedT: number; chipTheme: number;
  ptr: { x: number; y: number } | null; hover: string | null; pressed: string | null;
}

export interface ModelOptions {
  reduced: boolean;
  onSelect?: (i: number, src: Src) => void;
  onArm?: (src: Src) => void;
}

export function layoutGeo(geo: Geo, width: number, height: number) {
  const k = Math.min(1, width / DESIGN.minW, height / DESIGN.minH) || 1;
  const w = width / k, h = height / k;
  geo.k = k; geo.w = w; geo.h = h; geo.ax = w / 2; geo.ay = 0;
  geo.cardX = w / 2 - DESIGN.cardW / 2;
  geo.cardY = h / 2 + 6 - DESIGN.cardH / 2;
  geo.L = geo.cardY - 116;
  geo.rmax = Math.hypot(w / 2, h) + 12;
}

export type Model = ReturnType<typeof createModel>;

export function createModel(initialPalette: BuiltPalette, opts: ModelOptions) {
  let activePalette = initialPalette;
  let cords = initialPalette.themes.map(t => rgb(t.cord));
  const N = cords.length, rm = opts.reduced;
  const FLOOD = rm ? 1e-6 : 1.05, FLIP = rm ? 1e-6 : 0.5, CORD_FADE = rm ? 1e-6 : 0.4;
  const geo: Geo = { k: 1, w: 1440, h: 900, ax: 720, ay: 0, L: 120, cardX: 520, cardY: 236, rmax: 1200 };

  const fresh = (theme: number, pal = activePalette): State => ({
    t: 0, theme, base: theme,
    paletteKey: pal.key, themes: pal.themes, tokens: pal.tokens,
    baseKey: pal.key, baseThemes: pal.themes, baseTokens: pal.tokens,
    floods: [],
    flip: { from: theme, to: theme, fromKey: pal.key, toKey: pal.key, fromThemes: pal.themes, toThemes: pal.themes, t0: -9 },
    cord: { from: cords[theme], to: theme, t0: -9 },
    s: new Spring(20, .28, rm), th: new Spring(6, .15, rm), wob: new Spring(11, .2, rm),
    drag: null, armed: false, armedT: -9, chipTheme: 0, ptr: null, hover: null, pressed: null,
  });
  let S = fresh(0);

  const faceAt = (t: number) => ((t - S.flip.t0) / FLIP >= .5 ? S.flip.to : S.flip.from);
  const faceThemesAt = (t: number) => ((t - S.flip.t0) / FLIP >= .5 ? S.flip.toThemes : S.flip.fromThemes);
  const faceKeyAt = (t: number) => ((t - S.flip.t0) / FLIP >= .5 ? S.flip.toKey : S.flip.fromKey);
  const cordAt = (t: number): RGB => {
    const p = smooth((t - S.cord.t0) / CORD_FADE), a = S.cord.from, b = cords[S.cord.to];
    return [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];
  };
  const pose = (t: number): Pose => {
    const s = S.s.at(t), th = S.th.at(t), wb = S.wob.at(t), len = geo.L + s[0];
    return { s: s[0], sv: s[1], th: th[0], thv: th[1], rot: th[0] + wb[0], len, x: geo.ax + len * Math.sin(th[0]), y: geo.ay + len * Math.cos(th[0]) };
  };
  const inTag = (ps: Pose, x: number, y: number) => {
    const dx = x - ps.x, dy = y - ps.y, c = Math.cos(ps.rot), s = Math.sin(ps.rot);
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return Math.abs(lx) <= 32 && ly >= -2 && ly <= 92;
  };
  const advance = (t: number) => {
    S.t = t;
    while (S.floods.length && t - S.floods[0].t0 >= FLOOD) {
      const done = S.floods.shift()!;
      S.base = done.theme;
      S.baseKey = done.paletteKey;
      S.baseThemes = done.themes;
      S.baseTokens = done.tokens;
    }
  };

  function select(i: number, src: Src, how: How) {
    const t = S.t;
    if (how !== 'pull' && !S.drag) {
      const kk = how === 'click' ? 1 : .4;
      S.s.kick(t, how === 'click' ? 460 : 300);
      S.th.kick(t, (i % 2 ? 1 : -1) * .22 * kk, 2);
      S.wob.kick(t, (i % 2 ? -1 : 1) * .9 * kk);
    }
    if (i === S.theme) return;
    S.flip = { from: faceAt(t), to: i, fromKey: faceKeyAt(t), toKey: S.paletteKey, fromThemes: faceThemesAt(t), toThemes: S.themes, t0: t };
    S.cord = { from: cordAt(t), to: i, t0: t };
    S.theme = i;
    S.floods.push({ theme: i, paletteKey: S.paletteKey, themes: S.themes, tokens: S.tokens, t0: t });
    while (S.floods.length > 3) {
      const done = S.floods.shift()!;
      S.base = done.theme; S.baseKey = done.paletteKey; S.baseThemes = done.themes; S.baseTokens = done.tokens;
    }
    opts.onSelect?.(i, src);
  }
  const step = (d: number, src: Src, how: How) => select((S.theme + d + N) % N, src, how);
  function action(id: string, src: Src) {
    if (id === 'next') step(1, src, 'swatch');
    else if (id.slice(0, 2) === 'sw') select(+id.slice(2), src, 'swatch');
  }

  function setPalette(pal: BuiltPalette, flood = true) {
    activePalette = pal;
    cords = pal.themes.map(t => rgb(t.cord));
    if (pal.key === S.paletteKey) return;
    const t = S.t;
    if (!flood || rm) {
      S.paletteKey = pal.key; S.themes = pal.themes; S.tokens = pal.tokens;
      S.base = S.theme; S.baseKey = pal.key; S.baseThemes = pal.themes; S.baseTokens = pal.tokens;
      S.floods = [];
      S.flip = { from: S.theme, to: S.theme, fromKey: pal.key, toKey: pal.key, fromThemes: pal.themes, toThemes: pal.themes, t0: -9 };
      S.cord = { from: cords[S.theme], to: S.theme, t0: -9 };
      return;
    }
    S.s.kick(t, 240);
    S.th.kick(t, .14, 2);
    S.wob.kick(t, -.45);
    S.flip = { from: faceAt(t), to: S.theme, fromKey: faceKeyAt(t), toKey: pal.key, fromThemes: faceThemesAt(t), toThemes: pal.themes, t0: t };
    S.cord = { from: cordAt(t), to: S.theme, t0: t };
    S.paletteKey = pal.key; S.themes = pal.themes; S.tokens = pal.tokens;
    S.floods.push({ theme: S.theme, paletteKey: pal.key, themes: pal.themes, tokens: pal.tokens, t0: t });
    while (S.floods.length > 3) {
      const done = S.floods.shift()!;
      S.base = done.theme; S.baseKey = done.paletteKey; S.baseThemes = done.themes; S.baseTokens = done.tokens;
    }
  }

  function ptrMove(x: number, y: number) {
    const t = S.t, p = S.ptr;
    if (S.drag) { dragTo(x, y); S.ptr = { x, y }; return; }
    if (p) {
      const dx = clamp(x - p.x, -40, 40);
      if (dx) {
        const ps = pose(t), cx = ps.x + TAG_CY * Math.sin(ps.rot), cy = ps.y + TAG_CY * Math.cos(ps.rot), d = Math.hypot(x - cx, y - cy);
        if (d < 120) { let f = 1 - d / 120; f *= f * (3 - 2 * f); S.th.kick(t, .0066 * dx * f, 1.9); S.wob.kick(t, .012 * dx * f, 4); }
      }
    }
    S.ptr = { x, y };
  }
  function tagDown(x: number, y: number, src: Src, pid = 0) {
    const t = S.t, ps = pose(t);
    S.drag = { gx: x - ps.x, gy: y - ps.y, sx: x, sy: y, t0: t, moved: false, src, pid, lt: t, ps: ps.s, pth: ps.th, vs: 0, vth: 0 };
    S.s.set(t, ps.s, 0, ps.s); S.th.set(t, ps.th, 0, ps.th);
    S.armed = false; S.pressed = 'tag'; S.ptr = { x, y };
  }
  function dragTo(x: number, y: number) {
    const d = S.drag!, t = S.t;
    if (!d.moved) { if (Math.hypot(x - d.sx, y - d.sy) < 5) return; d.moved = true; }
    const vx = x - d.gx - geo.ax, vy = Math.max(20, y - d.gy - geo.ay), raw = Math.hypot(vx, vy) - geo.L, ang = clamp(Math.atan2(vx, vy), -1, 1);
    const s = raw < 0 ? Math.max(raw * .15, PULL.slack) : raw <= PULL.linear ? raw : Math.min(PULL.max, PULL.linear + (raw - PULL.linear) * .35);
    const dt = t - d.lt;
    if (dt > 1e-4) { d.vs = lerp(d.vs, (s - d.ps) / dt, .5); d.vth = lerp(d.vth, (ang - d.pth) / dt, .5); d.lt = t; d.ps = s; d.pth = ang; }
    S.s.set(t, s, 0, s); S.th.set(t, ang, 0, ang);
    const arm = s >= PULL.threshold;
    if (arm !== S.armed) { S.armed = arm; S.armedT = t; if (arm) { S.chipTheme = (S.theme + 1) % N; opts.onArm?.(d.src); } }
  }
  function tagUp(src: Src, cancel = false) {
    const d = S.drag; if (!d) return;
    const t = S.t, ps = pose(t), click = !cancel && !d.moved && t - d.t0 < .4, armed = !cancel && S.armed;
    if (t - d.lt > .12) { d.vs = 0; d.vth = 0; }
    S.drag = null; S.pressed = null;
    if (S.armed) { S.armed = false; S.armedT = t; }
    if (click) { S.s.set(t, ps.s, 0, 0); S.th.set(t, ps.th, 0, 0); step(1, src, 'click'); }
    else if (armed) {
      S.s.set(t, ps.s, clamp(d.vs, -500, 500) - 720, 0); S.th.set(t, ps.th, clamp(d.vth, -4, 4), 0); S.wob.kick(t, -ps.th * 7 - .6);
      step(1, src, 'pull');
    } else { S.s.set(t, ps.s, clamp(d.vs, -500, 500), 0); S.th.set(t, ps.th, clamp(d.vth, -4, 4), 0); }
  }

  return {
    N, geo, FLOOD, FLIP,
    get S() { return S; },
    reset(theme: number) { S = fresh(theme); },
    faceAt, cordAt, pose, inTag, advance, select, step, action, setPalette, ptrMove, tagDown, dragTo, tagUp,
  };
}
