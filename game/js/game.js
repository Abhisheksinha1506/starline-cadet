'use strict';
// Starline Cadet — browser shell.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = DATA.world.W; canvas.height = DATA.world.H;
  const s = SIM.create();
  s.sel = 0;
  const keys = {};
  const input = { mx: DATA.world.W / 2, my: DATA.world.H / 2 - 200, thrust: false, fire: false };

  const SHIP_KEYS = Object.keys(DATA.ships);

  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
    if (s.phase === 'title' && (k === 'enter')) { s.phase = 'select'; }
    else if (s.phase === 'select') {
      if (k === 'arrowleft' || k === 'a') s.sel = (s.sel + SHIP_KEYS.length - 1) % SHIP_KEYS.length;
      if (k === 'arrowright' || k === 'd') s.sel = (s.sel + 1) % SHIP_KEYS.length;
      if (k === 'enter') { s.shipKey = SHIP_KEYS[s.sel]; SIM.spawnPlayer(s, s.shipKey); s.phase = 'play'; }
      if (k === 'escape') s.phase = 'title';
    } else if (s.phase === 'win' || s.phase === 'lose') {
      if (k === 'enter') { if (s.phase === 'win') { s.phase = 'title'; } else { SIM.spawnPlayer(s, s.shipKey); s.phase = 'play'; } }
      if (k === 'escape') s.phase = 'select';
    }
  });
  addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    input.mx = (e.clientX - r.left) * (DATA.world.W / r.width);
    input.my = (e.clientY - r.top) * (DATA.world.H / r.height);
  });
  addEventListener('mousedown', () => { input.fire = true; });
  addEventListener('mouseup', () => { input.fire = false; });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'w' || e.key === ' ') input.thrust = true; });
  addEventListener('keyup', e => { if (e.key.toLowerCase() === 'w' || e.key === ' ') input.thrust = false; });

  function frame() {
    SIM.update(s, input);
    RENDER.draw(ctx, s);
    requestAnimationFrame(frame);
  }
  frame();
})();
