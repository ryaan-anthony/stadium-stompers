# Stadium Stompers

A kids' monster truck arena game for phones. Drive five original monster trucks around a dirt stadium, hit jumps, crush cars and get the crowd going wild. Shows last two minutes, or until the truck tips over and stays down. Hard hits knock off hoods, fenders and ornaments, and a bad enough crash takes the whole shell.

## Play it

```sh
npm start
```

Open http://localhost:8080. To try it on a phone, open the same port at your computer's Wi-Fi address. The server is reachable by anyone on your network while it runs.

It needs no build step and no internet connection.

## Controls

| Do this | Truck does this |
| --- | --- |
| Touch the arena | Drives that way, with the camera following. Slide or touch again to change direction; the newest finger wins |
| Tap the truck | Wheelie and its special effect, or a backflip in mid-air |
| Hold the truck while it's stopped or slow | Donuts |
| Tap a truck picture between rounds | Picks the truck for the next round |

On a keyboard: arrow keys to drive, space for tricks, shift for donuts, 1 to 5 to pick a truck between rounds.

## What's where

- `game/index.html`, `game/style.css`: the page, score display and menus
- `game/js/sound.js`: engine, crowd and effects, all generated in code
- `game/js/game.js`: arena, trucks, physics, scoring and camera
- `game/vendor`, `game/fonts`: three.js 0.159 (MIT) and the fonts (OFL)
- `tests/playtest.mjs`: plays the game in a headless browser

## Test it

```sh
npm install
npx playwright install chromium
npm test
```

## Status

Playable prototype. It has not been tested on a real phone yet, and there is no Android or iPhone app in this repo yet.
