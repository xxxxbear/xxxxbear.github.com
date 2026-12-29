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

    var head = el("div", "horror-garmin-head");
    head.appendChild(el("strong", null, "最近跑步"));
    var updated = data.updatedAt
      ? "同步 " + data.updatedAt.replace("T", " ").replace("Z", " UTC")
      : "尚未同步佳明数据";
    if (data.total != null) updated += " · 档案共 " + data.total + " 条";
    head.appendChild(el("small", null, updated));
    container.appendChild(head);

    if (!data.runs || !data.runs.length) {
      container.appendChild(
        el("p", "horror-garmin-empty", data.hint || "运行 GitHub Actions 同步佳明数据。")
      );
      return;
    }

    var list = el("ul", "horror-garmin-list");
    data.runs.slice(0, PREVIEW).forEach(function (run) {
      var li = el("li", "horror-garmin-item");
      li.appendChild(el("span", "horror-garmin-name", run.name || "跑步"));
      li.appendChild(el("span", "horror-garmin-meta", S.formatRunLine(run)));
      list.appendChild(li);
    });
    container.appendChild(list);

    var more = el("p", "horror-garmin-more");
    var link = document.createElement("a");
    link.href = "running.html";
    link.textContent = "查看完整档案（按年月日 · 全部字段）→";
    more.appendChild(link);
    container.appendChild(more);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var container = document.getElementById("garmin-runs");
    if (!container || !S) return;

    S.loadData()
      .then(function (data) {
        render(container, data);
      })
      .catch(function () {
        container.replaceChildren();
        container.appendChild(el("p", "horror-garmin-empty", "跑步数据暂不可用。"));
      });
  });
})();