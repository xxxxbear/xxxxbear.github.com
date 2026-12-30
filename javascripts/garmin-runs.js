(function () {
  var S = window.GarminRunsShared;
  var PREVIEW = 5;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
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

  function runSubtitle(run) {
    var name = run.name || "";
    var idx = name.indexOf(" - ");
    if (idx > 0) return name.slice(0, idx).trim();
    if (run.list && run.list.locationName) return run.list.locationName;
    return "";
  }

  function runTitle(run) {
    var name = run.name || "跑步";
    var idx = name.indexOf(" - ");
    if (idx > 0) return name.slice(idx + 3).trim() || name;
    return name;
  }

  function renderRecentCard(run, index) {
    var card = el("article", "horror-garmin-recent-card");
    if (index === 0) card.classList.add("is-featured");
    card.appendChild(el("span", "horror-garmin-recent-rank", index === 0 ? "最新" : "#" + (index + 1)));

    var when = formatCardDate(run);
    var dateBox = el("div", "horror-garmin-card-datebox");
    dateBox.appendChild(el("span", "horror-garmin-card-day", when.day));
    dateBox.appendChild(el("span", "horror-garmin-card-mon", when.mon));
    if (run.timeLocal) {
      dateBox.appendChild(el("span", "horror-garmin-card-time", run.timeLocal));
    }
    card.appendChild(dateBox);

    var body = el("div", "horror-garmin-recent-body");
    var sub = runSubtitle(run);
    if (sub) body.appendChild(el("p", "horror-garmin-recent-loc", sub));
    body.appendChild(el("h4", "horror-garmin-card-title", runTitle(run)));

    var stats = el("div", "horror-garmin-card-stats");
    [
      statPill("距离", run.distanceKm != null ? run.distanceKm + " km" : null),
      statPill("配速", run.pace ? run.pace + " /km" : null),
      statPill("时长", run.durationMin != null ? run.durationMin + " min" : null),
      statPill("心率", run.avgHr != null ? run.avgHr + " bpm" : null),
    ].forEach(function (p) {
      if (p) stats.appendChild(p);
    });
    body.appendChild(stats);
    card.appendChild(body);

    return card;
  }

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");
    container.classList.add("horror-garmin-runs--loaded");

    var runs = S.getActivities(data, "running");

    var hero = el("header", "horror-garmin-recent-hero");
    hero.appendChild(el("h3", "horror-garmin-recent-title", "最近跑步"));
    container.appendChild(hero);

    if (!runs.length) {
      container.appendChild(el("p", "horror-garmin-empty", "暂无跑步数据，请运行 Actions 同步。"));
      return;
    }

    var grid = el("div", "horror-garmin-recent-grid");
    runs.slice(0, PREVIEW).forEach(function (run, i) {
      grid.appendChild(renderRecentCard(run, i));
    });
    container.appendChild(grid);
  }

  function boot() {
    var container = document.getElementById("garmin-runs");
    if (!container || !S) return;
    S.loadIndexSnapshot()
      .then(function (data) {
        render(container, data);
      })
      .catch(function () {
        container.replaceChildren();
        container.appendChild(el("p", "horror-garmin-empty", "跑步数据暂不可用。"));
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();