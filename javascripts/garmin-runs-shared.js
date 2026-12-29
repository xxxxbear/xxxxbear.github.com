/* Shared helpers for Garmin run display (index + running page). */
window.GarminRunsShared = {
  DATA_URLS: ["assets/recent-runs.json", "data/recent-runs.json"],

  formatRunLine: function (run) {
    var parts = [];
    if (run.date) {
      parts.push(run.timeLocal ? run.date + " " + run.timeLocal : run.date);
    }
    if (run.distanceKm != null) parts.push(run.distanceKm + " km");
    if (run.pace) parts.push(run.pace + " /km");
    if (run.durationMin != null) parts.push(run.durationMin + " min");
    if (run.avgHr != null) parts.push("HR " + run.avgHr);
    return parts.join(" · ");
  },

  formatValue: function (v) {
    if (v === null || v === undefined) return "—";
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  },

  flattenFields: function (obj, prefix) {
    var rows = [];
    if (!obj || typeof obj !== "object") return rows;
    Object.keys(obj)
      .sort()
      .forEach(function (k) {
        var v = obj[k];
        var key = prefix ? prefix + "." + k : k;
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
          rows = rows.concat(window.GarminRunsShared.flattenFields(v, key));
        } else {
          rows.push({
            key: key,
            value: window.GarminRunsShared.formatValue(v),
          });
        }
      });
    return rows;
  },

  groupRuns: function (runs) {
    var tree = {};
    (runs || []).forEach(function (run) {
      var y = run.year || (run.date ? run.date.slice(0, 4) : "未知");
      var m = run.month || (run.date ? run.date.slice(5, 7) : "00");
      var d = run.day || (run.date ? run.date.slice(8, 10) : "00");
      if (!tree[y]) tree[y] = {};
      if (!tree[y][m]) tree[y][m] = {};
      if (!tree[y][m][d]) tree[y][m][d] = [];
      tree[y][m][d].push(run);
    });
    return tree;
  },

  sortedYearKeys: function (tree) {
    return Object.keys(tree).sort(function (a, b) {
      return parseInt(b, 10) - parseInt(a, 10);
    });
  },

  monthLabel: function (m) {
    return parseInt(m, 10) + " 月";
  },

  loadData: function () {
    var urls = window.GarminRunsShared.DATA_URLS;
    function tryNext(i) {
      if (i >= urls.length) {
        return Promise.reject(new Error("recent-runs.json not found"));
      }
      return fetch(urls[i], { cache: "no-store" }).then(function (res) {
        if (!res.ok) return tryNext(i + 1);
        return res.json();
      });
    }
    return tryNext(0);
  },
};