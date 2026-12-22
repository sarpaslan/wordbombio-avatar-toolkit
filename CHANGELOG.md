# Changelog

All notable changes to `@wordbombio/avatar-toolkit`. Versions follow [semver](https://semver.org).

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
