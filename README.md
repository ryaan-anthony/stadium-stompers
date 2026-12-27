# Stadium Stompers

A kids' monster truck arena game for phones. Drive ten original monster trucks around a dirt stadium, hit jumps, crush cars and get the crowd going wild. Shows last two minutes, or until the truck tips over and stays down. Hard hits knock off hoods, fenders and ornaments, and a bad enough crash takes the whole shell.

## Play it

```sh
npm start
```

Open http://localhost:8080. To try it on a phone, open the same port at your computer's Wi-Fi address. The server is reachable by anyone on your network while it runs.

It needs no build step and no internet connection.

## Controls

There are two ways to steer. Pick one at the top right of the start screen; the game remembers it.

**Slide** (the default): rest a thumb anywhere, so it never covers what's ahead.

| Do this | Truck does this |
| --- | --- |
| Hold a thumb down | Drives |
| Slide it left or right | Steers; slide further to turn harder |
| Pull it down | Brakes, then backs up |
| Pull it down and to one side while slow | Donuts |
| Quick tap anywhere, with either thumb | Wheelie and the truck's special effect, or a backflip in mid-air |

**Point**: touch the arena and the truck drives that way. Tap the truck for tricks, or hold it while stopped for donuts.

On a keyboard: arrow keys to drive, space for tricks, shift for donuts, 1 to 5 to pick a truck between rounds.

## The track

- **Tabletop:** the big four-way jump in the middle, plus both race lanes and the end zones
- **Kickers:** two short, steep ramps for the most hang time
- **8-packs:** two low ramps laced with buried tires that stand the truck up on its back wheels
- **Backflip walls:** two steep dirt faces against shipping containers; drive straight at one and the truck flips over backward

## What's where

- `game/index.html`, `game/style.css`: the page, score display and menus
- `game/js/sound.js`: mixes the engine, crowd and effects
- `game/sounds`: the recordings and engine; sources and licences are in `CREDITS.md` there
- `game/img`: truck pictures for the start screen; `npm run pictures` redraws them after a truck changes
- `game/js/game.js`: arena, trucks, physics, scoring and camera
- `game/vendor`, `game/fonts`: three.js 0.159 (MIT) and the fonts (OFL)
- `tools/single-file.mjs`: packs the game into one HTML file for sharing
- `tests/playtest.mjs`: plays the game in a headless browser

## Test it

```sh
npm install
npx playwright install chromium
npm test
```

## Status

Playable prototype. It has not been tested on a real phone yet, and there is no Android or iPhone app in this repo yet.
