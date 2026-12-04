/* main.js — HELIOS DRIFT: game loop, camera, input, world rendering,
   mission states, and the demo states used for screenshots. */
(function () {
  'use strict';

  var canvas = document.getElementById('space');
  var ctx = canvas.getContext('2d');
  var VIEW_W = 1280, VIEW_H = 720;
  var SOL_SECONDS = 24;

  var chart = window.HeliosChart.buildChart();
  var ship = window.HeliosShip.createShip(chart);
  var state = 'title'; // title | playing | over
  var elapsed = 0;     // seconds since launch
  var sol = 1;
  var keys = {};
  var lastTime = 0;
  var hullCooldown = 0;
  var strandedTimer = 0;
  var scanCooldown = 0;
  var camera = { x: 0, y: 0 };

  var titleScreen = document.getElementById('titleScreen');
  var endScreen = document.getElementById('endScreen');
  var launchBtn = document.getElementById('launchBtn');
  var againBtn = document.getElementById('againBtn');

  // ------------------------------------------------------------ input

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(e.key) >= 0) e.preventDefault();
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ' && state === 'playing' && scanCooldown <= 0) {
      scanCooldown = 0.45;
      var msg = window.HeliosScan.scan(ship, chart.sites);
      window.HeliosHud.readout(msg);
      if (ship.charted >= window.HeliosScan.missionTarget && !ship.won) {
        window.HeliosHud.toast('CHART COMPLETE — return to HELIOS GATE');
      }
    }
    if ((e.key === 'e' || e.key === 'E') && state === 'playing') {
      window.HeliosHud.toast(window.HeliosScan.dock(ship, chart.sites));
      if (ship.won) endGame(true);
    }
    if ((e.key === 'm' || e.key === 'M')) {
      var muted = window.HeliosAudio.toggleMute();
      window.HeliosHud.toast(muted ? 'Sound off' : 'Sound on', 1200);
    }
    if ((e.key === 'r' || e.key === 'R') && state === 'over') restart();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  launchBtn.addEventListener('click', function () {
    window.HeliosAudio.ensureCtx();
    window.HeliosAudio.click();
    startGame();
  });
  againBtn.addEventListener('click', function () { restart(); });

  function startGame() {
    titleScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    state = 'playing';
    window.HeliosHud.readout('SCANNER IDLE — press SPACE to sweep');
  }

  function restart() {
    chart = window.HeliosChart.buildChart();
    ship = window.HeliosShip.createShip(chart);
    elapsed = 0; sol = 1; strandedTimer = 0; hullCooldown = 0;
    window.HeliosLog.init();
    window.HeliosHud.update(ship, sol);
    endScreen.classList.add('hidden');
    titleScreen.classList.add('hidden');
    state = 'playing';
  }

  function endGame(won) {
    state = 'over';
    window.HeliosAudio.thrustStop();
    var kicker = document.getElementById('endKicker');
    var title = document.getElementById('endTitle');
    var story = document.getElementById('endStory');
    var stats = document.getElementById('endStats');
    if (won) {
      kicker.textContent = 'SURVEY COMPLETE';
      title.textContent = 'CHART DELIVERED';
      story.textContent = 'The Lantern slides into HELIOS GATE with a full hold and a chart ' +
        'the guild has never seen. Eight sites, named and measured — the deep chart is open now, ' +
        'and every crew that follows will fly your lines.';
    } else if (ship.hull <= 0) {
      kicker.textContent = 'SHIP LOST';
      title.textContent = 'HULL BREACH';
      story.textContent = 'The Lantern came apart against the rock. The guild recovered the ' +
        'black box — your chart survives, even if the ship does not. Fly again, and fly wider.';
    } else {
      kicker.textContent = 'MISSION FAILED';
      title.textContent = 'OUT OF FUEL';
      story.textContent = 'The tanks ran dry in the dark between stars. A rescue tug is on its ' +
        'way, but the contract is void. Next time, mind the depots — and the burn.';
    }
    stats.innerHTML = 'Sites charted: <b>' + ship.charted + ' / ' + window.HeliosScan.missionTarget + '</b><br>' +
      'Sites harvested: <b>' + ship.harvested + '</b> &nbsp;·&nbsp; Cargo: <b>' + ship.cargo + ' t</b><br>' +
      'Credits earned: <b>' + ship.credits.toLocaleString('en-US') + '</b> &nbsp;·&nbsp; Sols flown: <b>' + sol + '</b>';
    endScreen.classList.remove('hidden');
  }

  // ------------------------------------------------------------ update

  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt;
    sol = 1 + Math.floor(elapsed / SOL_SECONDS);
    if (scanCooldown > 0) scanCooldown -= dt;
    if (hullCooldown > 0) hullCooldown -= dt;

    var input = {
      thrust: !!(keys['w'] || keys['arrowup']),
      turn: (keys['a'] || keys['arrowleft'] ? -1 : 0) + (keys['d'] || keys['arrowright'] ? 1 : 0),
      brake: !!(keys['s'] || keys['arrowdown'])
    };
    window.HeliosShip.updateShip(ship, input, dt);

    if (ship.thrusting) {
      window.HeliosAudio.thrustStart();
      var bx = ship.x - Math.cos(ship.angle) * 14;
      var by = ship.y - Math.sin(ship.angle) * 14;
      window.HeliosParticles.thrust(bx, by, ship.angle);
    } else {
      window.HeliosAudio.thrustStop();
    }

    // Bumping a planet or station costs hull.
    for (var i = 0; i < chart.sites.length; i++) {
      var s = chart.sites[i];
      if (s.kind !== 'planet' && s.kind !== 'station') continue;
      var d = window.HeliosScan.distTo(ship, s);
      var minD = s.radius + 14;
      if (d < minD) {
        var nx = (ship.x - s.x) / (d || 1), ny = (ship.y - s.y) / (d || 1);
        ship.x = s.x + nx * minD; ship.y = s.y + ny * minD;
        var into = ship.vx * nx + ship.vy * ny;
        if (into < 0) { ship.vx -= 1.6 * into * nx; ship.vy -= 1.6 * into * ny; }
        if (hullCooldown <= 0) {
          hullCooldown = 0.6;
          ship.hull = Math.max(0, ship.hull - 7);
          window.HeliosAudio.alarm();
          window.HeliosHud.toast('HULL IMPACT — ' + Math.round(ship.hull) + '% integrity left');
          if (ship.hull <= 0) { endGame(false); return; }
        }
      }
    }

    // Stranded: out of fuel and barely drifting.
    if (ship.fuel <= 0) {
      var speed = Math.hypot(ship.vx, ship.vy);
      if (speed < 8) {
        strandedTimer += dt;
        if (strandedTimer > 2.5) { endGame(false); return; }
      } else strandedTimer = 0;
    } else strandedTimer = 0;

    window.HeliosParticles.update(dt);
    window.HeliosHud.update(ship, sol);

    // Camera follows the ship, clamped to the chart.
    camera.x = Math.max(0, Math.min(chart.width - VIEW_W, ship.x - VIEW_W / 2));
    camera.y = Math.max(0, Math.min(chart.height - VIEW_H, ship.y - VIEW_H / 2));
  }

  // ------------------------------------------------------------ drawing

  function drawBackground() {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Nebulae, parallax 0.25.
    for (var i = 0; i < chart.nebulae.length; i++) {
      var n = chart.nebulae[i];
      var spanX = chart.width + 600, spanY = chart.height + 600;
      var nx = (((n.x - camera.x * 0.25) % spanX) + spanX) % spanX - 300;
      var ny = (((n.y - camera.y * 0.25) % spanY) + spanY) % spanY - 300;
      var g = ctx.createRadialGradient(nx, ny, 0, nx, ny, n.r);
      g.addColorStop(0, 'hsla(' + n.hue + ', 70%, 40%, .16)');
      g.addColorStop(1, 'hsla(' + n.hue + ', 70%, 40%, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(nx - n.r, ny - n.r, n.r * 2, n.r * 2);
    }
    // Stars, parallax 0.5.
    for (var j = 0; j < chart.stars.length; j++) {
      var st = chart.stars[j];
      var sx = st.x - camera.x * 0.5, sy = st.y - camera.y * 0.5;
      if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
      var tw = 0.55 + 0.45 * Math.sin(elapsed * 1.7 + st.tw);
      ctx.globalAlpha = tw;
      ctx.fillStyle = st.warm ? '#ffe9c4' : '#cfe8ff';
      ctx.fillRect(sx, sy, st.r, st.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(s, time) {
    var x = s.x - camera.x, y = s.y - camera.y;
    if (x < -s.radius - 90 || x > VIEW_W + s.radius + 90 || y < -s.radius - 90 || y > VIEW_H + s.radius + 90) return;
    // Ring.
    if (s.ring) {
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.42);
      ctx.strokeStyle = 'hsla(' + s.hue + ', 45%, 75%, .55)';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, s.radius * 1.7, s.radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    var g = ctx.createRadialGradient(x - s.radius * 0.35, y - s.radius * 0.4, s.radius * 0.1, x, y, s.radius);
    g.addColorStop(0, 'hsl(' + s.hue + ', 65%, 62%)');
    g.addColorStop(0.55, 'hsl(' + s.hue + ', 55%, 38%)');
    g.addColorStop(1, 'hsl(' + s.hue + ', 60%, 16%)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, s.radius, 0, Math.PI * 2); ctx.fill();
    // Surface bands.
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, s.radius, 0, Math.PI * 2); ctx.clip();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = 'hsl(' + ((s.hue + 40) % 360) + ', 60%, 55%)';
    ctx.fillRect(x - s.radius, y - s.radius * 0.3, s.radius * 2, s.radius * 0.28);
    ctx.fillRect(x - s.radius, y + s.radius * 0.35, s.radius * 2, s.radius * 0.2);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x + s.radius * 0.3, y - s.radius * 0.5, s.radius * 0.4, s.radius * 0.16, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Moons.
    for (var m = 0; m < s.moons; m++) {
      var ma = time * 0.25 * (m + 1) + m * 2.1;
      var mx = x + Math.cos(ma) * (s.radius + 26 + m * 14);
      var my = y + Math.sin(ma) * (s.radius + 26 + m * 14) * 0.6;
      ctx.fillStyle = '#b8c8dc';
      ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.fill();
    }
    drawSiteLabel(s, x, y);
  }

  function drawStation(s, time) {
    var x = s.x - camera.x, y = s.y - camera.y;
    if (x < -120 || x > VIEW_W + 120 || y < -120 || y > VIEW_H + 120) return;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.sin(time * 0.2) * 0.08);
    ctx.fillStyle = '#8a94a6';
    ctx.fillRect(-26, -8, 52, 16);
    ctx.fillStyle = '#5d6a7d';
    ctx.fillRect(-10, -14, 20, 28);
    ctx.fillStyle = '#2b6ea8';
    ctx.fillRect(-34, -20, 10, 40);
    ctx.fillRect(24, -20, 10, 40);
    ctx.fillStyle = (Math.floor(time * 2) % 2 === 0) ? '#ff5a4d' : '#7a1d16';
    ctx.beginPath(); ctx.arc(30, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(140, 200, 255, .5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-26, -8, 52, 16);
    ctx.restore();
    drawSiteLabel(s, x, y);
  }

  function drawAnomaly(s, time) {
    var x = s.x - camera.x, y = s.y - camera.y;
    if (x < -120 || x > VIEW_W + 120 || y < -120 || y > VIEW_H + 120) return;
    var pulse = 1 + 0.25 * Math.sin(time * 2.4);
    var g = ctx.createRadialGradient(x, y, 0, x, y, 60 * pulse);
    g.addColorStop(0, 'rgba(255, 143, 216, .5)');
    g.addColorStop(1, 'rgba(255, 143, 216, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 70, y - 70, 140, 140);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(time * 0.6);
    ctx.strokeStyle = '#ff8fd8'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -22 * pulse); ctx.lineTo(16 * pulse, 0); ctx.lineTo(0, 22 * pulse); ctx.lineTo(-16 * pulse, 0);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(255, 143, 216, .85)';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawSiteLabel(s, x, y);
  }

  function drawDepot(s, time) {
    var x = s.x - camera.x, y = s.y - camera.y;
    if (x < -120 || x > VIEW_W + 120 || y < -120 || y > VIEW_H + 120) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#8fffb0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#1d5c33';
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8fffb0';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('F', 0, 1);
    ctx.restore();
    drawSiteLabel(s, x, y);
  }

  function drawBeacon(s, time) {
    var x = s.x - camera.x, y = s.y - camera.y;
    if (x < -140 || x > VIEW_W + 140 || y < -140 || y > VIEW_H + 140) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, 90);
    g.addColorStop(0, 'rgba(127, 227, 255, .35)');
    g.addColorStop(1, 'rgba(127, 227, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 90, y - 90, 180, 180);
    ctx.save();
    ctx.translate(x, y); ctx.rotate(time * 0.5);
    ctx.strokeStyle = '#7fe3ff'; ctx.lineWidth = 2;
    ctx.setLineDash([14, 9]);
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.fillStyle = '#eaf6ff';
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2fa8ff';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    drawSiteLabel(s, x, y);
  }

  function drawSiteLabel(s, x, y) {
    var d = Math.hypot(ship.x - s.x, ship.y - s.y);
    ctx.font = 'bold 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    var label = s.name;
    if (s.kind === 'planet' || s.kind === 'station' || s.kind === 'anomaly') {
      if (s.scanned) label += s.harvested ? ' ✓' : ' ◈';
      else if (d < 620) label += ' ?';
    }
    ctx.fillStyle = s.scanned ? 'rgba(255, 233, 168, .95)' : 'rgba(207, 232, 255, .85)';
    ctx.fillText(label, x, y - s.radius - 10);
    if (d < 620 && (s.kind === 'planet' || s.kind === 'station' || s.kind === 'anomaly')) {
      ctx.font = '11px "Segoe UI", sans-serif';
      ctx.fillStyle = 'rgba(127, 227, 255, .8)';
      var res = window.HeliosChart.resources[s.resource];
      ctx.fillText(s.scanned ? res.name + ' · ' + s.amount + ' ' + res.unit : 'UNCHARTED — press SPACE to scan', x, y - s.radius + 24);
    }
  }

  function drawWorld(time) {
    // Background and sites draw in screen space (each subtracts the camera itself).
    drawBackground();
    for (var i = 0; i < chart.sites.length; i++) {
      var s = chart.sites[i];
      if (s.kind === 'planet') drawPlanet(s, time);
      else if (s.kind === 'station') drawStation(s, time);
      else if (s.kind === 'anomaly') drawAnomaly(s, time);
      else if (s.kind === 'depot') drawDepot(s, time);
      else if (s.kind === 'beacon') drawBeacon(s, time);
    }
    // Particles and the ship live in world space.
    ctx.save();
    ctx.translate(-camera.x, -camera.y);
    window.HeliosParticles.draw(ctx);
    window.HeliosShip.drawShip(ctx, ship, time);
    ctx.restore();
    // Scan range hint while the scanner is warm.
    if (scanCooldown > 0.25) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#7fe3ff';
      ctx.setLineDash([6, 8]);
      ctx.beginPath(); ctx.arc(ship.x - camera.x, ship.y - camera.y, window.HeliosScan.scanRange, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ loop

  function frame(t) {
    var dt = Math.min(0.05, (t - lastTime) / 1000 || 0.016);
    lastTime = t;
    update(dt);
    drawWorld(t / 1000);
    if (state !== 'title') window.HeliosHud.drawMinimap(chart, ship);
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------ demo states for screenshots

  /** ?demo=mid — a mid-flight state: 4 sites charted, log full, ship near a planet. */
  function applyDemoMid() {
    var picks = [0, 1, 2, 6]; // three planets + first station, by chart order
    var total = 0, cargo = 0;
    for (var i = 0; i < picks.length; i++) {
      var s = chart.sites[picks[i] + 1]; // +1 skips the beacon
      if (!s) continue;
      s.scanned = true;
      var res = window.HeliosChart.resources[s.resource];
      var payout = res.value * (s.kind === 'anomaly' ? 2 : 1);
      ship.charted++;
      ship.credits += payout;
      total += payout;
      window.HeliosLog.addEntry(s, payout);
    }
    // One harvest already done, for a cargo figure.
    var h = chart.sites[1];
    if (h && !h.harvested) {
      h.harvested = true;
      ship.harvested++;
      ship.cargo += h.amount;
      ship.credits += h.amount * 10;
      window.HeliosLog.addHarvest(h, h.amount * 10);
    }
    ship.fuel = 62;
    ship.x = chart.sites[2].x + 260;
    ship.y = chart.sites[2].y - 60;
    ship.vx = 120; ship.vy = 30;
    ship.angle = 0.4;
    elapsed = 3 * SOL_SECONDS + 8;
    sol = 4;
    window.HeliosHud.readout('SCANNER: THALASSA charted — Xenocrystals signature, +120 cr.');
    window.HeliosHud.toast('DISCOVERY: THALASSA charted', 3200);
  }

  /** ?demo=end — the mission-complete screen with final stats. */
  function applyDemoEnd() {
    applyDemoMid();
    ship.charted = 8;
    ship.credits = 2140;
    ship.cargo = 31;
    ship.harvested = 5;
    ship.fuel = 34;
    ship.x = 420; ship.y = 1200;
    ship.won = true;
    window.HeliosHud.update(ship, sol);
    endGame(true);
  }

  // ------------------------------------------------------------ boot

  window.HeliosLog.init();
  window.HeliosHud.init();
  window.HeliosHud.update(ship, sol);

  var params = new URLSearchParams(window.location.search);
  var demo = params.get('demo');
  if (demo === 'mid') {
    startGame();
    applyDemoMid();
  } else if (demo === 'end') {
    startGame();
    applyDemoEnd();
  }

  window.__helios = { getShip: function () { return ship; }, getChart: function () { return chart; }, getState: function () { return state; } };
  requestAnimationFrame(frame);
})();
