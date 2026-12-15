import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMOTES, WALK, atan2, cos, dashed, emote, emoteFields, emoteInputs, moveFields, sin, slide, walk, type Body } from "../src/move.js";

const w = { dt: 1 / 30 };

function body(more: Record<string, number> = {}): Body {
  return { x: 0, y: 0, z: 0, vx: 0, vz: 0, dash: 0, ...more };
}

describe("walk", () => {
  it("keeps the feel the SDK's kit.walk had: accel 46, speed 6.4, friction 14, float32 steps", () => {
    const me = body();
    for (let t = 0; t < 20; t++) walk(me, { x: 1, y: 0 }, w);
    assert.deepEqual(me, { x: 3.9244449138641357, y: 0, z: 0, vx: 6.400000095367432, vz: 0, dash: 0 });
    for (let t = 0; t < 10; t++) walk(me, { x: 0, y: 0 }, w);
    assert.deepEqual(me, { x: 5.20222282409668, y: 0, z: 0, vx: 1.7333331108093262, vz: 0, dash: 0 });
  });

  it("gives the same numbers for the same inputs, so both halves of a world agree", () => {
    const a = body({ x: 1.5, z: -2 });
    const b = body({ x: 1.5, z: -2 });
    for (let t = 0; t < 400; t++) {
      const move = { x: Math.sin(t * 0.37), y: Math.cos(t * 0.11) };
      const dash = t % 37 === 0;
      walk(a, move, w, { dash, speed: 5 });
      walk(b, move, w, { dash, speed: 5 });
      slide(a, [{ x: 0, z: 0, r: 1.2 }], { bounds: { r: 6 } });
      slide(b, [{ x: 0, z: 0, r: 1.2 }], { bounds: { r: 6 } });
    }
    assert.deepEqual(a, b);
  });

  it("runs faster with run, and normalizes a long stick", () => {
    const me = body();
    for (let t = 0; t < 60; t++) walk(me, { x: 5, y: 0 }, w, { run: true, speed: 4 });
    assert.equal(Math.round(Math.hypot(Number(me.vx), Number(me.vz)) * 10) / 10, 6);
    const fast = body();
    for (let t = 0; t < 60; t++) walk(fast, { x: 1, y: 0 }, w, { run: true, runSpeed: 9 });
    assert.equal(Math.round(Number(fast.vx)), 9);
  });

  it("dashes toward the facing when the stick is idle, then waits the cooldown", () => {
    const me = body();
    walk(me, { x: 0, y: 0 }, w, { dash: true, face: 0, dashCooldown: 240, dashSpeed: 13, dashTicks: 6 });
    assert.deepEqual(me, { x: 0, y: 0, z: 0.4333333373069763, vx: 0, vz: 13, dash: 240 });
    assert.ok(dashed(me, { dashCooldown: 240 }));
    for (let t = 0; t < 100; t++) walk(me, { x: 1, y: 0 }, w, { dash: true, dashCooldown: 240 });
    assert.equal(me.dash, 140);
    assert.ok(!dashed(me, { dashCooldown: 240 }));
  });

  it("moves x and y in an xy world", () => {
    const me: Body = { x: 0, y: 0, z: 0, vx: 0, vy: 0 };
    for (let t = 0; t < 10; t++) walk(me, { x: 0, y: 1 }, w, { axes: "xy" });
    assert.ok(Number(me.y) > 0);
    assert.equal(me.z, 0);
  });

  it("refuses a step world without dt", () => {
    assert.throws(() => walk(body(), { x: 1, y: 0 }, { dt: 0 }), /w\.dt/);
  });
});

describe("slide", () => {
  it("pushes out of circles and cancels the velocity going in", () => {
    const me: Body = { x: 1, y: 0, z: 0, vx: -3, vz: 0 };
    slide(me, [{ x: 0, z: 0, r: 1 }], { r: 0.45 });
    assert.deepEqual(me, { x: 1.4500000476837158, y: 0, z: 0, vx: 0, vz: 0 });
  });

  it("pushes out of boxes, skips solids `when` turns off, and keeps inside bounds", () => {
    const me: Body = { x: 0.1, y: 0, z: 0, vx: 0, vz: 0 };
    slide(me, [{ x: 0, z: 0, w: 2, h: 2 }], { r: 0.5 });
    assert.equal(me.x, 1.5);
    const open: Body = { x: 0.1, y: 0, z: 0 };
    slide(open, [{ x: 0, z: 0, w: 2, h: 2 }], { r: 0.5, when: () => false });
    assert.equal(open.x, 0.1);
    const out: Body = { x: 9, y: 0, z: -9, vx: 2, vz: -2 };
    slide(out, null, { r: 0.5, bounds: { x0: -4, x1: 4, z0: -4, z1: 4 } });
    assert.deepEqual(out, { x: 3.5, y: 0, z: -3.5, vx: 0, vz: 0 });
    const ring: Body = { x: 10, y: 0, z: 0, vx: 1, vz: 0 };
    slide(ring, null, { r: 0.5, bounds: { r: 5 } });
    assert.deepEqual(ring, { x: 4.5, y: 0, z: 0, vx: 0, vz: 0 });
  });

  it("names the rule a bad solid or bound breaks", () => {
    assert.throws(() => slide(body(), [{ x: 0, z: "a" } as never]), /solids\[0\]/);
    assert.throws(() => slide(body(), [], { bounds: { x0: 1, y0: 2 } as never }), /bounds has "y0"/);
    assert.throws(() => slide(body(), [], { bounds: { x0: 4, x1: -4 } }), /bounds\.x0 is 4, above x1 -4/);
    assert.throws(() => slide(body(), [], { bounds: { z0: 2, z1: 1 } }), /bounds\.z0 is 2, above z1 1/);
    assert.throws(() => slide(body(), [], { bounds: { y0: 2, y1: 1 }, axes: "xy" }), /bounds\.y0 is 2, above y1 1/);
    slide(body(), [], { bounds: { x0: 1, x1: 1 } });
    assert.throws(() => slide(body(), [], { r: -1 }), /radius/);
  });
});

describe("emote input", () => {
  it("holds the emote for 15 ticks and waits 45 before the next", () => {
    const me: Body = { x: 0, y: 0, z: 0, emote: 0, emoteWait: 0 };
    assert.equal(emote(me, { cheer: true }), 2);
    assert.equal(me.emote, 2);
    for (let t = 0; t < 14; t++) emote(me, { wave: true });
    assert.equal(me.emote, 2);
    emote(me, {});
    assert.equal(me.emote, 0);
    for (let t = 0; t < 30; t++) assert.equal(emote(me, { wave: true }), 0);
    assert.equal(emote(me, { wave: true }), 1);
  });

  it("builds the fields and inputs a world declares", () => {
    assert.deepEqual(EMOTES, ["wave", "cheer", "dance", "laugh", "sad", "shock", "boo"]);
    assert.deepEqual(emoteInputs(["wave"]), { wave: "button" });
    assert.deepEqual(emoteFields(), { fields: { emote: "u8" }, own: { emoteWait: "u8" } });
    assert.deepEqual(moveFields(), { vx: "num", vz: "num", dash: "num" });
    assert.deepEqual(moveFields("xy"), { vx: "num", vy: "num", dash: "num" });
    assert.equal(WALK.speed, 6.4);
  });
});

describe("trig", () => {
  it("matches Math within 1e-9 and atan2 faces +z at 0", () => {
    for (let a = -10; a <= 10; a += 0.37) {
      assert.ok(Math.abs(sin(a) - Math.sin(a)) < 1e-9);
      assert.ok(Math.abs(cos(a) - Math.cos(a)) < 1e-9);
      assert.ok(Math.abs(atan2(Math.sin(a), Math.cos(a)) - Math.atan2(Math.sin(a), Math.cos(a))) < 1e-9);
    }
    assert.equal(atan2(0, 1), 0);
  });
});
