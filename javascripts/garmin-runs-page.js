(function () {
  var S = window.GarminRunsShared;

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
    head.appendChild(el("h4", null, run.name || "跑步"));
    head.appendChild(el("p", "horror-garmin-meta", S.formatRunLine(run)));
    block.appendChild(head);

    var listFields = S.flattenFields(run.list, "list");
    var detailFields = run.detail ? S.flattenFields(run.detail, "detail") : [];

    if (!run.list && !run.detail) {
      listFields = S.flattenFields(run, "");
      listFields = listFields.filter(function (r) {
        return ["id", "name", "date", "timeLocal", "year", "month", "day", "list", "detail"].indexOf(r.key) === -1;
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

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var meta = el("div", "horror-garmin-page-meta");
    var bits = [];
    if (data.updatedAt) bits.push("同步 " + data.updatedAt.replace("T", " ").replace("Z", " UTC"));
    if (data.rangeStart && data.rangeEnd) {
      bits.push("区间 " + data.rangeStart + " ~ " + data.rangeEnd);
    }
    if (data.total != null) bits.push("共 " + data.total + " 条跑步");
    meta.appendChild(el("p", null, bits.join(" · ")));
    container.appendChild(meta);

    if (!data.runs || !data.runs.length) {
      var emptyMsg = "当前没有跑步记录。";
      if (!data.updatedAt) {
        emptyMsg += " 请跑一次 Actions「Sync Garmin runs」写入 assets/recent-runs.json。";
      }
      container.appendChild(el("p", "horror-garmin-empty", emptyMsg));
      return;
    }

    var tree = el("div", "horror-garmin-tree");
    var grouped = S.groupRuns(data.runs);
    S.sortedYearKeys(grouped).forEach(function (yearKey) {
      tree.appendChild(renderYear(yearKey, grouped[yearKey]));
    });
    container.appendChild(tree);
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
      showError(container, "未加载 garmin-runs-shared.js，请强刷页面或重新上传脚本。");
      return;
    }

    S.loadData()
      .then(function (data) {
        try {
          render(container, data);
        } catch (e) {
          showError(
            container,
            "数据已下载，但渲染失败：" + (e && e.message ? e.message : String(e))
          );
        }
      })
      .catch(function (e) {
        showError(
          container,
          "无法加载 /assets/recent-runs.json：" + (e && e.message ? e.message : String(e))
        );
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();