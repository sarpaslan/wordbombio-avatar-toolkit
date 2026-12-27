# Word Bomb Avatar Toolkit: notes for agents

`@wordbombio/avatar-toolkit` draws players' Word Bomb avatars inside a Word Bomb game mode built with `@wordbombio/sdk`. Read README.md for the quick start and the API tables; this file is the exact behavior and the traps.

## Setup checklist

1. `bot.mode({ client, world, avatars: true, files: clientFiles() })`. Without `avatars: true` every look is `""` (the plain default avatar). Without `files` the client can't load the toolkit.
2. `client/index.html` has the import map before your module script:
   `<script type="importmap">{"imports":{"@wordbombio/avatar-toolkit":"./avatar-toolkit/index.js","@wordbombio/avatar-toolkit/move":"./avatar-toolkit/move.js"}}</script>`.
   `importMap()` from `@wordbombio/avatar-toolkit/files` returns the same object. Don't put an `avatar-toolkit/` folder in your client; the SDK refuses a path your client already has.
3. The preview needs the same files: `npx @wordbombio/sdk preview client --file avatar-toolkit=@wordbombio/avatar-toolkit/dist/client`. The SDK finds the package in `node_modules` from the folder you run it in upward, so this works in a workspace too (SDK 5.6 or later; before that, give the `node_modules/...` path). The preview has no `wb.asset`, so the toolkit fetches art from `base` there, `https://wordbomb.io` unless you pass one; no setup needed. Offline it can't draw, so catch `createAvatars` and play on.
4. Bind `world.input` right after `await wb.world(def)`, then `await createAvatars(...)`. Loading avatars takes a moment; keys pressed before the bind are lost.

## Movement (`/move`)

- Shared code: call `walk` and `slide` from `step` (or `tick`). Both halves must call them with the same arguments in the same order.
- The functions don't see your world definition: in an `"xy"` world pass `axes: "xy"` to `walk`, `slide` and `moveFields`, or they move `z`.
- Declare the fields they keep: `own: { ...moveFields() }` gives `vx`, `vz` (`vy` for `"xy"`) and `dash`, all `"num"`. Without `vx`/`vz` the velocity is lost between ticks and the walk never speeds up; without `dash` there is no dash.
- `walk(me, stick, w, options)`: `w` is the step world (its `dt`). The stick is normalized above length 1. `run: true` caps at `runSpeed` (1.5 times `speed` by default). `dash: true` starts a dash when `me.dash` has counted down to 0 and there's a direction: the stick, or `face` (radians, 0 = +z) when the stick is idle. A dash sets `me.dash = dashCooldown` and holds `dashSpeed` for `dashTicks` ticks. `dashed(me, { dashCooldown })` is true on that first tick: fire your cue there.
- `slide(me, solids, { r, bounds, when })`: solids are circles `{ x, z, r }` and boxes `{ x, z, w, h }` centered on `x, z` (`y` for `z` in `"xy"`). `r` defaults to `me.r` or 0.45 (an avatar's half width). `bounds` is a circle `{ r, x?, z? }` or a box `{ x0?, x1?, z0?, z1? }`; nothing reads `world.data` for you. A bounds object is checked once and remembered: to change the bounds (a shrinking arena), pass a new object, never edit the one you passed. `when(solid, index)` returning false skips a solid (open doors). Bad input throws a `TypeError` naming the rule.
- Feel defaults are Word Bomb's Letter Valley: speed 6.4, accel 46, friction 14, dash 15 for 4 ticks, cooldown 100 ticks.
- `emote(me, input, { names, field, wait, ticks, shown })`: returns 1 to 7 on the tick an emote starts, else 0. Declare `emoteFields()` and `emoteInputs()`.
- No pathfinding here.

## Drawing

- `createAvatars(gl)` with the context you draw with. A 2D-only page passes `null`: `draw` does nothing, `image` works.
- Call `draw(view, projection)` after your own scene each frame. Matrices are column-major, clip z -1 to 1. It never clears and restores: program, VAO and buffer bindings, texture units 0 to 4 (0 to 5 with `extras.expressions`) with their samplers, active texture, pixel store, blend, depth test/mask/func, cull, front face, stencil test, color mask (checked in headless Chrome over 23 state values). `image` also restores framebuffer, viewport, scissor and clear values.
- Reading that state back makes the browser wait for its GPU process: about 40 queries, most of what a `draw` costs (12 avatars on a PC slowed 6 times: 3 ms, 0.5 ms without). A game that counts milliseconds passes `state: "plain"` to `createAvatars`. Then `draw` and `glow` expect, and leave behind: no program, no vertex array, no `ARRAY_BUFFER` or unpack buffer, texture unit 0 active, no `TEXTURE_2D`, `TEXTURE_2D_ARRAY` or sampler on units 0 to 4 (0 to 5 with `extras.expressions`), default pixel store, blend and cull off, blend func `ONE, ZERO`, depth test on with `LESS` and writes on, counter-clockwise fronts, stencil off, full color mask. Bind your program, vertex array and textures again after it. Everything else (`add`, `image`, `remove`) still restores. Use this instead of remembering or faking `getParameter` around `draw`.
- Avatar size: about 1 unit feet to head, 0.9 across. Yaw 0 faces +z; `yaw = atan2(dx, dz)`.
- `camera(point)`: 32 degree vertical FOV, 52 degrees down from +z, near 0.3, far 200, 17.5 units back at 16:9 (up to 29.75 in portrait), 0.16 s glide. The arrays are reused; copy to keep.
- Up to 48 avatars plus 8 costumed ones. More are ignored.
- On a weak phone: `state: "plain"`, `outlines(0)` for half the triangles, and `lod: true`. Keep `smooth` for good devices: a near body has 9180 triangles in place of 560.

## Players and sync

- `followPlayers(avatars, world, kind, { emote: "emote" })` is the usual call: one avatar per owner, its id the owner's sid, look and name asked again every sync, so a look that arrives late shows on the next frame.
- `follow(world, kind, look, name, { by: "entity" })` makes one avatar per entity (id `#<entity id>`), for creatures. `pose(entity)` returns a clip name, `dress(entity)` returns `{ costume, size, eyes }`.
- Emotes play on the screen that calls `emote`. To show one to everyone, put it in a field (the `emote` helper) and give `follow` the field name; a change to 1 to 7 plays `emotes[v - 1]`. First sight plays nothing.
- Emotes show while the avatar stands (speed under 1, no clip or `idle`); walking hides them while their time runs on. Any of `clips` can be played as a one-shot with `emote(id, clip)`; `emoteTiming(clip)` gives its time and face.
- To put an item in a hand, pass `hold` in every `set` while it is held, then after `draw` read `grip(id, side)` and draw your model with that matrix: model it standing up along y with its handle at the origin and its edge toward z. `hand` gives the raw bone instead (arm hanging: x the avatar's left, y up the arm, z front; squashed and stretched with the hand). Both are `null` before the first `draw` that follows the first `hold`, `hand` or `grip` call for that avatar. The array is reused each frame; copy to keep. `hold: "both"` brings both arms together for something large.
- `dash(id)` is visual only: call it from a cue (`dashOnCue`).
- Footsteps: `footsteps(wb.me.sid)` plays Word Bomb's `valley_step_a`/`valley_step_b` (or `study_step` with `floor: "indoor"`) through `wb.playSound`. Pass your own `play(step)` to use your sounds; `step.sound` names the Word Bomb sound. Costumed avatars make no footsteps (use `steps(id)`), and a costumed listener still hears the others.

## Posing, carrying and lighting

- All of it goes through `set`, is per avatar and stays one draw call. A field you leave out of the next `set` ends. `follow` calls `set` itself, so avatars that need these fields must be set by hand.
- An avatar you stop setting stays on screen where it was. Call `hide(id)` when it leaves the view or the round; the next `set` brings it back without a load.
- `carriedBy: carrierId`: send the carrier's `set` as usual, and give the carried one the place on the floor it would lie at. The lift and the lay down take 0.8 s. The first `set` after `add` or `hide` with `carriedBy` starts in the arms. One avatar carries one other; costumed avatars neither carry nor get carried.
- First person carrying: draw no carrier, and pass a matrix as `carriedBy`. Its columns are the body's left, up (toward the head), front and the feet's position; the length of the first three is a scale on top of `size`. Build it from your camera every frame, let it lag a little behind the look, and set `near: true` once it is up so walls don't cut the body.
- Looking up from the arms: read `eyes(id)` of the carried avatar and put the camera there. It is one frame old and swings with the head, so smooth it relative to the carrier. The avatar whose eyes you use is still drawn: its own belly in view is what you want, its face is behind the camera.
- `near: true` squeezes depth into the nearest `NEAR_DEPTH` (0.05) of the range. Draw your own hands that must mix with it with `gl.depthRange(0, NEAR_DEPTH)`.
- `light.lamps[].color` is linear light that arrives at the avatar's middle (0.5 of its height): multiply your lamp by your own falloff at that point first. The renderer reshapes it over the body from the distance, so a lamp in the avatar's own hand works. Without `exposure` colors are clamped; with it they go through a filmic curve, use the number your scene uses.
- `bend` runs inside `draw` and `image` never calls it. Keep one function per avatar, don't make one per frame. X turns forward and back (negative lifts the head or an arm to the front), Y turns around the spine, Z leans to the side. `hold` has a weight to blend in. An unknown joint name throws a `TypeError`.
- `reach` points are in world space, `{ x, y, z }` or `[x, y, z]`. An arm stretches to about 1.9 times its length; put the point closer than that. With `limbs` an arm stretches to 2.9 times and a leg to 1.3 times.
- `limbs: true` changes how every avatar stands and walks a little: arms hang with a soft elbow. `build`, `footLeft` and `footRight` throw a `TypeError` without it, `joints.fold` does nothing.
- With `limbs`, `joints.move("hips", 0, -y, 0)` lowers the body while planted feet stay: do not scale or turn the legs yourself. The solver runs after `bend` and writes arms, hands, legs and feet, so turns of a limb that has a `reach` point are lost; turns of a free arm are kept.
- `build` 1 moves the joints: hips 0.22 to 0.41, chest 0.46 to 0.54, hip joints 0.2 to 0.40, shoulders in to x 0.147. `joint()`, `hand()`, `grip()` and gear follow. Code of your own with fixed heights reads `measures(build)`.
- Gear stretches with the body part it sits on: a knee pad gets as long as the leg does.
- `lod` measures the height on the screen from the matrices you pass to `draw`. An avatar whose `hand`, `grip`, `eyes` or `joint` you read keeps its full rate from the first read on, out of view too, and so does one with `hold`. One with gear that has joints gets a new pose every frame while it is in view.
- `light.edge` needs a `light`. `tone.glsl` is compiled once, declare its uniforms in it and give them in `uniforms` as `{ value }`; change `value` at any time.
- `limp` needs motion to swing: it reads how the body moved since the last draw. `carriedBy` brings its own.
- An emote shows its own `{ face }` first, then a pose's `hollow`, `shut` or extra expression, then the clip's face. After it the pose's `face` is back.
- `talk` opens the mouth in the rhythm of speech as loud as the number says. Of Word Bomb's faces only `idle` has an open mouth; the others nod.
- `gaze` moves the painted face about 6 percent of the head and gets there in about 60 ms. Turn the head itself with `bend` for more.
- Changing between your own expressions shows in the same frame, without the little wobble Word Bomb's faces have.
- `apart` from 0 to about 0.3 cracks and swells, 0.7 is scattered; fade out with `alpha` or `hide`.

## Extras

`createAvatars(gl, { extras: { hats, necks, faces, tops, pants, expressions } })`. Names are `^[a-z0-9_]{1,40}$`; one that Word Bomb has too means yours. `createAvatars` waits for the pieces and the expression picture and rejects with the name of what is wrong; clothes load when somebody wears them. After a lost context pass the same `extras` again, with the same canvases and buffers if you still have them: nothing loads twice then. `dispose()` lets go of your pictures.

- `look()` returns a plain Word Bomb code when nothing in it is yours, else a string with the names in it. Any client with the same extras reads it, and an unknown name in it is left out.
- Pieces: body space, 1 unit is the avatar's height, y up, feet at 0, head to 1.0, face to +z, the avatar's left +x, already in place. One node and one primitive per piece, indexed, no compression. At most 2000 vertices and 3000 triangles, within 2 units of the feet. The biggest piece in a slot sets the buffer size of all 48 avatars: 2000 / 3000 is about 7 MB.
- Attributes: `POSITION`, `NORMAL`, `COLOR_0` (linear), and optional `_PART` (2 paint, 3 glow, 4 spin, 5 sway, plus 8 for no ink line; one value per triangle), `_OUTLINE` (vec3, where the ink line grows), `TEXCOORD_0` (sway: weight, phase; spin: x and z of the axis).
- Mesh `extras.bone`: `head` (default for faces), `hat` (only for hats, their default), `chest` (default for necks), `body` (bends with the body at each height), `torso` (the same without the head), `belly`, `hips`, `armLeft`, `armRight`, `handLeft`, `handRight`, `legLeft`, `legRight`, `footLeft`, `footRight`. Mesh `extras.top`: its highest point, for name plates.
- Clothes, 512 x 256, transparent where the body shows, each strip wrapped around with the seam at the back: torso 0, 0, 512, 160 (y 0.64 down to 0.12), then at y 160, each 128 x 96: left arm, right arm (y 0.62 to 0.30), left leg, right leg (y 0.265 to 0). The middle column is the front. Pants draw below the top. A picture is read once, when somebody first wears it: painting on your canvas later changes nothing. Create a canvas for it with `{ willReadFrequently: true }`, or that moment waits for the graphics card.
- Expressions: `cols` x `rows` equal cells, cell 0 top left, straight alpha. `box: { x, y, w, h }` is the part of the face a cell covers, in body units from the middle between the eyes, y down; the default `{ x: -0.2, y: -0.2, w: 0.4, h: 0.4 }` is Word Bomb's. Eyes sit at x -0.092 and 0.092. Keep 3 transparent pixels around each cell. `<name>_shut`, `_talk`, `_wide` and `_talkShut` hold one cell; one the face lacks falls back to the nearest it has. The picture takes width x height x 5.3 bytes on the graphics card and is scaled down above `MAX_TEXTURE_SIZE`.

## Gear

`extras: { gear: { name: file } }`, then `gear(id, list)`. An entry is a name or `{ piece, tint, shine }`. At most 64 different pieces, 32 joints among them, 12 worn at once; costumes wear none. `gear` with the same list does nothing, so it may be called every frame, but build the list only when it changes. `remove(id)` forgets the gear, `hide(id)` keeps it.

- Space, units, `POSITION`, `NORMAL`, `COLOR_0`, `_OUTLINE` and `TEXCOORD_0` (sway) are those of other pieces. At most 4000 vertices and 6000 triangles after mirroring. `_PART`: 2 paint, 3 glow (keeps its colour in the dark), 5 sway, plus 8 for no ink line.
- Mesh `extras.bones`: a list; `_BONE` (one integer per vertex) points into it. An entry is a bone name (as for other pieces, `body` bends with the body), a joint of this piece, or `[bone, bone, share of the second]`. Without `_BONE` the whole piece sits on `extras.bone`, `body` by default.
- Mesh `extras.mirror`: that many triangles from the start also appear on the other side, with `...Left` and `...Right` swapped in bone and joint names. Model only the avatar's left (+x).
- Mesh `extras.joints`: `[{ name, on, at: [x, y, z] }]`, hinges of the piece, on a bone or on a joint listed before. Turn them by name in `bend`: `turn`, `hold`, `move`, `scale`. They rest every frame, so set them every frame; a name nobody wears is ignored. A game with `extras.gear` gets no `TypeError` for an unknown joint name for that reason.
- `_DYE` 0 to 1: how much of `tint` a vertex takes. The tint replaces the hue, the paint's own light and dark stay. `_GLOSS` 0 to 1: polished metal, a bright band above and a dark one below.
- Mesh `extras.hides`: `"hat"`, `"neck"` or `"face"` (the worn pieces, not the painted face), or a list of them. Mesh `extras.top`: its highest point, for name plates.
- Fit: the body is round, 0.3 wide at the belly (y 0.3 to 0.4) and 0.26 at the eyes (y 0.735). Leave 0.004 or more between body and gear. Close the inside of a rim that can be seen, the ink line shows there otherwise.

## Emote fan

- `fan(id, pick, { corner, x, y, size, theme, className })`: a fixed HUD button (never follows the camera or the avatar), default `bottom-left`, 16 px from the edges, 64 px on touch screens and 56 px with a mouse. Opening it (tap, `Q`) fans the seven tiles out from the button; `1` to `7` or a tap picks, `Escape`, `Q` or a tap elsewhere closes. A pick calls `pick(name)` at most every 1.5 s; send it through the world: `(name) => world.input.tap(name)`.
- Keep the corner clear of your own buttons: pass `corner` and `x`/`y` to sit beside them. The open fan needs about 210 px from the button toward the screen's middle; it shrinks to fit smaller screens.
- Theme with the `theme` option (CSS values: `plate`, `rim`, `accent`, `key`, `keyInk`, `keyRim`, `shadow`, `border`, `radius`), not with high-specificity CSS. `className` adds classes to its layer.
- It hides while `id` has no drawn avatar (spectators) and repaints its icons when the look changes.

## Costumes and portraits

- `add(id, "", name, { costume: "monster" })`: the Haunted House monster, about 2 units tall. Its file loads on first use; `await preload("monster")` first to avoid a blank frame. Good clips: `lurch`, `lunge`, `boo`, `laugh`, `dazed`.
- `image(look, px, clip, { frame: "head" })` for portraits, `frame: "body"` (default) for full figures, `costume` for the monster. Each call renders again; cache what you show. These are for your game's own UI (menus, icons, the fan). A portrait makes the browser wait for the graphics card (20 to 100 ms on a slower PC), so ask for them before the action starts. For a body colour alone use `colours(look)`, which draws nothing.

## Assets

- In a room every file comes through `wb.asset(name)`; names match `^[a-z0-9_]{1,40}$`: `bean`, `faces`, worn pieces (`hat_*`, `neck_*`, `face_*`, `top_*`, `pants_*`), costumes, and `avatar_catalog`/`avatar_labels`. Never ship Word Bomb art in your bundle. Extras never go through `wb.asset`.
- `avatar_catalog` brings hats, neck pieces, face pieces, tops and pants Word Bomb ships after your release. Body colors don't come with it: update the toolkit when Word Bomb adds colors, until then a new color draws as an old one (white past the last).
- Outside a room `filesHost(base)` fetches `assetUrl(name, base)`. `https://wordbomb.io` serves these files to any page. Word Bomb's dev server (`http://localhost:5173`) allows localhost pages.

## Don'ts

- Don't call `Math.sin` or `Math.random` in shared code; use `w.kit` or this module's `sin`, `cos`, `atan2`.
- Don't pick clothing for players; their looks come from Word Bomb. `look()` is for characters of your own.
- Don't dispose and recreate `Avatars` per frame or per round; `remove` ids instead.
