declare module "wordbomb:renderer" {
  import type { CreateOptions, Measures, ToonLook, AvatarCatalog, AvatarHost, Avatars, EmoteInfo, Extras, StainFrom } from "./types.js";
  export function createAvatars(target: HTMLCanvasElement | WebGL2RenderingContext | null, host: AvatarHost, options?: { plain?: boolean; extras?: Extras | null } & Pick<CreateOptions, "limbs" | "smooth" | "lod" | "tone">): Promise<Avatars>;
  export function avatarAssetUrl(name: string): string | null;
  export const AVATAR_ASSET_NAME: RegExp;
  export const NEAR_DEPTH: number;
  export const STAINS: readonly StainFrom[];
  export const TOON: ToonLook;
  export const TOON_GLSL: string;
  export function avatarCatalog(): AvatarCatalog;
  export function measuresOf(build: number): Measures;
  export function emoteInfo(name: string): EmoteInfo | null;
}
