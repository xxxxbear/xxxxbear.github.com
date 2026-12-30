/** 运动档案 · 熊 + 暗号解锁「全部记录」区块（搞笑用） */
(function () {
  "use strict";

  var PASS = "nishishabi";
  var STORAGE = "garminGarminFieldUnlock";

  window.GarminArchiveUnlock = {
    isUnlocked: function () {
      try {
        return sessionStorage.getItem(STORAGE) === "1";
      } catch (e) {
        return false;
      }
    },
    unlock: function () {
      try {
        sessionStorage.setItem(STORAGE, "1");
      } catch (e) {}
      window.dispatchEvent(new CustomEvent("garmin-archive-unlock"));
    },
    revealArchive: function () {
      var section = document.getElementById("garmin-archive-section");
      if (section) section.hidden = false;
      document.body.classList.add("garmin-archive-unlocked");
      if (window.GarminArchivePage && window.GarminArchivePage.tryStart) {
        window.GarminArchivePage.tryStart();
      }
    },
  };

  function $(id) {
    return document.getElementById(id);
  }

  function openModal() {
    var modal = $("garmin-unlock-modal");
    var input = $("garmin-unlock-input");
    var msg = $("garmin-unlock-msg");
    if (!modal || !input) return;
    if (window.GarminArchiveUnlock.isUnlocked()) {
      if (msg) msg.textContent = "已解锁：全部记录已放开，熊去打盹了。";
    } else if (msg) {
      msg.textContent = "";
    }
    modal.hidden = false;
    input.value = "";
    input.focus();
  }

  function closeModal() {
    var modal = $("garmin-unlock-modal");
    if (modal) modal.hidden = true;
  }

  function submit() {
    var input = $("garmin-unlock-input");
    var msg = $("garmin-unlock-msg");
    if (!input || !msg) return;
    var v = input.value.trim();
    if (v === PASS) {
      if (!window.GarminArchiveUnlock.isUnlocked()) {
        window.GarminArchiveUnlock.unlock();
      } else {
        window.GarminArchiveUnlock.revealArchive();
      }
      msg.textContent = "暗号正确。全部记录展开中……";
      setTimeout(closeModal, 550);
      return;
    }
    msg.textContent =
      v === "" ? "你先张嘴啊。" : "错。熊刚刚翻了白眼（密码强度：不存在）。";
  }

  function boot() {
    var bear = $("garmin-bear-unlock");
    if (bear) bear.addEventListener("click", openModal);
    var ok = $("garmin-unlock-submit");
    var cancel = $("garmin-unlock-cancel");
    var input = $("garmin-unlock-input");
    var modal = $("garmin-unlock-modal");
    if (ok) ok.addEventListener("click", submit);
    if (cancel) cancel.addEventListener("click", closeModal);
    if (input) {
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") submit();
        if (e.key === "Escape") closeModal();
      });
    }
    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal();
      });
    }
    window.addEventListener("garmin-archive-unlock", function () {
      window.GarminArchiveUnlock.revealArchive();
    });
    if (window.GarminArchiveUnlock.isUnlocked()) {
      window.GarminArchiveUnlock.revealArchive();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();