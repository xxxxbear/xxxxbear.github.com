(function () {
  var S = window.GarminRunsShared;
  var cfg = window.GarminArchiveConfig || { sports: ["running"] };
  var PAGE = 40;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function mountFieldTables(panel, run) {
    if (panel.getAttribute("data-loaded") === "1") return;
    panel.setAttribute("data-loaded", "1");

    var listFields = S.flattenFields(run.list, "list");
    var detailFields = run.detail ? S.flattenFields(run.detail, "detail") : [];

    if (!run.list && !run.detail) {
      listFields = S.flattenFields(run, "");
      listFields = listFields.filter(function (r) {
        return ["id", "name", "date", "timeLocal", "year", "month", "day", "list", "detail", "sport"].indexOf(r.key) === -1;
      });
    }

    var cap = 120;
    function addTable(title, fields) {
      if (!fields.length) return;
      panel.appendChild(el("h5", "horror-garmin-fields-title", title));
      var table = el("table", "horror-garmin-fields");
      var tbody = document.createElement("tbody");
      var slice = fields.slice(0, cap);
      slice.forEach(function (row) {
        var tr = document.createElement("tr");
        tr.appendChild(el("th", null, row.key));
        tr.appendChild(el("td", null, row.value));
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      panel.appendChild(table);
      if (fields.length > cap) {
        panel.appendChild(
          el("p", "horror-garmin-trunc", "仅展示前 " + cap + " 项，共 " + fields.length + " 项。")
        );
      }
    }

    addTable("列表接口 (search/activities)", listFields);
    addTable("详情接口 (activity/{id})", detailFields);
    if (!listFields.length && !detailFields.length) {
      panel.appendChild(el("p", "horror-garmin-empty", "无扩展字段（同步时可开启列表/详情）。"));
    }
  }

  function renderActivityCompact(run) {
    var block = el("article", "horror-garmin-activity horror-garmin-activity-compact");
    var det = document.createElement("details");
    det.className = "horror-garmin-activity-details";
    var sum = document.createElement("summary");
    sum.appendChild(el("span", "horror-garmin-name", run.name || "运动"));
    sum.appendChild(el("span", "horror-garmin-meta", S.formatRunLine(run)));
    det.appendChild(sum);
    var panel = el("div", "horror-garmin-fields-panel");
    det.appendChild(panel);
    det.addEventListener("toggle", function () {
      if (det.open) mountFieldTables(panel, run);
    });
    block.appendChild(det);
    return block;
  }

  function renderSportSection(sportKey, activities, container) {
    var wrap = el("section", "horror-garmin-sport-block");
    wrap.appendChild(
      el("h1", "horror-garmin-sport-title", (S.SPORT_LABELS[sportKey] || sportKey) + "（" + activities.length + " 条）")
    );

    if (!activities.length) {
      wrap.appendChild(el("p", "horror-garmin-empty", "暂无记录。"));
      container.appendChild(wrap);
      return;
    }

    var listHost = el("div", "horror-garmin-compact-list");
    wrap.appendChild(listHost);

    var state = { shown: Math.min(PAGE, activities.length) };

    function paint() {
      listHost.replaceChildren();
      var sorted = activities.slice().sort(function (a, b) {
        var ka = (a.date || "") + (a.timeLocal || "");
        var kb = (b.date || "") + (b.timeLocal || "");
        return kb.localeCompare(ka);
      });
      var chunk = sorted.slice(0, state.shown);
      var lastY = "";
      var lastM = "";
      chunk.forEach(function (run) {
        var y = run.year || (run.date ? run.date.slice(0, 4) : "");
        var m = run.month || (run.date ? run.date.slice(5, 7) : "");
        if (y !== lastY || m !== lastM) {
          listHost.appendChild(el("h2", "horror-garmin-month-title", y + " 年 " + S.monthLabel(m)));
          lastY = y;
          lastM = m;
        }
        listHost.appendChild(renderActivityCompact(run));
      });

      var oldBtn = wrap.querySelector(".horror-garmin-load-more");
      if (oldBtn) oldBtn.remove();
      if (state.shown < activities.length) {
        var btn = el("button", "btn horror-btn horror-garmin-load-more", "加载更多（" + (activities.length - state.shown) + " 条剩余）");
        btn.type = "button";
        btn.addEventListener("click", function () {
          state.shown = Math.min(state.shown + PAGE, activities.length);
          paint();
        });
        wrap.appendChild(btn);
      }
    }

    paint();
    container.appendChild(wrap);
  }

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var meta = el("div", "horror-garmin-page-meta");
    meta.appendChild(el("p", null, S.metaLine(data)));
    meta.appendChild(
      el(
        "p",
        "horror-garmin-hint",
        "页面为提速：默认只显示摘要，点开单条才展开字段；每类先显示 " + PAGE + " 条，可点「加载更多」。（数据仍含列表+详情，由 Actions 全量同步。）"
      )
    );
    container.appendChild(meta);

    var total = 0;
    cfg.sports.forEach(function (key) {
      total += S.getActivities(data, key).length;
    });
    if (!total) {
      container.appendChild(el("p", "horror-garmin-empty", "暂无数据。请运行 Actions 同步。"));
      return;
    }

    cfg.sports.forEach(function (sportKey) {
      renderSportSection(sportKey, S.getActivities(data, sportKey), container);
    });
  }

  function showError(container, message) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");
    container.appendChild(el("p", "horror-garmin-empty is-error", message));
  }

  function boot() {
    var container = document.getElementById("garmin-runs-archive");
    if (!container) return;
    if (!S) {
      showError(container, "未加载 garmin-runs-shared.js");
      return;
    }

    S.loadData()
      .then(function (data) {
        requestAnimationFrame(function () {
          try {
            render(container, data);
          } catch (e) {
            showError(container, "渲染失败：" + (e && e.message ? e.message : String(e)));
          }
        });
      })
      .catch(function (e) {
        showError(container, "无法加载运动数据：" + (e && e.message ? e.message : String(e)));
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();