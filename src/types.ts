import type { Act, Hold } from "./names.js";

export type { Act, Hold } from "./names.js";

export type Emote = "wave" | "cheer" | "dance" | "laugh" | "sad" | "shock" | "boo";

export type Clip =
  | "idle" | "walk" | "run" | "jog" | "skip" | "wave" | "cheer" | "dance" | "laugh" | "sad" | "shock" | "boo"
  | "dazed" | "fall" | "lie" | "getup" | "leap" | "hatch" | "drive" | "sit" | "perch" | "lounge" | "bathe" | "swing"
  | "coffin" | "pole" | "crystal" | "present" | "point" | "peek" | "bow" | "lurch" | "lunge" | "read" | "swim" | "tread"
  | "floor" | "crossed" | "kneel" | "knees" | "squat" | "ride" | "pedal" | "sleep" | "curl" | "dead" | "prone" | "downed"
  | "crawl" | "climb" | "hang" | "pullup" | "pushup" | "situp" | "bench" | "yoga" | "skydive" | "dive" | "fly" | "glide" | "float"
  | "jump" | "drop" | "slide" | "skate" | "board" | "limp" | "push" | "pull" | "panic" | "tired" | "sneak" | "balance";

export type Costume = "monster";

export type Side = "left" | "right";

export type Face = "idle" | "happy" | "sad" | "shock" | "laugh" | "dizzy" | "cry" | "determined" | "haunted" | "shut" | "hollow";

export type Joint =
  | "root" | "hips" | "belly" | "chest" | "head" | "hat" | "face" | "armLeft" | "handLeft" | "armRight" | "handRight"
  | "legLeft" | "footLeft" | "legRight" | "footRight";

export interface Joints {
  readonly time: number;
  readonly stride: number;
  turn(joint: Joint | (string & {}), x: number, y?: number, z?: number): void;
  hold(joint: Joint | (string & {}), x: number, y?: number, z?: number, weight?: number): void;
  move(joint: Joint | (string & {}), x: number, y?: number, z?: number): void;
  scale(joint: Joint | (string & {}), x: number, y?: number, z?: number): void;
  fold(limb: "armLeft" | "armRight" | "legLeft" | "legRight", angle: number): void;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
}

export interface LampSpec extends Spot {
  color: ArrayLike<number>;
}

export interface EdgeSpec {
  color: ArrayLike<number>;
  x?: number;
  y?: number;
  z?: number;
  width?: number;
}

export interface ToneSpec {
  glsl: string;
  name: string;
  uniforms?: Readonly<Record<string, { value: number | Float32Array | readonly number[] }>>;
}

export interface ReachSpot extends Spot {
  pole?: ArrayLike<number> | null;
}

export interface FootSpot extends ReachSpot {
  pitch?: number;
  yaw?: number;
}

export interface Reach {
  left?: ReachSpot | ArrayLike<number> | null;
  right?: ReachSpot | ArrayLike<number> | null;
  footLeft?: FootSpot | ArrayLike<number> | null;
  footRight?: FootSpot | ArrayLike<number> | null;
}

export interface LightSpec {
  ambient?: ArrayLike<number>;
  lamps?: readonly (LampSpec | null | undefined)[];
  exposure?: number;
  edge?: EdgeSpec | null;
}

export type StainFrom = "all" | "mouth" | "feet" | "head" | "wounds";

export interface StainSpec {
  color?: string | ArrayLike<number>;
  amount: number;
  from?: StainFrom | string;
  wet?: number;
}

export interface HoldPlace {
  at?: readonly number[];
  up?: readonly number[];
  front?: readonly number[];
}

export interface HoldSpec extends HoldPlace {
  like?: Hold | (string & {});
  view?: HoldPlace;
  other?: readonly number[] | null;
  wide?: number;
  sight?: number;
  hang?: number;
}

export type Held = Hold | (string & {}) | HoldSpec;

export interface HandsSpec {
  left?: Held | null;
  right?: Held | null;
}

export interface ActSpec {
  name: Act | (string & {});
  time?: number;
  seconds?: number;
  side?: Side;
  pause?: boolean;
}

export interface AimSpec {
  yaw?: number;
  pitch?: number;
  x?: number;
  y?: number;
  z?: number;
  ready?: number;
  draw?: number;
}

export interface ActOptions {
  seconds?: number;
  side?: Side;
}

export interface AvatarPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  clip?: Clip | string;
  clipTime?: number;
  sudden?: boolean;
  hold?: Side | "both" | Held | HandsSpec | null;
  act?: Act | (string & {}) | ActSpec | null;
  aim?: AimSpec | null;
  crouch?: number;
  heading?: number;
  view?: "first" | null;
  at?: ArrayLike<number> | null;
  carriedBy?: string | ArrayLike<number> | null;
  limp?: number;
  reach?: Reach | null;
  bend?: ((joints: Joints) => void) | null;
  face?: Face | string | null;
  talk?: number;
  gaze?: { x?: number; y?: number } | null;
  blink?: boolean;
  light?: LightSpec | null;
  stain?: StainSpec | null;
  apart?: number;
  alpha?: number;
  size?: number;
  build?: number;
  near?: boolean;
  shadow?: boolean;
}

export interface ToonLook {
  readonly ink: readonly number[];
  readonly inkWidth: number;
  readonly inkNear: number;
  readonly inkFar: number;
  readonly sunDir: readonly number[];
  readonly sun: readonly number[];
  readonly shade: readonly number[];
  readonly sky: readonly number[];
  readonly ground: readonly number[];
}

export interface GearWorn {
  piece: string;
  tint?: string | ArrayLike<number> | null;
  shine?: number;
}

export type GearList = readonly (string | GearWorn)[];

export interface AvatarOptions {
  costume?: Costume | string;
  size?: number;
  build?: number;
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
  sudden?: boolean;
}

export interface FollowWorld {
  entities: readonly FollowEntity[];
}

export type FollowAsk = (owner: string, entity: FollowEntity) => string;

export interface FollowOptions {
  by?: "owner" | "entity";
  pose?: (entity: FollowEntity) => Clip | string | Partial<AvatarPose> | null | undefined;
  dress?: AvatarOptions | ((entity: FollowEntity) => AvatarOptions | null | undefined);
  emote?: string;
}

export interface ImageOptions {
  costume?: Costume | string;
  build?: number;
  frame?: "body" | "head";
  face?: Face | string;
  act?: Act | string;
  gear?: GearList | null;
}

export interface EmoteFace {
  face?: Face | string;
}

export type ExtraFile = ArrayBuffer | string | URL;
export type ExtraImage = ExtraFile | HTMLCanvasElement | OffscreenCanvas | ImageBitmap;

export interface ExpressionCells {
  open: number;
  shut?: number;
  talk?: number;
  wide?: number;
  talkShut?: number;
}

export type ExpressionMap = Readonly<Record<string, number | ExpressionCells>>;

export interface ExpressionSpec {
  image: ExtraImage;
  cols: number;
  rows: number;
  box?: { x: number; y: number; w: number; h: number };
  faces?: ExpressionMap;
  styles?: Readonly<Record<string, ExpressionMap>>;
}

export interface Extras {
  hats?: Readonly<Record<string, ExtraFile>>;
  necks?: Readonly<Record<string, ExtraFile>>;
  faces?: Readonly<Record<string, ExtraFile>>;
  tops?: Readonly<Record<string, ExtraImage>>;
  pants?: Readonly<Record<string, ExtraImage>>;
  expressions?: ExpressionSpec | null;
  gear?: Readonly<Record<string, ExtraFile>>;
}

export interface LookSpec {
  from?: string | null;
  colour?: number | string | null;
  hat?: string | null;
  neck?: string | null;
  face?: string | null;
  top?: string | null;
  pants?: string | null;
  style?: string | null;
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

export interface LookColours {
  readonly top: readonly number[];
  readonly low: readonly number[];
}

export interface Avatars {
  readonly emotes: readonly Emote[];
  readonly clips: readonly Clip[];
  readonly costumes: readonly Costume[];
  look(spec: LookSpec): string;
  colours(look: string): LookColours;
  gear(id: string, list: GearList | null): Promise<void>;
  add(id: string, look: string, name?: string, options?: AvatarOptions): Promise<void>;
  remove(id: string): void;
  hide(id: string): void;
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
  origin(x: number, y: number, z: number): void;
  emote(id: string, name: Clip | string | null, options?: EmoteFace | null): void;
  emoteLabel(name: string): string;
  dash(id: string, seconds?: number): void;
  hand(id: string, side: Side): Float32Array | null;
  grip(id: string, side?: Side | "both"): Float32Array | null;
  act(id: string, name: Act | (string & {}) | null, options?: ActOptions | null): void;
  eyes(id: string): Float32Array | null;
  joint(id: string, name: Exclude<Joint, "hat" | "face">): Float32Array | null;
  outlines(scale: number): void;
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
  state?: "restore" | "plain";
  extras?: Extras | null;
  limbs?: boolean;
  smooth?: boolean;
  lod?: boolean;
  poses?: boolean;
  tone?: ToneSpec | null;
}

export interface Measures {
  height: number;
  head: { y: number; radius: number };
  eyes: { y: number; z: number };
  chest: { y: number; radius: number };
  belly: { y: number; radius: number };
  shoulder: { x: number; y: number; radius: number };
  hand: { x: number; y: number; radius: number };
  hip: { x: number; y: number; radius: number };
  foot: { x: number; radius: number };
  arm: number;
  leg: number;
}

export interface AvatarCatalog {
  hats: string[];
  necks: string[];
  faces: string[];
  tops: string[];
  pants: string[];
  colours: number;
  costumes: string[];
  clips: string[];
  emotes: string[];
  expressions: string[];
  holds: string[];
  acts: string[];
}

export interface EmoteInfo {
  seconds: number;
  face: string;
}
