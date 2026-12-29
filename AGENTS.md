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
- To put that state back without asking the driver, `createAvatars` follows it through your context's own methods: it puts its own `enable`, `disable`, `activeTexture`, `pixelStorei`, `blendFunc`, `blendFuncSeparate`, `blendEquation`, `blendEquationSeparate`, `depthMask`, `depthFunc`, `cullFace`, `frontFace` and `colorMask` on your `gl`, and each calls the real one. Call them as `gl.enable(...)`. A method you took off the context before `createAvatars`, or one called through `WebGL2RenderingContext.prototype`, goes unseen. A check that runs now and then finds that, warns once, and from then on every draw asks the driver: about 1.5 ms on a PC, more on a phone.
- `state: "plain"` keeps nothing at all. `draw` and `glow` then expect, and leave behind: no program, no vertex array, no `ARRAY_BUFFER` or unpack buffer, texture unit 0 active, no `TEXTURE_2D`, `TEXTURE_2D_ARRAY` or sampler on units 0 to 4 (0 to 5 with `extras.expressions`), default pixel store, blend and cull off, blend func `ONE, ZERO`, depth test on with `LESS` and writes on, counter-clockwise fronts, stencil off, full color mask. Bind your program, vertex array and textures again after it. Everything else (`add`, `image`, `remove`) still restores. Don't remember or fake `getParameter` around `draw`: there is nothing left to save.
- One `Avatars` per context is enough. A second one on the same context shares the shaders and the face picture with the first, but keeps about 9 MB of its own on the graphics card: room for 48 avatars and their plates. To tumble, tip over or fly one avatar, give it `at` in place of a second renderer with its own camera. An avatar with `at` draws no ground shadow, so draw your own if it needs one, and its name plate rides with its head: a `name(owner, entity)` for `follow` that returns `""` hides the plate while it tumbles.
- After a lost WebGL context the avatars come back by themselves. The first `draw`, `glow` or `image` after `webglcontextrestored` puts them back on the graphics card, with the same ids, looks, names, gear and poses, and they show as soon as the shaders are compiled. Until then `grip`, `hand`, `joint` and `eyes` stay where the avatar was drawn last, only `eyes` with `view: "first"` follows `set` as always. While it is lost `draw` does nothing, `add`, `set`, `gear` and `remove` work as always, and `image` rejects: ask again later. `createAvatars` on a lost context waits until it is back. The browser only brings a context back after `preventDefault()` on `webglcontextlost`. On your canvas that is up to you, because your own programs, buffers and textures are gone too: call it and make them again on `webglcontextrestored`. If you don't, Word Bomb loads your page again. For `createAvatars(null)` the toolkit calls it on its own canvas. A game that disposes its avatars when the context goes and creates new ones when it is back keeps working.
- Avatar size: about 1 unit feet to head, 0.9 across. Yaw 0 faces +z; `yaw = atan2(dx, dz)`.
- `camera(point)`: 32 degree vertical FOV, 52 degrees down from +z, near 0.3, far 200, 17.5 units back at 16:9 (up to 29.75 in portrait), 0.16 s glide. The arrays are reused; copy to keep.
- Up to 48 avatars plus 8 costumed ones. More are ignored.
- On a weak phone: `outlines(0)` for half the triangles, and `lod: true`. Keep `smooth` for good devices: a near body has 9180 triangles in place of 560.

## Players and sync

- `followPlayers(avatars, world, kind, { emote: "emote" })` is the usual call: one avatar per owner, its id the owner's sid, look and name asked again every sync, so a look that arrives late shows on the next frame.
- `follow(world, kind, look, name, { by: "entity" })` makes one avatar per entity (id `#<entity id>`), for creatures. `pose(entity)` returns a clip name, or an object with any field of `set`: `{ clip, hold, act, aim, crouch, light }`, and then only `x`, `y`, `z`, `yaw`, `speed`, `clipTime` and `sudden` come from the entity. When it returns nothing, or you give none, every field of `set` the entity has counts, `at`, `hold` and `face` too: call your own fields something else, or return `{}`. `dress(entity)` returns `{ costume, size, eyes }`.
- Emotes play on the screen that calls `emote`. To show one to everyone, put it in a field (the `emote` helper) and give `follow` the field name; a change to 1 to 7 plays `emotes[v - 1]`. First sight plays nothing.
- Emotes show while the avatar stands (speed under 1, no clip or `idle`); walking hides them while their time runs on. Any of `clips` can be played as a one-shot with `emote(id, clip)`; `emoteTiming(clip)` gives its time and face.
- An item in a hand: [Poses](#poses). `hand(id, side)` gives the raw hand bone (arm hanging: x the avatar's left, y up the arm, z front; squashed and stretched with the hand).
- `dash(id)` is visual only: call it from a cue (`dashOnCue`).
- Footsteps: `footsteps(wb.me.sid)` plays Word Bomb's `valley_step_a`/`valley_step_b` (or `study_step` with `floor: "indoor"`) through `wb.playSound`. Pass your own `play(step)` to use your sounds; `step.sound` names the Word Bomb sound. Costumed avatars make no footsteps (use `steps(id)`), and a costumed listener still hears the others.

## Poses

Three things say how an avatar looks, and they mix: `hold` (what is in the hands), `act` (what it does) and `clip` (how the whole body is). All go through `set`, or through the object `pose(entity)` returns to `follow`. Never animate arms yourself with `reach` or `bend` for something in these lists.

```js
avatars.set(id, { x, y, z, yaw, speed, hold: "rifle", aim: { yaw, pitch }, act: { name: "reload", time } });
avatars.draw(view, projection);
const m = avatars.grip(id);
if (m) drawModel(rifle, m);
```

- Pass them in every `set`, as long as they last. Leaving one out ends it, and everything blends by itself: no timers, no fading in your code.
- An unknown name warns once in the console and plays nothing (an unknown hold is held like `item`). `catalog().holds`, `.acts` and `.clips` list the names; the types `Hold`, `Act` and `Clip` have them too.
- The poses are in `poses.js`, which loads on the first use of a hold, act, `aim`, `crouch`, `heading`, `view` or a new clip, and when an avatar sits or lies down. Until it is there, the pose you set last waits and then blends in. Pass `createAvatars(gl, { poses: true })` when the game uses them from the start. `clientFiles()` ships the file; when you copy the toolkit's files by hand, `poses.js` belongs next to `index.js`.
- Avatars in a costume play clips only.
- Everything is in avatar heights: an avatar of `size` 1 is 1 unit tall. The matrix of `grip` carries the `size`, so one model fits every avatar.

### Holds

`grip(id)` puts your model's origin and axes where the item is. Model it once like this and it fits every pose, third and first person:

- Origin: where the main hand grips. +y: the way it points up or out of the fist (blade, tip, bristles, bottle neck). +z: its front or edge (muzzle, sharp side, screen, page).
- The hand is a ball of 0.07 around the grip. Anything closer to the origin than 0.1 disappears in it, so small things must stick out.
- Read `grip` after `draw`. It is `null` until the avatar was drawn once. The array is reused: copy it to keep it.
- `hold: { right: "sword", left: "shield" }` holds two things. Ask `grip(id, "right")` and `grip(id, "left")`. When one of them needs two hands, only the right one is held. `{ left: "torch" }` alone puts it in the left hand.
- With a one-handed item, `grip(id, "left")` is the free hand (a magazine during a reload).

| `hold` | the same with another name | hands | your model |
|---|---|---|---|
| `item` | `food` `apple` `ball` `grenade` `key` `radio` `spraycan` | right | a small thing, 0.13 to 0.2 across, its middle at y 0.04 |
| `tool` | `axe` `hatchet` `pickaxe` `hammer` `wrench` `hoe` `sickle` `bat` `mace` `club` `saw` `pan` | right | handle along y from -0.1, 0.4 to 0.65 long, the working side toward +z |
| `sword` | | right | grip 0.14 long around the origin, blade up to y 0.7, edge toward +z |
| `dagger` | `knife` `syringe` `screwdriver` | right | up to y 0.27 |
| `spear` | | right | shaft from y -0.5 to 0.87 |
| `staff` | | right | from y -0.45 (the floor) to 0.75 |
| `wand` | `brush` `spoon` `stick` `pen` | right | 0.2 to 0.35 long along y |
| `torch` | | right | handle along y, the flame at y 0.34 |
| `flashlight` | | right | the lens toward +y, 0.27 long |
| `lantern` | | right | hangs: its handle at the origin, the body down to y -0.3. Swings by itself |
| `bucket` | `medkit` `bag` `suitcase` `basket` `can` | right | hangs: its handle at the origin, the body from y -0.1 to -0.32, up to 0.24 wide. Swings by itself |
| `cup` | `mug` `glass` `bottle` `potion` | right | upright from y -0.07, 0.1 wide, up to 0.27 high |
| `bowl` | `plate` | right | lies on the palm, its bottom at y -0.05, up to 0.24 wide |
| `platter` | | right | a waiter's tray up at the shoulder, its bottom at y 0, 0.38 wide |
| `umbrella` | | right | the stick along y from -0.12, the shade at y 0.5 to 0.7, up to 0.76 wide; 0.2 higher over tall hats |
| `flag` | `balloon` `sign` | right | the pole along y from -0.15 to 0.75, the cloth toward -z |
| `phone` | `remote` | right | the screen toward +z, 0.09 wide and 0.17 high |
| `microphone` | | right | the head toward +y |
| `shield` | | left | the back at z 0, the face toward +z, 0.46 across |
| `pistol` | | right, both to aim | grip at the origin, muzzle toward +z at z 0.16, sights at y 0.08 |
| `rifle` | `shotgun` `smg` `sniper` `crossbow` | both | grip at the origin, muzzle at z 0.6, stock to z -0.27, the other hand at z 0.2, sights at y 0.13 |
| `launcher` | `bazooka` | both | grip at the origin, a tube along z around y 0.12, from z -0.45 to 0.55 |
| `heavy` | `minigun` `chainsaw` | both | carried at the hip: grip at the origin, the body around y -0.08, up to z 0.65 |
| `hose` | `extinguisher` | both | the nozzle toward +z, 0.25 long |
| `bow` | | left | grip at the origin, limbs along y (0.65 high), the string at z -0.17. `aim` draws it in 0.2 s: while aiming the string runs to `grip(id, "right")` and the arrow from there past the grip. `draw` in `aim`, from 0 to 1, draws it part way, for a shot that charges. At `fire` let both go; `reload` takes a new arrow, then aim again |
| `big` | `greatsword` `greataxe` `sledgehammer` `katana` | both | handle from y -0.2 to 0.08, up to y 1.07 |
| `pole` | `broom` `shovel` `mop` `rake` `oar` `pitchfork` | both | the working end at y 0.5 to 0.67 (that is where the floor is), the other end at y -0.5 |
| `rod` | | both | a fishing rod up to y 0.95 |
| `box` | `crate` `present` `barrel` `pot` | both | origin in its middle, 0.36 to 0.42 wide; give `wide` for other widths |
| `tray` | | both | origin in its middle, 0.44 wide, 0.28 deep |
| `overhead` | | both | above the head, its bottom at y 0, 0.46 wide |
| `shoulder` | `log` `sack` | right | over the right shoulder, along z, 0.95 long and 0.18 thick |
| `cradle` | `baby` `cat` | both | origin in its middle, 0.4 wide along x, the head toward +x |
| `armful` | | left | one arm around it, the other hand free: `{ right: "pan", left: "armful" }`. Origin in its middle, up to 0.4 wide and 0.34 high, like a small barrel or two foods side by side that overlap a little |
| `book` | `map` `tablet` `newspaper` | both | the pages toward +z, the top toward +y, 0.35 to 0.45 wide |
| `camera` | `binoculars` | both | the lens toward +z, 0.2 to 0.27 wide; `aim` brings it to the eyes |
| `wheel` | | both | origin in its middle, 0.17 in radius, the front toward +z |
| `bar` | `reins` `handlebar` | both | a bar along x, the hands at x -0.2 and 0.2 |
| `cart` | `trolley` `wheelbarrow` | both | origin between the two handles, which are at x -0.19 and 0.19; the cart toward +z, the floor at y -0.36. It stays level on the ground by itself. Handles of another height: with your own `at` the floor is at y 0.07 minus that height |
| `rope` | | both | the rope ahead along +y |
| `spyglass` | `telescope` | right, both to aim | the eye end at y -0.1, the lens at y 0.3 |
| `guitar` | `lute` | both | the body around the origin, the neck up to y 0.65, the strings toward +z |
| `trumpet` | | both | the mouthpiece at z -0.15, the bell at z 0.35 |
| `violin` | | both | `grip(id, "left")` is the violin (neck at the origin, body to y -0.28, strings +z), `grip(id, "right")` the bow stick along y |

An item that fits none of them is an object: `{ like, at, up, front, other, wide, sight, hang, view }`, each optional.

- `like`: the hold to start from. Its acts (`reload`, `attack`) come with it.
- `at`: where the origin is, `[x, y, z]` from the avatar's feet, x its left (the right hand is about `[-0.3, 0.45, 0.35]`). `up` and `front`: the ways its +y and +z point.
- `other`: the spot on the item for the other hand, in the item's own space; `null` for one hand.
- `wide`: the width of something carried between both hands (a box, a tray, a book).
- `sight`: how high the sights are above the origin, so they meet the eye.
- `hang`: how far below the origin its weight is, for something that swings; 0 keeps it still.
- `view`: `{ at, up, front }` for first person, where the eye is at about `[0, 0.71, -0.42]`. Without it the item is where `like` has it on the screen. Give a large item more room: a bigger z.

### Acts

`avatars.act(id, name)` plays it once on this screen: call it from a cue. `act` in `set` lasts as long as it is there. Give `{ name, time }` with the seconds since it began (from your world's ticks) and every screen agrees, late joiners included. Give it in every frame's `set`: it runs on by itself for 0.1 s at most. Without `time` it starts when it first appears; to play the same one again, leave it out of one `set` or use `avatars.act`.

Ask `actTiming(name, hold)` for the times, on the server too (`@wordbombio/avatar-toolkit/move`), and never copy the numbers: `hit` is the moment it lands (deal the damage, start the shot, let go of the thrown item), `every` one round of a repeating act (`hit` comes again in every round), `stays` that it holds its last pose until you end it, `marks` other moments.

| for | acts |
|---|---|
| hitting | `attack` `attack2` `attack3` (a combo), `charge` (stays) then `heavy`, `stab`, `bash` (shield), `kick`, `shove` |
| defending | `block` (stays), `parry`, `dodge`, `roll`, `hurt`, `stagger`, `trip` |
| shooting | `fire`, `reload`, `cast` (wand, staff, bare hands, and a fishing rod), `throw`, `toss` |
| changing items | `stow` the old one, `equip` the new one: swap what you draw at `hit`. `inspect`, `twirl` |
| moving | `land` after a jump, `vault` |
| working | `mine` `chop` `dig` `hammer` `saw` `sweep` `scrub` `stir` `pour` `paint` `cut` `flip` (pan) `crank` `valve` `pump` `row` `haul` (rope) `reel` and `yank` (rod) `type` `write` `spray` |
| things in the world | `pickup` (a box too, with both hands) `scoop` (a handful of water, sand or snow) `place` `give` `use` `knock` `open` `pull` `catch` `dribble` `juggle` |
| food | `eat` `drink` `sip` |
| music | `play` (guitar, violin, trumpet), `drum` |
| helping | `heal` `inject` `revive` `pat` |
| devices | `call` `radio` `tap` `selfie` `photo` `page` (turns one) |
| people | `wave` `point` `salute` `clap` `highfive` `fistbump` `handshake` `hug` `handhold` `beckon` `stop` `handsup` `blowkiss` `whisper` `talk` `shout` `listen` |
| feelings | `shrug` `nod` `no` `think` `facepalm` `crossarms` `hips` `pray` `beg` `cover` `cry` `shiver` `yawn` `stretch` `doze` `sneeze` `scratch` `look` `flex` `victory` |

- An act looks different with what is held: `attack`, `block`, `fire`, `reload`, `throw`, `pickup`, `place`, `play` and others have their own version for the holds they make sense with, and a common one for the rest. That is why `actTiming` takes the hold.
- `pause: true` next to `time` freezes the act at that moment, for a hit-stop. Without it an act runs on 0.1 s past a `time` that stands still.
- `fire` again and again: give `time` since the last shot. Raise the gun with `aim`; without it, a shot raises it by itself for a moment.
- A reload: `marks.out` is when the magazine leaves the gun, `marks.in` when the new one is in. Between them draw it at `grip(id, "left")`. A shotgun repeats one shell a round, a bow takes an arrow (`marks.arrow`), a crossbow is `cocked` and gets its `bolt`.
- Throwing: at `hit` stop drawing the item in the hand and start your own flying one at the place `grip` gave.
- `pickup`: at `hit` the item leaves the floor. Give the `hold` in the same `set` as the act, and draw the item on the floor before `hit` and in the hand after it. `place` is the other way round: keep `hold` until the act is over, and draw the item where it was put from `hit` on. The hand that holds the item does it. `side: "left"` picks up something else with the other hand while the right one keeps its item. To put a small thing on the floor instead of a table, play `pickup` and let go at `hit`. Slide it over in 0.1 s, so a spot that is a little off never shows. In first person the hands stay in front of the camera, there the slide is what one sees.
- Two people: for a high five they stand 1.0 apart, each 0.1 to its own left, for a hug 0.62 apart, face to face. Start both in the same tick.
- With `speed` above 0 the legs keep walking and the arms do the act.

Where to put what is worked on, for an avatar of size 1, from its feet. This is where the tip or the hand is at `hit`, with items of the sizes above:

| act | the thing |
|---|---|
| `mine` | a rock 1.05 ahead, hit at y 0 to 0.2 |
| `chop` | a trunk 1.0 ahead and 0.25 to the left, hit at y 0.3 |
| `hammer` | 0.9 ahead at y 0.36 |
| `dig` | the ground 0.6 ahead, the blade goes 0.35 deep |
| the same with a `big` hold | 1.5 ahead |
| `attack` and the other blows | reach ahead: fist 0.75, dagger 1.0, tool 1.05, sword 1.3 to 1.5, spear 1.65, `big` 1.75 |
| `pickup` | a small thing on the floor 0.55 ahead and 0.1 to the right; a bucket 0.5 ahead, taken by its handle at y 0.3; a staff, spear, bow or broom 0.55 ahead, lying across; the middle of a box 0.54 ahead, of a `log` lying across or an `overhead` crate 0.58 |
| `place` | a small thing ends 0.6 ahead at y 0.36 (a table, or a bucket on the floor), a box on the floor 0.54 ahead, a `log` or an `overhead` crate on the floor 0.58 ahead |
| `use` `knock` `open` | a button 0.65 ahead at y 0.53, a door 0.6 ahead, its knob at y 0.69 and 0.18 to the right |
| `type` | a desk 0.45 ahead, its top at y 0.35 |
| `write` | paper 0.47 ahead, at y 0.26 for a pen with its tip 0.16 above the grip |
| `drum` | a drum 0.45 ahead, its top at y 0.39 |
| `paint` | a canvas standing 0.8 ahead, painted from y 0.5 to 0.75 |
| `crank` | turns around x at y 0.47, 0.46 ahead, its arm 0.13 long |
| `valve` | a wheel facing the avatar, 0.42 ahead, its middle at y 0.55, 0.11 in radius |
| `pump` | a bar 0.45 ahead that goes down from y 0.6 to 0.13 |

### Clips

The new ones, by what they are for. `speed` moves the legs of those that travel.

- Resting: `floor` `crossed` `kneel` `knees` `squat` `sleep` (on the back) `curl` (on the side) `yoga`, and the older `sit` `perch` `lounge` for a seat.
- Down: `dead` `downed` (crawls slowly) `prone` and `crawl` (both travel).
- Climbing: `climb` (raise `y`, it follows the way up and down; a ladder 0.42 ahead, rungs every 0.3 from y 0.28, its rails outside x 0.3), `hang` and `pullup` (the bar 1.12 above the feet).
- Moving: `sneak` `limp` `balance` `push` `pull` `panic` `slide` `skate` `board`, `jump` going up and `drop` falling.
- Riding and flying: `ride` (astride: the top of the saddle 0.13 above `y`, at most 0.25 wide, the hands on the reins 0.42 ahead), `pedal` (the handlebar 0.38 ahead at y 0.5, its grips 0.48 apart), `skydive` `fly` `glide` `float`, and `dive` for swimming under water, level with its head in front.
- Sport: `pushup` `situp` `bench`. `tired` for being out of breath.

Going from standing to sitting, kneeling or lying and back is played for you when the clip changes, up to 1.5 from the old spot. That takes up to 1.25 s and suits somebody who does it on purpose. For somebody who is knocked over, pinned, dragged or jumps into a vehicle give `sudden: true`: while it is there, a change of clip fades straight into the new clip, in 0.35 s at most. `climb`, `crawl`, `hang`, `pullup`, `yoga`, the sport, the lying and the flying clips (not `float`) use both arms themselves: a held item stays in the hand and goes where the hand goes. In all others the arms carry on with `hold` and `act`.

### First person

- `view: "first"` draws only this avatar's arms, in front of the camera of `draw`. The camera is yours: `eyes(id)` gives its place right after `set` (0.735 up, lower with `crouch`), the direction is your own yaw and pitch.
- Order in a frame: `set`, camera from `eyes`, your world, `draw(view, projection)`, then the item with `grip(id)` and the same camera inside `gl.depthRange(0, NEAR_DEPTH)`, so walls don't cut it.
- The avatar's own skin and sleeves are on the arms, armour from `gear` too. Your game's items only need `grip(id)`.
- `speed` moves the hands with the steps, and running tilts the item and pumps the arms. Leave it out if your players turned that off. Don't shake your own camera with the steps as well.
- Looking around, jumping, falling and landing move the hands by themselves, from how the avatar and the camera move. Add no sway, bob or tilt of your own to `grip(id)`.
- With nothing in the hands the right fist rests low in the corner. A changed `hold` comes up from below by itself, no `equip` needed.
- `act: "hurt"` jolts the hands. `climb`, `glide`, `hang`, `swim`, `dive`, `crawl`, `downed`, `ride`, `cheer`, `dance` and `laugh` move the hands their own way. An item stays in its hand, so skip drawing it where both hands are busy, as in `climb` and `glide`.
- The arms look the same at every field of view and move in on narrow phone screens.
- `aim: { ready: 1 }` brings the sights to the middle of the screen, `ready: 0` lowers the gun to the hip.
- Only the player's own screen asks for `"first"`. Everybody else gets the same `hold`, `act` and `aim` without it, with `aim: { yaw, pitch }` from the player's view.

## Posing, carrying and lighting

- All of it goes through `set` or the object `pose(entity)` returns to `follow`, is per avatar and stays one draw call. A field you leave out of the next `set` ends.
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
- `lod` measures the height on the screen from the matrices you pass to `draw`. An avatar whose `hand`, `grip`, `eyes` or `joint` you read keeps getting poses out of view too, as long as you read it. Small in view, it gets them as rarely as the others. One with gear that has joints gets a new pose every frame while it is in view.
- `light.edge` needs a `light`. `tone.glsl` is compiled once, declare its uniforms in it and give them in `uniforms` as `{ value }`; change `value` at any time.
- `limp` needs motion to swing: it reads how the body moved since the last draw. `carriedBy` brings its own.
- An emote shows its own `{ face }` first, then a pose's `hollow`, `shut` or extra expression, then the clip's face. After it the pose's `face` is back.
- `talk` opens the mouth in the rhythm of speech as loud as the number says. Of Word Bomb's faces only `idle` has an open mouth; the others nod.
- `gaze` moves the painted face about 6 percent of the head and gets there in about 60 ms. Turn the head itself with `bend` for more.
- Changing between your own expressions shows in the same frame, without the little wobble Word Bomb's faces have.
- `apart` from 0 to about 0.3 cracks and swells, 0.7 is scattered; fade out with `alpha` or `hide`.

## Extras

`createAvatars(gl, { extras: { hats, necks, faces, tops, pants, expressions } })`. Names are `^[a-z0-9_]{1,40}$`; one that Word Bomb has too means yours. `createAvatars` waits for the pieces and the expression picture and rejects with the name of what is wrong; clothes load when somebody wears them. The expression picture is painted again after a lost context, so don't close its `ImageBitmap` or draw something else on its canvas while the avatars live; `dispose()` lets go of your pictures. When you create avatars again yourself, pass the same `extras`, with the same canvases and buffers if you still have them: nothing loads twice then.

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
