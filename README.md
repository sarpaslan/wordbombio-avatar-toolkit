# Word Bomb Avatar Toolkit

Put players' real Word Bomb avatars in your Word Bomb game mode. `@wordbombio/avatar-toolkit` draws them in your own WebGL2 scene with every body color, hat, neck piece and face piece Word Bomb has, plays every emote and animation of Word Bomb's avatar rooms, and brings the rooms' name plates, emote fan, footsteps, dash dust, costumes and portraits. Its movement functions (walk, run, dash, sliding against walls) run inside your world's shared `step`, so they predict cleanly on every screen.

The core SDK, [`@wordbombio/sdk`](https://github.com/sarpaslan/wordbombio-sdk), only hands your client each player's look (`wb.player(sid).look`, with `avatars: true` in `bot.mode`). Everything that turns a look into an avatar is here.

![24 players with their own outfits and name plates](docs/crowd.png)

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
import def from "./world.js";

const canvas = document.querySelector("canvas");
const gl = canvas.getContext("webgl2", { antialias: true });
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
  world.update(now);
  const w = Math.round(canvas.clientWidth * devicePixelRatio);
  const h = Math.round(canvas.clientHeight * devicePixelRatio);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const eye = avatars.camera(world.mine);
  drawYourScene(eye.view, eye.projection);
  avatars.draw(eye);
  requestAnimationFrame(frame);
});
```

`drawYourScene` stands for your own ground and props, drawn with the same matrices. That's the whole avatar side: everyone walks as their own avatar with a name plate, the fan (`Q`, `1` to `7`, or a tap) plays an emote that everyone sees, footsteps play Word Bomb's step sounds, and a dash stretches the avatar and kicks up dust.

## How it fits together

- **Looks** come from Word Bomb: `avatars: true` fills `wb.player(sid).look`, a short code like `"5.2.0.1"` (color, hat, neck, face).
- **The renderer** is built from Word Bomb's own client code, the code its avatar rooms and houses draw with, so avatars here look and move exactly as they do there.
- **Art loads by name.** Inside a room the toolkit asks Word Bomb's page for each file with `wb.asset(name)`: the body, the face atlas, only the pieces players wear (2 to 9 KB each) and a costume's file the first time it's asked for. The page answers from Word Bomb's own files and also hands over its current list of pieces, so clothing Word Bomb ships after your release still draws. Body colors are built into each toolkit release, so update the toolkit when Word Bomb adds colors: until then a new color draws as an old one (white past the last). Outside a room (`source: "files"`) it fetches the same files from `base`.
- **GL state stays yours.** `draw` is one merged draw call for up to 48 avatars on your context, depth-tested against your scene, and every piece of WebGL state it touches is put back.

## API

### `createAvatars(target, options?)`

`target` is your `WebGL2RenderingContext`, a canvas (its WebGL2 context is used or made), or `null` for no drawing (`image` still works). Resolves once the body and faces have loaded. `options`:

| Option | Default | |
|---|---|---|
| `source` | `"auto"` | `"room"` (needs `wb.asset`), `"files"` (fetch from `base`), or `"auto"`: the room when there is one |
| `base` | `"https://wordbomb.io"` | where `"files"` fetches from, like `"http://localhost:5173"` |
| `labels` | Word Bomb's | emote names for the fan, `{ emotes, wave, cheer, ... }` |
| `state` | `"restore"` | `"restore"`: `draw` reads the WebGL state it touches and puts it back. `"plain"`: `draw` asks WebGL nothing, which saves about 1 ms a frame on a PC and more on a phone; you hand over plain state and get plain state back ([what that means](AGENTS.md#drawing)) |

### `Avatars`

| Member | |
|---|---|
| `add(id, look, name?, options?)` | adds or redresses an avatar, hidden until its first `set`; resolves once its pieces loaded. `options`: `costume` (`"monster"`), `size` (0.25 to 4), `eyes` (false sleeps a costume's eyes) |
| `remove(id)` | |
| `hide(id)` | not drawn until its next `set`; an avatar you stop setting stays where it was |
| `set(id, { x, y, z, yaw, speed, clip?, clipTime?, hold? })` | Yaw 0 faces +z. `hold` (`"left"`, `"right"`, `"both"`) keeps those arms out in front while the rest of the body moves as usual. Speed selects idle, walk or run unless a clip is supplied. For an explicit non-idle clip, set `clipTime` in seconds to sample its time-based motion. Omit it for normal playback. Locomotion strides still follow movement. More fields: [posing and lighting](#posing-carrying-and-lighting). |
| `follow(world, kind, look, name?, options?)` | keeps one avatar per owner of `kind` (or per entity with `by: "entity"`), synced on every `draw`; `pose(entity)` picks clips, `dress` gives `AvatarOptions`, `emote` names a field that holds 1 to 7 |
| `draw(view, projection)` / `draw(camera(...))` | draws into your bound framebuffer after your scene |
| `camera(follow)` | the rooms' camera: `{ view, projection }` gliding after a point |
| `plates(on)` | name plates over named avatars |
| `emote(id, name)` | plays one of `emotes`, or any of `clips` once, with its face; `null` stops |
| `emotes`, `clips`, `costumes` | the 7 fan emotes, all 36 animations, the costumes |
| `emoteLabel(name)` | an emote's name in the player's language |
| `dash(id, seconds?)` | the dash stretch, determined face and a dust puff (0.2 s) |
| `hand(id, side)` | a 4x4 world matrix with its origin in the middle of the avatar's round hand (`"left"` or `"right"`), to draw a held item with |
| `eyes(id)` | a 4x4 world matrix between the avatar's eyes, z out of the face, for a camera that looks through them |
| `outlines(scale)` | the ink lines around avatars: 1 is Word Bomb's, 0 is none |
| `steps(id)` | footfalls so far |
| `footsteps(listener, play?, options?)` | the rooms' footsteps; with no `play` they go to `wb.playSound` with Word Bomb's step sounds. `options`: `range`, `perSecond`, `full`, `silent`, `floor` (`"outdoor"`, `"indoor"`) |
| `fan(id, pick, options?)` | the houses' emote fan as a fixed HUD button. `options`: `corner` (`"bottom-left"`, `"bottom-right"`, `"top-left"`, `"top-right"`, `"bottom"`), `x`, `y` (px from the edges), `size` (button px), `theme` (`plate`, `rim`, `accent`, `key`, `keyInk`, `keyRim`, `shadow`, `border`, `radius`), `className` |
| `image(look, px, clip?, { costume, frame })` | an `ImageBitmap` of an avatar (8 to 512 px), `frame: "head"` for a portrait, for your menus and icons |
| `glow(view?)`, `night(level)` | self-lit parts after your own lighting pass, and lighting for dark scenes |
| `preload(costume)`, `dispose()` | |

### Posing, carrying and lighting

Every field is optional and belongs to one `set`: leave it out and it ends, blending where that makes sense.

| `set` field | |
|---|---|
| `carriedBy` | the id of the avatar that carries this one. The carrier bends down, lifts it in 0.8 s and holds it across both arms; it lies limp, and its head and feet swing with the steps. Leave the field out to have it laid down at its own `x`, `y`, `z` (use the `lie` clip there). For first person, pass a 4x4 matrix in place of the id: where the body rests in front of your camera |
| `limp` | 0 to 1: how far the body stops holding itself up. Loose parts hang down and swing when it moves |
| `at` | a 4x4 matrix that places the avatar's feet and axes, instead of `x`, `y`, `z` and `yaw`: a seat, a mount, a rope |
| `reach` | `{ left, right }`, world points for the hands. The arms bend and stretch to get there |
| `bend` | `(joints) => void`, called for every drawn frame after the clip: `joints.turn("head", x, y, z)` adds radians, `hold` sets them, `move` and `scale` shift and size a joint, `time` and `stride` are the clocks |
| `face` | an expression: `idle`, `happy`, `sad`, `shock`, `laugh`, `dizzy`, `cry`, `determined`, `haunted`, `shut`, `hollow` |
| `light` | `{ ambient, lamps, exposure }` in linear color, instead of Word Bomb's daylight. Up to two lamps `{ x, y, z, color }`; `color` is what arrives at the avatar's middle |
| `stain` | `{ color, amount, from, wet }`: `from` is `"all"`, `"mouth"`, `"feet"`, `"head"` or `"wounds"` |
| `apart` | 0 to 1: the body tears into pieces |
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

### Helpers

When following a world, a numeric `clipTime` on a followed entity is passed through with the clip selected by `pose(entity)`. A separate view of the entities can supply these times without changing network state.

- `followPlayers(avatars, world, kind, options?)`: `follow` with each owner's `wb.player(sid).look` and `.name`.
- `dashOnCue(avatars, world, cue = "dash")`: plays `dash` on an owner's avatar when their entity fires the cue; returns the unsubscribe.
- `catalog()`: every hat, neck and face piece, the color count, costumes, clips, emotes and expressions this build knows.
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
| `sin`, `cos`, `atan2`, `EMOTES`, `WALK` | |

### `@wordbombio/avatar-toolkit/files` (Node)

`clientFiles(folder = "avatar-toolkit")` for `bot.mode({ files })`, `clientFolder`, `importMap(folder)`.

## Gallery

Every animation and emote, with its time:

![Every clip and emote](docs/every-emote.png)

Every worn piece:

![Every worn piece](docs/every-outfit.png)

Portraits and stills for your own UI:

![Portraits](docs/portraits.png)

The emote fan on a phone, the stone theme, and on a desktop:

<img src="docs/fan-phone-open.png" width="260" alt="Emote fan open in the bottom-right corner of a phone"> <img src="docs/fan-phone-stone-left.png" width="260" alt="Emote fan with a stone theme"> <img src="docs/fan-desktop-open.png" width="520" alt="Emote fan on a desktop">

Clips and a dash, and the Haunted House monster costume:

<img src="docs/clips-and-dash.png" width="420" alt="Avatars walking, sitting, reading, swimming and dashing"> <img src="docs/costume.png" width="420" alt="The monster costume among avatars">

## Building from source

`npm run build` bundles the renderer from Word Bomb's client source next to this folder (`../wordbomb/client`, or `WORDBOMB_CLIENT`), with that checkout's Vite, and writes `dist/`. `npm test` runs the movement, catalog and asset name tests; `npm run typecheck` checks the types.

## License

For Word Bomb game modes only: you may use the toolkit to build games that run on Word Bomb, but not anywhere else. See [LICENSE](LICENSE).
