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

**Pad** (the default): a steering pad that never moves, low in the middle of the screen behind the truck.

| Do this | Truck does this |
| --- | --- |
| Hold the middle of the pad | Drives straight |
| Hold it off to one side | Steers; further out turns harder |
| Hold it low | Brakes, then backs up |
| Hold it low and to one side while slow | Donuts |
| Quick tap anywhere | Wheelie and the truck's special effect, or a backflip in mid-air |

**Point**: touch the arena and the truck drives that way. Tap the truck for tricks, or hold it while stopped for donuts.

On a keyboard: arrow keys to drive, space for tricks, shift for donuts, 1 to 5 to pick a truck between rounds.

## The track

Five straight lanes run the length of the floor. Vehicles only sit between ramps, so every run-up and landing is clear.

- **Centre:** the big four-way tabletop with the ring of fire, jumpable from the ends and the sides
- **Two trick lanes, one each way:** a steep kicker, then an 8-pack of buried tires that stands the truck on its back wheels, then a backflip wall against shipping containers. One clean run hits all three
- **Crush line:** low ramps that roll straight onto eight cars
- **Bus jump:** two tall ramps over a pickup, a van, a bus, a camper and a sedan

## Rollovers and saves

Hit a ramp crooked or land sideways and the truck can end up on two wheels. Gas alone catches a mild tip. For a bad one, steer toward the side that's falling: that arrow on the pad lights up. A save scores big; going over ends the round. Straight, clean runs never tip.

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
