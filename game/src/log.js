/* log.js — the discovery log: every charted site and harvest, written
   into the side panel as the survey unfolds. */
(function () {
  'use strict';

  var listEl = null;
  var entries = [];

  function init() {
    listEl = document.getElementById('discoveryLog');
    entries = [];
    render();
  }

  function kindLabel(kind) {
    if (kind === 'planet') return 'PLANET · SURVEYED';
    if (kind === 'station') return 'DERELICT · SALVAGED';
    if (kind === 'anomaly') return 'ANOMALY · RESOLVED';
    return 'SITE';
  }

  /** Add a charted-site entry to the log. */
  function addEntry(site, payout) {
    var res = window.HeliosChart.resources[site.resource];
    entries.unshift({
      kind: site.kind,
      html: '<span class="kind">' + kindLabel(site.kind) + ' · +' + payout + ' CR</span>' +
        '<b>' + site.name + '</b> — ' + res.name + ' (' + site.amount + ' ' + res.unit + ').<br>' + site.flavor
    });
    render();
  }

  /** Add a harvest entry. */
  function addHarvest(site, payout) {
    var res = window.HeliosChart.resources[site.resource];
    entries.unshift({
      kind: site.kind,
      html: '<span class="kind">HARVEST · +' + payout + ' CR</span>' +
        '<b>' + site.name + '</b> — loaded ' + site.amount + ' t of ' + res.name + '.'
    });
    render();
  }

  /** Add a plain note (refuels, events). */
  function addNote(text) {
    entries.unshift({ kind: 'note', html: '<span class="kind">SHIP LOG</span>' + text });
    render();
  }

  function render() {
    if (!listEl) return;
    if (entries.length === 0) {
      listEl.innerHTML = '<li class="empty">No discoveries yet. Fly out, scan (SPACE), and the chart will fill in.</li>';
      return;
    }
    var html = '';
    for (var i = 0; i < Math.min(entries.length, 7); i++) html += '<li>' + entries[i].html + '</li>';
    listEl.innerHTML = html;
  }

  function count() { return entries.length; }

  window.HeliosLog = {
    init: init, addEntry: addEntry, addHarvest: addHarvest, addNote: addNote, count: count
  };
})();
