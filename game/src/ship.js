/* ship.js — the survey vessel SSV Lantern: thrust-and-drift flight,
   fuel burn, hull, cargo hold, and its drawn silhouette. */
(function () {
  'use strict';

  var THRUST = 170;      // px/s^2
  var MAX_SPEED = 300;
  var DRAG = 0.18;       // per second, gentle drift
  var TURN = 3.4;        // rad/s
  var FUEL_BURN = 5.5;   // per second of thrust
  var BRAKE = 2.2;       // brake strength

  function createShip(chart) {
    return {
      x: 400, y: 1200, vx: 0, vy: 0, angle: 0,
      fuel: 100, hull: 100,
      credits: 0, cargo: 0,
      thrusting: false, turning: 0,
      charted: 0, harvested: 0,
      dead: false, won: false
    };
  }

  /** Step physics one frame. `input` is {thrust, turn, brake}. Returns fuel spent. */
  function updateShip(ship, input, dt) {
    if (ship.dead || ship.won) return 0;
    var spent = 0;
    ship.thrusting = false;
    ship.turning = input.turn;

    if (input.turn !== 0) ship.angle += input.turn * TURN * dt;

    if (input.thrust && ship.fuel > 0) {
      ship.vx += Math.cos(ship.angle) * THRUST * dt;
      ship.vy += Math.sin(ship.angle) * THRUST * dt;
      ship.fuel = Math.max(0, ship.fuel - FUEL_BURN * dt);
      spent = FUEL_BURN * dt;
      ship.thrusting = true;
      if (ship.fuel <= 0) window.HeliosAudio.alarm();
    }
    if (input.brake) {
      ship.vx *= Math.max(0, 1 - BRAKE * dt);
      ship.vy *= Math.max(0, 1 - BRAKE * dt);
    }
    // Gentle drag so the ship always drifts, never stops dead.
    ship.vx *= Math.max(0, 1 - DRAG * dt);
    ship.vy *= Math.max(0, 1 - DRAG * dt);
    var speed = Math.hypot(ship.vx, ship.vy);
    if (speed > MAX_SPEED) {
      ship.vx = ship.vx / speed * MAX_SPEED;
      ship.vy = ship.vy / speed * MAX_SPEED;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // Keep the ship inside the chart.
    var W = window.HeliosChart.worldWidth, H = window.HeliosChart.worldHeight;
    if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > W - 20) { ship.x = W - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > H - 20) { ship.y = H - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }
    return spent;
  }

  /** Draw the ship at world position, rotated to its heading. */
  function drawShip(ctx, ship, time) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Engine flame while thrusting.
    if (ship.thrusting) {
      var flick = 14 + Math.random() * 10;
      ctx.beginPath();
      ctx.moveTo(-13, -5);
      ctx.lineTo(-13 - flick, 0);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 170, 60, .9)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-13, -3);
      ctx.lineTo(-13 - flick * 0.55, 0);
      ctx.lineTo(-13, 3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 240, 170, .95)';
      ctx.fill();
    }
    // Hull: a long survey dart with swept wings.
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-8, -11);
    ctx.lineTo(-14, -5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 5);
    ctx.lineTo(-8, 11);
    ctx.closePath();
    ctx.fillStyle = '#dfe9f5';
    ctx.fill();
    ctx.strokeStyle = '#2fa8ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Cockpit glass.
    ctx.beginPath();
    ctx.arc(8, 0, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7fe3ff';
    ctx.fill();
    // Survey dish.
    ctx.beginPath();
    ctx.arc(-4, -9, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe9a8';
    ctx.fill();
    ctx.restore();

    // Soft glow ring so the ship reads at a glance.
    ctx.save();
    ctx.globalAlpha = 0.16 + 0.05 * Math.sin(time * 3);
    ctx.strokeStyle = '#7fe3ff';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  window.HeliosShip = {
    createShip: createShip, updateShip: updateShip, drawShip: drawShip,
    maxSpeed: MAX_SPEED
  };
})();
