export const clamp = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const smooth = (p: number) => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };
export const outCubic = (p: number) => { p = clamp(p, 0, 1); return 1 - Math.pow(1 - p, 3); };

export type RGB = [number, number, number];
export const rgb = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export const css = (c: RGB) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;

/* Damped spring solved in closed form: the value is a pure function of the time
   passed since the last event, so any frame can be drawn directly and replayed exactly. */
export class Spring {
  x0 = 0; v0 = 0; t0 = 0; target = 0;
  constructor(public w: number, public z: number, public still = false) {}
  at(t: number): [number, number] {
    if (this.still) return [this.target, 0];
    const dt = Math.max(0, t - this.t0), w = this.w, z = this.z, sg = z * w, wd = w * Math.sqrt(1 - z * z);
    const a = this.x0 - this.target, B = (this.v0 + sg * a) / wd, e = Math.exp(-sg * dt), c = Math.cos(wd * dt), s = Math.sin(wd * dt);
    return [this.target + e * (a * c + B * s), e * (this.v0 * c + (-sg * B - a * wd) * s)];
  }
  set(t: number, x: number, v: number, target: number) { this.t0 = t; this.x0 = x; this.v0 = v; this.target = target; }
  kick(t: number, dv: number, vmax?: number) {
    const c = this.at(t); let v = c[1] + dv;
    if (vmax) v = clamp(v, -vmax, vmax);
    this.set(t, c[0], v, this.target);
  }
}
