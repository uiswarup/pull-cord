/* Mouse, touch and keyboard → the same model events the demo cursor sends. */
import type { Model } from './state';

export type WakeKind = 'move' | 'down' | 'key' | 'wheel';
export interface InputHooks {
  /* called before every human event; returns false when the event must be ignored
     (recording, or a mouse moving outside the component while the demo plays) */
  wake(kind: WakeKind, x?: number, y?: number, pointerType?: string): boolean;
  demoOn(): boolean;
  onArmBuzz?: () => void;
}
export interface InputEls { root: HTMLElement; inner: HTMLElement; tagBtn: HTMLButtonElement; buttons: Record<string, HTMLElement>; hotkeys: boolean }

export function bindInput(el: InputEls, m: Model, h: InputHooks) {
  const off: (() => void)[] = [];
  const on = <K extends keyof WindowEventMap>(t: EventTarget, type: K | string, fn: (e: never) => void, o?: AddEventListenerOptions | boolean) => {
    t.addEventListener(type, fn as EventListener, o); off.push(() => t.removeEventListener(type, fn as EventListener, o));
  };
  const toLocal = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = el.inner.getBoundingClientRect(), sc = r.width / m.geo.w || 1;
    return [(e.clientX - r.left) / sc, (e.clientY - r.top) / sc];
  };

  on(el.root, 'pointermove', (e: PointerEvent) => {
    const [x, y] = toLocal(e), S = m.S;
    if (!h.wake('move', x, y, e.pointerType)) return;
    if (S.drag && S.drag.pid !== e.pointerId) return;
    if (e.pointerType !== 'mouse' && !S.drag) { S.ptr = null; return; }
    m.ptrMove(x, y);
  });
  const up = (e: PointerEvent) => {
    const S = m.S;
    if (S.drag && S.drag.src === 'human' && S.drag.pid === e.pointerId) { h.wake('down'); m.tagUp('human', e.type === 'pointercancel'); }
    if (S.pressed && S.pressed !== 'tag') S.pressed = null;
  };
  on(window, 'pointerup', up); on(window, 'pointercancel', up);
  on(el.root, 'pointerdown', () => { h.wake('down'); }, true);
  on(el.root, 'wheel', () => { h.wake('wheel'); }, { passive: true });
  on(window, 'blur', () => { if (m.S.drag && m.S.drag.src === 'human') m.tagUp('human', true); });

  on(el.tagBtn, 'pointerdown', (e: PointerEvent) => {
    if (e.button) return;
    if (!h.wake('down')) return;
    const [x, y] = toLocal(e); m.tagDown(x, y, 'human', e.pointerId);
    try { el.tagBtn.setPointerCapture(e.pointerId); } catch { /* capture is optional */ }
  });
  on(el.tagBtn, 'click', (e: MouseEvent) => { if (e.detail === 0 && h.wake('key')) m.step(1, 'human', 'click'); });
  on(el.tagBtn, 'dragstart', (e: Event) => e.preventDefault());

  for (const id of Object.keys(el.buttons)) {
    const b = el.buttons[id];
    on(b, 'pointerenter', (e: PointerEvent) => { if (e.pointerType === 'mouse' && !h.demoOn()) m.S.hover = id; });
    on(b, 'pointerleave', () => { const S = m.S; if (S.hover === id) S.hover = null; if (S.pressed === id) S.pressed = null; });
    on(b, 'pointerdown', () => { m.S.pressed = id; });
    on(b, 'click', () => { if (h.wake('key')) m.action(id, 'human'); });
  }

  on(el.hotkeys ? document : el.root, 'keydown', (e: KeyboardEvent) => {
    const tgt = e.target instanceof Element ? e.target : null;
    if (tgt && (tgt.closest('[data-banner-modal]') || tgt.matches('input, textarea, select'))) return;
    const k = e.key, onBtn = tgt ? tgt.closest('button') : null;
    if (e.metaKey || e.ctrlKey || e.altKey || k === 'Shift') return;
    if (!h.wake('key')) return;
    const onSw = !!onBtn && onBtn.dataset.id?.slice(0, 2) === 'sw';
    let did = true;
    if (k.length === 1 && k >= '1' && k <= String(m.N)) m.select(+k - 1, 'human', 'key');
    else if (k === 'ArrowRight' || k === 'ArrowDown') m.step(1, 'human', 'key');
    else if (k === 'ArrowLeft' || k === 'ArrowUp') m.step(-1, 'human', 'key');
    else did = false;
    if (did) { e.preventDefault(); if (onSw) el.buttons['sw' + m.S.theme].focus(); }
  });

  return () => off.forEach(f => f());
}
