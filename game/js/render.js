'use strict';
// Starline Cadet — canvas renderer.
const RENDER = (() => {
  function ship(ctx, x, y, a, key, scale, tint) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(scale || 1, scale || 1);
    // stylized fighter silhouette, nose = +x
    ctx.fillStyle = tint || '#cfd8e3';
    ctx.beginPath();
    ctx.moveTo(18, 0); ctx.lineTo(6, -5); ctx.lineTo(-12, -9); ctx.lineTo(-8, 0); ctx.lineTo(-12, 9); ctx.lineTo(6, 5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = tint ? '#4a5568' : '#7f8ea3';
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(2, -3); ctx.lineTo(-4, 0); ctx.lineTo(2, 3); ctx.closePath(); ctx.fill();
    // engine glow
    ctx.fillStyle = 'rgba(120,200,255,0.9)';
    ctx.beginPath(); ctx.arc(-13, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawShipIcon(ctx, key, x, y, s) {
    const old = ctx; ship(ctx, x, y, -Math.PI / 2, key, s);
  }

  function text(ctx, str, x, y, size, color, align) {
    ctx.fillStyle = color || '#cfe3ff'; ctx.font = `${size}px "Courier New",monospace`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function draw(ctx, s) {
    const W = DATA.world.W, H = DATA.world.H;
    ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H);
    const shx = s.shake > 0.5 ? (Math.random() - 0.5) * s.shake : 0;
    const shy = s.shake > 0.5 ? (Math.random() - 0.5) * s.shake : 0;
    ctx.save(); ctx.translate(shx, shy);
    // stars
    for (const st of s.stars) {
      const a = 0.3 + 0.7 * Math.abs(Math.sin(st.tw));
      const sx = st.x - W, sy = st.y - H / 2;
      ctx.fillStyle = `rgba(200,220,255,${a * st.z})`;
      const sz = st.z * 2;
      for (const ox of [0, W * 2]) for (const oy of [-H / 2, H / 2]) {
        const px = sx + ox, py = sy + oy;
        if (px >= 0 && px < W && py >= 0 && py < H) ctx.fillRect(px, py, sz, sz);
      }
    }
    // Starline station ring (decor)
    ctx.strokeStyle = 'rgba(90,140,220,0.25)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.arc(W - 160, 130, 90, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(140,190,255,0.15)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(W - 160, 130, 108, 0, Math.PI * 2); ctx.stroke();

    if (s.phase === 'play' || s.phase === 'lose' || s.phase === 'win') {
      // capital ship
      if (s.capital) {
        const c = s.capital;
        ctx.fillStyle = '#5a6a80';
        ctx.fillRect(c.x - 90, c.y - 18, 180, 36);
        ctx.fillStyle = '#7888a0'; ctx.fillRect(c.x - 60, c.y - 30, 120, 60);
        ctx.fillStyle = '#3d4a5e'; ctx.fillRect(c.x - 30, c.y - 44, 60, 88);
        if (Math.floor(s.time / 10) % 2) { ctx.fillStyle = '#ff5544'; ctx.fillRect(c.x - 4, c.y + 40, 8, 12); }
        text(ctx, `CAPITAL SHIP ${Math.max(0, Math.ceil(c.hp))}`, c.x, c.y - 60, 13, '#ff9988');
      }
      // enemies
      for (const e of s.enemies) {
        if (!e.alive) continue;
        const ed = SIM.shipDef(e.ship === 'duskborn' ? 'stormbolt' : e.ship);
        ctx.globalAlpha = 0.55;
        ship(ctx, e.x, e.y, e.a, e.ship, 0.9, '#c0786a');
        ctx.globalAlpha = 1;
        if (e.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(e.x, e.y, 14, 0, 7); ctx.fill(); }
        // hp bar
        ctx.fillStyle = '#331111'; ctx.fillRect(e.x - 16, e.y - 26, 32, 4);
        ctx.fillStyle = '#cc5544'; ctx.fillRect(e.x - 16, e.y - 26, 32 * (e.hp / e.maxHp), 4);
        text(ctx, DATA.ships[e.ship] ? DATA.ships[e.ship].faction.split(' ')[0] : e.ship, e.x, e.y + 24, 10, '#8899bb');
      }
      // player
      if (s.p && s.p.alive) {
        if (s.p.invuln <= 0 || Math.floor(s.time / 4) % 2 === 0)
          ship(ctx, s.p.x, s.p.y, s.p.a, s.p.ship, 1.1);
      }
      // bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.friendly ? '#66ccff' : '#ff7755';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      }
      // particles
      for (const pt of s.parts) {
        ctx.globalAlpha = pt.life / pt.max;
        ctx.fillStyle = pt.c; ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;
      // HUD
      const pd = s.p ? SIM.shipDef(s.p.ship) : null;
      text(ctx, `${DATA.texts.title}`, 16, 18, 14, '#8fb8ff', 'left');
      text(ctx, `${DATA.ranks[SIM.rankOf ? s.rank : 0]}  ·  KILLS ${s.kills}  ·  SCORE ${s.score}`, 16, 38, 13, '#9fd0ff', 'left');
      if (s.rankFlash > 0) { s.rankFlash--; text(ctx, `PROMOTED: ${DATA.ranks[s.rank]}`, W / 2, 90, 22, '#ffd977'); }
      // hp bar bottom-left
      ctx.fillStyle = '#14202e'; ctx.fillRect(16, H - 34, 200, 14);
      ctx.fillStyle = s.p && s.p.hp / s.p.maxHp > 0.3 ? '#4fc36b' : '#e05545';
      ctx.fillRect(17, H - 33, 198 * Math.max(0, (s.p ? s.p.hp : 0) / (s.p ? s.p.maxHp : 1)), 12);
      text(ctx, `${pd ? pd.name : ''} ${s.p ? Math.ceil(s.p.hp) : 0}/${s.p ? s.p.maxHp : 0}`, 116, H - 27, 11, '#eaf4ff');
      // mission text top-right
      text(ctx, DATA.texts.mission.split('.')[0], W - 16, 18, 11, '#7f96b8', 'right');
    }

    if (s.phase === 'title') {
      text(ctx, DATA.texts.title, W / 2, H / 2 - 90, 34, '#dceaff');
      text(ctx, DATA.texts.sub, W / 2, H / 2 - 55, 14, '#7f96b8');
      text(ctx, 'ENTER — begin  ·  A/D or arrows select ship later', W / 2, H / 2 + 40, 14, '#9fb8d8');
    }
    if (s.phase === 'select') {
      text(ctx, DATA.texts.select, W / 2, 50, 26, '#dceaff');
      const keys = Object.keys(DATA.ships);
      const per = 4, cw = 220, ch = 150, ox = W / 2 - (per * cw) / 2 + cw / 2, oy = 160;
      keys.forEach((k, i) => {
        const x = ox + (i % per) * cw, y = oy + Math.floor(i / per) * ch;
        const d = DATA.ships[k];
        const sel = s.sel === i;
        ctx.strokeStyle = sel ? '#ffd977' : '#33455e'; ctx.lineWidth = sel ? 3 : 1;
        ctx.strokeRect(x - cw / 2 + 8, y - ch / 2 + 8, cw - 16, ch - 16);
        ship(ctx, x - 40, y - 20, -Math.PI / 2, k, 0.8);
        text(ctx, d.name, x + 40, y - 30, 15, sel ? '#ffd977' : '#cfe0f5', 'left');
        text(ctx, d.faction, x + 40, y - 10, 11, '#7f96b8', 'left');
        text(ctx, `HP ${d.hp}  SPD ${d.speed.toFixed(1)}  DMG ${d.dmg}`, x + 40, y + 12, 11, '#9fb8d8', 'left');
        if (d.special) text(ctx, '★ SPECIAL', x + 40, y + 32, 11, '#ffd977', 'left');
      });
      text(ctx, '← → choose   ENTER launch   ESC back', W / 2, H - 40, 14, '#9fb8d8');
    }
    if (s.phase === 'win') {
      text(ctx, '★ ' + DATA.texts.win + ' ★', W / 2, H / 2 - 30, 24, '#ffd977');
      text(ctx, `Final score ${s.score} — ${DATA.ranks[s.rank]}`, W / 2, H / 2 + 10, 16, '#cfe0f5');
      text(ctx, 'ENTER — fly again', W / 2, H / 2 + 50, 14, '#9fb8d8');
    }
    if (s.phase === 'lose') {
      text(ctx, DATA.texts.dead, W / 2, H / 2 - 20, 28, '#ff8877');
      text(ctx, `Killed ${s.kills} · score ${s.score} · reached ${DATA.ranks[s.rank]}`, W / 2, H / 2 + 20, 15, '#cfe0f5');
      text(ctx, 'ENTER — retry   ESC — menu', W / 2, H / 2 + 55, 14, '#9fb8d8');
    }
    ctx.restore();
  }

  return { draw, ship, text, drawShipIcon };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
