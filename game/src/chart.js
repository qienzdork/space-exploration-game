/* chart.js — builds Sector K-77: the home beacon, planets, derelict
   stations, anomalies and fuel depots the survey ship can reach.
   One fixed seed, so the chart is identical on every flight. */
(function () {
  'use strict';

  var WORLD_W = 3600;
  var WORLD_H = 2400;
  var SEED = 20261204;

  var PLANET_NAMES = ['Vireo', 'Kestrel Minor', 'Thalassa', 'Ibnara', 'Pelagia', 'Orun', 'Sable-9', 'Merrow'];
  var PLANET_HUES = [18, 200, 150, 280, 45, 340, 210, 95]; // each planet's palette
  var STATION_NAMES = ['Derelict SSV Cormorant', 'Wreck of the Barge Halcyon'];
  var ANOMALY_NAMES = ['The Whisper Signal', 'Gravitic Knot', 'The Glass Reef'];

  var RESOURCES = {
    helium:   { name: 'Helium-3',    unit: 'canisters', value: 60 },
    xeno:     { name: 'Xenocrystals', unit: 'shards',   value: 120 },
    alloy:    { name: 'Titan Alloys', unit: 'ingots',    value: 90 },
    data:     { name: 'Data Cores',   unit: 'cores',     value: 150 }
  };

  var FLAVOR = {
    planet: [
      'Ammonia seas under a cracked ice shelf. The scanner loves it here.',
      'Basalt plains pocked with impact glass. Old lava tubes run deep.',
      'A tidally-locked world: one side furnace, one side glacier, a thin green belt between.',
      'Methane rain, copper dunes, and a magnetic field that sings.',
      'Ring dust falls like slow snow. Something glints in the canyons.',
      'A dead volcano caldera, warm at the rim. Perfect for a listening post.'
    ],
    station: [
      'Her crew manifest ends mid-sentence. The cargo hold is intact — and full.',
      'Scuttled, not wrecked. Someone wanted this barge forgotten. The guild will pay for why.'
    ],
    anomaly: [
      'The signal repeats your own callsign back at you, three seconds late.',
      'Space folds here like a creased map. The instruments refuse to agree.',
      'A reef of frozen light, growing a millimetre a year. It hums in B flat.'
    ]
  };

  /** Build the whole chart from the fixed seed. */
  function buildChart() {
    var rng = window.HeliosRng.mulberry32(SEED);
    var range = window.HeliosRng.range;
    var pick = window.HeliosRng.pick;
    var sites = [];
    var id = 0;

    function addSite(kind, name, x, y, extra) {
      var s = {
        id: id++, kind: kind, name: name, x: x, y: y,
        radius: extra.radius || 46,
        resource: extra.resource || null,
        amount: extra.amount || 0,
        flavor: extra.flavor || '',
        hue: extra.hue || 200,
        scanned: false, harvested: false,
        ring: !!extra.ring, moons: extra.moons || 0
      };
      sites.push(s);
      return s;
    }

    // Home beacon — the start and the finish.
    addSite('beacon', 'HELIOS GATE', 320, 1200, { radius: 40, hue: 190 });

    // Planets: spread across the chart, kept away from the beacon.
    var used = [];
    for (var i = 0; i < 6; i++) {
      var x, y, ok, tries = 0;
      do {
        x = range(rng, 500, WORLD_W - 250);
        y = range(rng, 220, WORLD_H - 220);
        ok = true;
        for (var j = 0; j < used.length; j++) {
          var dx = x - used[j][0], dy = y - used[j][1];
          if (dx * dx + dy * dy < 520 * 520) { ok = false; break; }
        }
        if (Math.hypot(x - 320, y - 1200) < 480) ok = false;
        tries++;
      } while (!ok && tries < 60);
      used.push([x, y]);
      var resKey = ['helium', 'xeno', 'alloy', 'data'][i % 4];
      addSite('planet', PLANET_NAMES[i], x, y, {
        radius: range(rng, 52, 84),
        hue: PLANET_HUES[i],
        resource: resKey,
        amount: window.HeliosRng.int(rng, 4, 9),
        flavor: pick(rng, FLAVOR.planet),
        ring: rng() < 0.35,
        moons: window.HeliosRng.int(rng, 0, 2)
      });
    }

    // Two derelict stations, far out — the richest finds.
    addSite('station', STATION_NAMES[0], 3050, 420, {
      radius: 34, resource: 'data', amount: 6,
      flavor: FLAVOR.station[0], hue: 30
    });
    addSite('station', STATION_NAMES[1], 2950, 1980, {
      radius: 34, resource: 'alloy', amount: 8,
      flavor: FLAVOR.station[1], hue: 30
    });

    // Three anomalies — scan them for a double payout or a surprise.
    var anomSpots = [[1750, 350], [1450, 2050], [2450, 1250]];
    for (var a = 0; a < 3; a++) {
      addSite('anomaly', ANOMALY_NAMES[a], anomSpots[a][0], anomSpots[a][1], {
        radius: 30, resource: 'xeno', amount: 5,
        flavor: FLAVOR.anomaly[a], hue: 300
      });
    }

    // Two fuel depots, roughly mid-chart, so the far side is reachable.
    addSite('depot', 'Depot Vela', 1300, 620, { radius: 36, hue: 160 });
    addSite('depot', 'Tanker Kestrel', 2350, 1850, { radius: 36, hue: 160 });

    // Background starfield, seeded too.
    var stars = [];
    for (var s2 = 0; s2 < 420; s2++) {
      stars.push({
        x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
        r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2),
        warm: rng() < 0.25
      });
    }
    var nebulae = [];
    for (var n = 0; n < 7; n++) {
      nebulae.push({
        x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H),
        r: range(rng, 260, 520), hue: pick(rng, [220, 280, 190, 320])
      });
    }

    return { width: WORLD_W, height: WORLD_H, sites: sites, stars: stars, nebulae: nebulae };
  }

  window.HeliosChart = {
    buildChart: buildChart,
    resources: RESOURCES,
    worldWidth: WORLD_W,
    worldHeight: WORLD_H
  };
})();
