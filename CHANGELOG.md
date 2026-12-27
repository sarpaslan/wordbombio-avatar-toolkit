# Changelog

All notable changes to `@wordbombio/avatar-toolkit`. Versions follow [semver](https://semver.org).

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
