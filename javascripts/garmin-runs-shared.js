/* Shared Garmin activity display (index + archive pages). */
window.GarminRunsShared = {
  DATA_URLS: ["/assets/garmin-activities.json", "/assets/recent-runs.json"],

  SPORT_LABELS: {
    running: "跑步",
    swimming: "游泳",
    boxing: "拳击",
  },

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
    if (typeof v === "object") {
      try {
        return JSON.stringify(v);
      } catch (e) {
        return "[无法序列化的对象]";
      }
    }
    return String(v);
  },

  flattenFields: function (obj, prefix, depth) {
    var rows = [];
    if (depth === undefined) depth = 0;
    if (depth > 14) {
      rows.push({ key: prefix || "…", value: "[嵌套过深，已截断]" });
      return rows;
    }
    if (!obj || typeof obj !== "object") return rows;
    Object.keys(obj)
      .sort()
      .forEach(function (k) {
        var v = obj[k];
        var key = prefix ? prefix + "." + k : k;
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
          rows = rows.concat(window.GarminRunsShared.flattenFields(v, key, depth + 1));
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
      var na = parseInt(a, 10);
      var nb = parseInt(b, 10);
      if (isNaN(na) && isNaN(nb)) return String(b).localeCompare(String(a));
      if (isNaN(na)) return 1;
      if (isNaN(nb)) return -1;
      return nb - na;
    });
  },

  monthLabel: function (m) {
    var n = parseInt(m, 10);
    if (isNaN(n)) return m + " 月";
    return n + " 月";
  },

  loadData: function () {
    var urls = window.GarminRunsShared.DATA_URLS;
    function tryNext(i) {
      if (i >= urls.length) {
        return Promise.reject(new Error("garmin-activities.json / recent-runs.json not found"));
      }
      return fetch(urls[i], { cache: "no-store", credentials: "same-origin" })
        .then(function (res) {
          if (!res.ok) return tryNext(i + 1);
          return res.text();
        })
        .then(function (text) {
          if (typeof text !== "string") return text;
          if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
          try {
            return JSON.parse(text);
          } catch (e) {
            return Promise.reject(new Error("JSON 解析失败: " + e.message));
          }
        });
    }
    return tryNext(0);
  },

  getActivities: function (data, sportKey) {
    if (data && data.sports && data.sports[sportKey]) {
      return data.sports[sportKey].activities || [];
    }
    if (sportKey === "running" && data && data.runs) {
      return data.runs;
    }
    return [];
  },

  metaLine: function (data) {
    var bits = [];
    if (data.updatedAt) bits.push("同步 " + data.updatedAt.replace("T", " ").replace("Z", " UTC"));
    if (data.rangeStart && data.rangeEnd) {
      bits.push("区间 " + data.rangeStart + " ~ " + data.rangeEnd);
    }
    if (data.rangeDays) bits.push("近 " + data.rangeDays + " 天");
    return bits.join(" · ");
  },
};