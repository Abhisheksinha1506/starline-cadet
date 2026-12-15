'use strict';
// Starline Cadet — canvas renderer: title, ship hangar, top-down dogfight, capital ship finale.
const RENDER = (() => {
  const W = DATA.world.W, H = DATA.world.H, CX = W / 2;
  const FONT = "'Arial Rounded MT Bold','Trebuchet MS',sans-serif", INK = '#08122a';
  const SHIP_SCALE = 1.25, CORE_R = 46; // the capital ship is only hit inside this radius
  const KEYS = Object.keys(DATA.ships);
  // hull, dark hull, accent, engine light
  const PAINT = {
    starling: ['#f2f6ff', '#8ca4cc', '#ff8a3a', '#6ad8ff'], stormbolt: ['#c8d6ec', '#5c76a4', '#ffd24a', '#6ad8ff'], veyl: ['#a8f0e4', '#2c9aa0', '#b88aff', '#c8ffe8'],
    talon: ['#ffdc9a', '#c07a34', '#8a3ad8', '#ffb06a'], rakh: ['#ff9a86', '#a8344a', '#ffe27a', '#ff7a5a'], serpent: ['#b4e46a', '#4c8a3a', '#f0e04a', '#b0ff6a'], palestar: ['#ffffff', '#b8b0f0', '#ffc8f4', '#f0d0ff'],
  };
  let prev = null, boost = 0, hurt = 0, aim = null;
  const say = (c, str, x, y, o) => FX.text(c, str, x, y, Object.assign({ font: FONT, line: INK, width: 5 }, o));

  // ---------- ships (nose points to +x, about 48 units long) ----------
  function parts(key) {
    const m = (c, p, w) => ({ c, p, w }), both = (c, p) => [m(c, p), m(c, p.map((v, i) => i % 2 ? -v : v))];
    switch (key) {
      case 'starling': return [...both(1, [4, 4, -6, 24, -17, 25, -13, 4]), ...both(1, [8, 3, 4, 14, -3, 16, -5, 3]), ...both(2, [-3, 21, -19, 21, -19, 28, 1, 28]), ...both(0, [6, 12, -6, 12, -6, 17, 12, 16]), m(0, [26, 0, 14, 5, -12, 7, -18, 4, -18, -4, -12, -7, 14, -5])];
      case 'stormbolt': return [...both(1, [12, 5, -14, 26, -20, 22, -16, 4]), ...both(2, [-4, 18, -14, 26, -20, 22, -12, 14]), ...both(0, [20, 10, 2, 10, -8, 12, -8, 16, 20, 13]), m(0, [24, 0, 18, 7, -2, 10, -18, 8, -18, -8, -2, -10, 18, -7]), m(1, [-6, 4, -20, 4, -20, -4, -6, -4])];
      case 'veyl': return [...both(1, [-4, 3, 4, 15, 18, 22, 2, 25, -14, 17, -18, 4]), ...both(2, [4, 18, 18, 22, 2, 25, -6, 21]), m(0, [24, 0, 12, 6, -4, 8, -20, 3, -26, 0, -20, -3, -4, -8, 12, -6])];
      case 'talon': return [...both(1, [0, 4, 10, 16, 24, 20, 6, 26, -10, 18, -14, 5]), ...both(0, [4, 12, 24, 20, 10, 19, -4, 14]), ...both(2, [-10, 4, -24, 13, -18, 3]), m(0, [22, 0, 15, 4, 8, 4, -2, 8, -16, 5, -16, -5, -2, -8, 8, -4, 15, -4])];
      case 'rakh': return [...both(1, [20, 8, -4, 24, -20, 20, -12, 6]), ...both(2, [20, 8, 2, 20, -4, 24, 4, 12]), m(0, [16, 0, 24, 7, 0, 12, -18, 9, -14, 0, -18, -9, 0, -12, 24, -7])];
      case 'serpent': return [...both(1, [6, 6, 0, 20, -14, 22, -10, 6]), ...both(2, [14, 18, -14, 18, -14, 23, 14, 22]), m(1, [-12, 7, -28, 4, -28, -4, -12, -7]), m(0, [0, 11, -14, 9, -14, -9, 0, -11]), m(0, [28, 0, 20, 8, 4, 10, -4, 8, -4, -8, 4, -10, 20, -8])];
      default: return [...both(1, [2, 3, -8, 26, -12, 26, -10, 3]), ...both(2, [6, 2, 2, 13, -6, 13, -6, 2]), m(0, [30, 0, 4, 4, -18, 3, -24, 0, -18, -3, 4, -4])];
    }
  }
  const SHAPES = {}; KEYS.forEach(k => { SHAPES[k] = parts(k); });
  const ENGINES = { starling: [[-19, 24], [-19, -24], [-18, 0]], stormbolt: [[-20, 6], [-20, -6]], veyl: [[-22, 0]], talon: [[-17, 4], [-17, -4]], rakh: [[-16, 6], [-16, -6]], serpent: [[-28, 0], [-14, 20], [-14, -20]], palestar: [[-22, 0]] };
  function ship(ctx, x, y, a, key, scale, tint, o) {
    const c = PAINT[key] || PAINT.starling, fx = o || {}, k = scale || 1, enemy = fx.enemy, tone = i => enemy ? ['#ff8a7a', '#8c2a4c', '#ffcc5a'][i] : c[i];
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k);
    for (const [ex, ey] of ENGINES[key] || ENGINES.starling) { const p = 0.5 + (fx.power || 0), len = (9 + Math.random() * 4) * p; FX.glow(ctx, ex - 3, ey, 10 + 8 * p, enemy ? '#ff6a4a' : c[3], 0.8); FX.poly(ctx, [ex, ey - 3, ex - len * 1.8, ey, ex, ey + 3]); ctx.fillStyle = enemy ? '#ffb08a' : c[3]; ctx.fill(); FX.poly(ctx, [ex, ey - 1.4, ex - len, ey, ex, ey + 1.4]); ctx.fillStyle = '#fff'; ctx.fill(); }
    for (const s of SHAPES[key] || SHAPES.starling) { FX.poly(ctx, s.p); FX.ink(ctx, tint || tone(s.c), 2.2, INK); }
    ctx.fillStyle = 'rgba(255,255,255,.24)'; FX.poly(ctx, [20, -1, 12, -4, -14, -6, -14, -1]); ctx.fill(); ctx.strokeStyle = 'rgba(8,18,42,.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(2, 0); ctx.moveTo(-5, -6); ctx.lineTo(-5, 6); ctx.stroke();
    FX.disc(ctx, 9, 0, 6, 3.2); FX.ink(ctx, enemy ? '#4a1030' : '#2a7ad0', 1.8, INK); FX.disc(ctx, 10.5, -1, 2.8, 1); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
    if (fx.flash > 0) { ctx.globalAlpha = 0.75; ctx.fillStyle = '#fff'; for (const s of SHAPES[key]) { FX.poly(ctx, s.p); ctx.fill(); } }
    ctx.restore();
  }
  function drawShipIcon(ctx, key, x, y, s) { ship(ctx, x, y, -Math.PI / 2, key, s); }
  function text(ctx, str, x, y, size, color, align) { say(ctx, str, x, y, { size, color: color || '#e4f0ff', align: align || 'center' }); }

  // ---------- space ----------
  function planet(g) { g.translate(230, 230); const R = 200; FX.disc(g, 0, 0, R); g.fillStyle = FX.fade(g, -R, -R, R, R, ['#ffcf8a', '#e8785a', '#7a2c6a']); g.fill(); g.save(); FX.disc(g, 0, 0, R); g.clip(); for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,200,.18)' : 'rgba(90,10,60,.16)'; g.beginPath(); g.ellipse(Math.sin(i * 3) * 20, -R + i * 31, R * 1.2, 8 + FX.rnd(i) * 12, -0.12, 0, FX.TAU); g.fill(); } FX.disc(g, 60, 50, 36, 17); g.fillStyle = 'rgba(255,245,220,.4)'; g.fill(); g.beginPath(); g.rect(-R, -R, R * 2, R * 2); g.arc(-60, -70, R * 1.12, 0, FX.TAU, true); g.fillStyle = 'rgba(16,4,50,.62)'; g.fill(); g.restore(); g.strokeStyle = 'rgba(255,220,180,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R + 1, Math.PI * 0.85, Math.PI * 1.75); g.stroke(); }
  function station(ctx, x, y, t) { // slow turning ring station
    ctx.save(); ctx.translate(x, y); FX.glow(ctx, 0, 0, 170, '#4a8aff', 0.35); ctx.rotate(t * 0.08); for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate(i / 6 * FX.TAU); ctx.fillStyle = '#5c78b0'; ctx.fillRect(20, -5, 70, 10); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(20, -5, 70, 10); ctx.restore(); }
    for (const [w, c] of [[34, INK], [28, '#8ca8dc'], [12, '#b8d0f8']]) { ctx.strokeStyle = c; ctx.lineWidth = w; FX.disc(ctx, 0, 0, 100); ctx.stroke(); } for (let i = 0; i < 24; i++) { const a = i / 24 * FX.TAU; ctx.save(); ctx.rotate(a); ctx.fillStyle = '#44609c'; ctx.fillRect(88, -1.5, 24, 3); ctx.fillStyle = (i + Math.floor(t * 2)) % 5 ? '#ffe9a0' : '#ff8a5a'; ctx.fillRect(97, 8, 6, 5); ctx.restore(); }
    FX.disc(ctx, 0, 0, 30); FX.ink(ctx, '#c8dcff', 2.8, INK); FX.disc(ctx, 0, 0, 18); FX.ink(ctx, '#5c78b0', 2.4, INK); FX.disc(ctx, 0, 0, 8); FX.ink(ctx, '#ffe9a0', 2, INK); ctx.restore();
  }
  function space(ctx, s, v) {
    const p = s.p || { x: CX, y: H / 2 }, ox = (p.x - CX) * -1, oy = (p.y - H / 2) * -1; ctx.fillStyle = FX.fade(ctx, v.x, v.y, v.x + v.w, v.y + v.h, ['#0a1640', '#16246a', '#3a1c66']); ctx.fillRect(v.x - 30, v.y - 30, v.w + 60, v.h + 60);
    for (const [x, y, r, c, a] of [[0.2, 0.25, 420, '#2a6ae0', 0.5], [0.75, 0.7, 460, '#b03aa8', 0.42], [0.5, 0.05, 340, '#1c9ab8', 0.4], [0.05, 0.95, 320, '#e0604a', 0.3]]) FX.glow(ctx, v.x + v.w * x + ox * 0.02, v.y + v.h * y + oy * 0.02, r, c, a);
    for (const st of s.stars) { const tw = 0.45 + 0.55 * Math.abs(Math.sin(st.tw)); for (const dx of [-W, W]) for (const dy of [-H, H]) { const x = st.x + dx - W / 2 + ox * 0.05 * st.z, y = st.y + dy - H / 2 + oy * 0.05 * st.z; if (x < v.x || x > v.x + v.w || y < v.y || y > v.y + v.h) continue; ctx.globalAlpha = tw; if (st.z > 0.85) FX.glow(ctx, x, y, 8, '#a8d0ff', 0.8); FX.disc(ctx, x, y, st.z * 1.7); ctx.fillStyle = st.z > 0.6 ? '#fff' : '#a8c0f0'; ctx.fill(); } } ctx.globalAlpha = 1;
    ctx.drawImage(FX.layer('planet', 460, 460, planet), v.x - 110 + ox * 0.06, v.y + v.h - 330 + oy * 0.06, 460, 460); station(ctx, Math.max(W - 150, v.x + v.w - 180) + ox * 0.1, 170 + oy * 0.1, v.t);
  }

  // ---------- battle ----------
  function react(s) {
    const p = s.p; if (!prev || prev.p !== p) { prev = { p, foes: new Map(), hp: p.hp, speed: 0, time: s.time }; FX.clear(); boost = hurt = 0; }
    for (const e of s.enemies) if (!e.alive && prev.foes.get(e)) { FX.burst(22, 260, { x: e.x, y: e.y, life: 0.7, size: 5, color: '#ffc85a', kind: 'spark', drag: 1.6 }); FX.burst(9, 70, { x: e.x, y: e.y, life: 0.9, size: 15, color: '#7a4a8a', kind: 'smoke', drag: 1 }); FX.burst(8, 170, { x: e.x, y: e.y, life: 0.9, size: 5, color: '#ff8a7a', kind: 'chunk', drag: 1 }); FX.emit({ x: e.x, y: e.y, life: 0.5, size: 8, grow: 190, width: 9, color: '#fff0b0', kind: 'ring' }); }
    prev.foes = new Map(s.enemies.map(e => [e, e.alive])); if (p.hp < prev.hp) hurt = 0.5; prev.hp = p.hp; if (!p.alive && !prev.dead) { prev.dead = true; FX.burst(40, 320, { x: p.x, y: p.y, life: 1, size: 6, color: '#8ad8ff', kind: 'spark', drag: 1.4 }); FX.emit({ x: p.x, y: p.y, life: 0.8, size: 8, grow: 260, width: 12, color: '#fff', kind: 'ring' }); }
    const v = Math.hypot(p.vx, p.vy), dt = s.time - prev.time; if (dt > 0) { const on = v > prev.speed * Math.pow(0.985, dt) + 0.02; boost += ((on ? 1 : 0) - boost) * 0.25; prev.speed = v; prev.time = s.time; }
  }
  function capital(ctx, c, v) {
    const t = v.t, x = c.x, y = c.y, hp = Math.max(0, c.hp / c.max); ctx.save(); ctx.translate(x, y); const both = (col, p) => { for (const k of [1, -1]) { FX.poly(ctx, p.map((q, i) => i % 2 ? q : q * k)); FX.ink(ctx, col, 3, INK); } };
    for (const k of [-1, 1]) for (const ex of [60, 108]) { FX.glow(ctx, k * ex, -66, 34, '#ff6a4a', 0.8); } both('#5a2444', [40, -60, 118, -62, 168, -20, 190, 34, 150, 20, 60, 28]); both('#c0485c', [30, -50, 100, -50, 144, -14, 110, 12, 40, 34]); both('#ffc85a', [150, 20, 190, 34, 160, -24, 148, -12]); both('#5a2444', [70, 12, 84, 12, 84, 46, 70, 46]); both('#5a2444', [112, 6, 124, 6, 124, 36, 112, 36]);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { ctx.fillStyle = (i + Math.floor(t * 4)) % 4 ? '#ffe9a0' : '#fff'; ctx.fillRect(k * (62 + i * 14) - 3, -34 + i * 5, 6, 4); } FX.poly(ctx, [-44, -66, 44, -66, 54, 10, 26, 58, -26, 58, -54, 10]); FX.ink(ctx, '#8c3050', 3.2, INK);
    const pulse = 1 + Math.sin(t * 6) * 0.06; FX.glow(ctx, 0, 0, 80, '#ff9a4a', 0.9); FX.disc(ctx, 0, 0, CORE_R - 8); FX.ink(ctx, '#3a1430', 3, INK); FX.disc(ctx, 0, 0, 25 * pulse); FX.ink(ctx, FX.fade(ctx, 0, -25, 0, 25, ['#fff4b0', '#ff7a3a']), 3, INK); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -t * 20; FX.disc(ctx, 0, 0, CORE_R); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    if (hp < 0.5 && Math.random() < v.dt * 14) FX.emit({ x: x + (Math.random() - 0.5) * 220, y: y - 20 + Math.random() * 40, vy: -30, life: 1, size: 10, grow: 16, color: '#6a4a6a', kind: 'smoke', alpha: 0.5 }); say(ctx, 'Capital ship: hit the core!', x, y + 76, { size: 17, color: '#ffe27a' }); FX.bar(ctx, x - 100, y + 90, 200, 14, hp, ['#ffb08a', '#e0304a']);
  }
  function field(ctx, s, v) {
    const p = s.p, t = v.t; ctx.strokeStyle = 'rgba(138,200,255,.28)'; ctx.lineWidth = 2; ctx.setLineDash([4, 14]); FX.box(ctx, 4, 4, W - 8, H - 8, 30); ctx.stroke(); ctx.setLineDash([]); if (s.capital && s.phase !== 'win') capital(ctx, s.capital, v);
    for (const e of s.enemies) { if (!e.alive) continue; ship(ctx, e.x, e.y, e.a, e.ship, SHIP_SCALE, null, { enemy: true, flash: e.flash, power: 0.4 }); const q = e.hp / e.maxHp; if (q < 1) FX.bar(ctx, e.x - 24, e.y - 48, 48, 9, q, ['#ffb08a', '#e0304a']); }
    for (const b of s.bullets) { const a = Math.atan2(b.vy, b.vx), c = b.friendly ? '#5ad0ff' : '#ff5a4a', L = b.r > 3 ? 13 : 11; FX.glow(ctx, b.x, b.y, b.r * 5.5, c, 0.9); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); FX.box(ctx, -L, -b.r * 1.15, L * 2, b.r * 2.3, b.r); ctx.fillStyle = c; ctx.fill(); FX.box(ctx, -L * 0.6, -b.r * 0.5, L * 1.4, b.r, b.r); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
    if (p && p.alive) { const safe = p.invuln > 0; FX.glow(ctx, p.x, p.y, 58, '#5ab0ff', 0.4); ship(ctx, p.x, p.y, p.a, p.ship, SHIP_SCALE * 1.1, null, { power: boost, flash: hurt > 0.38 ? 1 : 0 }); if (safe) { ctx.globalAlpha = 0.45 + Math.sin(t * 16) * 0.25; ctx.strokeStyle = '#a8ecff'; ctx.lineWidth = 3.5; FX.disc(ctx, p.x, p.y, 40); ctx.stroke(); ctx.globalAlpha = 1; } if (boost > 0.4 && Math.random() < v.dt * 40) FX.emit({ x: p.x - Math.cos(p.a) * 30, y: p.y - Math.sin(p.a) * 30, vx: -Math.cos(p.a) * 60, vy: -Math.sin(p.a) * 60, life: 0.4, size: 5, color: '#8ae0ff', kind: 'dot' }); }
    for (const q of s.parts) { const f = Math.max(0, q.life / q.max); ctx.globalAlpha = Math.min(1, f * 1.8); FX.glow(ctx, q.x, q.y, 9, q.c, 0.7); FX.disc(ctx, q.x, q.y, 1 + f * 2.6); ctx.fillStyle = '#fff0c0'; ctx.fill(); ctx.globalAlpha = 1; } FX.particles(ctx);
  }
  function badge(ctx, x, y, rank) { FX.poly(ctx, [x - 19, y - 20, x + 19, y - 20, x + 19, y + 8, x, y + 24, x - 19, y + 8]); FX.ink(ctx, FX.fade(ctx, 0, y - 20, 0, y + 24, ['#4a8af0', '#24409c']), 3, INK); const n = Math.min(3, rank % 3 + 1), gold = rank > 2; for (let i = 0; i < n; i++) { const yy = y + 8 - i * 9; ctx.strokeStyle = gold ? '#ffe27a' : '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - 10, yy - 5); ctx.lineTo(x, yy + 2); ctx.lineTo(x + 10, yy - 5); ctx.stroke(); } }
  function hud(ctx, s, v) {
    const p = s.p, l = v.x + 18, top = v.y + 18, b = v.y + v.h - 18, next = DATA.rankKills[s.rank], from = s.rank ? DATA.rankKills[s.rank - 1] : 0, q = p.hp / p.maxHp; badge(ctx, l + 22, top + 22, s.rank); say(ctx, DATA.ranks[s.rank], l + 54, top + 10, { size: 20, align: 'left', color: '#ffe27a' }); if (s.rank < DATA.ranks.length - 1) { FX.bar(ctx, l + 54, top + 26, 150, 13, (s.kills - from) / (next - from), ['#8ad8ff', '#3a7af0']); say(ctx, `${s.kills} of ${next} kills`, l + 214, top + 33, { size: 14, align: 'left', width: 4 }); } else say(ctx, `${s.kills} kills`, l + 54, top + 33, { size: 15, align: 'left', width: 4 });
    say(ctx, String(s.score), v.x + v.w - 20, top + 14, { size: 32, align: 'right', color: '#fff' }); say(ctx, 'Score', v.x + v.w - 20, top + 40, { size: 14, align: 'right', width: 4, color: '#a8d0ff' });
    say(ctx, DATA.ships[p.ship].name, l, b - 32, { size: 18, align: 'left' }); FX.bar(ctx, l, b - 18, 240, 20, q, q > 0.3 ? ['#a0ffb0', '#2ab070'] : ['#ffb08a', '#e0304a']); say(ctx, `${Math.ceil(p.hp)} of ${p.maxHp}`, l + 120, b - 7.5, { size: 13, width: 3.5 });
    prev.born = prev.born || v.t; if (v.t - prev.born < 7) { ctx.globalAlpha = Math.min(1, 7 - (v.t - prev.born)); say(ctx, 'Mouse to aim · Click to fire · W or Space for thrust', CX, b - 8, { size: 18 }); ctx.globalAlpha = 1; } if (s.rankFlash > 0) { s.rankFlash--; const k = Math.min(1, s.rankFlash / 30); ctx.globalAlpha = k; say(ctx, 'Promoted!', CX, 140, { size: 52, width: 14, color: '#ffe27a' }); say(ctx, DATA.ranks[s.rank], CX, 186, { size: 26, width: 7 }); ctx.globalAlpha = 1; }
  }
  function reticle(ctx, v) { if (!aim) return; const { x, y } = aim; ctx.save(); ctx.translate(x, y); ctx.rotate(v.t); for (const [c, w] of [[INK, 6], ['#ffe27a', 3]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * FX.TAU / 4; ctx.moveTo(Math.cos(a - 0.5) * 17, Math.sin(a - 0.5) * 17); ctx.arc(0, 0, 17, a - 0.5, a + 0.5); } ctx.stroke(); } FX.disc(ctx, 0, 0, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }

  // ---------- menus ----------
  function logo(ctx, x, y, size) { for (const [str, dy] of [['Starline', 0], ['Cadet', size * 0.9]]) { say(ctx, str, x, y + dy + size * 0.07, { size, color: '#d8482c', width: size * 0.24 }); say(ctx, str, x, y + dy, { size, color: FX.fade(ctx, 0, y + dy - size * 0.4, 0, y + dy + size * 0.4, ['#ffffff', '#ffe27a', '#ff9a3a']), width: size * 0.15 }); } }
  function title(ctx, v) { const t = v.t; logo(ctx, CX, 190, 118); say(ctx, 'From cadet to capital ship killer', CX, 378, { size: 24 }); [['veyl', -300, 70, 1.5], ['talon', 300, 70, 1.5], ['stormbolt', -160, 26, 1.8], ['rakh', 160, 26, 1.8], ['starling', 0, -10, 2.5]].forEach(([k, x, y, s], i) => ship(ctx, CX + x, 520 + y + Math.sin(t * 1.6 + i) * 7, -Math.PI / 2 + Math.sin(t * 0.9 + i) * 0.05, k, s, null, { power: 0.8 })); ctx.globalAlpha = 0.75 + Math.sin(t * 4) * 0.25; say(ctx, 'Press Enter to begin', CX, 668, { size: 28, color: '#ffe27a' }); ctx.globalAlpha = 1; }
  function hangar(ctx, s, v) {
    say(ctx, 'Pick your ship', CX, 56, { size: 48, width: 13, color: '#ffe27a' }); KEYS.forEach((k, i) => {
      const row = i < 4 ? 0 : 1, n = row ? KEYS.length - 4 : 4, w = 222, h = 262, x = CX + ((row ? i - 4 : i) - (n - 1) / 2) * 234, y = 232 + row * 278, d = DATA.ships[k], on = s.sel === i, L = x - w / 2, T = y - h / 2; FX.box(ctx, L, T + 6, w, h, 20); ctx.fillStyle = INK; ctx.fill(); FX.box(ctx, L, T, w, h, 20); FX.ink(ctx, FX.fade(ctx, 0, T, 0, T + h, on ? ['#ffb84a', '#d8542c'] : ['rgba(66,98,190,.94)', 'rgba(34,46,118,.96)']), on ? 5 : 3.5, on ? '#fff' : INK); FX.glow(ctx, x, T + 72, 76, PAINT[k][3], 0.35); ship(ctx, x, T + 70, -Math.PI / 2 + (on ? Math.sin(v.t * 2) * 0.25 : 0), k, on ? 2 : 1.75, null, { power: on ? 0.9 : 0.1 });
      say(ctx, d.name, x, T + 140, { size: 23 }); say(ctx, d.faction, x, T + 162, { size: 13, width: 3.5, color: '#e0ecff' }); [['Hull', d.hp / 140, d.hp], ['Speed', d.speed / 5.4, d.speed.toFixed(1)], ['Damage', d.dmg / 14, d.dmg]].forEach(([n2, q, val], j) => { const yy = T + 188 + j * 22; say(ctx, n2, L + 14, yy, { size: 13, align: 'left', width: 3.5 }); FX.bar(ctx, L + 74, yy - 7, 98, 14, q, [['#a0ffb0', '#2ab070'], ['#8ad8ff', '#3a7af0'], ['#ffb08a', '#e0304a']][j]); say(ctx, String(val), L + w - 12, yy, { size: 13, align: 'right', width: 3.5 }); }); if (d.special) { FX.box(ctx, L + w - 80, T + 10, 70, 22, 11); FX.ink(ctx, '#b04ae0', 2.5, INK); say(ctx, 'Special', L + w - 45, T + 21.5, { size: 13, width: 3 }); } }); say(ctx, 'Left and right arrows to choose, Enter to launch, Esc to go back', CX, H - 34, { size: 19 });
  }
  function result(ctx, s, v) { const win = s.phase === 'win'; ctx.fillStyle = win ? 'rgba(20,30,90,.5)' : 'rgba(50,6,40,.55)'; ctx.fillRect(v.x, v.y, v.w, v.h); say(ctx, win ? 'Mission complete!' : 'Ship destroyed', CX, 250, { size: 76, width: 20, color: win ? '#ffe27a' : '#ffb0a8', fit: 900 }); badge(ctx, CX, 344, s.rank); say(ctx, DATA.ranks[s.rank], CX, 396, { size: 26, color: '#ffe27a' }); say(ctx, `${s.kills} kills · Score ${s.score}`, CX, 434, { size: 24 }); say(ctx, win ? 'Press Enter to fly again' : 'Enter to retry, Esc to pick another ship', CX, 500, { size: 24, color: '#a8ecff' }); }

  function draw(ctx, s) {
    const v = FX.begin(ctx, W, H), fight = s.phase === 'play' || s.phase === 'lose' || s.phase === 'win'; if (!fight) prev = null; const k = s.shake > 0.5 && !v.calm && fight ? s.shake * 0.8 : 0; ctx.save(); ctx.translate((Math.random() - 0.5) * k, (Math.random() - 0.5) * k); space(ctx, s, v); if (fight && s.p) { react(s); field(ctx, s, v); } ctx.restore();
    if (!fight) { FX.vignette(ctx, 0.45, '#040824'); if (s.phase === 'title') title(ctx, v); else hangar(ctx, s, v); return; } FX.vignette(ctx, 0.4, '#040824'); hurt = Math.max(0, hurt - v.dt); if (hurt > 0) FX.vignette(ctx, Math.min(1, hurt * 2), '#ff2a4a'); if (s.phase === 'play') { hud(ctx, s, v); reticle(ctx, v); } else result(ctx, s, v);
  }
  /** Position on the battlefield for a point on the page. The aim marker is drawn there. */
  function toWorld(px, py) { const v = FX.view; aim = { x: v.x + px / window.innerWidth * v.w, y: v.y + py / window.innerHeight * v.h }; return aim; }

  return { draw, ship, text, drawShipIcon, toWorld };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
