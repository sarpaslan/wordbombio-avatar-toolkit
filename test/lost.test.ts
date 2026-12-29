import assert from "node:assert/strict";
import { it } from "node:test";
import { EYE, LENS, missing, stage } from "./stage.js";

it("keeps hands and heads in their place through a lost context", { skip: missing }, async (t) => {
  const { avatars, gl, at } = await stage(t, { lod: true });
  const spots: [string, number][] = [["near", 2], ["far", 90]];
  await Promise.all(spots.map(([id]) => avatars.add(id, "")));
  let frame = 0;
  const draw = () => {
    at(++frame / 60);
    for (const [id, x] of spots) avatars.set(id, { x, y: 0, z: 0, yaw: 0, speed: 0 });
    avatars.draw(EYE, LENS);
  };
  const hand = () => [...avatars.hand("near", "right") ?? []];
  for (let i = 0; i < 60; i++) draw();
  const before = hand();
  assert.equal(before.length, 16);

  gl.lost = true;
  gl.canvas.dispatchEvent(new Event("webglcontextlost"));
  draw();
  gl.lost = gl.linked = false;
  draw();
  assert.deepEqual(hand(), before);

  gl.linked = true;
  draw();
  const near = avatars.joint("near", "head"), far = avatars.joint("far", "head");
  assert.ok(near && far && near[13] > 0.5 && Math.abs(far[13] - near[13]) < 0.1 && Math.abs(far[12] - 90) < 0.2, `${near} ${far}`);
  avatars.dispose();
});
