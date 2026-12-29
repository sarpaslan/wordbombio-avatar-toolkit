import assert from "node:assert/strict";
import { it } from "node:test";
import type { AvatarPose, FollowEntity } from "../src/types.js";
import { EYE, LENS, missing, stage } from "./stage.js";

const FPS = 60;
const DOWN = 0.5;
const UP = 2.5;

it("takes its time to lie down and get up, and changes at once while sudden is there", { skip: missing }, async (t) => {
  const { avatars, at: clock } = await stage(t, {});

  const clip = (time: number) => time >= DOWN && time < UP ? "lie" : "idle";
  const spot = (owner: string, kind: string, x: number): FollowEntity => ({ owner, kind, x, y: 0, z: 0, yaw: 0, speed: 0 });
  const slow = { ...spot("slow", "bare", 0), clip: "" }, bare = { ...spot("entity", "bare", 1), clip: "", sudden: true };
  const named = { ...spot("name", "named", 2), sudden: true }, posed = spot("object", "posed", 3);
  let time = 0;
  avatars.follow({ entities: [slow, bare] }, "bare", () => "");
  avatars.follow({ entities: [named] }, "named", () => "", null, { pose: () => clip(time) });
  avatars.follow({ entities: [posed] }, "posed", () => "", null, { pose: () => ({ clip: clip(time), sudden: true }) });
  await Promise.all(["set", "cut"].map((id) => avatars.add(id, "")));

  const head = (id: string) => avatars.joint(id, "head")?.[13] ?? NaN;
  const heights = new Map<string, number[]>();
  for (let frame = 0; frame < 4 * FPS; frame++) {
    time = frame / FPS;
    clock(time);
    slow.clip = bare.clip = clip(time);
    const pose: AvatarPose = { x: 4, y: 0, z: 0, yaw: 0, speed: 0, clip: clip(time) };
    avatars.set("set", { ...pose, sudden: true });
    avatars.set("cut", { ...pose, x: 5, clip: time < DOWN + 0.4 ? pose.clip : "idle", sudden: time >= DOWN + 0.4 });
    avatars.draw(EYE, LENS);
    for (const id of ["slow", "entity", "name", "object", "set", "cut"]) {
      const seen = heights.get(id) ?? [];
      seen.push(head(id));
      heights.set(id, seen);
    }
  }
  avatars.dispose();

  const at = (id: string, seconds: number) => heights.get(id)?.[Math.round(seconds * FPS)] ?? NaN;
  const stands = at("slow", DOWN - 0.1), lies = at("slow", UP - 0.1);
  assert.ok(stands - lies > 0.2, `${stands} ${lies}`);
  assert.ok(at("slow", DOWN + 0.3) - lies > 0.1 && stands - at("slow", UP + 0.7) > 0.1, "nothing slow to skip");
  for (const id of ["entity", "name", "object", "set"]) {
    assert.ok(Math.abs(at(id, DOWN + 0.3) - lies) < 0.03, `${id} lies ${at(id, DOWN + 0.3)}`);
    assert.ok(Math.abs(at(id, UP + 0.3) - stands) < 0.03, `${id} stands ${at(id, UP + 0.3)}`);
  }
  assert.ok(Math.abs(at("cut", DOWN + 0.7) - stands) < 0.03, `cut stands ${at("cut", DOWN + 0.7)}`);
});
