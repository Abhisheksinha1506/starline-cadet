'use strict';
// Starline Cadet — canvas renderer.
// Deep-space combat: layered nebula, twinkling parallax stars, the
// Starline station, faction-painted fighters with engine trails, glowing
// ordnance, particle bursts, a detailed capital ship finale, and styled
// title / ship-select / results screens. Same draw(ctx, s) API.
const RENDER = (() => {
  const FACTION_COLORS = {
    starling:  { hull: '#dfe8f2', dark: '#8fa4bd', glow: '#6fc3ff', canopy: '#bfe9ff' },
    stormbolt: { hull: '#9aa8ba', dark: '#5c6b80', glow: '#ffb066', canopy: '#ffd9a8' },
    veyl:      { hull: '#cfe8dd', dark: '#7fae9c', glow: '#7dffd4', canopy: '#c8fff0' },
    talon:     { hull: '#f0dcb8', dark: '#a8845a', glow: '#ffb84d', canopy: '#ffe9b0' },
    rakh:      { hull: '#d8c8ee', dark: '#8a6ab0', glow: '#c89aff', canopy: '#e8d8ff' },
    serpent:   { hull: '#c8d8b8', dark: '#6a8a5a', glow: '#a8ff6a', canopy: '#e0ffc8' },
    palestar:  { hull: '#f5eeda', dark: '#c0a860', glow: '#ffe27a', canopy: '#fff6cc' },
    enemy:     { hull: '#c0786a', dark: '#6e4038', glow: '#ff8855', canopy: '#ffc0a8' },
  };

  function palette(key, tint) {
    const p = FACTION_COLORS[key] || FACTION_COLORS.enemy;
    if (!tint) return p;
    return { hull: tint, dark: shade(tint, -30), glow: tint, canopy: tint };
  }

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    const b = Math.max(0, Math.min(255, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // stylized fighter silhouette, nose = +x; detailed per-faction paint
  function ship(ctx, x, y, a, key, scale, tint) {
    const p = palette(key, tint);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(scale || 1, scale || 1);
    // engine glow (behind, -x)
    const fl = 4 + Math.random() * 3;
    const eg = ctx.createRadialGradient(-14, 0, 0, -14, 0, 10);
    eg.addColorStop(0, p.glow); eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(-14, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.glow;
    ctx.beginPath(); ctx.ellipse(-15 - fl * 0.4, 0, 4 + fl * 0.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    // wings (swept)
    ctx.fillStyle = p.dark;
    ctx.beginPath();
    ctx.moveTo(4, -2); ctx.lineTo(-10, -13); ctx.lineTo(-4, -4); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, 2); ctx.lineTo(-10, 13); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
    // fuselage
    const fg = ctx.createLinearGradient(0, -6, 0, 6);
    fg.addColorStop(0, p.hull); fg.addColorStop(0.5, shade(p.hull, -14)); fg.addColorStop(1, p.dark);
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(19, 0); ctx.lineTo(7, -5); ctx.lineTo(-11, -8); ctx.lineTo(-7, 0); ctx.lineTo(-11, 8); ctx.lineTo(7, 5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.8; ctx.stroke();
    // canopy
    ctx.fillStyle = p.canopy;
    ctx.beginPath(); ctx.ellipse(7, -1, 5, 2.6, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.ellipse(8, -1.8, 2.4, 1, -0.25, 0, Math.PI * 2); ctx.fill();
    // wing stripes / faction mark
    ctx.fillStyle = p.glow;
    ctx.fillRect(-6, -7.5, 8, 1.6); ctx.fillRect(-6, 5.9, 8, 1.6);
    ctx.restore();
  }

  function drawShipIcon(ctx, key, x, y, s) {
    ship(ctx, x, y, -Math.PI / 2, key, s);
  }

  function text(ctx, str, x, y, size, color, align) {
    ctx.fillStyle = color || '#cfe3ff'; ctx.font = `${size}px "Courier New",monospace`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // ---------- background ----------
  function drawSpace(ctx, s, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#030510'); g.addColorStop(0.6, '#070d1f'); g.addColorStop(1, '#0b1526');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // nebula clouds — two soft radial blobs drifting slowly
    for (let i = 0; i < 3; i++) {
      const nx = ((i * 421 + s.time * (0.12 + i * 0.05)) % (W + 400)) - 200;
      const ny = H * (0.2 + i * 0.28);
      const nr = 220 + i * 80;
      const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      const cols = [['90,60,180', 0.10], ['40,140,160', 0.08], ['180,60,120', 0.07]][i];
      ng.addColorStop(0, `rgba(${cols[0]},${cols[1]})`); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng; ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
    }
    // stars — wrapped tile field with twinkle and size by depth
    for (const st of s.stars) {
      const a = 0.25 + 0.75 * Math.abs(Math.sin(st.tw));
      for (const ox of [0, W * 2]) for (const oy of [-H / 2, H / 2]) {
        const px = st.x - W + ox, py = st.y - H / 2 + oy;
        if (px < 0 || px >= W || py < 0 || py >= H) continue;
        ctx.fillStyle = `rgba(210,230,255,${(a * st.z).toFixed(2)})`;
        const sz = st.z * 2.2;
        ctx.fillRect(px, py, sz, sz);
        if (st.z > 0.85) { // bright stars get a cross glint
          ctx.fillStyle = `rgba(210,230,255,${(a * 0.25).toFixed(2)})`;
          ctx.fillRect(px - sz * 2, py + sz * 0.4, sz * 5, 1);
          ctx.fillRect(px + sz * 0.4, py - sz * 2, 1, sz * 5);
        }
      }
    }
    // distant planet limb, bottom-right
    const pg = ctx.createRadialGradient(W - 60, H + 160, 40, W - 60, H + 160, 340);
    pg.addColorStop(0, 'rgba(70,110,190,0.35)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(W - 60, H + 160, 340, 0, Math.PI * 2); ctx.fill();
  }

  function drawStation(ctx, s, W) {
    const sx = W - 170, sy = 140;
    ctx.save(); ctx.translate(sx, sy);
    // ring
    ctx.strokeStyle = 'rgba(110,160,230,0.28)'; ctx.lineWidth = 34;
    ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,200,255,0.14)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.stroke();
    // rotating habitat segments
    ctx.save(); ctx.rotate(s.time * 0.002);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 ? 'rgba(140,190,255,0.35)' : 'rgba(90,140,220,0.25)';
      ctx.fillRect(86, -7, 20, 14);
      if (Math.floor(s.time / 30 + i) % 3 === 0) {
        ctx.fillStyle = 'rgba(255,220,140,0.8)'; ctx.fillRect(90, -2, 3, 4);
      }
    }
    ctx.restore();
    // core
    const cg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 26);
    cg.addColorStop(0, '#cfe2ff'); cg.addColorStop(1, '#4a6a9a');
    ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200,230,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawCapital(ctx, c, W, t) {
    ctx.save(); ctx.translate(c.x, c.y);
    // engine glow row
    for (let i = -4; i <= 4; i++) {
      const fl = 6 + Math.random() * 5;
      ctx.fillStyle = `rgba(255,${140 + (Math.random() * 60 | 0)},60,0.85)`;
      ctx.beginPath(); ctx.ellipse(i * 16, 42, 5, fl, 0, 0, Math.PI * 2); ctx.fill();
    }
    // hull — long capital silhouette
    const hg = ctx.createLinearGradient(0, -40, 0, 40);
    hg.addColorStop(0, '#7a8aa0'); hg.addColorStop(0.5, '#4a5a70'); hg.addColorStop(1, '#2c3850');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-110, 0); ctx.lineTo(-70, -26); ctx.lineTo(60, -34); ctx.lineTo(105, -10);
    ctx.lineTo(105, 10); ctx.lineTo(60, 34); ctx.lineTo(-70, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    // superstructure
    ctx.fillStyle = '#5c6c84';
    ctx.fillRect(-30, -52, 60, 30);
    ctx.fillRect(-14, -66, 28, 16);
    // bridge glow
    ctx.fillStyle = `rgba(120,200,255,${0.5 + 0.3 * Math.sin(t * 4)})`;
    ctx.fillRect(-24, -48, 48, 4);
    // turrets
    for (const tx of [-70, -20, 30, 80]) {
      ctx.fillStyle = '#39465c'; ctx.fillRect(tx - 4, -14, 8, 28);
      ctx.fillStyle = '#ff7755'; ctx.beginPath(); ctx.arc(tx, -16, 3, 0, Math.PI * 2); ctx.fill();
    }
    // running lights
    ctx.fillStyle = Math.floor(t * 2) % 2 ? '#ff4455' : '#552233';
    ctx.beginPath(); ctx.arc(-110, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#44ff88';
    ctx.beginPath(); ctx.arc(105, -10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // hp bar above
    const bw = 260;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(c.x - bw / 2 - 2, c.y - 92, bw + 4, 16);
    ctx.fillStyle = '#331111'; ctx.fillRect(c.x - bw / 2, c.y - 90, bw, 12);
    ctx.fillStyle = '#ff5544'; ctx.fillRect(c.x - bw / 2, c.y - 90, bw * Math.max(0, c.hp / c.max), 12);
    text(ctx, 'CAPITAL SHIP', c.x, c.y - 108, 12, '#ff9988');
  }

  function drawHUD(ctx, s, W, H) {
    // top-left mission panel
    ctx.fillStyle = 'rgba(6,12,24,0.72)'; ctx.fillRect(14, 14, 330, 56);
    ctx.strokeStyle = 'rgba(110,170,255,0.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(14.5, 14.5, 329, 55);
    text(ctx, DATA.texts.title, 26, 32, 14, '#8fb8ff', 'left');
    text(ctx, `${DATA.ranks[s.rank]}  ·  KILLS ${s.kills}  ·  SCORE ${s.score}`, 26, 52, 12, '#9fd0ff', 'left');
    if (s.rankFlash > 0) {
      s.rankFlash--;
      const pu = 0.7 + 0.3 * Math.sin(s.time * 0.3);
      ctx.globalAlpha = Math.min(1, s.rankFlash / 60) * pu;
      text(ctx, `★ PROMOTED: ${DATA.ranks[s.rank]} ★`, W / 2, 84, 24, '#ffd977');
      ctx.globalAlpha = 1;
    }
    // bottom-left hull panel
    const pd = s.p ? SIM.shipDef(s.p.ship) : null;
    ctx.fillStyle = 'rgba(6,12,24,0.72)'; ctx.fillRect(14, H - 52, 260, 38);
    ctx.strokeStyle = 'rgba(110,170,255,0.35)'; ctx.strokeRect(14.5, H - 51.5, 259, 37);
    ctx.fillStyle = '#14202e'; ctx.fillRect(24, H - 40, 200, 13);
    ctx.fillStyle = s.p && s.p.hp / s.p.maxHp > 0.3 ? '#4fc36b' : '#e05545';
    ctx.fillRect(25, H - 39, 198 * Math.max(0, (s.p ? s.p.hp : 0) / (s.p ? s.p.maxHp : 1)), 11);
    text(ctx, `${pd ? pd.name : ''}  ${s.p ? Math.ceil(s.p.hp) : 0}/${s.p ? s.p.maxHp : 0}`, 124, H - 33, 11, '#eaf4ff');
    // bottom-right mission hint
    text(ctx, DATA.texts.mission.split('.')[0], W - 16, H - 18, 11, '#7f96b8', 'right');
  }

  function draw(ctx, s) {
    const W = DATA.world.W, H = DATA.world.H;
    const shx = s.shake > 0.5 ? (Math.random() - 0.5) * s.shake : 0;
    const shy = s.shake > 0.5 ? (Math.random() - 0.5) * s.shake : 0;
    drawSpace(ctx, s, W, H);
    ctx.save(); ctx.translate(shx, shy);
    drawStation(ctx, s, W);

    if (s.phase === 'play' || s.phase === 'lose' || s.phase === 'win') {
      // capital ship
      if (s.capital) drawCapital(ctx, s.capital, W, s.time);
      // enemies — faction-tinted silhouettes with hit flash
      for (const e of s.enemies) {
        if (!e.alive && !(s.time - (e.deadAt || s.time) < 30)) continue;
        const alpha = e.alive ? 1 : Math.max(0, 1 - (s.time - (e.deadAt || s.time)) / 30);
        ctx.globalAlpha = alpha;
        if (e.flash > 0) {
          ctx.save(); ctx.shadowColor = '#ffddaa'; ctx.shadowBlur = 18;
          ship(ctx, e.x, e.y, e.a, e.ship, 0.9, '#ffd9a8');
          ctx.restore();
        } else {
          ship(ctx, e.x, e.y, e.a, e.ship, 0.9, '#c0786a');
        }
        ctx.globalAlpha = 1;
        // hp bar
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(e.x - 17, e.y - 27, 34, 5);
        ctx.fillStyle = '#cc5544'; ctx.fillRect(e.x - 16, e.y - 26, 32 * (e.hp / e.maxHp), 3);
        const fac = DATA.ships[e.ship] ? DATA.ships[e.ship].faction.split(' ')[0] : e.ship;
        text(ctx, fac, e.x, e.y + 25, 10, '#8899bb');
      }
      // player — invulnerability blink
      if (s.p && s.p.alive) {
        if (s.p.invuln <= 0 || Math.floor(s.time / 4) % 2 === 0) {
          ctx.save();
          if (s.p.invuln > 0) { ctx.globalAlpha = 0.6; }
          ship(ctx, s.p.x, s.p.y, s.p.a, s.p.ship, 1.15);
          ctx.restore();
        }
      }
      // bullets — player bolts cyan, enemy bolts orange-red, both glowing
      for (const b of s.bullets) {
        const col = b.friendly ? '#66ccff' : '#ff7755';
        ctx.fillStyle = b.friendly ? 'rgba(102,204,255,0.25)' : 'rgba(255,119,85,0.25)';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2); ctx.fill();
      }
      // particles
      for (const pt of s.parts) {
        ctx.globalAlpha = pt.life / pt.max;
        ctx.fillStyle = pt.c;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawHUD(ctx, s, W, H);
    }

    if (s.phase === 'title') drawTitle(ctx, s, W, H);
    if (s.phase === 'select') drawSelect(ctx, s, W, H);
    if (s.phase === 'win') drawEnd(ctx, s, W, H, true);
    if (s.phase === 'lose') drawEnd(ctx, s, W, H, false);
    ctx.restore();
  }

  function drawTitle(ctx, s, W, H) {
    ctx.fillStyle = 'rgba(3,5,12,0.55)'; ctx.fillRect(0, 0, W, H);
    // logo glow
    const lg = ctx.createRadialGradient(W / 2, H / 2 - 90, 10, W / 2, H / 2 - 90, 300);
    lg.addColorStop(0, 'rgba(110,170,255,0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
    text(ctx, DATA.texts.title, W / 2, H / 2 - 90, 44, '#e8f2ff');
    text(ctx, DATA.texts.sub, W / 2, H / 2 - 52, 16, '#7f96b8');
    // rank ladder preview
    const rx = W / 2 - 260, ry = H / 2 + 10;
    ctx.fillStyle = 'rgba(8,14,28,0.8)'; ctx.fillRect(rx, ry, 520, 74);
    ctx.strokeStyle = 'rgba(110,170,255,0.3)'; ctx.strokeRect(rx + 0.5, ry + 0.5, 519, 73);
    text(ctx, 'PROMOTION LADDER', rx + 16, ry + 18, 11, '#7f96b8', 'left');
    DATA.ranks.forEach((r, i) => {
      text(ctx, r, rx + 30 + i * 82, ry + 48, 11, i === 0 ? '#9fb8d8' : '#cfe0f5');
      ctx.fillStyle = '#22304a'; ctx.fillRect(rx + 20 + i * 82, ry + 56, 60, 3);
    });
    const pu = 0.65 + 0.35 * Math.sin(s.time * 0.08);
    ctx.globalAlpha = pu;
    text(ctx, 'ENTER — begin  ·  MOUSE aim · CLICK/SPACE fire · W thrust', W / 2, H / 2 + 130, 14, '#9fb8d8');
    ctx.globalAlpha = 1;
  }

  function drawSelect(ctx, s, W, H) {
    // dim starfield
    ctx.fillStyle = 'rgba(3,5,12,0.6)'; ctx.fillRect(0, 0, W, H);
    text(ctx, DATA.texts.select, W / 2, 52, 28, '#dceaff');
    const keys = Object.keys(DATA.ships);
    const per = 4, cw = 215, ch = 168, ox = W / 2 - (per * cw) / 2 + cw / 2, oy = 165;
    keys.forEach((k, i) => {
      const x = ox + (i % per) * cw, y = oy + Math.floor(i / per) * ch;
      const d = DATA.ships[k];
      const sel = s.sel === i;
      // card
      ctx.fillStyle = sel ? 'rgba(30,46,74,0.92)' : 'rgba(12,20,36,0.85)';
      ctx.fillRect(x - cw / 2 + 8, y - ch / 2 + 8, cw - 16, ch - 16);
      ctx.strokeStyle = sel ? '#ffd977' : '#2c3d5e'; ctx.lineWidth = sel ? 2.5 : 1;
      ctx.strokeRect(x - cw / 2 + 8.5, y - ch / 2 + 8.5, cw - 17, ch - 17);
      if (sel) {
        ctx.fillStyle = 'rgba(255,217,119,0.12)';
        ctx.fillRect(x - cw / 2 + 8, y - ch / 2 + 8, cw - 16, ch - 16);
      }
      // ship preview on dark pad
      ctx.fillStyle = 'rgba(5,9,18,0.9)';
      ctx.beginPath(); ctx.arc(x - 32, y - 22, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = sel ? 'rgba(255,217,119,0.5)' : 'rgba(110,170,255,0.2)';
      ctx.beginPath(); ctx.arc(x - 32, y - 22, 44, 0, Math.PI * 2); ctx.stroke();
      ship(ctx, x - 32, y - 22, -Math.PI / 2, k, 1.0);
      // text
      text(ctx, d.name, x + 38, y - 42, 16, sel ? '#ffd977' : '#cfe0f5', 'left');
      text(ctx, d.faction, x + 38, y - 24, 10, '#7f96b8', 'left');
      text(ctx, d.desc, x + 38, y - 8, 10, '#9fb8d8', 'left');
      // stat bars
      const stats = [['HP', d.hp / 140], ['SPD', d.speed / 5.4], ['DMG', d.dmg / 14]];
      stats.forEach(([lbl, v], j) => {
        const sy = y + 8 + j * 16;
        text(ctx, lbl, x + 8, sy + 5, 9, '#7f96b8', 'left');
        ctx.fillStyle = '#1c2942'; ctx.fillRect(x + 40, sy, 130, 8);
        ctx.fillStyle = j === 0 ? '#4fc36b' : j === 1 ? '#6fc3ff' : '#ff8855';
        ctx.fillRect(x + 40, sy, 130 * Math.min(1, v), 8);
      });
      if (d.special) text(ctx, '★ SPECIAL', x + 38, y + ch / 2 - 30, 10, '#ffd977', 'left');
    });
    const pu = 0.65 + 0.35 * Math.sin(s.time * 0.08);
    ctx.globalAlpha = pu;
    text(ctx, '← → choose   ENTER launch   ESC back', W / 2, H - 36, 14, '#9fb8d8');
    ctx.globalAlpha = 1;
  }

  function drawEnd(ctx, s, W, H, won) {
    ctx.fillStyle = won ? 'rgba(8,10,4,0.72)' : 'rgba(14,4,6,0.78)';
    ctx.fillRect(0, 0, W, H);
    if (won) {
      const lg = ctx.createRadialGradient(W / 2, H / 2 - 30, 10, W / 2, H / 2 - 30, 320);
      lg.addColorStop(0, 'rgba(255,217,119,0.3)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H);
      text(ctx, '★ ' + DATA.texts.win + ' ★', W / 2, H / 2 - 30, 26, '#ffd977');
      text(ctx, `Final score ${s.score} — ${DATA.ranks[s.rank]}`, W / 2, H / 2 + 12, 16, '#cfe0f5');
      text(ctx, 'ENTER — fly again', W / 2, H / 2 + 52, 14, '#9fb8d8');
    } else {
      text(ctx, DATA.texts.dead, W / 2, H / 2 - 24, 30, '#ff8877');
      text(ctx, `Killed ${s.kills} · score ${s.score} · reached ${DATA.ranks[s.rank]}`, W / 2, H / 2 + 18, 15, '#cfe0f5');
      text(ctx, 'ENTER — retry   ESC — menu', W / 2, H / 2 + 54, 14, '#9fb8d8');
    }
  }

  return { draw, ship, text, drawShipIcon };
})();
if (typeof module !== 'undefined') module.exports = RENDER;
