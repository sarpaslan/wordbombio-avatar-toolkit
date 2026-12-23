declare module "wordbomb:renderer" {
  import type { AvatarCatalog, AvatarHost, Avatars, EmoteInfo, StainFrom } from "./types.js";
  export function createAvatars(target: HTMLCanvasElement | WebGL2RenderingContext | null, host: AvatarHost, plain?: boolean): Promise<Avatars>;
  export function avatarAssetUrl(name: string): string | null;
  export const AVATAR_ASSET_NAME: RegExp;
  export const NEAR_DEPTH: number;
  export const STAINS: readonly StainFrom[];
  export function avatarCatalog(): AvatarCatalog;
  export function emoteInfo(name: string): EmoteInfo | null;
}
