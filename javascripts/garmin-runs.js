(function () {
  var S = window.GarminRunsShared;
  var PREVIEW = 3;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var runs = S.getActivities(data, "running");

    var head = el("div", "horror-garmin-head");
    head.appendChild(el("strong", null, "最近跑步"));
    var updated = S.metaLine(data) || "尚未同步佳明数据";
    var runTotal = S.runningTotal(data);
    if (runTotal) updated += " · 跑步 " + runTotal + " 条";
    head.appendChild(el("small", null, updated));
    container.appendChild(head);

    if (!runs.length) {
      container.appendChild(el("p", "horror-garmin-empty", "暂无跑步数据，请运行 Actions 同步。"));
      return;
    }

    var list = el("ul", "horror-garmin-list");
    runs.slice(0, PREVIEW).forEach(function (run) {
      var li = el("li", "horror-garmin-item");
      li.appendChild(el("span", "horror-garmin-name", run.name || "跑步"));
      li.appendChild(el("span", "horror-garmin-meta", S.formatRunLine(run)));
      list.appendChild(li);
    });
    container.appendChild(list);

    var more = el("p", "horror-garmin-more");
    var a1 = document.createElement("a");
    a1.href = "running.html";
    a1.textContent = "跑步档案";
    var a2 = document.createElement("a");
    a2.href = "sports.html";
    a2.textContent = "游泳·跑步·拳击";
    a2.style.marginLeft = "1rem";
    more.appendChild(a1);
    more.appendChild(a2);
    container.appendChild(more);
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