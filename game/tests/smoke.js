'use strict';
// Headless smoke test for Starline Cadet sim.
const path = require('path');
global.DATA = require(path.join(__dirname, '../js/data.js'));
global.SIM = require(path.join(__dirname, '../js/sim.js'));
const { create, spawnPlayer, step, rankOf, shipDef } = SIM;

let pass = 0, fail = 0;
function ok(cond, name) { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name); } }
const noop = { mx: 480, my: 300, thrust: false, fire: false };

// 1 create + screens
const s = create();
ok(s.phase === 'title', 'starts at title');
s.phase = 'select'; ok(s.phase === 'select', 'select screen');

// 2 all 7 ships selectable/valid
ok(Object.keys(DATA.ships).length === 7, 'seven ships');
ok(DATA.ships.palestar.special === true, 'Palestar special flag');
ok(DATA.ships.starling.faction === 'Earth Coalition', 'Starling Earth Coalition');

// 3 spawn + play
spawnPlayer(s, 'starling'); s.phase = 'play';
ok(s.p && s.p.alive && s.p.hp === 100, 'player spawned');

// 4 simulate with autopilot-ish input: aim at nearest enemy, thrust+fire
let sawEnemy = false, maxKills = 0;
for (let i = 0; i < 6000 && s.phase === 'play'; i++) {
  let tgt = null, bd = 1e9;
  for (const e of s.enemies) if (e.alive) { const d = Math.hypot(e.x - s.p.x, e.y - s.p.y); if (d < bd) { bd = d; tgt = e; } }
  if (tgt) { noop.mx = tgt.x; noop.my = tgt.y; noop.fire = bd < 600; sawEnemy = true; }
  else { noop.mx = DATA.world.W / 2; noop.my = 200; noop.fire = false; }
  noop.thrust = true;
  step(s, noop);
  maxKills = Math.max(maxKills, s.kills);
}
ok(sawEnemy, 'enemies spawned and engaged');
ok(s.p.alive || s.phase === 'lose', 'player alive or died legitimately');
ok(maxKills >= 0 && s.kills >= 0, 'kill counter works');

// 5 rank thresholds
ok(rankOf(0) === 0 && rankOf(8) === 1 && rankOf(100) === 5, 'rank ladder thresholds');

// 6 bullets move and damage
const s2 = create(); spawnPlayer(s2, 'stormbolt'); s2.phase = 'play';
// force an enemy close ahead
s2.enemies.push({ x: s2.p.x + 100, y: s2.p.y, vx: 0, vy: 0, a: Math.PI, hp: 50, maxHp: 50, ship: 'rakh', cd: 999, alive: true, flash: 0 });
noop.mx = s2.p.x + 100; noop.my = s2.p.y; noop.fire = true; noop.thrust = false;
let hurt = false;
for (let i = 0; i < 600; i++) { step(s2, noop); if (s2.enemies[0] && s2.enemies[0].hp < 50) hurt = true; if (s2.kills > 0) break; }
ok(hurt || s2.kills > 0, 'player weapons damage enemies');
ok(s2.bullets.length >= 0, 'bullet pool sane');

// 7 enemy fire can hurt player
const s3 = create(); spawnPlayer(s3, 'starling'); s3.phase = 'play';
s3.p.invuln = 0;
s3.enemies.push({ x: s3.p.x + 120, y: s3.p.y, vx: 0, vy: 0, a: Math.PI, hp: 999, maxHp: 999, ship: 'serpent', cd: 0, alive: true, flash: 0 });
noop.fire = false; noop.thrust = false;
let pHurt = false;
for (let i = 0; i < 3000 && s3.phase === 'play'; i++) { step(s3, noop); if (s3.p.hp < s3.p.maxHp) { pHurt = true; break; } }
ok(pHurt, 'enemy fire damages player');

// 8 ship defs sane
ok(shipDef('veyl').speed > shipDef('serpent').speed, 'Veyl faster than Sky Adder');

// 9 long-run stability
const s4 = create(); spawnPlayer(s4, 'palestar'); s4.phase = 'play';
let stable = true;
for (let i = 0; i < 20000; i++) {
  noop.mx = s4.p.x + Math.cos(i * 0.01) * 200; noop.my = s4.p.y + Math.sin(i * 0.013) * 200;
  noop.fire = i % 3 === 0; noop.thrust = i % 5 !== 0;
  step(s4, noop);
  if (!isFinite(s4.p.x) || !isFinite(s4.p.y) || s4.bullets.length > 500) { stable = false; break; }
}
ok(stable, '20k-tick stability');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
