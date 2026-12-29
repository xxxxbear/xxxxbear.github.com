(function () {
  var S = window.GarminRunsShared;
  var cfg = window.GarminArchiveConfig || { sports: ["running"] };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderFieldTable(fields) {
    var details = document.createElement("details");
    details.className = "horror-garmin-fields-wrap";
    details.open = false;
    var sum = document.createElement("summary");
    sum.textContent = "展开全部字段（" + fields.length + " 项）";
    details.appendChild(sum);

    var table = el("table", "horror-garmin-fields");
    var tbody = document.createElement("tbody");
    fields.forEach(function (row) {
      var tr = document.createElement("tr");
      tr.appendChild(el("th", null, row.key));
      tr.appendChild(el("td", null, row.value));
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    details.appendChild(table);
    return details;
  }

  function renderActivity(run) {
    var block = el("article", "horror-garmin-activity");
    var head = el("header", "horror-garmin-activity-head");
    head.appendChild(el("h4", null, run.name || "运动"));
    head.appendChild(el("p", "horror-garmin-meta", S.formatRunLine(run)));
    block.appendChild(head);

    var listFields = S.flattenFields(run.list, "list");
    var detailFields = run.detail ? S.flattenFields(run.detail, "detail") : [];

    if (!run.list && !run.detail) {
      listFields = S.flattenFields(run, "");
      listFields = listFields.filter(function (r) {
        return ["id", "name", "date", "timeLocal", "year", "month", "day", "list", "detail", "sport"].indexOf(r.key) === -1;
      });
    }

    if (listFields.length) {
      block.appendChild(el("h5", "horror-garmin-fields-title", "列表接口 (search/activities)"));
      block.appendChild(renderFieldTable(listFields));
    }
    if (detailFields.length) {
      block.appendChild(el("h5", "horror-garmin-fields-title", "详情接口 (activity/{id})"));
      block.appendChild(renderFieldTable(detailFields));
    }
    return block;
  }

  function renderDay(dayKey, runs) {
    var section = el("section", "horror-garmin-day");
    section.appendChild(el("h3", "horror-garmin-day-title", dayKey + " 日"));
    runs.forEach(function (run) {
      section.appendChild(renderActivity(run));
    });
    return section;
  }

  function renderMonth(monthKey, daysMap) {
    var section = el("section", "horror-garmin-month");
    section.appendChild(el("h2", "horror-garmin-month-title", S.monthLabel(monthKey)));
    Object.keys(daysMap)
      .sort(function (a, b) {
        return parseInt(b, 10) - parseInt(a, 10);
      })
      .forEach(function (dayKey) {
        section.appendChild(renderDay(dayKey, daysMap[dayKey]));
      });
    return section;
  }

  function renderYear(yearKey, monthsMap) {
    var section = el("section", "horror-garmin-year");
    section.appendChild(el("h1", "horror-garmin-year-title", yearKey + " 年"));
    Object.keys(monthsMap)
      .sort(function (a, b) {
        return parseInt(b, 10) - parseInt(a, 10);
      })
      .forEach(function (monthKey) {
        section.appendChild(renderMonth(monthKey, monthsMap[monthKey]));
      });
    return section;
  }

  function renderSportSection(sportKey, activities) {
    var wrap = el("section", "horror-garmin-sport-block");
    var label = (S.SPORT_LABELS[sportKey] || sportKey) + "（" + activities.length + " 条）";
    wrap.appendChild(el("h1", "horror-garmin-sport-title", label));

    if (!activities.length) {
      wrap.appendChild(el("p", "horror-garmin-empty", "暂无 " + (S.SPORT_LABELS[sportKey] || sportKey) + " 记录。"));
      return wrap;
    }

    var tree = el("div", "horror-garmin-tree");
    var grouped = S.groupRuns(activities);
    S.sortedYearKeys(grouped).forEach(function (yearKey) {
      tree.appendChild(renderYear(yearKey, grouped[yearKey]));
    });
    wrap.appendChild(tree);
    return wrap;
  }

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var meta = el("div", "horror-garmin-page-meta");
    meta.appendChild(el("p", null, S.metaLine(data)));
    container.appendChild(meta);

    var total = 0;
    cfg.sports.forEach(function (key) {
      total += S.getActivities(data, key).length;
    });
    if (!total) {
      container.appendChild(
        el("p", "horror-garmin-empty", "暂无数据。请运行 GitHub Actions「Sync Garmin runs」同步佳明。")
      );
      return;
    }

    cfg.sports.forEach(function (sportKey) {
      container.appendChild(renderSportSection(sportKey, S.getActivities(data, sportKey)));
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
        try {
          render(container, data);
        } catch (e) {
          showError(container, "渲染失败：" + (e && e.message ? e.message : String(e)));
        }
      })
      .catch(function (e) {
        showError(
          container,
          "无法加载运动数据：" + (e && e.message ? e.message : String(e))
        );
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();