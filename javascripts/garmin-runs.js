(function () {
  var DATA_URL = "data/recent-runs.json";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function formatRunLine(run) {
    var parts = [];
    if (run.date) {
      parts.push(run.timeLocal ? run.date + " " + run.timeLocal : run.date);
    }
    if (run.distanceKm != null) parts.push(run.distanceKm + " km");
    if (run.pace) parts.push(run.pace + " /km");
    if (run.durationMin != null) parts.push(run.durationMin + " min");
    if (run.avgHr != null) parts.push("HR " + run.avgHr);
    return parts.join(" · ");
  }

  function render(container, data) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");

    var head = el("div", "horror-garmin-head");
    head.appendChild(el("strong", null, "最近跑步"));
    var updated = data.updatedAt
      ? "同步 " + data.updatedAt.replace("T", " ").replace("Z", " UTC")
      : "尚未同步佳明数据";
    head.appendChild(el("small", null, updated));
    container.appendChild(head);

    if (!data.runs || !data.runs.length) {
      container.appendChild(
        el(
          "p",
          "horror-garmin-empty",
          data.hint || "本地运行 scripts/fetch-garmin-runs.ps1 后上传 data/recent-runs.json。"
        )
      );
      return;
    }

    var list = el("ul", "horror-garmin-list");
    data.runs.forEach(function (run) {
      var li = el("li", "horror-garmin-item");
      li.appendChild(el("span", "horror-garmin-name", run.name || "跑步"));
      li.appendChild(el("span", "horror-garmin-meta", formatRunLine(run)));
      list.appendChild(li);
    });
    container.appendChild(list);
  }

  function renderError(container, message) {
    container.replaceChildren();
    container.removeAttribute("aria-busy");
    container.appendChild(el("p", "horror-garmin-empty", message));
  }

  document.addEventListener("DOMContentLoaded", function () {
    var container = document.getElementById("garmin-runs");
    if (!container) return;

    fetch(DATA_URL, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        render(container, data);
      })
      .catch(function () {
        renderError(container, "跑步数据暂不可用（缺少 data/recent-runs.json）。");
      });
  });
})();