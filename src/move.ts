export { ACTS, HOLDS, actTiming } from "./timing.js";
export type { ActTiming } from "./timing.js";

export type Axes = "xz" | "xy" | "xyz";

export interface Body {
  x: number;
  y: number;
  z: number;
  [key: string]: unknown;
}

export interface Stick {
  x: number;
  y: number;
}

export interface Step {
  readonly dt: number;
}

export interface WalkOptions {
  speed?: number;
  accel?: number;
  friction?: number;
  run?: boolean;
  runSpeed?: number;
  dash?: boolean;
  dashSpeed?: number;
  dashTicks?: number;
  dashCooldown?: number;
  face?: number;
  axes?: Axes;
}

export interface Circle {
  x: number;
  y?: number;
  z?: number;
  r: number;
}

export interface Box {
  x: number;
  y?: number;
  z?: number;
  w: number;
  h: number;
}

export type Solid = Circle | Box;

export type Bounds =
  | { r: number; x?: number; y?: number; z?: number }
  | { x0?: number; x1?: number; y0?: number; y1?: number; z0?: number; z1?: number };

export interface SlideOptions {
  r?: number;
  bounds?: Bounds | null;
  when?: ((solid: Solid, index: number) => boolean) | null;
  axes?: Axes;
}

export interface EmoteOptions {
  names?: readonly string[];
  field?: string;
  wait?: string;
  ticks?: number;
  shown?: number;
}

export const EMOTES: readonly string[] = Object.freeze(["wave", "cheer", "dance", "laugh", "sad", "shock", "boo"]);

export const WALK = Object.freeze({ speed: 6.4, accel: 46, friction: 14, runSpeed: 9.6, dashSpeed: 15, dashTicks: 4, dashCooldown: 100, radius: 0.45 });

const EMOTE_TICKS = 45;
const EMOTE_SHOWN = 15;
const PI = 3.141592653589793;
const TWO_PI = 6.283185307179586;
const HALF_PI = 1.5707963267948966;
const fr = Math.fround;

export function moveFields(axes: Axes = "xz"): Record<string, "num"> {
  return axes === "xy" ? { vx: "num", vy: "num", dash: "num" } : { vx: "num", vz: "num", dash: "num" };
}

export function emoteFields(options: Pick<EmoteOptions, "field" | "wait"> = {}): { fields: Record<string, "u8">; own: Record<string, "u8"> } {
  return { fields: { [options.field ?? "emote"]: "u8" }, own: { [options.wait ?? "emoteWait"]: "u8" } };
}

export function emoteInputs(names: readonly string[] = EMOTES): Record<string, "button"> {
  const out: Record<string, "button"> = {};
  for (const name of names) out[name] = "button";
  return out;
}

export function sin(a: number): number {
  if (!Number.isFinite(a)) return 0;
  let x = a - TWO_PI * Math.round(a / TWO_PI);
  if (x > HALF_PI) x = PI - x;
  else if (x < -HALF_PI) x = -PI - x;
  const x2 = x * x;
  return x * (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880 + x2 * (-1 / 39916800 + x2 * (1 / 6227020800)))))));
}

export function cos(a: number): number {
  return sin(a + HALF_PI);
}

function atanSmall(t: number): number {
  const t2 = t * t;
  let s = 0;
  let p = t;
  for (let k = 0; k < 9; k++) {
    s += (k % 2 === 0 ? p : -p) / (2 * k + 1);
    p *= t2;
  }
  return s;
}

function atan(t: number): number {
  const neg = t < 0;
  let x = neg ? -t : t;
  const inv = x > 1;
  if (inv) x = 1 / x;
  const h1 = x / (1 + Math.sqrt(1 + x * x));
  const h2 = h1 / (1 + Math.sqrt(1 + h1 * h1));
  let r = 4 * atanSmall(h2);
  if (inv) r = HALF_PI - r;
  return neg ? -r : r;
}

export function atan2(y: number, x: number): number {
  if (x > 0) return atan(y / x);
  if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
  if (y > 0) return HALF_PI;
  if (y < 0) return -HALF_PI;
  return 0;
}

function num(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  return v ? 1 : 0;
}

function finite(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function shown(v: unknown): string {
  let text: string;
  try {
    text = JSON.stringify(v) ?? String(v);
  } catch {
    text = String(v);
  }
  return text.length > 80 ? `${text.slice(0, 77)}...` : text;
}

function second(axes: Axes | undefined): "y" | "z" {
  return axes === "xy" ? "y" : "z";
}

function option(v: unknown, fallback: number, name: string): number {
  if (v === undefined) return fallback;
  if (!finite(v)) throw new TypeError(`walk: ${name} is ${shown(v)}, not a finite number`);
  return v;
}

export function walk(me: Body, move: Stick | null | undefined, w: Step, options: WalkOptions = {}): void {
  const dt = w.dt;
  if (!finite(dt) || dt <= 0) throw new TypeError(`walk: w.dt is ${shown(dt)}: pass the step's world, whose dt is the tick length in seconds`);
  const b = second(options.axes);
  const va = "vx";
  const vb = `v${b}`;
  const run = options.run === true;
  const speedMax = run ? option(options.runSpeed, option(options.speed, WALK.speed, "speed") * 1.5, "runSpeed") : option(options.speed, WALK.speed, "speed");
  const accel = option(options.accel, WALK.accel, "accel");
  const friction = option(options.friction, WALK.friction, "friction");
  const dashSpeed = option(options.dashSpeed, WALK.dashSpeed, "dashSpeed");
  const dashTicks = option(options.dashTicks, WALK.dashTicks, "dashTicks");
  const cooldown = option(options.dashCooldown, WALK.dashCooldown, "dashCooldown");
  const stick = typeof move === "object" && move !== null;
  let ix = stick ? num(move.x) : 0;
  let iz = stick ? num(move.y) : 0;
  if (options.dash && ix === 0 && iz === 0 && finite(options.face) && num(me.dash) <= 1) {
    ix = sin(options.face);
    iz = cos(options.face);
  }
  const input = Math.sqrt(ix * ix + iz * iz);
  if (input > 1) {
    ix = ix / input;
    iz = iz / input;
  }
  let vx = num(me[va]);
  let vz = num(me[vb]);
  const dashing0 = "dash" in me;
  let d = dashing0 ? num(me.dash) : 0;
  if (d > 0) d = d - 1;
  if (options.dash && dashing0 && d === 0 && input > 0) {
    const n = input > 1 ? 1 : input;
    vx = fr((ix / n) * dashSpeed);
    vz = fr((iz / n) * dashSpeed);
    d = cooldown;
  }
  const dashing = d > cooldown - dashTicks;
  if (!dashing) {
    vx = fr(vx + ix * accel * dt);
    vz = fr(vz + iz * accel * dt);
    if (input === 0) {
      const drop = friction * dt;
      const speed = Math.sqrt(vx * vx + vz * vz);
      if (speed <= drop) {
        vx = 0;
        vz = 0;
      } else {
        const scale = (speed - drop) / speed;
        vx = fr(vx * scale);
        vz = fr(vz * scale);
      }
    }
    const speed = Math.sqrt(vx * vx + vz * vz);
    if (speed > speedMax) {
      const scale = speedMax / speed;
      vx = fr(vx * scale);
      vz = fr(vz * scale);
    }
  }
  me.x = fr(num(me.x) + vx * dt);
  me[b] = fr(num(me[b]) + vz * dt);
  if (va in me) me[va] = vx;
  if (vb in me) me[vb] = vz;
  if (dashing0) me.dash = d;
}

export function dashed(me: Body, options: Pick<WalkOptions, "dashCooldown"> = {}): boolean {
  return num(me.dash) === (options.dashCooldown ?? WALK.dashCooldown);
}

function solidRule(b: "y" | "z"): string {
  return `a solid is a circle { x, ${b}, r } or a box { x, ${b}, w, h } centered on (x, ${b}), all finite numbers, with r, w and h at least 0`;
}

function badSolid(i: number, s: unknown, b: "y" | "z"): TypeError {
  return new TypeError(`slide: solids[${i}] is ${shown(s)}: ${solidRule(b)}`);
}

function boundsRule(b: "y" | "z"): string {
  return `bounds are a circle { r, x, ${b} } (x and ${b} default to 0) or a box { x0, x1, ${b}0, ${b}1 } (a side left out is open), all finite numbers`;
}

function checkBounds(value: unknown, b: "y" | "z"): Bounds | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) throw new TypeError(`slide: bounds is ${shown(value)}: ${boundsRule(b)}`);
  const circle = "r" in value;
  const allowed = circle ? ["r", "x", b] : ["x0", "x1", `${b}0`, `${b}1`];
  let any = false;
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined) continue;
    if (!allowed.includes(k)) throw new TypeError(`slide: bounds has "${k}": ${boundsRule(b)}`);
    if (!finite(v)) throw new TypeError(`slide: bounds.${k} is ${shown(v)}: ${boundsRule(b)}`);
    any = true;
  }
  if (circle) {
    const r: unknown = Reflect.get(value, "r");
    if (!finite(r) || r <= 0) throw new TypeError(`slide: bounds.r is ${shown(r)}, not a radius above 0: ${boundsRule(b)}`);
    return { r, x: optNum(Reflect.get(value, "x")), [b]: optNum(Reflect.get(value, b)) };
  }
  if (!any) throw new TypeError(`slide: bounds is ${shown(value)}, which limits nothing: ${boundsRule(b)}`);
  const out: Bounds = {};
  for (const k of allowed) {
    const v = optNum(Reflect.get(value, k));
    if (v !== undefined) Reflect.set(out, k, v);
  }
  for (const [lo, hi] of [["x0", "x1"], [`${b}0`, `${b}1`]] as const) {
    const a = optNum(Reflect.get(out, lo));
    const c = optNum(Reflect.get(out, hi));
    if (a !== undefined && c !== undefined && a > c) throw new TypeError(`slide: bounds.${lo} is ${a}, above ${hi} ${c}: ${boundsRule(b)}`);
  }
  return out;
}

function optNum(v: unknown): number | undefined {
  return finite(v) ? v : undefined;
}

function numOr(v: number | undefined, fallback: number): number {
  return finite(v) ? v : fallback;
}

let boundsFrom: unknown = undefined;
let boundsSeen: Bounds | null = null;
let boundsAxis: "y" | "z" = "z";

function boundsOf(value: unknown, b: "y" | "z"): Bounds | null {
  if (value !== boundsFrom || b !== boundsAxis) {
    boundsSeen = checkBounds(value, b);
    boundsFrom = value;
    boundsAxis = b;
  }
  return boundsSeen;
}

export function slide(me: Body, solids?: readonly Solid[] | null, options: SlideOptions = {}): void {
  const b = second(options.axes);
  const va = "vx";
  const vb = `v${b}`;
  if (options.r !== undefined && (!finite(options.r) || options.r < 0)) throw new TypeError(`slide: r is ${shown(options.r)}, not a radius of at least 0`);
  if (solids !== undefined && solids !== null && !Array.isArray(solids)) throw new TypeError(`slide: solids is ${shown(solids)}, not a list: ${solidRule(b)}`);
  const when = options.when;
  if (when !== undefined && when !== null && typeof when !== "function") throw new TypeError(`slide: when is ${shown(when)}, not a function (solid, index) that returns true while the solid counts`);
  const r = options.r ?? ("r" in me ? num(me.r) : WALK.radius);
  let x = num(me.x);
  let z = num(me[b]);
  let vx = num(me[va]);
  let vz = num(me[vb]);
  if (solids) {
    for (let i = 0; i < solids.length; i++) {
      const s: unknown = solids[i];
      if (typeof s !== "object" || s === null) throw badSolid(i, s, b);
      const sx: unknown = Reflect.get(s, "x");
      const sz: unknown = Reflect.get(s, b);
      const sr: unknown = Reflect.get(s, "r");
      if (!finite(sx) || !finite(sz)) throw badSolid(i, s, b);
      const solid = solids[i];
      if (when && solid && !when(solid, i)) continue;
      let nx = 0;
      let nz = 0;
      let px = 0;
      let pz = 0;
      if (sr !== undefined) {
        if (!finite(sr) || sr < 0) throw badSolid(i, s, b);
        const dx = x - sx;
        const dz = z - sz;
        const min = sr + r;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist >= min || dist === 0) continue;
        nx = dx / dist;
        nz = dz / dist;
        px = sx + nx * min;
        pz = sz + nz * min;
      } else {
        const sw: unknown = Reflect.get(s, "w");
        const sh: unknown = Reflect.get(s, "h");
        if (!finite(sw) || !finite(sh) || sw < 0 || sh < 0) throw badSolid(i, s, b);
        const hw = sw / 2;
        const hh = sh / 2;
        const cx = x < sx - hw ? sx - hw : x > sx + hw ? sx + hw : x;
        const cz = z < sz - hh ? sz - hh : z > sz + hh ? sz + hh : z;
        const dx = x - cx;
        const dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 0) {
          const dist = Math.sqrt(d2);
          nx = dx / dist;
          nz = dz / dist;
          px = cx + nx * r;
          pz = cz + nz * r;
        } else {
          const left = x - (sx - hw);
          const right = sx + hw - x;
          const top = z - (sz - hh);
          const bottom = sz + hh - z;
          const least = Math.min(left, right, top, bottom);
          px = x;
          pz = z;
          if (least === left) {
            nx = -1;
            px = sx - hw - r;
          } else if (least === right) {
            nx = 1;
            px = sx + hw + r;
          } else if (least === top) {
            nz = -1;
            pz = sz - hh - r;
          } else {
            nz = 1;
            pz = sz + hh + r;
          }
        }
      }
      x = fr(px);
      z = fr(pz);
      const into = vx * nx + vz * nz;
      if (into < 0) {
        vx = fr(vx - into * nx);
        vz = fr(vz - into * nz);
      }
    }
  }
  const bounds = boundsOf(options.bounds, b);
  if (bounds) {
    if ("r" in bounds && typeof bounds.r === "number") {
      const cx = num(bounds.x);
      const cz = num(b === "z" ? bounds.z : bounds.y);
      const dx = x - cx;
      const dz = z - cz;
      const edge = Math.sqrt(dx * dx + dz * dz);
      const lim = bounds.r - r;
      if (edge > lim && edge > 0) {
        const nx = dx / edge;
        const nz = dz / edge;
        x = fr(cx + nx * lim);
        z = fr(cz + nz * lim);
        const out = vx * nx + vz * nz;
        if (out > 0) {
          vx = fr(vx - out * nx);
          vz = fr(vz - out * nz);
        }
      }
    } else if (!("r" in bounds)) {
      const lo = numOr(bounds.x0, -Infinity) + r;
      const hi = numOr(bounds.x1, Infinity) - r;
      const lo2 = numOr(b === "z" ? bounds.z0 : bounds.y0, -Infinity) + r;
      const hi2 = numOr(b === "z" ? bounds.z1 : bounds.y1, Infinity) - r;
      if (x < lo) {
        x = fr(lo);
        if (vx < 0) vx = 0;
      } else if (x > hi) {
        x = fr(hi);
        if (vx > 0) vx = 0;
      }
      if (z < lo2) {
        z = fr(lo2);
        if (vz < 0) vz = 0;
      } else if (z > hi2) {
        z = fr(hi2);
        if (vz > 0) vz = 0;
      }
    }
  }
  me.x = x;
  me[b] = z;
  if (va in me) me[va] = vx;
  if (vb in me) me[vb] = vz;
}

export function emote(me: Body, input: Readonly<Record<string, unknown>>, options: EmoteOptions = {}): number {
  const names = options.names ?? EMOTES;
  const field = options.field ?? "emote";
  const wait = options.wait ?? "emoteWait";
  const ticks = options.ticks ?? EMOTE_TICKS;
  const held = options.shown ?? EMOTE_SHOWN;
  const left = num(me[wait]);
  if (left > 0) {
    me[wait] = left - 1;
    if (left - 1 === ticks - held) me[field] = 0;
    return 0;
  }
  for (let i = 0; i < names.length && i < 255; i++) {
    if (!input[names[i] ?? ""]) continue;
    me[field] = i + 1;
    me[wait] = ticks;
    return i + 1;
  }
  return 0;
}
