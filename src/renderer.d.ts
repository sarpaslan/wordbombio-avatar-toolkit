import type { CreateOptions, Measures, ToonLook, AvatarCatalog, AvatarHost, Avatars, EmoteInfo, Extras, StainFrom } from "./types.js";

export declare function createAvatars(target: HTMLCanvasElement | WebGL2RenderingContext | null, host: AvatarHost, options?: { plain?: boolean; extras?: Extras | null } & Pick<CreateOptions, "limbs" | "smooth" | "lod" | "poses" | "tone">): Promise<Avatars>;
export declare function avatarAssetUrl(name: string): string | null;
export declare const AVATAR_ASSET_NAME: RegExp;
export declare const NEAR_DEPTH: number;
export declare const STAINS: readonly StainFrom[];
export declare const TOON: ToonLook;
export declare const TOON_GLSL: string;
export declare function avatarCatalog(): Omit<AvatarCatalog, "holds" | "acts">;
export declare function measuresOf(build: number): Measures;
export declare function emoteInfo(name: string): EmoteInfo | null;
