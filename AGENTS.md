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
- Call `draw(view, projection)` after your own scene each frame. Matrices are column-major, clip z -1 to 1. It never clears and restores: program, VAO and buffer bindings, texture units 0 to 3 and samplers, active texture, pixel store, blend, depth test/mask/func, cull, front face, stencil test, color mask (checked in headless Chrome over 23 state values). `image` also restores framebuffer, viewport, scissor and clear values.
- Avatar size: about 1 unit feet to head, 0.9 across. Yaw 0 faces +z; `yaw = atan2(dx, dz)`.
- `camera(point)`: 32 degree vertical FOV, 52 degrees down from +z, near 0.3, far 200, 17.5 units back at 16:9 (up to 29.75 in portrait), 0.16 s glide. The arrays are reused; copy to keep.
- Up to 48 avatars plus 8 costumed ones. More are ignored.

## Players and sync

- `followPlayers(avatars, world, kind, { emote: "emote" })` is the usual call: one avatar per owner, its id the owner's sid, look and name asked again every sync, so a look that arrives late shows on the next frame.
- `follow(world, kind, look, name, { by: "entity" })` makes one avatar per entity (id `#<entity id>`), for creatures. `pose(entity)` returns a clip name, `dress(entity)` returns `{ costume, size, eyes }`.
- Emotes play on the screen that calls `emote`. To show one to everyone, put it in a field (the `emote` helper) and give `follow` the field name; a change to 1 to 7 plays `emotes[v - 1]`. First sight plays nothing.
- Emotes show while the avatar stands (speed under 1, no clip or `idle`); walking hides them while their time runs on. Any of `clips` can be played as a one-shot with `emote(id, clip)`; `emoteTiming(clip)` gives its time and face.
- To put an item in a hand, pass `hold` in every `set` while it is held, then after `draw` read `hand(id, side)` and draw your model with that matrix. It is `null` before the first `draw` that follows the first `hold` or `hand` call for that avatar. The array is reused each frame; copy to keep. `hold: "both"` brings both arms together for something large.
- `dash(id)` is visual only: call it from a cue (`dashOnCue`).
- Footsteps: `footsteps(wb.me.sid)` plays Word Bomb's `valley_step_a`/`valley_step_b` (or `study_step` with `floor: "indoor"`) through `wb.playSound`. Pass your own `play(step)` to use your sounds; `step.sound` names the Word Bomb sound. Costumed avatars make no footsteps (use `steps(id)`), and a costumed listener still hears the others.

## Emote fan

- `fan(id, pick, { corner, x, y, size, theme, className })`: a fixed HUD button (never follows the camera or the avatar), default `bottom-left`, 16 px from the edges, 64 px on touch screens and 56 px with a mouse. Opening it (tap, `Q`) fans the seven tiles out from the button; `1` to `7` or a tap picks, `Escape`, `Q` or a tap elsewhere closes. A pick calls `pick(name)` at most every 1.5 s; send it through the world: `(name) => world.input.tap(name)`.
- Keep the corner clear of your own buttons: pass `corner` and `x`/`y` to sit beside them. The open fan needs about 210 px from the button toward the screen's middle; it shrinks to fit smaller screens.
- Theme with the `theme` option (CSS values: `plate`, `rim`, `accent`, `key`, `keyInk`, `keyRim`, `shadow`, `border`, `radius`), not with high-specificity CSS. `className` adds classes to its layer.
- It hides while `id` has no drawn avatar (spectators) and repaints its icons when the look changes.

## Costumes and portraits

- `add(id, "", name, { costume: "monster" })`: the Haunted House monster, about 2 units tall. Its file loads on first use; `await preload("monster")` first to avoid a blank frame. Good clips: `lurch`, `lunge`, `boo`, `laugh`, `dazed`.
- `image(look, px, clip, { frame: "head" })` for portraits, `frame: "body"` (default) for full figures, `costume` for the monster. Each call renders again; cache what you show. These are for your game's own UI (menus, icons, the fan).

## Assets

- In a room every file comes through `wb.asset(name)`; names match `^[a-z0-9_]{1,40}$`: `bean`, `faces`, worn pieces (`hat_*`, `neck_*`, `face_*`), costumes, and `avatar_catalog`/`avatar_labels`. Never ship Word Bomb art in your bundle.
- `avatar_catalog` brings hats, neck pieces and face pieces Word Bomb ships after your release. Body colors don't come with it: update the toolkit when Word Bomb adds colors, until then a new color draws as an old one (white past the last).
- Outside a room `filesHost(base)` fetches `assetUrl(name, base)`. `https://wordbomb.io` serves these files to any page. Word Bomb's dev server (`http://localhost:5173`) allows localhost pages.

## Don'ts

- Don't call `Math.sin` or `Math.random` in shared code; use `w.kit` or this module's `sin`, `cos`, `atan2`.
- Don't pick clothing for players; looks come from Word Bomb.
- Don't dispose and recreate `Avatars` per frame or per round; `remove` ids instead.
