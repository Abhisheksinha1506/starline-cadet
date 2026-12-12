'use strict';
// pick a fighter, survive escalating waves, earn promotions
// Pilot -> Fleet Admiral, then command a capital ship finale.
const SIM = (() => {
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function create(opts) {
    const s = {
      phase: 'title', // title -> select -> play -> win/lose
      shipKey: 'starling',
      p: null, enemies: [], bullets: [], parts: [], stars: [],
      kills: 0, score: 0, wave: 0, time: 0, rank: 0, rankFlash: 0,
      cam: { x: 0, y: 0 }, shake: 0,
    };
    for (let i = 0; i < DATA.world.starN; i++)
      s.stars.push({ x: rand(0, DATA.world.W * 2), y: rand(0, DATA.world.H * 2), z: rand(0.3, 1), tw: rand(0, TAU) });
    return s;
  }

  function shipDef(k) { return DATA.ships[k]; }

  function spawnPlayer(s, key) {
    const d = shipDef(key);
    s.p = { x: DATA.world.W / 2, y: DATA.world.H - 120, vx: 0, vy: 0,
      a: -Math.PI / 2, hp: d.hp, maxHp: d.hp, alive: true, cd: 0,
      ship: key, invuln: 60 };
    s.enemies = []; s.bullets = []; s.parts = []; s.kills = 0; s.score = 0; s.wave = 0;
  }

  function spawnEnemy(s) {
    const pool = ['duskborn', 'veyl', 'talon', 'rakh', 'serpent'];
    const f = pool[(Math.random() * pool.length) | 0];
    const edge = (Math.random() * 4) | 0;
    const W = DATA.world.W, H = DATA.world.H, m = 80;
    const pos = edge === 0 ? { x: rand(m, W - m), y: m } :
      edge === 1 ? { x: rand(m, W - m), y: H - m } :
      edge === 2 ? { x: m, y: rand(m, H - m) } : { x: W - m, y: rand(m, H - m) };
    if (dist(pos, s.p) < 220) { pos.x = DATA.world.W - pos.x; pos.y = DATA.world.H - pos.y; }
    const canon = f === 'duskborn' ? 'stormbolt' : f;
    const d = shipDef(canon);
    s.enemies.push({ x: pos.x, y: pos.y, vx: 0, vy: 0, a: rand(0, TAU),
      hp: d.hp * (1 + s.wave * 0.12), maxHp: d.hp, ship: canon,
      cd: rand(30, 90), alive: true, flash: 0 });
  }

  function rankOf(kills) {
    let r = 0; for (let i = 0; i < DATA.rankKills.length; i++) if (kills >= DATA.rankKills[i]) r = Math.min(i + 1, DATA.ranks.length - 1);
    return r;
  }

  function fire(s, e, isPlayer) {
    const d = shipDef(isPlayer ? s.p.ship : e.ship);
    const spd = 7;
    const a = e.a + rand(-0.05, 0.05);
    s.bullets.push({ x: e.x + Math.cos(e.a) * 16, y: e.y + Math.sin(e.a) * 16,
      vx: Math.cos(a) * spd + e.vx * 0.4, vy: Math.sin(a) * spd + e.vy * 0.4,
      dmg: d.dmg, life: 90, friendly: isPlayer, r: 3 });
    e.cd = d.rof * rand(0.85, 1.15);
  }

  function boom(s, x, y, big) {
    const n = big ? 40 : 18;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(0.5, big ? 6 : 4);
      s.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rand(20, big ? 80 : 50), max: 80, c: big ? '#ff8844' : '#ffcc66' });
    }
    s.shake = Math.max(s.shake, big ? 14 : 7);
  }

  function update(s, input) {
    s.time++;
    // starfield drift (parallax)
    for (const st of s.stars) {
      st.x -= st.z * 0.4; st.y -= st.z * 0.1; st.tw += 0.02;
      if (st.x < 0) st.x += DATA.world.W * 2;
      if (st.y < 0) st.y += DATA.world.H * 2;
    }
    if (s.shake > 0) s.shake *= 0.9;
    if (s.phase !== 'play' || !s.p || !s.p.alive) return;

    const p = s.p, d = shipDef(p.ship);

    // player ship: rotate toward aim, thrust
    const wantA = Math.atan2(input.my - p.y, input.mx - p.x);
    let da = wantA - p.a; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    p.a += Math.max(-d.turn, Math.min(d.turn, da));
    const thrust = input.thrust ? 1 : 0;
    p.vx += Math.cos(p.a) * d.speed * 0.12 * thrust;
    p.vy += Math.sin(p.a) * d.speed * 0.12 * thrust;
    // drag
    p.vx *= 0.985; p.vy *= 0.985;
    const spd = Math.hypot(p.vx, p.vy), maxSpd = d.speed * 1.4;
    if (spd > maxSpd) { p.vx = p.vx / spd * maxSpd; p.vy = p.vy / spd * maxSpd; }
    p.x += p.vx; p.y += p.vy;
    p.x = Math.max(30, Math.min(DATA.world.W - 30, p.x));
    p.y = Math.max(30, Math.min(DATA.world.H - 30, p.y));
    if (p.invuln > 0) p.invuln--;

    // weapons
    if (p.cd > 0) p.cd--; else if (input.fire) fire(s, p, true);

    // waves: keep pressure scaling with rank
    const target = Math.min(2 + Math.floor(s.kills / 6), 9);
    if (s.enemies.filter(e => e.alive).length < target && s.time % 40 === 0) {
      spawnEnemy(s); s.wave++;
      // promotion check
      const r = rankOf(s.kills);
      if (r > s.rank) { s.rank = r; s.rankFlash = 200; }
    }

    // enemies AI: seek player, strafe, fire when roughly aimed
    for (const e of s.enemies) {
      if (!e.alive) continue;
      const toP = Math.atan2(p.y - e.y, p.x - e.x);
      const dd = dist(e, p);
      let da = toP - e.a; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
      // orbit at ~260px
      const orbit = dd > 320 ? 1 : dd < 180 ? -1 : 0;
      const strafe = Math.sin(s.time * 0.01 + e.x) * 0.6;
      e.a += Math.max(-0.14, Math.min(0.14, da + strafe * 0.4)) + orbit * 0.02 * (dd > 320 ? 1 : -1);
      const ed = shipDef(e.ship === 'duskborn' ? 'stormbolt' : e.ship);
      e.vx += Math.cos(e.a) * ed.speed * 0.09; e.vy += Math.sin(e.a) * ed.speed * 0.09;
      e.vx *= 0.985; e.vy *= 0.985;
      e.x += e.vx; e.y += e.vy;
      e.x = Math.max(20, Math.min(DATA.world.W - 20, e.x));
      e.y = Math.max(20, Math.min(DATA.world.H - 20, e.y));
      if (e.flash > 0) e.flash--;
      if (e.cd > 0) e.cd--; else if (Math.abs(da) < 0.25 && dd < 700) fire(s, e, false);
      // ram damage
      if (dd < 22 && p.invuln <= 0) { hurt(s, p, 12); e.hp -= 20; e.flash = 6; }
    }

    // bullets
    for (const b of s.bullets) {
      b.x += b.vx; b.y += b.vy; b.life--;
      if (b.life <= 0 || b.x < 0 || b.x > DATA.world.W || b.y < 0 || b.y > DATA.world.H) { b.life = 0; continue; }
      if (b.friendly) {
        for (const e of s.enemies) {
          if (e.alive && Math.hypot(b.x - e.x, b.y - e.y) < 16) {
            e.hp -= b.dmg; e.flash = 4; b.life = 0; boom(s, b.x, b.y, false);
            if (e.hp <= 0) { e.alive = false; boom(s, e.x, e.y, true); s.kills++; s.score += 100 + s.wave * 10; }
            break;
          }
        }
      } else if (p.alive && p.invuln <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < 16) {
        hurt(s, p, b.dmg); b.life = 0; boom(s, b.x, b.y, false);
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);
    s.enemies = s.enemies.filter(e => e.alive || s.time - (e.deadAt || (e.deadAt = s.time)) < 30);

    // particles
    for (const pt of s.parts) { pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.96; pt.vy *= 0.96; pt.life--; }
    s.parts = s.parts.filter(pt => pt.life > 0);

    // capital ship finale: Fleet Admiral + 120 kills
    if (!s.capitalDone && s.kills >= 120) { s.capitalDone = true; s.capital = { hp: 900, max: 900, x: DATA.world.W / 2, y: 120, t: 0 }; }
    if (s.capital) {
      const c = s.capital; c.t += 0.01; c.x = DATA.world.W / 2 + Math.sin(c.t) * 220;
      if (s.time % 30 === 0) {
        const a = Math.atan2(p.y - c.y, p.x - c.x) + rand(-0.2, 0.2);
        s.bullets.push({ x: c.x, y: c.y + 30, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, dmg: 15, life: 200, friendly: false, r: 5 });
      }
      for (const b of s.bullets) {
        if (b.friendly && b.life > 0 && Math.hypot(b.x - c.x, b.y - c.y) < 46) {
          c.hp -= b.dmg; b.life = 0; boom(s, b.x, b.y, false);
          if (c.hp <= 0) { boom(s, c.x, c.y, true); boom(s, c.x, c.y - 30, true); s.phase = 'win'; }
        }
      }
    }
  }

  function hurt(s, p, dmg) {
    if (p.invuln > 0) return;
    p.hp -= dmg; p.invuln = 30; s.shake = 10;
    if (p.hp <= 0) { p.hp = 0; p.alive = false; s.phase = 'lose'; boom(s, p.x, p.y, true); }
  }

  return { create, spawnPlayer, update, step: update, rankOf, shipDef };
})();
if (typeof module !== 'undefined') module.exports = SIM;
