export type Emote = "wave" | "cheer" | "dance" | "laugh" | "sad" | "shock" | "boo";

export type Clip =
  | "idle" | "walk" | "run" | "jog" | "skip" | "wave" | "cheer" | "dance" | "laugh" | "sad" | "shock" | "boo"
  | "dazed" | "fall" | "lie" | "getup" | "leap" | "hatch" | "drive" | "sit" | "perch" | "lounge" | "bathe" | "swing"
  | "coffin" | "pole" | "crystal" | "present" | "point" | "peek" | "bow" | "lurch" | "lunge" | "read" | "swim" | "tread";

export type Costume = "monster";

export type Side = "left" | "right";

export interface AvatarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  clip?: Clip | string;
  clipTime?: number;
  hold?: Side | "both";
}

export interface AvatarOptions {
  costume?: Costume | string;
  size?: number;
  eyes?: boolean;
}

export interface FollowEntity {
  id?: number | string;
  owner: string | null;
  kind: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  fields?: Readonly<Record<string, number>>;
  clipTime?: number;
}

export interface FollowWorld {
  entities: readonly FollowEntity[];
}

export type FollowAsk = (owner: string, entity: FollowEntity) => string;

export interface FollowOptions {
  by?: "owner" | "entity";
  pose?: (entity: FollowEntity) => Clip | string | null | undefined;
  dress?: AvatarOptions | ((entity: FollowEntity) => AvatarOptions | null | undefined);
  emote?: string;
}

export interface ImageOptions {
  costume?: Costume | string;
  frame?: "body" | "head";
}

export interface FootstepOptions {
  range?: number;
  perSecond?: number;
  full?: number;
  silent?: number;
  floor?: "outdoor" | "indoor";
}

export interface AvatarStep {
  id: string;
  own: boolean;
  foot: 0 | 1;
  volume: number;
  rate: number;
  sound: string;
}

export type FanCorner = "bottom-left" | "bottom-right" | "top-left" | "top-right" | "bottom";

export interface FanTheme {
  plate?: string;
  rim?: string;
  accent?: string;
  key?: string;
  keyInk?: string;
  keyRim?: string;
  shadow?: string;
  border?: string;
  radius?: string;
}

export interface FanOptions {
  corner?: FanCorner;
  x?: number;
  y?: number;
  size?: number;
  theme?: FanTheme | null;
  className?: string;
}

export interface AvatarView {
  view: Float32Array;
  projection: Float32Array;
}

export interface ViewPair {
  view: ArrayLike<number>;
  projection: ArrayLike<number>;
}

export interface Avatars {
  readonly emotes: readonly Emote[];
  readonly clips: readonly Clip[];
  readonly costumes: readonly Costume[];
  add(id: string, look: string, name?: string, options?: AvatarOptions): Promise<void>;
  remove(id: string): void;
  preload(costume: Costume | string): Promise<void>;
  set(id: string, pose: AvatarPose): void;
  follow(world: FollowWorld, kind: string, look: FollowAsk, name?: FollowAsk | null, options?: FollowOptions): void;
  follow(world: null, kind?: string): void;
  draw(view: ArrayLike<number> | ViewPair, projection?: ArrayLike<number>): void;
  glow(view?: ArrayLike<number> | ViewPair, projection?: ArrayLike<number>): void;
  night(level: number): void;
  camera(follow: { x: number; y: number; z: number } | null): AvatarView;
  image(look: string, px: number, clip?: Clip | string, options?: ImageOptions): Promise<ImageBitmap>;
  plates(on: boolean): void;
  emote(id: string, name: Clip | string | null): void;
  emoteLabel(name: string): string;
  dash(id: string, seconds?: number): void;
  hand(id: string, side: Side): Float32Array | null;
  steps(id: string): number;
  footsteps(listener: string | null, play?: ((step: AvatarStep) => void) | null, options?: FootstepOptions): void;
  fan(id: string | null, pick?: ((name: Emote) => void) | null, options?: FanOptions | null): void;
  dispose(): void;
}

export interface AvatarHost {
  asset(name: string): Promise<ArrayBuffer>;
  labels?: Readonly<Record<string, string>> | null;
}

export interface CreateOptions {
  source?: "auto" | "room" | "files";
  base?: string;
  labels?: Readonly<Record<string, string>> | null;
}

export interface AvatarCatalog {
  hats: string[];
  necks: string[];
  faces: string[];
  colours: number;
  costumes: string[];
  clips: string[];
  emotes: string[];
}

export interface EmoteInfo {
  seconds: number;
  face: string;
}
