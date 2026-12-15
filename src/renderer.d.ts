declare module "wordbomb:renderer" {
  import type { AvatarCatalog, AvatarHost, Avatars, EmoteInfo } from "./types.js";
  export function createAvatars(target: HTMLCanvasElement | WebGL2RenderingContext | null, host: AvatarHost): Promise<Avatars>;
  export function avatarAssetUrl(name: string): string | null;
  export const AVATAR_ASSET_NAME: RegExp;
  export function avatarCatalog(): AvatarCatalog;
  export function emoteInfo(name: string): EmoteInfo | null;
}
