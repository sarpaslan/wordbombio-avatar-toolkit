# Word Bomb Avatar Toolkit

Put players' real Word Bomb avatars in your Word Bomb game mode. `@wordbombio/avatar-toolkit` draws them in your own WebGL2 scene with every body color, hat, neck piece, face piece, top and pair of pants Word Bomb has, plays every emote and animation of Word Bomb's avatar rooms, holds and uses 119 kinds of items in third and first person, and brings the rooms' name plates, emote fan, footsteps, dash dust, costumes and portraits. Its movement functions (walk, run, dash, sliding against walls) run inside your world's shared `step`, so they predict cleanly on every screen.

The core SDK, [`@wordbombio/sdk`](https://github.com/sarpaslan/wordbombio-sdk), only hands your client each player's look (`wb.player(sid).look`, with `avatars: true` in `bot.mode`). Everything that turns a look into an avatar is here.

![Avatars mining, fighting, chopping, cooking, playing the guitar, shooting a bow, sleeping, painting and carrying things past](docs/poses.webp)

[Install](#install) | [Quick start](#quick-start) | [Poses](#poses) | [API](#api) | [Gallery](#gallery) | [Notes for AI models](AGENTS.md) | [Changelog](CHANGELOG.md)

## Install

```sh
npm install @wordbombio/avatar-toolkit @wordbombio/sdk
```

Your game mode's client runs sandboxed in Word Bomb and loads only files from its own bundle, so the toolkit's browser files go up with your client:

```ts
// server.ts
import { clientFiles } from "@wordbombio/avatar-toolkit/files";
import { WordBomb } from "@wordbombio/sdk";
import def from "./client/world.js";

const bot = await WordBomb.connect();
bot.mode({ client: new URL("./client", import.meta.url), world: def, avatars: true, files: clientFiles() }, (game) => {
  game.on("join", ({ player }) => game.world.spawn("walker", { owner: player.sid }));
  game.on("leave", ({ player }) => game.world.drop(player.sid));
});
```

`clientFiles()` ships the toolkit as `avatar-toolkit/` next to your files. An import map in your `index.html` lets your client import it by name, the same name Node uses for your world file on the server:

```html
<script type="importmap">{"imports":{"@wordbombio/avatar-toolkit":"./avatar-toolkit/index.js","@wordbombio/avatar-toolkit/move":"./avatar-toolkit/move.js"}}</script>
<script type="module" src="main.js"></script>
```

For the SDK's preview, serve the same folder: `npx @wordbombio/sdk preview client --file avatar-toolkit=@wordbombio/avatar-toolkit/dist/client`. The SDK finds the package in `node_modules` from the folder you run it in upward, so this works in a workspace too (SDK 5.6 or later; before that, give the `node_modules/...` path). The preview loads avatar art straight from `https://wordbomb.io`, so real avatars show with no setup.

## Quick start

The world file is shared code: your process and every client run it.

```js
// client/world.js
import { dashed, emote, emoteFields, emoteInputs, moveFields, slide, walk } from "@wordbombio/avatar-toolkit/move";

const SOLIDS = [{ x: 0, z: 0, r: 1.6 }, { x: 4, z: 3, w: 2.6, h: 0.7 }];
const { fields, own } = emoteFields();

export default {
  axes: "xz",
  input: { move: "stick", dash: "button", ...emoteInputs() },
  cues: ["dash"],
  kinds: {
    walker: {
      fields,
      own: { ...own, ...moveFields(), face: "angle" },
      step(me, input, w) {
        emote(me, input);
        const move = input.move;
        if (move.x || move.y) me.face = w.kit.atan2(move.x, move.y);
        walk(me, move, w, { speed: 5, dash: input.dash, face: me.face });
        if (dashed(me)) w.cue("dash");
        slide(me, SOLIDS, { bounds: { x0: -16, x1: 16, z0: -16, z1: 16 } });
      },
    },
  },
};
```

```js
// client/main.js
import { createAvatars, dashOnCue, followPlayers } from "@wordbombio/avatar-toolkit";
import { createPace, guess } from "./_sdk/pace.js";
import def from "./world.js";

const canvas = document.querySelector("canvas");
const pace = createPace(guess());
const gl = canvas.getContext("webgl2", { antialias: pace.tier > 1 });
await wb.ready;
const world = await wb.world(def);
world.input.bind(canvas);

const avatars = await createAvatars(gl);
followPlayers(avatars, world, "walker", { emote: "emote" });
avatars.plates(true);
avatars.footsteps(wb.me.sid);
avatars.fan(wb.me.sid, (name) => world.input.tap(name), { corner: "bottom-left" });
dashOnCue(avatars, world);

requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  if (pace.skip(now)) return;
  pace.frame(now);
  world.update(now);
  const [w, h] = pace.size(canvas.clientWidth, canvas.clientHeight);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const eye = avatars.camera(world.mine);
  drawYourScene(eye.view, eye.projection);
  avatars.draw(eye);
});
```

`_sdk/pace.js` comes with the SDK from 5.21 on and picks a resolution the player's device can keep up with. `drawYourScene` stands for your own ground and props, drawn with the same matrices. That's the whole avatar side: everyone walks as their own avatar with a name plate, the fan (`Q`, `1` to `7`, or a tap) plays an emote that everyone sees, footsteps play Word Bomb's step sounds, and a dash stretches the avatar and kicks up dust.

## Poses

Say what is in the hands with `hold`, what the avatar does with `act`, and how the whole body is with `clip`. They mix: an avatar can kneel, aim a rifle and reload it. Every pose blends into the next, walking and running included, and all of it is still one draw call.

```js
avatars.set(id, { x, y, z, yaw, speed, hold: "bucket" });
avatars.draw(view, projection);
drawModel(bucket, avatars.grip(id));
```

`grip(id)` is the matrix your item is drawn with, so the item always sits right in the hands. Which way to model it and how big, for every hold: [AGENTS.md](AGENTS.md#holds).

### Hold

![Walking with a sword and shield, bucket, box, lantern, tray, umbrella, book, cat, rifle, bazooka, bow, minigun, staff, torch, greatsword, spear, a crate overhead, a log, shovel, cup, flag, wheelbarrow, guitar and phone](docs/holds.webp)

```js
avatars.set(id, { ...pose, hold: "box" });
avatars.set(id, { ...pose, hold: { right: "sword", left: "shield" } });
avatars.set(id, { ...pose, hold: { like: "rifle", other: [0, 0.03, 0.34], sight: 0.16 } });
avatars.set(id, { ...pose, hold: "rifle", aim: { x: target.x, y: target.y, z: target.z } });
```

The second line is two items at once, drawn with `grip(id, "right")` and `grip(id, "left")`. The third is an item of your own that is held like a rifle but is longer. The last one raises it and points it at a target; the head, the chest and the legs follow.

### Act

![Sword combo, heavy swing, spear, shield block, fists and kick, bow, wand, staff, firing and reloading a rifle, pistol, shotgun and bazooka, minigun, grenade, dagger, shield bash, charge, roll and dodge, hurt and stagger, drawing a sword, victory](docs/fight.webp)

![Mining, chopping, digging, hammering, sawing, sweeping, painting, watering, stirring, flipping a pan, fishing, hauling a rope, rowing, picking up and placing a box, cutting, drumming](docs/work.webp)

![Eating, drinking, sipping, playing the guitar, violin and trumpet, waving, clapping, a high five, a hug, saluting, pointing, shrugging, facepalm, thinking, taking a selfie](docs/life.webp)

```js
world.on("cue", ({ entity, name }) => {
  if (name === "swing") avatars.act(entity.owner, "attack");
});
avatars.set(id, { ...pose, hold: "rifle", act: { name: "reload", time: secondsSinceItBegan } });
const { seconds, hit } = actTiming("attack", "sword");
```

`act(id, name)` plays one once. In `set`, an act goes on as long as it is there, and with `time` every screen shows the same moment of it, even for somebody who joins halfway. An act fits what is held: `attack` swings a sword, thrusts a spear and punches with empty hands. `actTiming` says when the blow lands or the magazine is in, and works on your server too (from `/move`).

### Clip

![The 36 new body poses, from sitting on the floor, sleeping, crawling, climbing and hanging to pushing, skating, riding, flying and falling](docs/states.webp)

![Lying down and getting up, sitting down on the floor and on a chair, kneeling, going prone and crawling, being knocked out and getting up](docs/moves.webp)

```js
avatars.set(id, { x, y, z, yaw, speed: 0, clip: "sleep" });
avatars.set(id, { x, y, z, yaw, speed, clip: "crawl" });
```

Sitting down, lying down and getting up play by themselves when the clip changes.

### First person

![A rifle, sword, bow, pickaxe, shotgun, torch, potion and map in first person](docs/first-person.webp)

```js
avatars.set(wb.me.sid, { x, y, z, yaw, speed, view: "first", hold: "rifle", act, aim: { ready: aiming ? 1 : 0 } });
const eye = avatars.eyes(wb.me.sid);
const view = lookFrom(eye[12], eye[13], eye[14], yaw, pitch);
drawYourScene(view, projection);
avatars.draw(view, projection);
gl.depthRange(0, NEAR_DEPTH);
drawModel(rifle, avatars.grip(wb.me.sid));
gl.depthRange(0, 1);
```

The same names, the same item model, the player's own arms. They swing with the steps, lag behind when you turn, dip when you land and bring up what you switch to, and `aim.ready` brings the sights to the eye.

### Loading and updating

The poses are a file of their own, `poses.js` (34 KB packed), that `clientFiles()` ships next to the rest. It loads the first time an avatar needs it, so a game without poses never fetches it. A game that starts with items in the hands passes `poses: true` to `createAvatars` and has them from the first frame.

Names of holds, acts and clips stay, and so do the item sizes and the moments acts land. With `"^1.0.0"` in your `package.json`, `npm update @wordbombio/avatar-toolkit` brings better poses and new ones without a change in your code.

## How it fits together

- **Looks** come from Word Bomb: `avatars: true` fills `wb.player(sid).look`, a short code like `"5.2.0.1.3.0"` (color, hat, neck, face, top, pants).
- **The renderer** is built from Word Bomb's own client code, the code its avatar rooms and houses draw with, so avatars here look and move exactly as they do there.
- **Art loads by name.** Inside a room the toolkit asks Word Bomb's page for each file with `wb.asset(name)`: the body, the face atlas, only the pieces players wear (2 to 9 KB each) and a costume's file the first time it's asked for. The page answers from Word Bomb's own files and also hands over its current list of pieces, so clothing Word Bomb ships after your release still draws. Body colors are built into each toolkit release, so update the toolkit when Word Bomb adds colors: until then a new color draws as an old one (white past the last). Outside a room (`source: "files"`) it fetches the same files from `base`.
- **GL state stays yours.** `draw` is one merged draw call for up to 48 avatars on your context, depth-tested against your scene, and every piece of WebGL state it touches is put back.
- **A lost WebGL context is handled.** The avatars come back by themselves, with their names, clothes and poses. For your own scene, call `preventDefault()` on `webglcontextlost` and make it again on `webglcontextrestored` ([more](AGENTS.md#drawing)).

## API

### `createAvatars(target, options?)`

`target` is your `WebGL2RenderingContext`, a canvas (its WebGL2 context is used or made), or `null` for no drawing (`image` still works). Resolves once the body and faces have loaded. `options`:

| Option | Default | |
|---|---|---|
| `source` | `"auto"` | `"room"` (needs `wb.asset`), `"files"` (fetch from `base`), or `"auto"`: the room when there is one |
| `base` | `"https://wordbomb.io"` | where `"files"` fetches from, like `"http://localhost:5173"` |
| `labels` | Word Bomb's | emote names for the fan, `{ emotes, wave, cheer, ... }` |
| `poses` | `false` | `true`: load the [poses](#poses) right away instead of when an avatar first needs them |
| `state` | `"restore"` | `"restore"`: `draw` puts back the WebGL state it touches, so your scene need not set anything again. It follows that state through your context's own methods, so it is about as fast as `"plain"`. `"plain"`: `draw` keeps nothing; you hand over plain state and get plain state back ([what that means](AGENTS.md#drawing)) |
| `limbs` | `false` | `true`: soft elbows and knees, [builds](#builds-and-bending-limbs) and points for the feet |
| `smooth` | `false` | `true`: a finer body for an avatar taller than about 170 px on the screen. About 20 MB on the graphics card, so for good devices |
| `lod` | `false` | `true`: avatars under about 70 px get a lighter body and a new pose every second or third frame, the ones out of view none |
| `tone` | | `{ glsl, name, uniforms }`: a GLSL function `vec3 name(vec3 light)` that turns linear light into the color on the screen, for avatars with a `light` |
| `extras` | | your game's own pieces, clothes and expressions, [below](#your-own-pieces-and-faces) |

### `Avatars`

| Member | |
|---|---|
| `add(id, look, name?, options?)` | adds or redresses an avatar, hidden until its first `set`; resolves once its pieces loaded. `options`: `costume` (`"monster"`), `size` (0.25 to 4), `build` (-1 to 1, needs `limbs`), `eyes` (false sleeps a costume's eyes) |
| `look({ colour, hat, neck, face, top, pants, style, from })` | a look code from names, for characters of your own. `colour` is a number or `#rrggbb`, `from` another look to start with. An unknown name throws |
| `colours(look)` | `{ top, low }`, the body colour of a look as linear RGB from 0 to 1, for hands in first person or a marker on a map. `low` is the second colour of the ones that have two: the feet, the belly or the stripes |
| `remove(id)` | |
| `hide(id)` | not drawn until its next `set`; an avatar you stop setting stays where it was |
| `set(id, { x, y, z, yaw, speed, clip?, clipTime?, hold?, act?, aim? })` | Yaw 0 faces +z. Speed selects idle, walk or run (from 3.4) unless a clip is supplied. For an explicit non-idle clip, set `clipTime` in seconds to sample its time-based motion. Omit it for normal playback. Locomotion strides still follow movement. More fields: [hands and actions](#hands-and-actions), [posing and lighting](#posing-carrying-and-lighting) |
| `act(id, name, { seconds, side }?)` | plays one of `catalog().acts` once, on this screen; `null` stops it. `side: "left"` does it with the left hand |
| `follow(world, kind, look, name?, options?)` | keeps one avatar per owner of `kind` (or per entity with `by: "entity"`), synced on every `draw`; `pose(entity)` returns a clip or an object with any `set` field (`{ clip, hold, act, aim }`), `dress` gives `AvatarOptions`, `emote` names a field that holds 1 to 7 |
| `origin(x, y, z)` | for games that measure everything from the camera: the world position your coordinates are measured from in this frame. Call it before the frame's first `set`, so a moving camera doesn't look like moving avatars |
| `draw(view, projection)` / `draw(camera(...))` | draws into your bound framebuffer after your scene |
| `camera(follow)` | the rooms' camera: `{ view, projection }` gliding after a point |
| `plates(on)` | name plates over named avatars |
| `emote(id, name, { face }?)` | plays one of `emotes`, or any of `clips` once, with its face or the one you name; `null` stops |
| `emotes`, `clips`, `costumes` | the 7 fan emotes, all 72 animations, the costumes |
| `emoteLabel(name)` | an emote's name in the player's language |
| `dash(id, seconds?)` | the dash stretch, determined face and a dust puff (0.2 s) |
| `grip(id, side?)` | a 4x4 world matrix to draw the held item with, read after `draw`. Without a `side` it is the item of the `hold`, whichever hand or hands it takes; `"left"` and `"right"` ask for one hand's. y is the way the item points up or out of the fist, z its front. The axes stay square and are as long as the avatar's `size` |
| `hand(id, side)` | the same place with the hand bone's own axes: with the arm hanging x is the avatar's left, y up the arm, z the front. It stretches when the hand does |
| `joint(id, name)` | a 4x4 world matrix at any joint (`"chest"`, `"head"`, ...) with the avatar's own axes, to fasten something to a back or a belt. One frame old before `draw` |
| `gear(id, list)` | puts [your gear](#gear) on over the look, `null` takes it off; stays until you change it or the avatar goes, a followed one whose entity left included. Resolves once the pieces are there; rejects when one is unknown or fails to load, and the same call again tries once more |
| `eyes(id)` | a 4x4 world matrix between the avatar's eyes, z out of the face, for a camera that looks through them. With `view: "first"` it is where the camera belongs, crouching included, as soon as `set` was called |
| `outlines(scale)` | the ink lines around avatars: 1 is Word Bomb's, 0 is none and draws half the triangles |
| `steps(id)` | footfalls so far |
| `footsteps(listener, play?, options?)` | the rooms' footsteps; with no `play` they go to `wb.playSound` with Word Bomb's step sounds. `options`: `range`, `perSecond`, `full`, `silent`, `floor` (`"outdoor"`, `"indoor"`) |
| `fan(id, pick, options?)` | the houses' emote fan as a fixed HUD button. `options`: `corner` (`"bottom-left"`, `"bottom-right"`, `"top-left"`, `"top-right"`, `"bottom"`), `x`, `y` (px from the edges), `size` (button px), `theme` (`plate`, `rim`, `accent`, `key`, `keyInk`, `keyRim`, `shadow`, `border`, `radius`), `className` |
| `image(look, px, clip?, { costume, frame, face, gear, build, act })` | an `ImageBitmap` of an avatar (8 to 512 px), `frame: "head"` for a portrait, `face` for its expression, for your menus and icons |
| `glow(view?)`, `night(level)` | self-lit parts after your own lighting pass, and lighting for dark scenes |
| `preload(costume)`, `dispose()` | |

### Hands and actions

Optional fields of `set`. Leave one out and it ends, blending.

| `set` field | |
|---|---|
| `hold` | what is in the hands: a name from `catalog().holds`, `{ left, right }` for two items, or an item of your own, `{ like, at, up, front, other, wide, sight, hang }` ([fields](AGENTS.md#holds)). `"left"`, `"right"` and `"both"` only keep those arms out in front |
| `act` | what it does: a name from `catalog().acts`, or `{ name, time, seconds, side }`. `time` is how many seconds ago it began, `seconds` makes it last that long |
| `aim` | raises what is held and points it: `{ yaw, pitch }` in radians, `{ x, y, z }` in the world, or `{}` for straight ahead. `ready` from 0 (lowered) to 1 (at the eye, the default). `draw` from 0 to 1 is how far a bow is drawn |
| `crouch` | 0 to 1, standing, walking and in first person |
| `heading` | the way it walks, in radians like `yaw`, when that is not where it faces: the legs step sideways or backwards. With `aim` it is read from the movement |
| `view` | `"first"`: only this avatar's arms are drawn, in front of the camera you pass to `draw` |

### Posing, carrying and lighting

Every field is optional and belongs to one `set`: leave it out and it ends, blending where that makes sense.

| `set` field | |
|---|---|
| `sudden` | true fades straight into the next clip, where an avatar otherwise takes its time to sit or lie down and to get up. For somebody who is knocked over, pinned or dragged |
| `carriedBy` | the id of the avatar that carries this one. The carrier bends down, lifts it in 0.8 s and holds it across both arms; it lies limp, and its head and feet swing with the steps. Leave the field out to have it laid down at its own `x`, `y`, `z` (use the `lie` clip there). For first person, pass a 4x4 matrix in place of the id: where the body rests in front of your camera |
| `limp` | 0 to 1: how far the body stops holding itself up. Loose parts hang down and swing when it moves |
| `at` | a 4x4 matrix that places the avatar's feet and axes, instead of `x`, `y`, `z` and `yaw`: a seat, a mount, a rope |
| `reach` | `{ left, right, footLeft, footRight }`, world points for the hands and, with `limbs`, for the soles of the feet, each `{ x, y, z }` or `[x, y, z]`. The arms stretch to get there, with `limbs` they bend first |
| `bend` | `(joints) => void`, called for every drawn frame after the clip: `joints.turn("head", x, y, z)` adds radians (joints of [your gear](#gear) too), `hold` sets them, `move` and `scale` shift and size a joint, `time` and `stride` are the clocks |
| `face` | an expression: `idle`, `happy`, `sad`, `shock`, `laugh`, `dizzy`, `cry`, `determined`, `haunted`, `shut`, `hollow`, or [one of yours](#your-own-pieces-and-faces) |
| `talk` | 0 to 1, how loud the character speaks: 1 while its text runs, 0 in the pauses, or a voice's loudness. The mouth moves by itself. Faces without an open mouth nod a little |
| `gaze` | `{ x, y }` from -1 to 1 slides the painted face over the head: x 1 is the avatar's left, y 1 is up |
| `blink` | `false` stops the blinking |
| `light` | `{ ambient, lamps, exposure, edge }` in linear color, instead of Word Bomb's daylight. Up to two lamps `{ x, y, z, color }`; `color` is what arrives at the avatar's middle. `edge: { color, x, y, z, width }` lights the outline from the direction `x, y, z`, or from behind without one; `width` 0 to 1, 0.45 by default |
| `stain` | `{ color, amount, from, wet }`: `from` is `"all"`, `"mouth"`, `"feet"`, `"head"` or `"wounds"` |
| `apart` | 0 to 1: the body tears into pieces |
| `build` | -1 to 1, instead of the `build` of `add` |
| `size` | 0.25 to 4, instead of the `size` of `add`, so an avatar can grow or shrink while it moves |
| `alpha`, `shadow`, `near` | see-through, no ground shadow, and depth in front of your scene |

```js
avatars.set("rescuer", { x, y, z, yaw, speed });
avatars.set("friend", { x, y, z, yaw, speed: 0, clip: "lie", carriedBy: carried ? "rescuer" : null });
```

```js
avatars.set(id, {
  x, y, z, yaw, speed,
  face: "shock",
  light: { ambient: [0.01, 0.012, 0.02], lamps: [{ x: torch.x, y: torch.y, z: torch.z, color: [1.2, 0.6, 0.2] }] },
  stain: { color: "#3b2a18", amount: 0.4, from: "feet" },
  bend: (joints) => joints.turn("head", -0.3, Math.sin(joints.time) * 0.2),
});
```

It is all still one draw call.

### Builds and bending limbs

```js
const avatars = await createAvatars(gl, { limbs: true, lod: true, smooth: goodDevice });
await avatars.add("guard", look, undefined, { size: 1.66, build: 1 });
avatars.set("guard", {
  x, y, z, yaw, speed: 0, clip: "idle",
  reach: {
    right: { x: 0.1, y: 1, z: 0.4, pole: [-1, -1, 0] },
    left: [0.2, 1, 0.7],
    footLeft: { x: 0.2, y: 0, z: 0.3 },
    footRight: { x: -0.2, y: 0, z: -0.4, pitch: 0.7 },
  },
  bend: (joints) => joints.move("hips", 0, -0.2, 0),
});
```

- `build`: 1 is skinny, 0 the avatar as everyone knows it, -1 stocky. The head, the face and the height stay. `measures(build)` returns heights and radii of head, chest, belly, shoulders, hands, hips and feet for a `size` of 1.
- `pole` is the way the elbow or knee points, in the avatar's own axes (x its left, y up, z front). Without it elbows go down and out, knees to the front.
- A foot point is where the sole stands, `pitch` lifts the heel, `yaw` turns the foot, both in radians. Lower the hips with `bend` to crouch or kneel: the knees follow.
- `joints.fold("armLeft", 1.5)` in `bend` folds a limb without a point to reach for.

### Your own pieces and faces

A story needs its own cast. `extras` adds pieces to your game only: your bundle ships them, nothing is sent to Word Bomb, and no other game sees them.

```js
const avatars = await createAvatars(gl, {
  extras: {
    hats: { mia_bob: "./looks/pieces.glb", tom_cap: "./looks/pieces.glb" },
    tops: { mia_jacket: "./looks/mia_jacket.webp" },
    expressions: {
      image: "./looks/faces.webp", cols: 8, rows: 4,
      faces: { calm: { open: 0, shut: 1, talk: 2, wide: 3 }, blush: { open: 4, shut: 5 }, wink: 6 },
      styles: { lashes: { calm: { open: 8, shut: 9, talk: 10, wide: 11 } } },
    },
  },
});

const mia = avatars.look({ colour: "#e8a070", hat: "mia_bob", neck: "neck_scarf", top: "mia_jacket", style: "lashes" });
await avatars.add("mia", mia, "Mia");
avatars.set("mia", { x: 0, y: 0, z: 0, yaw: 0, speed: 0, face: "calm", talk: speaking ? 1 : 0, gaze: { x: -0.6, y: 0.2 } });
const portrait = await avatars.image(mia, 256, "idle", { frame: "head", face: "blush" });
```

- `hats`, `necks`, `faces`: the url or `ArrayBuffer` of a `.glb`. One file may hold many pieces, each a mesh with the piece's name.
- `tops`, `pants`, `expressions.image`: a url, an `ArrayBuffer`, a canvas or an `ImageBitmap`. Clothes are 512 x 256 pictures.
- An expression needs only its `open` cell. With `shut` it blinks, with `talk` (and `wide`) it speaks. A name Word Bomb has too, like `idle`, replaces that face on every avatar in your game.
- `styles` draws the same names in other ways; a look picks one with `style`.
- Up to 48 avatars with any mix of your pieces and Word Bomb's stay one draw call.

The exact file formats and limits are in [AGENTS.md](AGENTS.md#extras).

### Gear

Gear is worn over the player's own look: armour, a backpack, wings. Give the pieces in `extras.gear`, then say who wears what.

```js
const avatars = await createAvatars(gl, {
  extras: { gear: { helmet: "./gear/iron.glb", chestplate: "./gear/iron.glb", wings: "./gear/wings.glb" } },
});

avatars.gear(sid, ["chestplate", { piece: "helmet", tint: "#3f7de0", shine: 0.6 }, "wings"]);
avatars.set(sid, { x, y, z, yaw, speed, bend: (joints) => joints.turn("wingLeft", 0, Math.sin(joints.time * 6)) });
```

- `tint` colours the parts of a piece that were painted as dyeable, light and dark kept. `shine` is 0 to 1.
- A piece loads the first time somebody wears it; `gear` resolves when all of the list is there. It can be called before `add`, and a piece that hides the hat gives it back when it comes off.
- Gear follows `light`, `alpha`, `near` and `outlines` like the body. An avatar with gear costs one more draw call, however many pieces it wears.

The file format is in [AGENTS.md](AGENTS.md#gear).

### Helpers

When following a world, a numeric `clipTime` on a followed entity is passed through with the clip selected by `pose(entity)`. A separate view of the entities can supply these times without changing network state.

- `followPlayers(avatars, world, kind, options?)`: `follow` with each owner's `wb.player(sid).look` and `.name`.
- `dashOnCue(avatars, world, cue = "dash")`: plays `dash` on an owner's avatar when their entity fires the cue; returns the unsubscribe.
- `catalog()`: every hat, neck and face piece, top and pair of pants, the color count, costumes, clips, emotes, expressions, holds and acts this build knows.
- `TOON`: the avatars' look in linear colour, `{ ink, inkWidth, inkNear, inkFar, sunDir, sun, shade, sky, ground }`. `TOON_GLSL`: the same as shader functions, `AVATAR_INK`, `avatarInk(viewPosition, viewNormal)` (where a hull vertex of the ink line goes), `avatarLight(normal)` (Word Bomb's daylight) and `avatarColor(linear)` (to the screen).
- `measures(build?)`: the sizes of a [build](#builds-and-bending-limbs), for hit tests and props.
- `emoteTiming(name)`: `{ seconds, face }` of an emote or clip.
- `assetUrl(name, base?)`, `isAssetName(name)`, `roomHost()`, `filesHost(base?)`.

### `@wordbombio/avatar-toolkit/move`

Plain functions for your world's `step`, the same numbers on every machine (float32 steps, series trig).

| | |
|---|---|
| `walk(me, stick, w, options?)` | accelerate, brake and cap: `speed` (6.4), `accel` (46), `friction` (14), `run` with `runSpeed`, `dash` with `dashSpeed` (15), `dashTicks` (4), `dashCooldown` (100) and `face` (dash that way when the stick is idle), `axes` |
| `slide(me, solids, { r, bounds, when, axes })` | push out of circles `{ x, z, r }` and boxes `{ x, z, w, h }`, keep inside `bounds`, cancel velocity into them |
| `emote(me, input, options?)` | the rooms' emote input: a pressed emote goes in the `emote` field for 15 ticks, then a 45 tick wait |
| `moveFields(axes?)`, `emoteFields()`, `emoteInputs(names?)` | the fields and inputs to declare |
| `dashed(me, options?)` | true on the tick a dash starts |
| `actTiming(name, hold?)` | `{ seconds, hit, every, stays, marks }` of an act: how long it takes, when it lands, how long one round of a repeating one is, whether it stays until you end it, and moments like `out` and `in` of a reload. `null` for an unknown name |
| `HOLDS`, `ACTS` | every name |
| `sin`, `cos`, `atan2`, `EMOTES`, `WALK` | |

### `@wordbombio/avatar-toolkit/files` (Node)

`clientFiles(folder = "avatar-toolkit")` for `bot.mode({ files })`, `clientFolder`, `importMap(folder)`.

## Gallery

24 players with their own outfits and name plates, some with things in their hands, two of them dashing around:

![24 players with their own outfits and name plates on a lawn, waving, dancing, reading, playing the guitar, painting and running](docs/crowd.webp)

The emotes and the other animations of Word Bomb's rooms:

![The 36 room animations, from wave, cheer, dance and laugh to sitting, driving, swimming, bowing and lying down](docs/emotes.webp)

The monster of the Haunted House, `costume: "monster"`:

![The purple monster with yellow horns standing, lurching, lunging, scaring and laughing next to small avatars](docs/monster.webp)

Every worn piece:

![Every hat, neck piece, face piece, top and pants with its name](docs/every-outfit.webp)

Portraits and stills for your own UI, from `image()`:

![Head portraits with different faces, stills of clips and acts, and the monster](docs/portraits.webp)

The emote fan on a phone, the stone theme, and on a desktop:

<img src="docs/fan-phone-open.png" width="260" alt="Emote fan open in the bottom-right corner of a phone"> <img src="docs/fan-phone-stone-left.png" width="260" alt="Emote fan with a stone theme"> <img src="docs/fan-desktop-open.png" width="520" alt="Emote fan on a desktop">

## Building from source

`npm run build` bundles the renderer from Word Bomb's client source next to this folder (`../wordbomb/client`, or `WORDBOMB_CLIENT`), with that checkout's Vite, and writes `dist/` (`index.js`, `poses.js`, `move.js`) and `src/names.ts`, the names and times of all holds and acts. `npm test` runs the movement, catalog and asset name tests; `npm run typecheck` checks the types.

## License

For Word Bomb game modes only: you may use the toolkit to build games that run on Word Bomb, but not anywhere else. See [LICENSE](LICENSE).
