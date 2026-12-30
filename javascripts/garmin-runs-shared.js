/* Shared Garmin activity display (index + archive pages). */
window.GarminRunsShared = {
  /** 相对当前页面解析（兼容 /xx/ 子目录、本地 phpStudy，不再用根路径 /assets/…） */
  assetPath: function (rel) {
    rel = String(rel || "").replace(/^\//, "");
    return new URL(rel, window.location.href).href;
  },

  SPORT_LABELS: {
    running: "跑步",
    swimming: "游泳",
    boxing: "拳击",
  },

  shardUrl: function (sportKey, period) {
    return this.assetPath("assets/garmin/" + sportKey + "/" + period + ".json");
  },

  fetchJson: function (url) {
    var opts = { cache: "no-store" };
    if (window.location.protocol !== "file:") {
      opts.credentials = "same-origin";
    }
    return fetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error(url + " HTTP " + res.status);
      return res.text();
    }).then(function (text) {
      if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
      try {
        return JSON.parse(text);
      } catch (e) {
        throw new Error("JSON 解析失败: " + e.message);
      }
    });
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

  periodTitle: function (period) {
    if (!period || period === "unknown") return "未知日期";
    var parts = String(period).split("-");
    if (parts.length >= 2) return parts[0] + " 年 " + window.GarminRunsShared.monthLabel(parts[1]);
    return period;
  },

  loadManifest: function () {
    var S = window.GarminRunsShared;
    return S.fetchJson(S.assetPath("assets/garmin/manifest.json"));
  },

  loadMonthShard: function (sportKey, period) {
    return window.GarminRunsShared
      .fetchJson(window.GarminRunsShared.shardUrl(sportKey, period))
      .then(function (blob) {
        return (blob && blob.activities) || [];
      });
  },

  /** 首页：只拉小快照，不下载全量或分片。 */
  loadIndexSnapshot: function () {
    var S = window.GarminRunsShared;
    return S.fetchJson(S.assetPath("assets/recent-runs.json")).catch(function () {
      return S.loadLegacyBundle();
    });
  },

  /** 旧单文件全量（兼容未迁移仓库） */
  loadLegacyBundle: function () {
    var S = window.GarminRunsShared;
    return S.fetchJson(S.assetPath("assets/garmin-activities.json"));
  },

  loadData: function () {
    var S = window.GarminRunsShared;
    return S.loadLegacyBundle().catch(function () {
      return S.fetchJson(S.assetPath("assets/recent-runs.json"));
    });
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

  runningTotal: function (data) {
    if (data && data.sports && data.sports.running) {
      return data.sports.running.total != null
        ? data.sports.running.total
        : (data.sports.running.activities || []).length;
    }
    if (data && typeof data.total === "number") return data.total;
    return window.GarminRunsShared.getActivities(data, "running").length;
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

  fieldLabel: function (key) {
    var L = window.GarminFieldLabels;
    if (L && typeof L.labelForKey === "function") {
      return L.labelForKey(key);
    }
    return key;
  },
};