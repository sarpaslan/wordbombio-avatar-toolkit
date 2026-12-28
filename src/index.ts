import { AVATAR_ASSET_NAME, avatarAssetUrl, avatarCatalog, emoteInfo, createAvatars as render, measuresOf, NEAR_DEPTH as nearDepth, STAINS as stains, TOON as toon, TOON_GLSL as toonGlsl } from "wordbomb:renderer";
import { ACTS, HOLDS } from "./move.js";
import type { AvatarCatalog, EmoteInfo, Measures, StainFrom, ToonLook } from "./types.js";
import type { AvatarHost, Avatars, AvatarStep, CreateOptions, FollowOptions, FollowWorld, FootstepOptions } from "./types.js";

export type * from "./types.js";
export { ACTS, EMOTES, HOLDS, WALK, actTiming, atan2, cos, dashed, emote, emoteFields, emoteInputs, moveFields, sin, slide, walk } from "./move.js";
export type { ActTiming, Axes, Body, Bounds, Box, Circle, EmoteOptions, SlideOptions, Solid, Step, Stick, WalkOptions } from "./move.js";

export const WORDBOMB_ORIGIN = "https://wordbomb.io";
export const NEAR_DEPTH: number = nearDepth;
export const STAINS: readonly StainFrom[] = stains;
export const TOON: ToonLook = toon;
export const TOON_GLSL: string = toonGlsl;

interface CueWorld {
  on(event: "cue", fn: (cue: { entity: { owner: string | null }; name: string }) => void): () => void;
}

function wbMethod(name: string): ((...args: unknown[]) => unknown) | null {
  const wb: unknown = Reflect.get(globalThis, "wb");
  if (!wb || typeof wb !== "object") return null;
  const fn: unknown = Reflect.get(wb, name);
  if (typeof fn !== "function") return null;
  return (...args: unknown[]) => Reflect.apply(fn, wb, args);
}

function text(v: unknown, key: string): string {
  if (!v || typeof v !== "object") return "";
  const out: unknown = Reflect.get(v, key);
  return typeof out === "string" ? out : "";
}

export function assetUrl(name: string, base: string = WORDBOMB_ORIGIN): string | null {
  const path = avatarAssetUrl(name);
  return path ? new URL(path, base).href : null;
}

export function catalog(): AvatarCatalog {
  return { ...avatarCatalog(), holds: [...HOLDS], acts: [...ACTS] };
}

export function emoteTiming(name: string): EmoteInfo | null {
  return emoteInfo(name);
}

export function measures(build = 0): Measures {
  return measuresOf(build);
}

export function isAssetName(name: unknown): name is string {
  return typeof name === "string" && AVATAR_ASSET_NAME.test(name);
}

export function roomHost(): AvatarHost | null {
  const asset = wbMethod("asset");
  if (!asset) return null;
  return {
    asset: async (name) => {
      const b = await asset(name);
      if (!(b instanceof ArrayBuffer)) throw new Error(`Word Bomb didn't hand over ${name}`);
      return b;
    },
  };
}

export function filesHost(base: string = WORDBOMB_ORIGIN): AvatarHost {
  return {
    asset: async (name) => {
      const url = assetUrl(name, base);
      if (!url) throw new Error(`no avatar file ${name}`);
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${url} answered ${r.status}`);
      return r.arrayBuffer();
    },
  };
}

function pickHost(options: CreateOptions): AvatarHost {
  const source = options.source ?? "auto";
  if (source !== "auto" && source !== "room" && source !== "files") throw new TypeError(`createAvatars: source is "auto", "room" or "files"`);
  const room = source === "files" ? null : roomHost();
  if (source === "room" && !room) throw new Error("createAvatars: source \"room\" needs Word Bomb's wb.asset, which runs only inside a room");
  const host = room ?? filesHost(options.base ?? WORDBOMB_ORIGIN);
  return options.labels ? { asset: host.asset, labels: options.labels } : host;
}

export async function createAvatars(target: HTMLCanvasElement | WebGL2RenderingContext | null, options: CreateOptions = {}): Promise<Avatars> {
  const state = options.state ?? "restore";
  if (state !== "restore" && state !== "plain") throw new TypeError(`createAvatars: state is "restore" or "plain"`);
  const avatars = await render(target, pickHost(options), { plain: state === "plain", extras: options.extras, limbs: options.limbs, smooth: options.smooth, lod: options.lod, poses: options.poses, tone: options.tone });
  const footsteps = avatars.footsteps.bind(avatars);
  const sound = wbMethod("playSound");
  const wordbombSteps = sound ? (step: AvatarStep) => void sound(step.sound, { volume: step.volume, rate: step.rate }) : null;
  avatars.footsteps = (listener: string | null, play?: ((step: AvatarStep) => void) | null, more?: FootstepOptions) => {
    footsteps(listener, play === undefined ? wordbombSteps : play, more);
  };
  return avatars;
}

export function followPlayers(avatars: Avatars, world: FollowWorld, kind: string, options?: FollowOptions): void {
  const player = wbMethod("player");
  const ask = (field: string) => (owner: string) => (player && owner ? text(player(owner), field) : "");
  avatars.follow(world, kind, ask("look"), ask("name"), options);
}

export function dashOnCue(avatars: Avatars, world: CueWorld, cue = "dash", seconds?: number): () => void {
  return world.on("cue", ({ entity, name }) => {
    if (name === cue && entity.owner) avatars.dash(entity.owner, seconds);
  });
}
