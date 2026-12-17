/* <PullCord /> — a light switch on a string. Pull the cord (or tap it, or pick a mode) and the next
   state of light floods out in a circle from where the cord hangs. The component fills its container:
   the cord hangs from the top edge, the card sits in the middle, the flood covers the whole box. */
import { useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { CONTENT, PALETTES, STORE_CUSTOM_KEY, STORE_KEY, STORE_PALETTE_KEY, buildPalette, type Content } from '../content';
import { createModel, layoutGeo, type Model } from '../lib/state';
import { createRenderer, glyphDots, readFace } from '../lib/render';
import { bindInput, type InputHooks } from '../lib/input';
import type { Anchor } from '../lib/demo';
import s from './PullCord.module.css';

export interface Controller {
  m: Model;
  content: Content;
  draw(): void;
  layout(): void;
  tick(now: number): void;
  idAt(x: number, y: number): string | null;
  anchor(a: Anchor): [number, number];
  inRegion(x: number, y: number): boolean;
  stored(): number;
  setHooks(h: Partial<InputHooks>): void;
}
export interface PullCordHandle { readonly ctrl: Controller | null }

export interface PullCordProps {
  content?: Content;
  defaultTheme?: string;
  defaultColor?: string;
  /** remember the chosen mode and color for the browser session */
  remember?: boolean;
  /** listen to 1–4 and the arrow keys on the whole page, not only when focus is inside */
  hotkeys?: boolean;
  onChange?: (id: string) => void;
  onColorChange?: (id: string, hex: string) => void;
  /** a parent drives the clock and calls draw() (DemoStage does) */
  external?: boolean;
  ref?: Ref<PullCordHandle>;
}

const IDS_OF = (n: number) => [...Array.from({ length: n }, (_, i) => 'sw' + i), 'next'];

function readInitialPalette(remember: boolean, defaultColor?: string) {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  const ignoreStore = !!q && (q.has('rec') || q.has('t'));
  if (remember && !ignoreStore && typeof sessionStorage !== 'undefined') {
    try {
      const savedId = sessionStorage.getItem(STORE_PALETTE_KEY);
      const savedHex = sessionStorage.getItem(STORE_CUSTOM_KEY) || undefined;
      if (savedId) return buildPalette(savedId, savedId === 'custom' ? savedHex : undefined);
    } catch { /* storage may be blocked */ }
  }
  return buildPalette(defaultColor || 'ultramarine');
}

function Glyph({ g }: { g: string[] }) {
  const { dots, size } = glyphDots(g, 4, 1.5);
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">{dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={1.5} />)}</svg>;
}
function Ctl({ live, id, cls, label, role, children }: { live: boolean; id: string; cls: string; label?: string; role?: string; children: ReactNode }) {
  return live
    ? <button type="button" data-id={id} className={cls} aria-label={label} role={role}>{children}</button>
    : <span data-id={id} className={cls}>{children}</span>;
}
function Face({ live, content }: { live: boolean; content: Content }) {
  const { themes, copy } = content;
  return (
    <div className={live ? `${s.layer} ${s.ctl}` : s.layer} data-face={live ? 'ctl' : 'paint'} aria-hidden={live ? undefined : true} inert={live ? undefined : true}>
      {live && <button type="button" className={s.tag} data-el="tagBtn" />}
      <div className={s.bg} />
      <div className={s.card} role={live ? 'group' : undefined} aria-label={live ? copy.group : undefined}>
        <div className={s.hd}><span>{copy.label}</span><span data-el="span" /></div>
        <h2 className={s.title} data-el="title" aria-live={live ? 'polite' : undefined} />
        {!live && <canvas className={s.disp} width={712} height={360} />}
        <div className={s.panel}>
          <div className={`${s.stat} ${s.l}`}><span data-el="glow" /><small>{copy.glow}</small></div>
          <div className={s.cap}>{copy.cap}</div>
          <div className={`${s.stat} ${s.r}`}><span data-el="warm" /><small>{copy.warm}</small></div>
          <div className={s.row}>
            <div className={s.pill} role={live ? 'radiogroup' : undefined} aria-label={live ? copy.modes : undefined}>
              {themes.map((t, i) => <Ctl key={t.id} live={live} id={'sw' + i} cls={`${s.b} ${s.sw}`} role="radio" label={copy.mode(t.name, i + 1)}><Glyph g={t.glyph} /></Ctl>)}
            </div>
            <Ctl live={live} id="next" cls={`${s.b} ${s.next}`} label={copy.next}><Glyph g={content.nextGlyph} /></Ctl>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PullCord({ content = CONTENT, defaultTheme, defaultColor, remember = true, hotkeys = true, onChange, onColorChange, external = false, ref }: PullCordProps) {
  const rootRef = useRef<HTMLDivElement>(null), innerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<SVGSVGElement>(null), ringRef = useRef<SVGCircleElement>(null), chipRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<Controller | null>(null);
  const onChangeRef = useRef(onChange); onChangeRef.current = onChange;
  const onColorChangeRef = useRef(onColorChange); onColorChangeRef.current = onColorChange;
  const applyColorRef = useRef<(id: string, customHex?: string, flood?: boolean) => void>(() => {});
  const uid = 'pc' + useId().replace(/[^a-zA-Z0-9]/g, '');

  const [palState, setPalState] = useState(() => {
    const p = readInitialPalette(remember, defaultColor);
    return { id: p.id, name: p.name, hex: p.hex };
  });

  useImperativeHandle(ref, () => ({ get ctrl() { return ctrlRef.current; } }), []);

  useLayoutEffect(() => {
    const root = rootRef.current!, inner = innerRef.current!, themes = content.themes;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const initialPal = readInitialPalette(remember, defaultColor);
    const load = () => { try { const v = sessionStorage.getItem(STORE_KEY); return themes.findIndex(t => t.id === v); } catch { return -1; } };
    const m = createModel(initialPal, {
      reduced,
      onSelect(i, src) {
        if (src !== 'human') return;
        if (remember) try { sessionStorage.setItem(STORE_KEY, themes[i].id); } catch { /* storage may be blocked */ }
        onChangeRef.current?.(themes[i].id);
      },
      onArm(src) { if (src === 'human') try { navigator.vibrate?.(8); } catch { /* optional */ } },
    });
    const stored = remember ? load() : -1, def = themes.findIndex(t => t.id === defaultTheme);
    m.reset(stored >= 0 ? stored : Math.max(0, def));
    setPalState({ id: initialPal.id, name: initialPal.name, hex: initialPal.hex });

    const faces = [...inner.querySelectorAll<HTMLElement>('[data-face=paint]')].map(e => readFace(e, false));
    const ctl = readFace(inner.querySelector<HTMLElement>('[data-face=ctl]')!, true);
    const tagBtn = inner.querySelector<HTMLButtonElement>('[data-el=tagBtn]')!;
    const chip = chipRef.current!;
    const r = createRenderer({ inner, faces, ctl, tagBtn, rig: rigRef.current!, ring: ringRef.current!, chip, chipDot: chip.firstElementChild as HTMLElement, chipText: chip.lastElementChild as HTMLElement },
      content, m, { sel: s.sel, hov: s.hov, act: s.act, drag: s.drag }, uid);

    const ids = IDS_OF(themes.length), REG: Record<string, { x: number; y: number; w: number; h: number }> = {};
    const measure = () => {
      const ir = inner.getBoundingClientRect(), sc = ir.width / m.geo.w || 1;
      for (const id of ids) { const b = ctl.ids[id].getBoundingClientRect(); REG[id] = { x: (b.left - ir.left) / sc, y: (b.top - ir.top) / sc, w: b.width / sc, h: b.height / sc }; }
    };
    const layout = () => {
      const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return;
      layoutGeo(m.geo, w, h);
      const G = m.geo;
      inner.style.width = G.w + 'px'; inner.style.height = G.h + 'px'; inner.style.transform = `scale(${G.k})`;
      inner.style.setProperty('--pc-card-x', G.cardX + 'px'); inner.style.setProperty('--pc-card-y', G.cardY + 'px');
      measure(); r.draw();
    };

    let last = performance.now();
    const tick = (now: number) => { const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; m.advance(m.S.t + dt); };
    let hooks: InputHooks = { wake: () => { tick(performance.now()); return true; }, demoOn: () => false };
    const unbind = bindInput({ root, inner, tagBtn, buttons: ctl.ids, hotkeys }, m, {
      wake: (...a) => hooks.wake(...a), demoOn: () => hooks.demoOn(),
    });

    applyColorRef.current = (id: string, customHex?: string, flood = true) => {
      if (!hooks.wake('down')) return;
      const built = buildPalette(id, customHex);
      if (remember) {
        try {
          sessionStorage.setItem(STORE_PALETTE_KEY, built.id);
          if (built.id === 'custom') sessionStorage.setItem(STORE_CUSTOM_KEY, built.hex);
        } catch { /* storage may be blocked */ }
      }
      m.setPalette(built, flood);
      r.draw();
      setPalState({ id: built.id, name: built.name, hex: built.hex });
      onColorChangeRef.current?.(built.id, built.hex);
    };

    const ctrl: Controller = {
      m, content, draw: r.draw, layout, tick,
      idAt(x, y) { for (const id in REG) { const b = REG[id]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return id; } return null; },
      anchor(a) {
        const G = m.geo;
        if (a === 'tag') return [G.ax, G.ay + G.L];
        if (a === 'card') return [G.ax, G.cardY + 220];
        const b = REG.sw0 ?? { x: G.cardX + 20, y: G.cardY + 380, w: 54, h: 40 };
        return [b.x + b.w / 2, b.y + b.h / 2];
      },
      inRegion(x, y) { const G = m.geo; return x > G.cardX - 30 && x < G.cardX + 430 && y < G.cardY + 560; },
      stored: () => stored,
      setHooks(h) { hooks = { ...hooks, ...h }; },
    };
    ctrlRef.current = ctrl;

    const ro = new ResizeObserver(layout); ro.observe(root); layout();
    let raf = 0;
    if (!external) {
      const frame = (now: number) => { tick(now); r.draw(); raf = requestAnimationFrame(frame); };
      raf = requestAnimationFrame(frame);
    }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); unbind(); applyColorRef.current = () => {}; ctrlRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isCustom = palState.id === 'custom';

  return (
    <div className={s.root} ref={rootRef}>
      <div className={s.inner} ref={innerRef}>
        <div>{[0, 1, 2, 3].map(i => <Face key={i} live={false} content={content} />)}</div>
        <svg className={s.ring} width="100%" height="100%" aria-hidden="true"><circle ref={ringRef} fill="none" strokeWidth={1.5} /></svg>
        <svg className={s.rig} width="100%" height="100%" aria-hidden="true" ref={rigRef} />
        <div className={s.chip} ref={chipRef} aria-hidden="true"><i /><span /></div>
        <Face live content={content} />

        <div className={s.paletteBar} role="group" aria-label={content.copy.colorLabel}>
          <div className={s.paletteHd}>
            <span>{content.copy.colorLabel}</span>
            <span>{palState.name} · {palState.hex}</span>
          </div>
          <div className={s.swatches}>
            {PALETTES.map(p => {
              const active = palState.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={active ? `${s.swatch} ${s.swatchActive}` : s.swatch}
                  aria-label={`${content.copy.colorLabel}: ${p.name}`}
                  aria-pressed={active}
                  title={p.name}
                  onClick={() => applyColorRef.current(p.id, undefined, true)}
                >
                  <span style={{ background: p.hex }} />
                </button>
              );
            })}
            <label
              className={isCustom ? `${s.swatch} ${s.customSwatch} ${s.swatchActive}` : `${s.swatch} ${s.customSwatch}`}
              title={content.copy.customColor}
            >
              <span className={s.customRing} aria-hidden="true" />
              <span className={s.customDot} style={{ background: isCustom ? palState.hex : 'transparent' }} aria-hidden="true" />
              <input
                type="color"
                value={palState.hex}
                aria-label={content.copy.customColor}
                onChange={e => applyColorRef.current('custom', e.currentTarget.value, false)}
                onKeyDown={e => { if (e.key !== 'Tab') e.stopPropagation(); }}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
