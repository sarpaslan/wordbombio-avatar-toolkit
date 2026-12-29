# Changelog

All notable changes to `@wordbombio/avatar-toolkit`. Versions follow [semver](https://semver.org).

## 1.1.0 - 2026-12-29

### Added

- `sudden` on `set()`: while it is true, a change of clip fades straight into the new clip, where an avatar otherwise takes its time to sit or lie down and to get up. For somebody who is knocked over, pinned, dragged or jumps into a vehicle.

### Fixed

- `draw` and `glow` no longer ask the driver for the WebGL state they put back, which was most of what they cost in a game without `state: "plain"`: 12 avatars on a PC slowed 6 times take about 1.4 ms a frame instead of 4. Your state is still put back, and nothing in your code has to change.
- Shaders are compiled once per context: the first portrait, a costume and a second `createAvatars` on the same context use the ones that are there, and the face picture is on the graphics card once.
- When your game keeps a lost WebGL context with `preventDefault()` on `webglcontextlost`, the avatars come back by themselves, where they stayed away until you disposed and created them again. Doing that still works, and you can leave it out. `image` rejects with a clear message while the context is lost, and `createAvatars` waits for it.
- An avatar that tumbles with `at` keeps its heading while it is upside down, so it no longer turns around after you leave `at` out again.

## 1.0.1 - 2026-12-29

### Fixed

- `selfie`: the hand is closer, so the arm no longer comes loose from the shoulder.

## 1.0.0 - 2026-12-29

Avatars carry, use and aim things, sleep, climb and ride, and have arms of their own in first person. Nothing in your code has to change to update. The names of holds, acts and clips and the moments acts land stay from here on, so `"^1.0.0"` in your `package.json` brings every later version.

### Added

- `hold` on `set()` takes the name of what is carried: 119 of them, from `"bucket"`, `"box"` and `"lantern"` to `"rifle"`, `"greatsword"` and `"wheelbarrow"`. Each has its own way to stand, walk and run with it. `{ right: "sword", left: "shield" }` holds two things, `{ like: "rifle", other, sight }` an item of your own.
- `act` on `set()` and `avatars.act(id, name)`: 112 things to do, such as `attack`, `block`, `reload`, `throw`, `mine`, `pickup`, `eat`, `drink`, `hug` and `play`. They fit what is held. With `time` every screen shows the same moment.
- `actTiming(name, hold?)`: how long an act takes and when it lands, also from `/move` for your server.
- `view: "first"` on `set()` draws the player's own arms in front of your camera, with every hold and act, and `eyes(id)` gives the camera its place. The swings, steps, sway, landing and item changes are those of WobCraft.
- `aim` on `set()` raises what is held and points it at an angle or a spot, `crouch` bends the knees, `heading` lets the legs step sideways and backwards.
- 37 clips: `floor`, `crossed`, `kneel`, `knees`, `squat`, `ride`, `pedal`, `sleep`, `curl`, `dead`, `prone`, `downed`, `crawl`, `climb`, `hang`, `pullup`, `pushup`, `situp`, `bench`, `yoga`, `skydive`, `dive`, `fly`, `glide`, `float`, `jump`, `drop`, `slide`, `skate`, `board`, `limp`, `push`, `pull`, `panic`, `tired`, `sneak` and `balance`.
- `draw` in `aim`: how far a bow is drawn, from 0 to 1. `pause: true` freezes an act for a hit-stop.
- `origin(x, y, z)`: for games that measure positions from the camera, so a moving camera doesn't look like moving avatars.
- `pose(entity)` of `follow` may return an object with any field of `set`, so followed players can hold things too.
- `image(..., { act })` draws a picture of an act.
- `HOLDS`, `ACTS`, `catalog().holds` and `catalog().acts` list the names, and the types `Hold` and `Act` complete them in your editor.
- `poses: true` in `createAvatars` loads the poses up front.
- [AGENTS.md](AGENTS.md#poses) says for every hold how to model the item and which act is for what.

### Changed

- Avatars move into `sit`, `lie` and the other resting clips and get up from them, where they used to fade.
- The poses are a file of their own, `poses.js` (34 KB packed), loaded when an avatar first needs it. `clientFiles()` ships it. If you copy the toolkit's files yourself, copy this one too.
- `grip(id)` works without a side and then means the item in the hands.
- `lod` also saves work for small avatars whose `hand`, `grip` or `joint` you read.
- An avatar that holds something costs about a quarter less time per frame.

### Fixed

- The shadows of avatars that stand close together no longer cut into each other.

## 0.6.0 - 2026-12-27

### Added

- `colours(look)`: the body colour of a look at the top and at the bottom, as linear RGB, without drawing a portrait. For hands in first person, map markers and name colours.

### Fixed

- Clothes no longer stop the page when they arrive. Each one was drawn and copied in the frame it was first worn, up to 200 ms on a slower PC. Now it is drawn once when its file has loaded. A canvas of your own for a top or pants wants `{ willReadFrequently: true }` for the same speed, and is read once.

## 0.5.0 - 2026-12-27

### Added

- `build` on `add()`, `set()` and `image()`, from -1 (stocky) over 0 (as always) to 1 (skinny: narrow body, long thin arms and legs). Every hat, neck, face piece, top, pants and gear fits. `measures(build)` gives the sizes, for hit tests. Needs `limbs: true`.
- `createAvatars(gl, { limbs: true })`: soft elbows and knees. A hand or foot closer than the limb is long bends it.
- `reach` takes `footLeft` and `footRight`, a `pole` for the way an elbow or knee points, and `pitch` and `yaw` for a foot. `joints.fold(limb, angle)` in `bend` bends a limb that reaches for nothing.
- `createAvatars(gl, { smooth: true })`: a finer body for avatars that are large on the screen.
- `createAvatars(gl, { lod: true })`: a lighter body and fewer pose updates for small avatars, no poses for the ones out of view.
- `light.edge`: a light on the outline, from behind or from a direction, so a dark suit stands out in a dark room.
- `createAvatars(gl, { tone })`: your own GLSL function in place of the filmic curve.

### Fixed

- `reach` takes a point as `[x, y, z]` too. It was ignored without a word.

## 0.4.0 - 2026-12-25

### Added

- `extras.gear` and `avatars.gear(id, list)`: helmets, armour, backpacks and wings of your own over the player's look, up to 12 pieces at once, each with a `tint` for its dyeable parts and a `shine` that moves over it. A piece spreads over any bones, brings joints of its own for `bend` to turn, and can hide the hat or neck piece while it is worn.
- `image(..., { gear })` draws a portrait with gear on.
- `joint(id, name)`: a world matrix for any joint, to fasten your own models to an avatar.
- `grip(id, side)`: a hand matrix with fixed axes, for tools and weapons.
- `size` on `set()` poses grows or shrinks an avatar while it moves, its gear and hand matrices with it.
- `TOON` and `TOON_GLSL`: the avatars' ink colour and width and Word Bomb's daylight, so your own models can match them.

### Fixed

- The docs say which way the axes of `hand(id, side)` point.

## 0.3.0 - 2026-12-25

### Added

- Tops and pants: avatars wear every shirt, jacket, suit and pair of pants Word Bomb has. `catalog()` lists them as `tops` and `pants`.
- `extras` in `createAvatars` brings your game's own hats, neck pieces, face pieces, tops, pants and expressions. Only your game loads them, and Word Bomb never hears of them.
- `avatars.look({ colour, hat, neck, face, top, pants, style, from })` makes a look from names, your extras and any `#rrggbb` colour included.
- `talk` on `set()` poses moves the mouth while a character speaks, `gaze` slides the face to where it looks, and `blink: false` holds a stare.
- `face` picks your own expressions too, `_shut`, `_talk`, `_wide` and `_talkShut` after a name hold that one cell, and `emote(id, clip, { face })` and `image(..., { face })` take a face of their own.

### Changed

- `outlines(0)` leaves the ink triangles out, which halves what the graphics card draws.
- Portraits and full figures share one shader, so the first pictures are ready about three times as fast.
- `state: "plain"` covers texture units 0 to 4 (0 to 5 with extra expressions), `TEXTURE_2D_ARRAY` included.

### Fixed

- The steps of an avatar with a `size` fit its legs, so small ones no longer slide over the floor and big ones no longer trip along.

## 0.2.0 - 2026-12-23

### Added

- `carriedBy` on `set()` poses lays an avatar across another avatar's arms: the carrier stoops and holds it, head and feet hang and swing with the steps, and it is laid down again when `carriedBy` goes away. Pass a matrix instead of an id to carry somebody in a first-person view.
- `at` places an avatar by a 4x4 matrix, `limp` lets a body go slack and swing, `reach` puts hands on points in your world, and `bend` turns single joints on top of any clip.
- `face` picks an expression, with two new ones: `"shut"` (closed eyes) and `"hollow"` (black pits and a hanging mouth). `catalog().expressions` lists them all.
- `light` lights an avatar with your own ambient and up to two lamps, with an optional exposure for modes with their own tone curve.
- `stain` soaks an avatar in mud, paint or blood from the feet, the head, the mouth, all over or as claw marks, and `apart` tears it to pieces.
- `alpha`, `shadow` and `near` (depth in front of your scene, for things held close to the camera) on poses.
- `state: "plain"` in `createAvatars` skips reading back the WebGL state around every `draw`, for games that set their own state and want the time.
- `hide(id)` takes an avatar off the screen until its next `set`, `eyes(id)` gives the matrix between its eyes, and `outlines(scale)` thins or removes the ink lines.

### Fixed

- An avatar with a `size` no longer sinks into the floor in `lie` and other clips that move the whole body.

## 0.1.2 - 2026-12-22

### Added

- `hold` on `set()` poses keeps the left, right or both arms out in front, blending in and out while the avatar walks, jumps or stands.
- `hand(id, side)` gives the matrix of an avatar's hand, so a mode can draw a torch, a tool or any other item in it.

## 0.1.1 - 2026-12-21

### Added

- `clipTime` on `set()` poses and on followed entities, so a clip can play from a shared clock and every player sees it at the same frame.
- Four new gradient colors and the newer crowd body, which 0.1.0 drew as white or skipped.

### Changed

- Fast strides are smoother, with a running cadence that matches the speed.
- Solid colors match Word Bomb's current palette.
- Avatars spawn faster in busy rooms, a stalled piece load recovers on its own, and worn pieces get a 10 second stall window so slow connections still see them.
- The preview command passes the toolkit's client folder as a package path, which SDK 5.6 and later find in `node_modules`.

### Fixed

- Costume pieces and still portraits draw correctly.

## 0.1.0 - 2026-12-15

- First public release: every outfit, emote and animation, name plates, the emote fan, footsteps and movement for Word Bomb game modes.
