/* hud.js — the survey console: fuel/hull bars, credits, cargo, sol,
   objective ribbon, minimap star chart, and toast messages. */
(function () {
  'use strict';

  var fuelFill, fuelText, hullFill, hullText, creditsEl, cargoEl, solEl, chartedEl;
  var objectiveText, toastEl, scanReadout;
  var minimap, mctx;
  var toastTimer = null;
  var lowFuelWarned = false;

  function init() {
    fuelFill = document.getElementById('fuelFill');
    fuelText = document.getElementById('fuelText');
    hullFill = document.getElementById('hullFill');
    hullText = document.getElementById('hullText');
    creditsEl = document.getElementById('credits');
    cargoEl = document.getElementById('cargo');
    solEl = document.getElementById('sol');
    chartedEl = document.getElementById('charted');
    objectiveText = document.getElementById('objectiveText');
    toastEl = document.getElementById('toast');
    scanReadout = document.getElementById('scanReadout');
    minimap = document.getElementById('minimap');
    mctx = minimap.getContext('2d');
  }

  /** Refresh every HUD number from ship state. */
  function update(ship, sol) {
    fuelFill.style.width = Math.max(0, ship.fuel) + '%';
    fuelText.textContent = Math.round(ship.fuel);
    hullFill.style.width = Math.max(0, ship.hull) + '%';
    hullText.textContent = Math.round(ship.hull);
    creditsEl.textContent = ship.credits.toLocaleString('en-US');
    cargoEl.textContent = ship.cargo + ' t';
    solEl.textContent = sol;
    chartedEl.textContent = ship.charted + ' / ' + window.HeliosScan.missionTarget;
    if (ship.fuel < 20 && !lowFuelWarned) {
      lowFuelWarned = true;
      toast('LOW FUEL — find a depot or head home');
      window.HeliosAudio.alarm();
    }
    if (ship.fuel > 25) lowFuelWarned = false;
    if (ship.charted >= window.HeliosScan.missionTarget && !ship.won) {
      objectiveText.innerHTML = '<b>CHART COMPLETE</b> — return to HELIOS GATE and dock (E).';
    } else {
      objectiveText.innerHTML = 'Chart <b>' + ship.charted + ' / ' + window.HeliosScan.missionTarget +
        '</b> sites, then return to <b>HELIOS GATE</b>.';
    }
  }

  /** Big centre toast, fades after a few seconds. */
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2600);
  }

  /** One-line scanner readout under the log. */
  function readout(msg) { scanReadout.textContent = msg; }

  /** Draw the minimap: sites, beacon, depots and the ship. */
  function drawMinimap(chart, ship) {
    var W = minimap.width, H = minimap.height;
    var sx = W / chart.width, sy = H / chart.height;
    mctx.clearRect(0, 0, W, H);
    mctx.fillStyle = 'rgba(8, 18, 38, .9)';
    mctx.fillRect(0, 0, W, H);
    for (var i = 0; i < chart.sites.length; i++) {
      var s = chart.sites[i];
      var x = s.x * sx, y = s.y * sy;
      if (s.kind === 'beacon') {
        mctx.fillStyle = '#7fe3ff';
        mctx.beginPath(); mctx.arc(x, y, 4, 0, Math.PI * 2); mctx.fill();
        mctx.strokeStyle = '#7fe3ff'; mctx.lineWidth = 1;
        mctx.beginPath(); mctx.arc(x, y, 7, 0, Math.PI * 2); mctx.stroke();
      } else if (s.kind === 'depot') {
        mctx.fillStyle = '#8fffb0';
        mctx.fillRect(x - 3, y - 3, 6, 6);
      } else if (s.kind === 'anomaly') {
        mctx.fillStyle = s.scanned ? '#c9a0ff' : '#ff8fd8';
        mctx.beginPath(); mctx.moveTo(x, y - 4); mctx.lineTo(x + 4, y); mctx.lineTo(x, y + 4); mctx.lineTo(x - 4, y); mctx.closePath(); mctx.fill();
      } else {
        mctx.fillStyle = s.scanned ? (s.harvested ? '#5f8fb0' : '#ffe9a8') : '#ff9a3d';
        mctx.beginPath(); mctx.arc(x, y, s.scanned ? 3.5 : 3, 0, Math.PI * 2); mctx.fill();
      }
    }
    // Viewport rectangle.
    mctx.strokeStyle = 'rgba(127, 227, 255, .5)';
    mctx.lineWidth = 1;
    var vw = 1280 * sx, vh = 720 * sy;
    var cx = Math.max(0, Math.min(W - vw, ship.x * sx - vw / 2));
    var cy = Math.max(0, Math.min(H - vh, ship.y * sy - vh / 2));
    mctx.strokeRect(cx, cy, vw, vh);
    // The ship.
    mctx.fillStyle = '#ffffff';
    mctx.beginPath(); mctx.arc(ship.x * sx, ship.y * sy, 3, 0, Math.PI * 2); mctx.fill();
  }

  window.HeliosHud = {
    init: init, update: update, toast: toast, readout: readout, drawMinimap: drawMinimap
  };
})();
