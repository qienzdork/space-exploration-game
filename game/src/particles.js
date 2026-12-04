/* particles.js — thrust exhaust, discovery bursts and drifting dust.
   One pool, no allocation in the hot loop. */
(function () {
  'use strict';

  var MAX = 420;
  var parts = [];
  for (var i = 0; i < MAX; i++) parts.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff' });
  var cursor = 0;

  function spawn(x, y, vx, vy, life, size, color) {
    var p = parts[cursor];
    cursor = (cursor + 1) % MAX;
    p.alive = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = life; p.size = size; p.color = color;
  }

  /** Exhaust plume behind the ship while it thrusts. */
  function thrust(x, y, angle) {
    var back = angle + Math.PI;
    for (var i = 0; i < 3; i++) {
      var spread = (Math.random() - 0.5) * 0.9;
      var sp = 90 + Math.random() * 90;
      spawn(x, y,
        Math.cos(back + spread) * sp, Math.sin(back + spread) * sp,
        0.35 + Math.random() * 0.25, 2 + Math.random() * 2.5,
        Math.random() < 0.5 ? '#ffb347' : '#7fe3ff');
    }
  }

  /** Golden burst when a site is charted or harvested. */
  function burst(x, y, color) {
    for (var i = 0; i < 46; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 40 + Math.random() * 190;
      spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp,
        0.6 + Math.random() * 0.7, 1.5 + Math.random() * 2.5, color || '#ffe9a8');
    }
  }

  /** Expanding scan ring. Stored as a particle with negative size trick: use a separate list. */
  var rings = [];
  function scanRing(x, y) {
    rings.push({ x: x, y: y, r: 12, alpha: 0.9 });
    if (rings.length > 6) rings.shift();
  }

  function update(dt) {
    for (var i = 0; i < MAX; i++) {
      var p = parts[i];
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= (1 - 1.6 * dt); p.vy *= (1 - 1.6 * dt);
    }
    for (var j = rings.length - 1; j >= 0; j--) {
      var r = rings[j];
      r.r += 620 * dt; r.alpha -= 1.4 * dt;
      if (r.alpha <= 0 || r.r > 420) rings.splice(j, 1);
    }
  }

  function draw(ctx) {
    for (var i = 0; i < MAX; i++) {
      var p = parts[i];
      if (!p.alive) continue;
      var a = p.life / p.maxLife;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (var j = 0; j < rings.length; j++) {
      var r = rings[j];
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.strokeStyle = '#7fe3ff';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  window.HeliosParticles = {
    thrust: thrust, burst: burst, scanRing: scanRing, update: update, draw: draw
  };
})();
