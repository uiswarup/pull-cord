/* A frame is a function of state and time: draw() reads the model and writes the DOM. */
import type { Content, ModeTokens, Theme } from '../content';
import { clamp, css, outCubic, smooth } from './math';
import { PULL, TAG_CY, type Model } from './state';

/* ---------- dot glyphs and digits ---------- */
export function glyphDots(g: string[], pitch: number, r: number) {
  const out: { x: number; y: number }[] = [];
  g.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row.charAt(x) === '#') out.push({ x: r + x * pitch, y: r + y * pitch }); });
  return { dots: out, size: (g.length - 1) * pitch + r * 2 };
}

const DIG: Record<string, string> = {
  '0': '.###.#...##...##...##...##...#.###.', '1': '..#...##....#....#....#....#...###.', '2': '.###.#...#....#...#...#...#....#####',
  '3': '.###.#...#....#..##.....##...#.###.', '4': '...#...##..#.#.#..#.#####...#....#.', '5': '######....####.....#....##...#.###.',
  '6': '..##..#...#....####.#...##...#.###.', '7': '#####....#...#...#...#....#....#...', '8': '.###.#...##...#.###.#...##...#.###.',
  '9': '.###.#...##...#.####....#...#..##..', ':': '.......#.......#...',
};

/* The light display: a disc of dots (lit dots large, shaded dots small) and the time in 5 × 7 dotted digits.
   Drawn at 2× into a 712 × 360 canvas shown at 356 × 180. */
export function drawDisplay(cv: HTMLCanvasElement, th: Theme) {
  const c = cv.getContext('2d')!, k = 2;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 356, 180); c.fillStyle = th.fg;
  const light = luma(th.bg) >= .5, lit = light ? th.ac : th.fg;
  const dot = (x: number, y: number, r: number, a: number, col = th.fg) => { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
  const cx = 178, cy = 60, R = 50, p = 8, sky = th.sky;
  for (let y = -56; y <= 56; y += p) for (let x = -56; x <= 56; x += p) {
    if (Math.hypot(x, y) > R) continue;
    let on = true;
    if (sky === 'moon') on = Math.hypot(x - 20, y + 12) > 44;
    else if (sky === 'rise') on = y < 8;
    else if (sky === 'set') on = y < -8;
    dot(cx + x, cy + y, on ? 2.7 : .9, on ? 1 : .4, on ? lit : th.fg);
  }
  if (sky === 'moon') [[-150, -30], [-112, 22], [-84, -44], [96, -40], [130, 6], [158, -22], [-140, 52], [112, 48]].forEach((s, i) => dot(cx + s[0], cy + s[1], i % 3 ? .9 : 1.4, .6));
  if (sky === 'rise' || sky === 'set') { const hy = sky === 'rise' ? 12 : -4; for (let x = -152; x <= 152; x += p) if (Math.abs(x) > R + 2 || sky === 'set') dot(cx + x, cy + hy, 1, .5); }
  if (sky === 'sun') for (let a = 0; a < 16; a++) { const an = a / 16 * 6.2832; dot(cx + Math.cos(an) * 66, cy + Math.sin(an) * 66, 1.5, .8, lit); if (a % 2 === 0) dot(cx + Math.cos(an) * 78, cy + Math.sin(an) * 78, 1, .5); }
  if (sky === 'set') [[-120, -40], [-70, -52], [88, -48], [140, -30]].forEach(s => dot(cx + s[0], cy + s[1], 1, .6));
  const txt = th.time, pp = 5.4, wch = (ch: string) => (ch === ':' ? 3 : 5);
  let tw = 0;
  for (let i = 0; i < txt.length; i++) tw += wch(txt.charAt(i)) * pp + (i < txt.length - 1 ? pp * 1.4 : 0);
  let ox = 178 - tw / 2 + pp / 2;
  const oy = 134;
  for (let i = 0; i < txt.length; i++) {
    const ch = txt.charAt(i), w = wch(ch), m = DIG[ch] ?? '';
    for (let y = 0; y < 7; y++) for (let x = 0; x < w; x++) if (m.charAt(y * w + x) === '#') dot(ox + x * pp, oy + y * pp, 2.05, 1);
    ox += w * pp + pp * 1.4;
  }
  c.globalAlpha = 1;
}

/* ---------- the pull handle: one capsule, four finishes ---------- */
export function buildRig(svg: SVGSVGElement, themes: Theme[], uid: string) {
  let defs = '', skins = '';
  themes.forEach((t, i) => {
    defs += `<linearGradient id="${uid}kg${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.knob[0]}"/><stop offset="1" stop-color="${t.knob[1]}"/></linearGradient>`;
    const dark = luma(t.bg) < .5;
    let dots = '';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const on = t.glyph[y].charAt(x) === '#';
      dots += `<circle data-dot="1" data-on="${on ? 1 : 0}" cx="${(x - 2) * 5.6}" cy="${47 + (y - 2) * 5.6}" r="${on ? 1.9 : .7}" fill="${t.dot}" fill-opacity="${on ? 1 : .28}"/>`;
    }
    skins += `<g data-skin="${i}" filter="url(#${uid}ksh${dark ? 'D' : 'L'})">` +
      `<rect x="-21" y="10" width="42" height="74" rx="21" fill="url(#${uid}kg${i})"/>` +
      `<rect x="-21" y="10" width="42" height="74" rx="21" fill="url(#${uid}sheen)" opacity="${dark ? .18 : .1}"/>` +
      `<rect data-rim="1" x="-20.4" y="10.6" width="40.8" height="72.8" rx="20.4" fill="none" stroke="${t.rim}" stroke-opacity=".55" stroke-width="1.1"/>${dots}` +
      `<rect data-cap="1" x="-6" y="3" width="12" height="9" rx="3" fill="${t.knob[1]}" stroke="${t.rim}" stroke-opacity=".5" stroke-width="1"/></g>`;
  });
  svg.innerHTML = `<defs>${defs}` +
    `<filter id="${uid}kshD" x="-120%" y="-40%" width="340%" height="200%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#000" flood-opacity=".6"/></filter>` +
    `<filter id="${uid}kshL" x="-120%" y="-40%" width="340%" height="200%"><feDropShadow dx="0" dy="9" stdDeviation="8" flood-color="#28221a" flood-opacity=".26"/></filter>` +
    `<linearGradient id="${uid}sheen" gradientUnits="userSpaceOnUse" x1="-16" y1="0" x2="16" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `</defs><path data-el="cord" fill="none" stroke-linecap="round"/><g data-el="tag"><g data-el="flip">${skins}</g></g>`;
  const q = <T extends Element>(s: string) => svg.querySelector(s) as T;
  const skinMeta = themes.map((_, i) => {
    const g = q<SVGGElement>(`[data-skin="${i}"]`);
    const grad = q<SVGLinearGradientElement>(`#${uid}kg${i}`);
    const stops = [...grad.querySelectorAll('stop')];
    return {
      g,
      stops,
      rim: g.querySelector('[data-rim]') as SVGRectElement,
      cap: g.querySelector('[data-cap]') as SVGRectElement,
      dots: [...g.querySelectorAll('[data-dot]')] as SVGCircleElement[],
    };
  });
  return {
    cord: q<SVGPathElement>('[data-el=cord]'), tag: q<SVGGElement>('[data-el=tag]'), flip: q<SVGGElement>('[data-el=flip]'),
    sheen: q<SVGLinearGradientElement>(`#${uid}sheen`),
    skins: skinMeta.map(s => s.g),
    updateSkin(i: number, t: Theme) {
      const s = skinMeta[i];
      if (!s) return;
      s.stops[0].setAttribute('stop-color', t.knob[0]);
      s.stops[1].setAttribute('stop-color', t.knob[1]);
      s.rim.setAttribute('stroke', t.rim);
      s.cap.setAttribute('fill', t.knob[1]);
      s.cap.setAttribute('stroke', t.rim);
      for (const d of s.dots) d.setAttribute('fill', t.dot);
    },
  };
}
function luma(hex: string) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * .299 + ((n >> 8) & 255) * .587 + (n & 255) * .114) / 255; }

export function applyTokens(el: HTMLElement, tk: ModeTokens) {
  const s = el.style;
  s.setProperty('--pc-bg', tk.bg);
  s.setProperty('--pc-fg', tk.fg);
  s.setProperty('--pc-mut', tk.mut);
  s.setProperty('--pc-perf', tk.perf);
  s.setProperty('--pc-card', tk.card);
  s.setProperty('--pc-line', tk.line);
  s.setProperty('--pc-panel', tk.panel);
  s.setProperty('--pc-pfg', tk.pfg);
  s.setProperty('--pc-pmut', tk.pmut);
  s.setProperty('--pc-pill', tk.pill);
  s.setProperty('--pc-knob', tk.knob);
  s.setProperty('--pc-kfg', tk.kfg);
  s.setProperty('--pc-sh', tk.sh);
  s.setProperty('--pc-dot', tk.dot);
  s.setProperty('--pc-accent', tk.accent);
}

/* ---------- layers ---------- */
export interface Face {
  el: HTMLElement; live: boolean; title: HTMLElement; span: HTMLElement; glow: HTMLElement; warm: HTMLElement;
  disp: HTMLCanvasElement | null; ids: Record<string, HTMLElement>;
  c: { show?: boolean; theme?: number; paletteKey?: string; hover?: string | null; pressed?: string | null };
}
export function readFace(el: HTMLElement, live: boolean): Face {
  const q = (s: string) => el.querySelector(`[data-el=${s}]`) as HTMLElement;
  const ids: Record<string, HTMLElement> = {};
  el.querySelectorAll<HTMLElement>('[data-id]').forEach(n => { ids[n.dataset.id!] = n; });
  return { el, live, title: q('title'), span: q('span'), glow: q('glow'), warm: q('warm'), disp: el.querySelector('canvas'), ids, c: {} };
}

export interface RenderEls {
  inner: HTMLElement; faces: Face[]; ctl: Face; tagBtn: HTMLButtonElement; rig: SVGSVGElement; ring: SVGCircleElement;
  chip: HTMLElement; chipDot: HTMLElement; chipText: HTMLElement;
}
export interface Classes { sel: string; hov: string; act: string; drag: string }

export function createRenderer(el: RenderEls, content: Content, m: Model, cls: Classes, uid: string) {
  const { copy } = content, N = content.themes.length;
  const R = buildRig(el.rig, m.S.themes, uid);
  const dc: { face?: number; faceKey?: string; dragging?: boolean; chip?: number; chipKey?: string; innerTheme?: number; innerKey?: string } = {};

  function paintFace(L: Face, theme: number, themes: Theme[], tokens: ModeTokens[], paletteKey: string, show: boolean) {
    const c = L.c, S = m.S;
    if (c.show !== show) { c.show = show; L.el.style.display = show ? '' : 'none'; }
    if (!show) return;
    if (c.theme !== theme || c.paletteKey !== paletteKey) {
      c.theme = theme;
      c.paletteKey = paletteKey;
      const th = themes[theme];
      L.el.dataset.pcTheme = th.id;
      applyTokens(L.el, tokens[theme]);
      L.title.textContent = th.name; L.span.textContent = th.span; L.glow.textContent = th.glow; L.warm.textContent = th.warm;
      if (L.disp) drawDisplay(L.disp, th);
      for (let k = 0; k < N; k++) {
        const sw = L.ids['sw' + k]; sw.classList.toggle(cls.sel, k === theme);
        if (L.live) { sw.setAttribute('aria-checked', k === theme ? 'true' : 'false'); (sw as HTMLButtonElement).tabIndex = k === theme ? 0 : -1; }
      }
      if (L.live) el.tagBtn.setAttribute('aria-label', copy.tag(th.name, themes[(theme + 1) % N].name));
    }
    if (!L.live && (c.hover !== S.hover || c.pressed !== S.pressed)) {
      if (c.hover && L.ids[c.hover]) L.ids[c.hover].classList.remove(cls.hov);
      if (c.pressed && L.ids[c.pressed]) L.ids[c.pressed].classList.remove(cls.act);
      c.hover = S.hover; c.pressed = S.pressed;
      if (c.hover && L.ids[c.hover]) L.ids[c.hover].classList.add(cls.hov);
      if (c.pressed && L.ids[c.pressed]) L.ids[c.pressed].classList.add(cls.act);
    }
  }

  function draw() {
    const S = m.S, G = m.geo, t = S.t, ps = m.pose(t);
    /* theme faces: the base, then one clipped circle per flood still in flight */
    paintFace(el.faces[0], S.base, S.baseThemes, S.baseTokens, S.baseKey, true); el.faces[0].el.style.clipPath = '';
    let ringOp = 0, ringR = 0, ringTheme = S.theme, ringThemes = S.themes;
    for (let i = 0; i < 3; i++) {
      const f = S.floods[i], L = el.faces[i + 1];
      if (!f) { paintFace(L, 0, S.themes, S.tokens, S.paletteKey, false); continue; }
      const p = clamp((t - f.t0) / m.FLOOD, 0, 1), r = G.rmax * (.04 + .96 * (1 - Math.pow(1 - p, 2.6)));
      paintFace(L, f.theme, f.themes, f.tokens, f.paletteKey, true);
      L.el.style.clipPath = `circle(${r.toFixed(1)}px at ${G.ax}px ${G.ay.toFixed(1)}px)`;
      ringOp = .6 * (1 - p); ringR = r; ringTheme = f.theme; ringThemes = f.themes;
    }
    el.ring.setAttribute('cx', String(G.ax)); el.ring.setAttribute('cy', String(G.ay)); el.ring.setAttribute('r', Math.max(0, ringR - 1).toFixed(1));
    el.ring.setAttribute('stroke', ringThemes[ringTheme].ac); el.ring.setAttribute('stroke-opacity', ringOp.toFixed(3));
    paintFace(el.ctl, S.theme, S.themes, S.tokens, S.paletteKey, true);

    if (dc.innerTheme !== S.theme || dc.innerKey !== S.paletteKey) {
      dc.innerTheme = S.theme;
      dc.innerKey = S.paletteKey;
      applyTokens(el.inner, S.tokens[S.theme]);
    }

    /* the handle; a small detent when the pull passes the threshold */
    let det = 0;
    if (S.drag) { const q = clamp((t - S.armedT) / .1, 0, 1); det = 5 * (S.armed ? outCubic(q) : 1 - outCubic(q)); if (!S.armed && S.armedT < S.drag.t0) det = 0; }
    const len = ps.len + det, px = G.ax + len * Math.sin(ps.th), py = G.ay + len * Math.cos(ps.th), deg = -ps.rot * 180 / Math.PI;
    R.tag.setAttribute('transform', `translate(${px.toFixed(2)} ${py.toFixed(2)}) rotate(${deg.toFixed(3)})`);
    const fp = clamp((t - S.flip.t0) / m.FLIP, 0, 1);
    const face = fp >= .5 ? S.flip.to : S.flip.from;
    const faceKey = fp >= .5 ? S.flip.toKey : S.flip.fromKey;
    const faceThemes = fp >= .5 ? S.flip.toThemes : S.flip.fromThemes;
    const sx = Math.max(.05, Math.abs(Math.cos(Math.PI * smooth(fp))));
    R.flip.setAttribute('transform', `scale(${sx.toFixed(4)} 1)`);
    if (dc.face !== face || dc.faceKey !== faceKey) {
      dc.face = face;
      dc.faceKey = faceKey;
      R.updateSkin(face, faceThemes[face]);
      R.skins.forEach((g, i) => { g.style.display = i === face ? '' : 'none'; });
    }
    R.sheen.setAttribute('gradientTransform', `translate(${clamp(-9 + ps.rot * 90 + (fp < 1 ? (fp - .5) * 70 : 0), -34, 34).toFixed(1)} 0)`);
    el.tagBtn.style.transform = `translate(${px.toFixed(2)}px,${py.toFixed(2)}px) rotate(${deg.toFixed(3)}deg) translate(-32px,-2px)`;
    if (dc.dragging !== !!S.drag) { dc.dragging = !!S.drag; el.tagBtn.classList.toggle(cls.drag, dc.dragging); }

    /* the cord bows against the swing and thins under tension */
    const bow = S.drag ? 0 : clamp(-ps.thv * 15, -30, 30), mx = (G.ax + px) / 2 + Math.cos(ps.th) * bow, my = (G.ay + py) / 2 - Math.sin(ps.th) * bow;
    const ex = px + 5 * Math.sin(ps.rot), ey = py + 5 * Math.cos(ps.rot);
    R.cord.setAttribute('d', `M${G.ax} ${(G.ay - 30).toFixed(1)}L${G.ax} ${G.ay.toFixed(1)}Q${mx.toFixed(2)} ${my.toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`);
    R.cord.setAttribute('stroke-width', (2.4 - .8 * clamp(ps.s / PULL.max, 0, 1)).toFixed(2));
    R.cord.setAttribute('stroke', css(m.cordAt(t)));

    /* "Release for …" while the pull is past the threshold */
    const co = S.armed ? clamp((t - S.armedT) / .12, 0, 1) : 1 - clamp((t - S.armedT) / .14, 0, 1);
    if (co <= 0) { if (dc.chip !== 0) { dc.chip = 0; el.chip.style.opacity = '0'; } }
    else {
      dc.chip = 1; const ct = S.themes[S.chipTheme];
      const chipKey = `${S.chipTheme}:${S.paletteKey}`;
      if (dc.chipKey !== chipKey) {
        dc.chipKey = chipKey;
        const chipFg = luma(ct.ac) > 0.48 ? '#141416' : '#fff';
        el.chipText.textContent = copy.release + ct.name;
        el.chip.style.background = ct.ac;
        el.chip.style.color = chipFg;
        el.chipDot.style.background = chipFg;
      }
      const cx = px + TAG_CY * Math.sin(ps.rot) + 38, cy = py + TAG_CY * Math.cos(ps.rot) - 15;
      el.chip.style.opacity = co.toFixed(3);
      el.chip.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) scale(${(.9 + .1 * outCubic(co)).toFixed(3)})`;
    }
  }

  return { draw };
}
