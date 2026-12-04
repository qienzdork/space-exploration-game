/* scan.js — the survey scanner: sweep for nearby sites, chart them,
   dock to harvest cargo, refuel at depots, and return home to win. */
(function () {
  'use strict';

  var SCAN_RANGE = 340;
  var SCAN_COST = 2;       // fuel per sweep
  var DOCK_RANGE = 90;     // must be this close to dock
  var MISSION_TARGET = 8;  // sites to chart before heading home

  /** Distance between ship and site. */
  function distTo(ship, site) { return Math.hypot(ship.x - site.x, ship.y - site.y); }

  /** Nearest uncharted site within scan range, or null. */
  function nearestUncharted(ship, sites) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < sites.length; i++) {
      var s = sites[i];
      if (s.scanned || s.kind === 'beacon' || s.kind === 'depot') continue;
      var d = distTo(ship, s);
      if (d < SCAN_RANGE && d < bestD) { best = s; bestD = d; }
    }
    return best;
  }

  /** Nearest site of any kind within dock range. */
  function nearestDockable(ship, sites) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < sites.length; i++) {
      var d = distTo(ship, sites[i]);
      if (d < DOCK_RANGE && d < bestD) { best = sites[i]; bestD = d; }
    }
    return best;
  }

  /** Run a scan sweep. Returns a message for the readout, or null when nothing is in range. */
  function scan(ship, sites) {
    if (ship.fuel < SCAN_COST) return 'SCANNER: not enough fuel to sweep.';
    ship.fuel = Math.max(0, ship.fuel - SCAN_COST);
    window.HeliosParticles.scanRing(ship.x, ship.y);
    window.HeliosAudio.scanPing();
    var target = nearestUncharted(ship, sites);
    if (!target) {
      var any = nearestDockable(ship, sites);
      if (any && any.scanned) return 'SCANNER: ' + any.name.toUpperCase() + ' already charted — press E to dock.';
      return 'SCANNER: sweep complete — nothing uncharted within ' + SCAN_RANGE + 'm.';
    }
    target.scanned = true;
    ship.charted++;
    var res = window.HeliosChart.resources[target.resource];
    var payout = res.value;
    if (target.kind === 'anomaly') payout *= 2; // anomalies pay double
    ship.credits += payout;
    window.HeliosParticles.burst(target.x, target.y);
    window.HeliosAudio.discovery();
    window.HeliosLog.addEntry(target, payout);
    return 'SCANNER: ' + target.name.toUpperCase() + ' charted — ' + res.name + ' signature, +' + payout + ' cr.';
  }

  /** Dock at the nearest site in range. Returns a toast message. */
  function dock(ship, sites) {
    var target = nearestDockable(ship, sites);
    if (!target) return 'No site in docking range — fly closer (within 90m).';
    if (target.kind === 'beacon') {
      if (ship.charted >= MISSION_TARGET) {
        ship.won = true;
        return 'HELIOS GATE acknowledges the survey. Chart delivered.';
      }
      return 'HELIOS GATE: chart ' + (MISSION_TARGET - ship.charted) + ' more site(s) before docking home.';
    }
    if (target.kind === 'depot') {
      if (ship.fuel >= 99.5) return target.name + ': tanks already full.';
      ship.fuel = 100;
      window.HeliosAudio.dock();
      window.HeliosParticles.burst(ship.x, ship.y, '#7fe3ff');
      window.HeliosLog.addNote(target.name + ' refuelled the Lantern — tanks full, no charge. Guild perk.');
      return target.name + ': tanks refilled to 100. Fly far.';
    }
    if (!target.scanned) return target.name + ' is uncharted — scan it first (SPACE).';
    if (target.harvested) return target.name + ' already harvested — nothing left to take.';
    target.harvested = true;
    ship.harvested++;
    var res = window.HeliosChart.resources[target.resource];
    var payout = res.value + target.amount * 10;
    ship.credits += payout;
    ship.cargo += target.amount;
    window.HeliosAudio.dock();
    window.HeliosParticles.burst(target.x, target.y, '#8fffb0');
    window.HeliosLog.addHarvest(target, payout);
    return 'Docked at ' + target.name + ': +' + target.amount + ' t ' + res.name + ', +' + payout + ' cr.';
  }

  window.HeliosScan = {
    scan: scan, dock: dock,
    nearestUncharted: nearestUncharted, nearestDockable: nearestDockable,
    distTo: distTo,
    scanRange: SCAN_RANGE, dockRange: DOCK_RANGE, missionTarget: MISSION_TARGET
  };
})();
