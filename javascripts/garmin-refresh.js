(function () {
  var owner = "xxxxbear";
  var repo = "xxxxbear.github.com";
  var branch = "master";
  var workflowFile = "garmin-runs-sync.yml";

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(text, isError) {
    var el = $("garmin-refresh-status");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-error", !!isError);
  }

  function githubHeaders(pat) {
    return {
      Authorization: "Bearer " + pat,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
  }

  async function triggerSync(pat) {
    var url =
      "https://api.github.com/repos/" +
      owner +
      "/" +
      repo +
      "/actions/workflows/" +
      encodeURIComponent(workflowFile) +
      "/dispatches";
    var res = await fetch(url, {
      method: "POST",
      headers: githubHeaders(pat),
      body: JSON.stringify({ ref: branch }),
    });
    if (res.status === 204) return;
    var text = await res.text();
    throw new Error(text.slice(0, 320) || "HTTP " + res.status);
  }

  async function waitForLatestRun(pat, afterMs) {
    var url =
      "https://api.github.com/repos/" +
      owner +
      "/" +
      repo +
      "/actions/workflows/" +
      encodeURIComponent(workflowFile) +
      "/runs?per_page=5";
    for (var i = 0; i < 40; i++) {
      await new Promise(function (r) {
        setTimeout(r, 3000);
      });
      var res = await fetch(url, { headers: githubHeaders(pat) });
      if (!res.ok) continue;
      var data = await res.json();
      var runs = data.workflow_runs || [];
      for (var j = 0; j < runs.length; j++) {
        var run = runs[j];
        var created = new Date(run.created_at).getTime();
        if (created < afterMs - 5000) continue;
        if (run.status === "completed") {
          if (run.conclusion === "success") return { ok: true, run: run };
          return { ok: false, run: run };
        }
        setStatus("GitHub 正在同步…（" + run.status + "）", false);
      }
    }
    return { ok: null, run: null };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var syncBtn = $("garmin-github-sync-btn");
    if (!syncBtn) return;

    syncBtn.addEventListener("click", async function () {
      var pat = ($("garmin-github-token") && $("garmin-github-token").value) || "";
      pat = pat.trim();
      if (!pat) {
        setStatus("请填写 GitHub PAT（需能触发 Actions）。", true);
        return;
      }

      syncBtn.disabled = true;
      var started = Date.now();
      setStatus("正在触发 GitHub Actions 同步…", false);
      try {
        await triggerSync(pat);
        setStatus("已触发工作流，等待完成（约 30–90 秒）…", false);
        var result = await waitForLatestRun(pat, started);
        if (result.ok === true) {
          setStatus("同步成功。刷新首页即可看到最新跑步数据。", false);
        } else if (result.ok === false) {
          setStatus(
            "工作流失败（" +
              (result.run && result.run.conclusion) +
              "）。到 GitHub → Actions 查看日志，并确认已配置 Secret GARMIN_PERSONAL_API_KEY。",
            true
          );
        } else {
          setStatus(
            "已触发同步，但等待超时。稍后刷新首页，或在 GitHub Actions 里查看进度。",
            false
          );
        }
      } catch (e) {
        setStatus(
          (e && e.message ? e.message : String(e)) +
            " — PAT 需包含仓库 workflow / actions 权限。",
          true
        );
      } finally {
        syncBtn.disabled = false;
      }
    });
  });
})();