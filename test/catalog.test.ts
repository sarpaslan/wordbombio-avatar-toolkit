import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { BUNDLE_FOLDER, clientFiles, clientFolder, importMap } from "../src/files.js";
import { ACTS, HOLDS, actTiming, type ActTiming } from "../src/move.js";
import type { Clip, Emote, Measures, StainFrom } from "../src/types.js";

const built = new URL("../dist/client/index.js", import.meta.url);
const posed = new URL("../dist/client/poses.js", import.meta.url);
const source = new URL("../../wordbomb/client/src/avatar/AvatarShared.ts", import.meta.url);
const hasBuild = existsSync(fileURLToPath(built));
const hasSource = existsSync(fileURLToPath(source));

const CLIPS = [
  "idle", "walk", "run", "jog", "skip", "wave", "cheer", "dance", "laugh", "sad", "shock", "boo",
  "dazed", "fall", "lie", "getup", "leap", "hatch", "drive", "sit", "perch", "lounge", "bathe", "swing",
  "coffin", "pole", "crystal", "present", "point", "peek", "bow", "lurch", "lunge", "read", "swim", "tread",
  "floor", "crossed", "kneel", "knees", "squat", "ride", "pedal", "sleep", "curl", "dead", "prone", "downed",
  "crawl", "climb", "hang", "pullup", "pushup", "situp", "bench", "yoga", "skydive", "dive", "fly", "glide", "float",
  "jump", "drop", "slide", "skate", "board", "limp", "push", "pull", "panic", "tired", "sneak", "balance",
] as const satisfies readonly Clip[];
const EMOTES = ["wave", "cheer", "dance", "laugh", "sad", "shock", "boo"] as const satisfies readonly Emote[];
const HOLDS_1_0 = (
  "apple armful axe baby bag ball balloon bar barrel basket bat bazooka big binoculars book bottle bow bowl box " +
  "broom brush bucket camera can cart cat chainsaw club cradle crate crossbow cup dagger extinguisher flag " +
  "flashlight food glass greataxe greatsword grenade guitar hammer handlebar hatchet heavy hoe hose item " +
  "katana key knife lantern launcher log lute mace map medkit microphone minigun mop mug newspaper oar " +
  "overhead pan pen phone pickaxe pistol pitchfork plate platter pole pot potion present radio rake reins " +
  "remote rifle rod rope sack saw screwdriver shield shotgun shoulder shovel sickle sign sledgehammer smg " +
  "sniper spear spoon spraycan spyglass staff stick suitcase sword syringe tablet telescope tool torch tray " +
  "trolley trumpet umbrella violin wand wheel wheelbarrow wrench"
).split(" ");
const ACTS_1_0 = (
  "attack attack2 attack3 bash beckon beg block blowkiss call cast catch charge chop clap cover crank " +
  "crossarms cry cut dig dodge doze dribble drink drum eat equip facepalm fire fistbump flex flip give " +
  "hammer handhold handshake handsup haul heal heavy highfive hips hug hurt inject inspect juggle kick knock " +
  "land listen look mine no nod open page paint parry pat photo pickup place play point pour pray pull pump " +
  "radio reel reload revive roll row salute saw scoop scratch scrub selfie shiver shout shove shrug sip " +
  "sneeze spray stab stagger stir stop stow stretch sweep talk tap think throw toss trip twirl type use " +
  "valve vault victory wave whisper write yank yawn"
).split(" ");
const FACES = new Set(["idle", "happy", "sad", "shock", "laugh", "dizzy", "cry", "determined", "haunted"]);

interface Kit {
  catalog(): { hats: string[]; necks: string[]; faces: string[]; tops: string[]; pants: string[]; colours: number; costumes: string[]; clips: string[]; emotes: string[]; expressions: string[]; holds: string[]; acts: string[] };
  emoteTiming(name: string): { seconds: number; face: string } | null;
  assetUrl(name: string, base?: string): string | null;
  isAssetName(name: unknown): boolean;
  STAINS: readonly string[];
  NEAR_DEPTH: number;
  measures(build?: number): Measures;
}

interface Poses {
  ACT_KEYS: readonly string[];
  HOLD_LIKES: Readonly<Record<string, string>>;
  HOLD_NAMES: readonly string[];
  actTiming(name: string, hold?: string): (ActTiming & { stay: boolean }) | null;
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

  it("times holds and acts the way the pose file plays them", async () => {
    const poses: Poses = await import(posed.href);
    const { holds, acts } = (await kit()).catalog();
    assert.deepEqual([...holds].sort(), [...poses.HOLD_NAMES].sort());
    assert.deepEqual(holds, [...HOLDS]);
    assert.deepEqual(acts, [...ACTS]);
    const close = (a: number | undefined, b: number | undefined, what: string) => assert.ok(a === b || a !== undefined && b !== undefined && Math.abs(a - b) < 0.001, `${what}: ${a} and ${b}`);
    for (const act of acts) for (const hold of [undefined, ...holds]) {
      const said = actTiming(act, hold), real = poses.actTiming(act, hold), what = `${act} with ${hold}`;
      assert.equal(!!said, !!real, what);
      if (!said || !real) continue;
      close(said.seconds, real.seconds, what);
      close(said.hit, real.hit, what);
      close(said.every, real.every, what);
      assert.equal(!!said.stays, real.stay, what);
      assert.deepEqual(Object.keys(said.marks ?? {}), Object.keys(real.marks ?? {}), what);
    }
    for (const act of acts) assert.ok(actTiming(act), act);
    assert.equal(actTiming("moonwalk"), null);
  });

  it("keeps every hold and act that games use since 1.0.0", () => {
    const holds: readonly string[] = HOLDS, acts: readonly string[] = ACTS;
    assert.deepEqual(HOLDS_1_0.filter((name) => !holds.includes(name)), []);
    assert.deepEqual(ACTS_1_0.filter((name) => !acts.includes(name)), []);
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
