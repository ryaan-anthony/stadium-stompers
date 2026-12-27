// Drives the real game in a headless browser and checks the things that have gone wrong before.
// Set CHROME_PATH to use an installed Chrome instead of `npx playwright install chromium`.
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 844, height: 390 } });
const problems = [];
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  (${detail})`}`);
};
page.on('pageerror', e => problems.push(e.message));
page.on('requestfailed', r => problems.push(`request failed: ${r.url()}`));
page.on('response', r => r.status() >= 400 && !r.url().endsWith('/favicon.ico') && problems.push(`${r.status()} ${r.url()}`));
page.on('request', r => /^https?:/.test(r.url()) && !r.url().startsWith(origin) && problems.push(`outside request: ${r.url()}`));

try {
  await page.goto(origin);
  await page.waitForFunction('window.__g', null, { timeout: 90000 });
  await page.evaluate(() => {
    window.__hold = 1; // stop the live loop; the tests step the clock themselves
    __g.begin();
    window.steps = n => { for (let i = 0; i < n; i++) __g.step(1 / 60); };
    window.vec = (x, y, z) => new __g.PP.constructor(x, y, z);
    window.fresh = (truck, ...at) => { __g.begin(); __g.swap(truck); __g.reset(...at); };
  });

  const trucks = await page.evaluate(() => __g.TR.length);
  await page.evaluate(() => __g.setDrive('point'));
  // Point steering: holding a finger still must turn the truck that far and then drive straight (no endless circles),
  // while the camera swings in behind it without waiting for the finger to lift.
  for (const deg of [30, 90, 180, -90]) {
    const r = await page.evaluate(deg => {
      fresh(0, -4, 28, Math.PI / 2, 8, 0);
      for (let i = 0; i < 90; i++) __g.camera(1 / 60);
      __g.cam.updateMatrixWorld();
      const p = vec(__g.P.x, __g.P.y + 1.6, __g.P.z).project(__g.cam), a = deg * Math.PI / 180;
      Object.assign(__g.ptr, { on: true, truck: false, done: false, ax: null, x: (p.x + 1) / 2 * innerWidth + Math.sin(a) * 150, y: (1 - p.y) / 2 * innerHeight - Math.cos(a) * 150 });
      const wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), degrees = v => Math.round(Math.abs(v) * 180 / Math.PI);
      let total = 0, last = __g.P.yaw;
      for (let i = 0; i < 180; i++) {
        steps(1);
        __g.camera(1 / 60);
        __g.cam.updateMatrixWorld();
        total += wrap(__g.P.yaw - last);
        last = __g.P.yaw;
      }
      __g.ptr.on = false;
      return { turned: degrees(total), behind: degrees(wrap(__g.s.camYaw - __g.P.yaw)) };
    }, deg);
    check(`holding ${deg} degrees turns once, camera follows`, Math.abs(r.turned - Math.abs(deg)) < 25 && r.behind < 20, `turned ${r.turned}, camera off by ${r.behind}`);
  }

  // Pad steering: the pad never moves, resting in the middle drives straight, off to a side turns, low backs up,
  // and touches away from it don't drive but still do tricks.
  await page.evaluate(() => __g.setDrive('thumb'));
  const slide = await page.evaluate(() => {
    const finger = (type, x, y, id = 1) => (type === 'down' ? document.getElementById('c') : window).dispatchEvent(new PointerEvent('pointer' + type, { clientX: x, clientY: y, pointerId: id, bubbles: true }));
    const wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), degrees = v => Math.round(v * 180 / Math.PI);
    fresh(0, -4, 28, Math.PI / 2, 8, 0);
    __g.draw(1 / 60);
    const box = () => { const b = document.getElementById('ring').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const [x, y0] = box();
    finger('down', x, y0);
    steps(40);
    let y = __g.P.yaw;
    const straight = Math.abs(degrees(wrap(y - Math.PI / 2)));
    finger('move', x + 120, y0);
    let time = 0, total = 0;
    while (total < Math.PI && time < 8) { steps(1); time += 1 / 60; total += Math.abs(wrap(__g.P.yaw - y)); y = __g.P.yaw; }
    __g.draw(1 / 60);
    const still = Math.hypot(box()[0] - x, box()[1] - y0) < 1;
    finger('move', x + 5, y0);
    steps(30);
    y = __g.P.yaw;
    steps(60);
    const after = Math.abs(degrees(wrap(__g.P.yaw - y)));
    finger('move', x, y0 + 55);
    let slowest = 9;
    for (let i = 0; i < 300; i++) { steps(1); slowest = Math.min(slowest, __g.PV.dot(vec(0, 0, 1).applyQuaternion(__g.PQ))); }
    finger('up', x, y0 + 55);
    steps(120);
    finger('down', 90, 120);
    steps(40);
    const elsewhere = !__g.ctl.go;
    finger('up', 90, 120);
    __g.P.cd = 0;
    finger('down', 90, 120);
    steps(4);
    finger('up', 90, 120);
    return { straight, time, still, after, back: slowest < -4, elsewhere, trick: __g.P.act > 1 };
  });
  check('pad steering', slide.straight < 4 && slide.time < 3.6 && slide.still && slide.after < 10 && slide.back && slide.elsewhere && slide.trick, `half turn in ${slide.time.toFixed(1)}s, ${JSON.stringify(slide)}`);

  // On a sideways phone the parked truck sits above the pad, not under it.
  const gap = await page.evaluate(() => {
    fresh(0, -55, 0, Math.PI / 2, 0, 0);
    for (let i = 0; i < 90; i++) { __g.step(1 / 60); __g.camera(1 / 60); }
    __g.draw(1 / 60);
    __g.cam.updateMatrixWorld();
    const tyres = (1 - vec(__g.P.x - 2.8, 0.1, __g.P.z).project(__g.cam).y) / 2 * innerHeight;
    return document.getElementById('ring').getBoundingClientRect().top - tyres;
  });
  check('truck drives above the pad', gap > -14, `${gap.toFixed(0)} px`);

  // Nothing is parked in a run-up or a landing: vehicles only sit between the ramps of the crush line and the bus jump.
  const parked = await page.evaluate(() => __g.cars.filter(c => Math.abs(c.x) > 13 || Math.abs(Math.abs(c.z) - 47) > 1).length);
  check('run-ups and landings are clear', parked === 0);

  // A long, hard turn keeps going forward. It used to read as being stuck and jump into reverse.
  const hard = await page.evaluate(() => {
    let reversed = 0;
    for (let truck = 0; truck < __g.TR.length; truck++) for (const side of ['ArrowLeft', 'ArrowRight']) {
      fresh(truck, -50, 12, Math.PI / 2, 18, 0);
      __g.keys.ArrowUp = __g.keys[side] = true;
      for (let i = 0; i < 300; i++) { steps(1); reversed += __g.P.rev > 0; }
      __g.keys.ArrowUp = __g.keys[side] = false;
    }
    return reversed;
  });
  check('hard turns never drop into reverse', hard === 0, `${hard} frames`);

  // Trucks are locked in during a round and can be picked again afterwards.
  const picker = await page.evaluate(() => {
    fresh(0, -55, 0, Math.PI / 2);
    const name = () => document.querySelector('#pick [aria-pressed=true]').ariaLabel, first = name();
    const button = document.querySelectorAll('#pick button')[3], shown = () => getComputedStyle(document.getElementById('pick')).display !== 'none';
    const during = shown();
    button.click();
    const locked = name() === first;
    __g.time = .001;
    steps(2);
    const after = shown();
    button.click();
    return { during, locked, after, picked: name() };
  });
  check('trucks only switch between rounds', !picker.during && picker.locked && picker.after && picker.picked === 'Moonshot');

  // Straight runs over the ramps stay upright and at a believable height.
  for (const [name, at] of [['centre jump', [-55, 0, Math.PI / 2, 0, 0]], ['centre jump from the side', [0, 40, Math.PI, 0, 0]], ['crush line, slow', [-34, -47, Math.PI / 2, 4, 0]], ['crush line, flat out', [-72, -47, Math.PI / 2, 0, 0]], ['bus jump', [-72, 47, Math.PI / 2, 0, 0]], ['bus jump, other way', [72, 47, -Math.PI / 2, 0, 0]]]) {
    const r = await page.evaluate(at => {
      fresh(3, ...at);
      __g.keys.ArrowUp = 1;
      let up = 1, high = 0;
      for (let i = 0; i < 300; i++) { steps(1); up = Math.min(up, __g.P.up); high = Math.max(high, __g.P.y - 1.7 - __g.terr(__g.P.x, __g.P.z)); }
      __g.keys.ArrowUp = 0;
      return { up, high };
    }, at);
    check(`${name} lands upright`, r.up > .5 && r.high < 9.5, `lowest tilt ${r.up.toFixed(2)}, height ${r.high.toFixed(1)}`);
  }

  // Quick launch: strong pull from a standstill, and a short run-up is enough for a real jump.
  for (let truck = 0; truck < trucks; truck++) {
    const r = await page.evaluate(truck => {
      fresh(truck, -55, 0, Math.PI / 2, 0, 0);
      steps(30);
      __g.keys.ArrowUp = 1;
      steps(30);
      const speed = Math.hypot(__g.P.vx, __g.P.vz), spin = __g.WH[2].om * 1.12 / speed, marks = !!__g.WH[2].lm;
      __g.reset(-19, 0, Math.PI / 2, 0, 0);
      let air = 0;
      for (let i = 0; i < 260; i++) { steps(1); air = Math.max(air, __g.P.air); }
      __g.keys.ArrowUp = 0;
      return { speed, air, spin, marks };
    }, truck);
    check(`truck ${truck + 1} launches hard`, r.speed > 7.5 && r.air > 1.4 && r.spin < 2 && r.marks, `speed ${r.speed.toFixed(1)} after half a second, ${r.air.toFixed(2)}s of air`);
  }

  // The four staple ramps, with every truck: kickers for hang time, 8-packs for wheelies, backflip walls that throw the truck over.
  for (let truck = 0; truck < trucks; truck++) {
    const r = await page.evaluate(truck => {
      const run = (at, frames) => {
        fresh(truck, ...at);
        __g.keys.ArrowUp = 1;
        const before = __g.P.flips, o = { air: 0, wheelie: 0, up: 1 };
        for (let i = 0; i < frames; i++) { steps(1); o.air = Math.max(o.air, __g.P.air); o.wheelie = Math.max(o.wheelie, __g.P.wT); if (!__g.P.fT) o.up = Math.min(o.up, __g.P.up); }
        __g.keys.ArrowUp = 0;
        o.flips = __g.P.flips - before;
        return o;
      };
      return { kick: run([65, 24, -Math.PI / 2, -6, 0], 230), pack: run([-5, 24, -Math.PI / 2, -8, 0], 215), slow: run([-68, 24, -Math.PI / 2, -3, 0], 240), fast: run([50, -24, Math.PI / 2, 14, 0], 240), line: run([72, 24, -Math.PI / 2, 0, 0], 720) };
    }, truck);
    check(`truck ${truck + 1} on the staple ramps`, r.kick.air > 1.7 && r.kick.up > .6 && r.pack.wheelie > 1.2 && r.pack.air < 1 && r.slow.flips === 1 && r.fast.flips === 1 && r.slow.up > .6 && r.fast.up > .6 && r.line.air > 1.6 && r.line.wheelie > .7 && r.line.flips >= 1 && r.line.up > .5, `kicker ${r.kick.air.toFixed(1)}s of air, wheelie ${r.pack.wheelie.toFixed(1)}s, wall flips ${r.slow.flips + r.fast.flips}; in one run: ${r.line.air.toFixed(1)}s, ${r.line.wheelie.toFixed(1)}s, ${r.line.flips} flips, tilt ${r.line.up.toFixed(2)}`);
  }

  // Every truck can land a backflip off the centre jump.
  for (let truck = 0; truck < trucks; truck++) {
    const flips = await page.evaluate(truck => {
      fresh(truck, -55, 0, Math.PI / 2, 0, 0);
      __g.keys.ArrowUp = 1;
      const before = __g.P.flips;
      for (let i = 0; i < 400 && __g.P.air <= .12; i++) steps(1);
      __g.action();
      steps(240);
      __g.keys.ArrowUp = 0;
      return __g.P.flips - before;
    }, truck);
    check(`truck ${truck + 1} lands a backflip`, flips === 1);
  }

  // Tipping over and staying down ends the round, on the side or the roof, without bouncing around.
  for (const roll of [1.57, 3.14]) {
    const r = await page.evaluate(roll => {
      fresh(0, -55, 0, Math.PI / 2, 0, 0);
      __g.PQ.multiply(new __g.PQ.constructor().setFromAxisAngle(vec(0, 0, 1), roll));
      __g.PP.y = 3.4;
      let bounces = 0, dir = 0;
      for (let i = 0; i < 240; i++) { steps(1); const s = Math.sign(__g.P.vy); if (Math.abs(__g.P.vy) > 1 && s !== dir) { bounces++; dir = s; } }
      return { over: __g.P.over, up: __g.P.up, bounces };
    }, roll);
    check(`a ${roll} rad tip-over ends the round`, r.over === 1 && r.up < .75 && r.bounces <= 5, `${r.bounces} bounces`);
  }

  // Clean driving never tips: every truck, straight down every lane. Trouble has to come from a crooked ramp or landing.
  const clean = await page.evaluate(() => {
    let tips = 0;
    for (let truck = 0; truck < __g.TR.length; truck++) for (const at of [[-60, 0, 1], [72, 24, -1], [-72, -24, 1], [-72, -47, 1], [72, 47, -1]]) {
      fresh(truck, at[0], at[1], at[2] * Math.PI / 2, 0, 0);
      __g.keys.ArrowUp = true;
      let was = 0;
      for (let i = 0; i < 420; i++) { steps(1); if (__g.P.tip && !was) tips++; was = __g.P.tip; }
      __g.keys.ArrowUp = false;
    }
    return tips;
  });
  check('clean runs never tip over', clean === 0, `${clean} tips in ${trucks * 5} runs`);

  // A bad tip rolls the truck and ends the round unless the driver steers into the lean, which saves it and scores.
  const tip = await page.evaluate(() => {
    const run = (truck, side, keys) => {
      fresh(truck, -60, 12, Math.PI / 2, 14, 0);
      __g.keys.ArrowUp = true;
      steps(20);
      __g.tipUp(side, 1);
      const before = __g.s.score;
      let lean = 0;
      for (let i = 0; i < 300 && !__g.P.over; i++) { for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight']) __g.keys[k] = i > 22 && __g.P.tip ? keys.includes(k) : !!keys.length && k === 'ArrowUp'; lean = Math.max(lean, __g.P.lean); steps(1); }
      for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight']) __g.keys[k] = false;
      return { over: !!__g.P.over, points: __g.s.score - before, lean };
    };
    let saved = 0, rolled = 0, points = 1e9, n = 0;
    for (let truck = 0; truck < __g.TR.length; truck++) for (const side of [1, -1]) {
      n++;
      const good = run(truck, side, ['ArrowUp', side > 0 ? 'ArrowLeft' : 'ArrowRight']);
      saved += !good.over && good.lean > .6;
      points = Math.min(points, good.points);
      rolled += run(truck, side, []).over;
    }
    return { n, saved, rolled, points };
  });
  check('steering into a tip saves it, doing nothing rolls it', tip.saved === tip.n && tip.rolled === tip.n && tip.points > 0, JSON.stringify(tip));

  // Fireworks climb, burst and burn out without piling up.
  const show = await page.evaluate(() => {
    fresh(0, -55, 0, Math.PI / 2, 0, 0);
    __g.fx.pyro = 0; // no leftovers from the last round's finale
    __g.shells.length = 0;
    for (let k = 0; k < 5; k++) __g.launch(20, 18, k * 4 - 8, k);
    const up = __g.shells.length;
    steps(120);
    return { up, left: __g.shells.length };
  });
  check('fireworks launch and burst', show.up === 5 && show.left === 0, JSON.stringify(show));

  // Panels break off one at a time, a worn-out shell comes off whole, and a new round repairs everything.
  for (let truck = 0; truck < trucks; truck++) {
    const r = await page.evaluate(truck => {
      fresh(truck, -55, 0, Math.PI / 2, 0, 0);
      const T = __g.TR[truck], total = T.parts.length, gone = () => T.parts.filter(p => p.off).length;
      T.parts.find(p => p.key === 'hood').dmg = 2;
      __g.hurt(.01);
      const hood = gone();
      T.wear = 1;
      __g.hurt(.01);
      const shell = gone();
      steps(240);
      const resting = __g.junk.every(o => isFinite(o.p.y) && o.p.y > -.2 && o.p.y < 5);
      __g.begin();
      return { total, hood, shell, resting, after: gone(), junk: __g.junk.length };
    }, truck);
    check(`truck ${truck + 1} breaks apart and is repaired`, r.hood === 1 && r.shell === r.total && r.resting && r.after === 0 && r.junk === 0);
  }

  // The engine: chops at idle, roars without a break while the gas is held straight, bursts through turns and on
  // lift-off, and uses exactly two gears that never shift in the air.
  const engine = await page.evaluate(() => {
    fresh(0, -75, 12, Math.PI / 2, 0, 0);
    const gears = new Set();
    let last = 0, airShift = 0, gear = __g.P.gear;
    const drive = (keys, n) => {
      for (const k of ['ArrowUp', 'ArrowLeft']) __g.keys[k] = keys.includes(k);
      let bursts = 0, off = 0;
      for (let i = 0; i < n; i++) {
        steps(1);
        const P = __g.P, on = P.foot > .5;
        bursts += on && !last; off += !on; last = on;
        airShift += P.air > .05 && gear !== P.gear;
        gear = P.gear; gears.add(gear);
      }
      return { bursts, off };
    };
    drive([], 60);
    const idle = __g.P.rpm, straight = drive(['ArrowUp'], 240), turn = drive(['ArrowUp', 'ArrowLeft'], 180);
    drive(['ArrowUp'], 60);
    const lift = drive([], 90), quiet = drive([], 60);
    return { idle, straight, turn, lift: lift.bursts, quiet: quiet.bursts, gears: [...gears].join('+'), airShift };
  });
  check('engine roars on the gas, bursts in turns and on lift-off', engine.idle < .1 && engine.straight.bursts <= 2 && engine.straight.off < 14 && engine.turn.bursts >= 3 && engine.lift >= 2 && engine.quiet === 0 && engine.gears === '1+2' && !engine.airShift, JSON.stringify(engine));

  // Two minutes of random driving never breaks the simulation or leaves the arena.
  const bad = await page.evaluate(() => {
    fresh(0, -55, 0, Math.PI / 2);
    let bad = 0, a = 0;
    for (let i = 0; i < 7100; i++) {
      if (i % 60 === 0) { a = (Math.random() * 2 - 1) * 1.5; if (Math.random() < .3) __g.action(); }
      __g.keys.ArrowUp = Math.abs(a) < .5; __g.keys.ArrowLeft = a > .5; __g.keys.ArrowRight = a < -.5;
      steps(1);
      const P = __g.P;
      if (P.over) fresh(i % 10, -55, 0, Math.PI / 2);
      if (!isFinite(P.x + P.y + P.z) || P.y < -1 || Math.abs(P.x) > 94 || Math.abs(P.z) > 64) bad++;
    }
    __g.keys.ArrowUp = __g.keys.ArrowLeft = __g.keys.ArrowRight = 0;
    return bad;
  });
  check('two minutes of random driving', bad === 0);

  await page.evaluate(() => { fresh(0, -55, 0, Math.PI / 2); steps(60); __g.draw(1 / 60); });
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  await page.waitForFunction('Snd.loaded >= 38', null, { timeout: 60000 }).catch(() => {});
  check('all recordings load', await page.evaluate(() => Snd.loaded) === 38);
  check('fonts are bundled', await page.evaluate(() => [...document.fonts].some(f => /Bowlby/.test(f.family) && f.status === 'loaded')));
  check('no errors or outside requests', problems.length === 0, problems.join('; '));
} finally {
  await browser.close();
  server.close();
}
process.exitCode = failed ? 1 : 0;
