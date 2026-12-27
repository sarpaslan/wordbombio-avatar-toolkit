import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { BUNDLE_FOLDER, clientFiles, clientFolder, importMap } from "../src/files.js";
import type { Clip, Emote, Measures, StainFrom } from "../src/types.js";

const built = new URL("../dist/client/index.js", import.meta.url);
const source = new URL("../../wordbomb/client/src/avatar/AvatarShared.ts", import.meta.url);
const hasBuild = existsSync(fileURLToPath(built));
const hasSource = existsSync(fileURLToPath(source));

const CLIPS = [
  "idle", "walk", "run", "jog", "skip", "wave", "cheer", "dance", "laugh", "sad", "shock", "boo",
  "dazed", "fall", "lie", "getup", "leap", "hatch", "drive", "sit", "perch", "lounge", "bathe", "swing",
  "coffin", "pole", "crystal", "present", "point", "peek", "bow", "lurch", "lunge", "read", "swim", "tread",
] as const satisfies readonly Clip[];
const EMOTES = ["wave", "cheer", "dance", "laugh", "sad", "shock", "boo"] as const satisfies readonly Emote[];
const FACES = new Set(["idle", "happy", "sad", "shock", "laugh", "dizzy", "cry", "determined", "haunted"]);

interface Kit {
  catalog(): { hats: string[]; necks: string[]; faces: string[]; tops: string[]; pants: string[]; colours: number; costumes: string[]; clips: string[]; emotes: string[]; expressions: string[] };
  emoteTiming(name: string): { seconds: number; face: string } | null;
  assetUrl(name: string, base?: string): string | null;
  isAssetName(name: unknown): boolean;
  STAINS: readonly string[];
  NEAR_DEPTH: number;
  measures(build?: number): Measures;
}

async function kit(): Promise<Kit> {
  return import(built.href);
}

describe("the built renderer", { skip: hasBuild ? false : "run npm run build first" }, () => {
  it("knows every clip and emote, and the types list the same names", async () => {
    const c = (await kit()).catalog();
    assert.deepEqual([...c.clips].sort(), [...CLIPS].sort());
    assert.deepEqual(c.emotes, [...EMOTES]);
    assert.deepEqual(c.costumes, ["monster"]);
  });

  it("knows every expression and stain the types list", async () => {
    const k = await kit();
    assert.deepEqual(new Set(k.catalog().expressions), new Set([...FACES, "shut", "hollow"]));
    assert.deepEqual(k.STAINS, ["all", "mouth", "feet", "head", "wounds"] satisfies StainFrom[]);
    assert.ok(k.NEAR_DEPTH > 0 && k.NEAR_DEPTH < 0.2);
  });

  it("gives a slimmer body with longer limbs and the same head", async () => {
    const { measures } = await kit(), usual = measures(), slim = measures(1), stocky = measures(-1);
    assert.deepEqual(slim.head, usual.head);
    assert.ok(slim.belly.radius < usual.belly.radius * 0.5 && stocky.belly.radius > usual.belly.radius);
    assert.ok(slim.leg > usual.leg * 2 && slim.arm > usual.arm * 1.4);
    assert.deepEqual(measures(9), slim);
  });

  it("times every clip as an emote with a face the atlas has", async () => {
    const k = await kit();
    for (const clip of CLIPS) {
      const info = k.emoteTiming(clip);
      assert.ok(info, clip);
      assert.ok(info.seconds > 0 && info.seconds <= 3, clip);
      assert.ok(FACES.has(info.face), `${clip} ${info.face}`);
    }
    assert.deepEqual(EMOTES.map((e) => k.emoteTiming(e)?.seconds), [1.3, 1.5, 2.4, 1.7, 2, 1.1, 1.4]);
    assert.equal(k.emoteTiming("moonwalk"), null);
  });

  it("has a safe name and a file for every piece and costume", async () => {
    const k = await kit();
    const c = k.catalog();
    const pieces = [...c.hats, ...c.necks, ...c.faces, ...c.tops, ...c.pants].filter((n) => n);
    assert.ok(pieces.length > 160);
    for (const name of [...pieces, ...c.costumes, "bean", "faces"]) {
      assert.ok(k.isAssetName(name), name);
      const url = k.assetUrl(name, "http://localhost:5173");
      assert.ok(url && url.startsWith("http://localhost:5173/"), name);
      assert.ok(!/\.\.|\/\//.test(new URL(url).pathname), url);
    }
    for (const bad of ["", "../bean", "HAT_BEANIE", "bean.glb", "x".repeat(41), "constructor", "avatar_catalog", "avatar_labels"]) assert.equal(k.assetUrl(bad), null, bad);
  });

  it("is current with Word Bomb's catalog", { skip: hasSource ? false : "Word Bomb's client isn't next to this folder" }, async () => {
    const c = (await kit()).catalog();
    const live: { AVATAR_HATS: readonly string[]; AVATAR_NECKS: readonly string[]; AVATAR_FACES: readonly string[]; AVATAR_TOPS: readonly string[]; AVATAR_PANTS: readonly string[]; AVATAR_COLOUR_COUNT: number } = await import(source.href);
    assert.deepEqual(c.hats, [...live.AVATAR_HATS]);
    assert.deepEqual(c.necks, [...live.AVATAR_NECKS]);
    assert.deepEqual(c.faces, [...live.AVATAR_FACES]);
    assert.deepEqual(c.tops, [...live.AVATAR_TOPS]);
    assert.deepEqual(c.pants, [...live.AVATAR_PANTS]);
    assert.equal(c.colours, live.AVATAR_COLOUR_COUNT);
  });
});

describe("bundle files", () => {
  it("ships the client folder under one name with a matching import map", () => {
    assert.deepEqual(Object.keys(clientFiles()), [BUNDLE_FOLDER]);
    assert.ok(clientFolder.replace(/\\/g, "/").endsWith("/client/"));
    assert.deepEqual(importMap().imports, {
      "@wordbombio/avatar-toolkit": "./avatar-toolkit/index.js",
      "@wordbombio/avatar-toolkit/move": "./avatar-toolkit/move.js",
    });
  });
});
