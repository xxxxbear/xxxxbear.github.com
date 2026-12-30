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

    panel.replaceChildren();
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
        var th = el("th", null, S.fieldLabel(row.key));
        th.title = row.key;
        tr.appendChild(th);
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

  function formatCardDate(run) {
    var d = run.date || "";
    var day = run.day != null ? run.day : d.length >= 10 ? d.slice(8, 10) : "";
    var mo = run.month != null ? run.month : d.length >= 7 ? d.slice(5, 7) : "";
    if (day !== "" && mo !== "") {
      return { day: String(day), mon: parseInt(mo, 10) + " 月" };
    }
    return { day: "—", mon: d.slice(0, 7) || "" };
  }

  function statPill(label, value) {
    if (value == null || value === "") return null;
    var pill = el("span", "horror-garmin-stat-pill");
    pill.appendChild(el("span", "horror-garmin-stat-k", label));
    pill.appendChild(el("span", "horror-garmin-stat-v", String(value)));
    return pill;
  }

  function renderActivityCompact(run) {
    var block = el("article", "horror-garmin-activity-card");
    var det = document.createElement("details");
    det.className = "horror-garmin-activity-details";

    var sum = document.createElement("summary");
    var inner = el("div", "horror-garmin-card-summary");

    var when = formatCardDate(run);
    var dateBox = el("div", "horror-garmin-card-datebox");
    dateBox.appendChild(el("span", "horror-garmin-card-day", when.day));
    dateBox.appendChild(el("span", "horror-garmin-card-mon", when.mon));
    if (run.timeLocal) {
      dateBox.appendChild(el("span", "horror-garmin-card-time", run.timeLocal));
    }
    inner.appendChild(dateBox);

    var main = el("div", "horror-garmin-card-main");
    main.appendChild(el("h4", "horror-garmin-card-title", run.name || "运动"));
    var stats = el("div", "horror-garmin-card-stats");
    [
      statPill("距离", run.distanceKm != null ? run.distanceKm + " km" : null),
      statPill("配速", run.pace),
      statPill("时长", run.durationMin != null ? run.durationMin + " min" : null),
      statPill("心率", run.avgHr != null ? run.avgHr + " bpm" : null),
    ].forEach(function (p) {
      if (p) stats.appendChild(p);
    });
    main.appendChild(stats);
    inner.appendChild(main);
    inner.appendChild(el("span", "horror-garmin-card-chevron", "▾"));
    sum.appendChild(inner);
    det.appendChild(sum);

    var panel = el("div", "horror-garmin-fields-panel");
    panel.__garminRun = run;
    det.appendChild(panel);
    det.addEventListener("toggle", function () {
      if (det.open) mountFieldTables(panel, run);
    });
    block.appendChild(det);
    return block;
  }

  function renderActivitiesPaged(listHost, activities, wrap) {
    var state = { shown: Math.min(PAGE, activities.length) };

    function paint() {
      listHost.replaceChildren();
      var sorted = activities.slice().sort(function (a, b) {
        var ka = (a.date || "") + (a.timeLocal || "");
        var kb = (b.date || "") + (b.timeLocal || "");
        return kb.localeCompare(ka);
      });
      sorted.slice(0, state.shown).forEach(function (run) {
        listHost.appendChild(renderActivityCompact(run));
      });

      var oldBtn = wrap.querySelector(".horror-garmin-load-more");
      if (oldBtn) oldBtn.remove();
      if (state.shown < activities.length) {
        var btn = el(
          "button",
          "btn horror-btn horror-garmin-load-more",
          "加载更多（" + (activities.length - state.shown) + " 条剩余）"
        );
        btn.type = "button";
        btn.addEventListener("click", function () {
          state.shown = Math.min(state.shown + PAGE, activities.length);
          paint();
        });
        wrap.appendChild(btn);
      }
    }

    paint();
  }

  function renderSportSectionLegacy(sportKey, activities, container) {
    var wrap = el("section", "horror-garmin-sport-block");
    wrap.appendChild(
      el("h1", "horror-garmin-sport-title", (S.SPORT_LABELS[sportKey] || sportKey) + "（" + activities.length + " 条）")
    );

    if (!activities.length) {
      wrap.appendChild(el("p", "horror-garmin-empty", "暂无记录。"));
      container.appendChild(wrap);
      return;
    }

    var listHost = el("div", "horror-garmin-card-grid");
    wrap.appendChild(listHost);
    renderActivitiesPaged(listHost, activities, wrap);
    container.appendChild(wrap);
  }

  function renderSportSectionSharded(sportKey, manifest, container) {
    var periods = ((manifest.months || {})[sportKey]) || [];
    var total = (manifest.totals || {})[sportKey];
    if (total == null) total = 0;

    var wrap = el("section", "horror-garmin-sport-block");
    wrap.appendChild(
      el("h1", "horror-garmin-sport-title", (S.SPORT_LABELS[sportKey] || sportKey) + "（" + total + " 条）")
    );

    if (!periods.length) {
      wrap.appendChild(el("p", "horror-garmin-empty", "暂无记录。"));
      container.appendChild(wrap);
      return;
    }

    periods.forEach(function (period) {
      var monthWrap = el("div", "horror-garmin-month-shard");
      var det = document.createElement("details");
      det.className = "horror-garmin-month-details";
      var sum = document.createElement("summary");
      var sumInner = el("div", "horror-garmin-month-summary");
      sumInner.appendChild(el("span", "horror-garmin-month-badge", period));
      var sumText = el("div", "horror-garmin-month-sumtext");
      sumText.appendChild(el("span", "horror-garmin-month-title", S.periodTitle(period)));
      sumText.appendChild(el("span", "horror-garmin-month-hint", "点击展开本月"));
      sumInner.appendChild(sumText);
      sumInner.appendChild(el("span", "horror-garmin-month-chevron", "▾"));
      sum.appendChild(sumInner);
      det.appendChild(sum);

      var body = el("div", "horror-garmin-month-body");
      det.appendChild(body);

      det.addEventListener("toggle", function () {
        if (!det.open || det.getAttribute("data-loaded") === "1") return;
        det.setAttribute("data-loaded", "loading");
        body.setAttribute("aria-busy", "true");
        body.appendChild(el("p", "horror-garmin-empty", "加载中…"));
        S.loadMonthShard(sportKey, period)
          .then(function (activities) {
            det.setAttribute("data-loaded", "1");
            body.removeAttribute("aria-busy");
            body.replaceChildren();
            if (!activities.length) {
              body.appendChild(el("p", "horror-garmin-empty", "本月无记录。"));
              return;
            }
            var hint = sum.querySelector(".horror-garmin-month-hint");
            if (hint) hint.textContent = activities.length + " 条记录";
            var listHost = el("div", "horror-garmin-card-grid");
            body.appendChild(listHost);
            renderActivitiesPaged(listHost, activities, body);
          })
          .catch(function (e) {
            det.removeAttribute("data-loaded");
            body.removeAttribute("aria-busy");
            body.replaceChildren();
            body.appendChild(
              el("p", "horror-garmin-empty is-error", "加载失败：" + (e && e.message ? e.message : String(e)))
            );
          });
      });

      monthWrap.appendChild(det);
      wrap.appendChild(monthWrap);
    });

    container.appendChild(wrap);
  }

  function renderLegacy(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var meta = el("div", "horror-garmin-page-meta");
    meta.appendChild(el("p", null, S.metaLine(data)));
    meta.appendChild(
      el(
        "p",
        "horror-garmin-hint",
        "页面为提速：默认只显示摘要，点开单条才展开字段；每类先显示 " +
          PAGE +
          " 条，可点「加载更多」。（当前为旧版单文件数据，下次 Actions 同步后将按月分文件。）"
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
      renderSportSectionLegacy(sportKey, S.getActivities(data, sportKey), container);
    });
  }

  function renderSharded(container, manifest) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var meta = el("div", "horror-garmin-page-meta");
    meta.appendChild(el("p", null, S.metaLine(manifest)));
    meta.appendChild(
      el(
        "p",
        "horror-garmin-hint",
        "按月懒加载 JSON；点开卡片可展开佳明列表/详情字段。"
      )
    );
    container.appendChild(meta);

    var total = 0;
    cfg.sports.forEach(function (key) {
      total += (manifest.totals || {})[key] || 0;
    });
    if (!total) {
      container.appendChild(el("p", "horror-garmin-empty", "暂无数据。请运行 Actions 同步。"));
      return;
    }

    cfg.sports.forEach(function (sportKey) {
      renderSportSectionSharded(sportKey, manifest, container);
    });
  }

  function showError(container, message) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");
    container.appendChild(el("p", "horror-garmin-empty is-error", message));
  }

  var archiveBooted = false;

  function boot() {
    var container = document.getElementById("garmin-runs-archive");
    if (!container) return;
    if (archiveBooted) return;
    archiveBooted = true;
    if (!S) {
      showError(container, "未加载 garmin-runs-shared.js");
      return;
    }
    container.setAttribute("aria-busy", "true");
    container.appendChild(el("p", "horror-garmin-loading", "正在展开运动档案…"));

    S.loadManifest()
      .then(function (manifest) {
        requestAnimationFrame(function () {
          try {
            renderSharded(container, manifest);
          } catch (e) {
            showError(container, "渲染失败：" + (e && e.message ? e.message : String(e)));
          }
        });
      })
      .catch(function () {
        S.loadLegacyBundle()
          .then(function (data) {
            requestAnimationFrame(function () {
              try {
                renderLegacy(container, data);
              } catch (e) {
                showError(container, "渲染失败：" + (e && e.message ? e.message : String(e)));
              }
            });
          })
          .catch(function (e) {
            showError(container, "无法加载运动数据：" + (e && e.message ? e.message : String(e)));
          });
      });
  }

  function tryStart() {
    if (window.GarminArchiveUnlock && !window.GarminArchiveUnlock.isUnlocked()) {
      return;
    }
    boot();
  }

  window.GarminArchivePage = { boot: boot, tryStart: tryStart };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", tryStart);
  } else {
    tryStart();
  }
})();