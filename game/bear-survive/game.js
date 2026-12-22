(function () {
  "use strict";

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlay-title");
  var overlayText = document.getElementById("overlay-text");
  var overlayBtn = document.getElementById("overlay-btn");
  var timeEl = document.getElementById("time");
  var zombiesEl = document.getElementById("zombie-count");

  var W = 640;
  var H = 480;
  canvas.width = W;
  canvas.height = H;

  var state = "intro";
  var introT = 0;
  var playTime = 0;
  var spawnAcc = 0;
  var mouse = { x: W / 2, y: H / 2, inside: false };

  var bear = {
    x: W / 2,
    y: H - 80,
    r: 16,
    speed: 165,
  };

  var door = { x: W / 2, y: 42, w: 70, h: 24 };
  var zombies = [];

  function resetGame() {
    bear.x = W / 2;
    bear.y = H - 80;
    zombies = [];
    playTime = 0;
    spawnAcc = 0;
    state = "playing";
    overlay.classList.add("hidden");
    canvas.focus();
  }

  function startIntro() {
    state = "intro";
    introT = 0;
    bear.x = W / 2;
    bear.y = H - 120;
    zombies = [];
    overlayTitle.textContent = "加班夜";
    overlayText.textContent =
      "办公楼里只剩显示屏的微光。熊熊趴在工位上睡着了……\n突然惊醒：门外有异响。移动鼠标导向，逃出僵尸包围。";
    overlayBtn.textContent = "立即醒来";
    overlay.classList.remove("hidden");
    overlay.classList.add("active");
  }

  function gameOver() {
    state = "over";
    overlayTitle.textContent = "被追上了";
    overlayText.textContent =
      "坚持时间：" + playTime.toFixed(1) + " 秒\n消灭不了加班，还躲不过僵尸。";
    overlayBtn.textContent = "再试一次";
    overlay.classList.remove("hidden");
    overlay.classList.add("active");
  }

  function spawnZombie() {
    var edge = Math.floor(Math.random() * 4);
    var x = 0;
    var y = 0;
    var pad = 20;
    if (edge === 0) {
      x = Math.random() * W;
      y = -pad;
    } else if (edge === 1) {
      x = W + pad;
      y = Math.random() * H;
    } else if (edge === 2) {
      x = Math.random() * W;
      y = H + pad;
    } else {
      x = -pad;
      y = Math.random() * H;
    }
    var t = Math.min(playTime, 120);
    var speed = 55 + t * 0.8 + Math.random() * 20;
    zombies.push({ x: x, y: y, r: 13 + Math.random() * 4, speed: speed });
  }

  function spawnRate() {
    var base = 1.15;
    return Math.max(0.22, base - playTime * 0.008);
  }

  function dist(ax, ay, bx, by) {
    var dx = ax - bx;
    var dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function update(dt) {
    if (state === "intro") {
      introT += dt;
      if (introT > 0.2) {
        bear.y += Math.max(0, (door.y + 30 - bear.y)) * dt * 1.2;
      }
      return;
    }
    if (state !== "playing") {
      return;
    }

    playTime += dt;
    spawnAcc += dt;
    while (spawnAcc >= spawnRate()) {
      spawnAcc -= spawnRate();
      spawnZombie();
    }
    if (playTime > 8 && Math.random() < dt * 0.35) {
      spawnZombie();
    }

    var tx = mouse.inside ? mouse.x : bear.x;
    var ty = mouse.inside ? mouse.y : bear.y - 40;
    var ang = Math.atan2(ty - bear.y, tx - bear.x);
    bear.x += Math.cos(ang) * bear.speed * dt;
    bear.y += Math.sin(ang) * bear.speed * dt;
    bear.x = Math.max(bear.r + 8, Math.min(W - bear.r - 8, bear.x));
    bear.y = Math.max(bear.r + 50, Math.min(H - bear.r - 8, bear.y));

    for (var i = 0; i < zombies.length; i++) {
      var z = zombies[i];
      var za = Math.atan2(bear.y - z.y, bear.x - z.x);
      z.x += Math.cos(za) * z.speed * dt;
      z.y += Math.sin(za) * z.speed * dt;
      if (dist(bear.x, bear.y, z.x, z.y) < bear.r + z.r - 4) {
        gameOver();
        return;
      }
    }

    timeEl.textContent = playTime.toFixed(1);
    zombiesEl.textContent = String(zombies.length);
  }

  function drawOffice() {
    ctx.fillStyle = "#2a2428";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(80, 70, 75, 0.5)";
    ctx.lineWidth = 1;
    for (var gx = 0; gx < W; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 55);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }
    for (var gy = 55; gy < H; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }

    ctx.fillStyle = "#1a2838";
    ctx.fillRect(0, 0, W, 52);
    ctx.fillStyle = "#3a2818";
    ctx.fillRect(door.x - door.w / 2, door.y - door.h / 2, door.w, door.h);
    ctx.fillStyle = "rgba(255, 200, 120, 0.15)";
    ctx.fillRect(door.x - door.w / 2 + 8, door.y - 4, door.w - 16, door.h - 6);

    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (var d = 0; d < 4; d++) {
      ctx.fillRect(40 + d * 140, 70, 50, 30);
    }
    ctx.font = "11px Microsoft YaHei";
    ctx.fillStyle = "rgba(200,180,180,0.35)";
    ctx.fillText("EXIT ▶ 门外", door.x - 28, door.y - 14);
  }

  function drawBear(x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 16, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#7a5a3a";
    ctx.beginPath();
    ctx.arc(-14, -14, 9, 0, Math.PI * 2);
    ctx.arc(14, -14, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b88355";
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f5d5b8";
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3d2c24";
    ctx.beginPath();
    ctx.ellipse(0, 4, 4, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ff2222";
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(-7, -2, 3.5, 0, Math.PI * 2);
    ctx.arc(7, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#8b2020";
    ctx.fillRect(-16, 10, 32, 6);
    ctx.fillStyle = "#a03030";
    ctx.fillRect(10, 14, 8, 12);

    ctx.restore();
  }

  function drawZombie(z) {
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.fillStyle = "#4a6348";
    ctx.beginPath();
    ctx.arc(0, 0, z.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1008";
    ctx.fillRect(-4, 2, 8, 4);
    ctx.fillStyle = "#dfe8d0";
    ctx.beginPath();
    ctx.arc(-4, -2, 3, 0, Math.PI * 2);
    ctx.arc(4, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a3010";
    ctx.beginPath();
    ctx.arc(-4, -2, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPaw(cx, cy, angle, size, alpha, glow) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = glow ? "#ffb090" : "#e87850";
    if (glow) {
      ctx.shadowColor = "rgba(255, 140, 90, 0.95)";
      ctx.shadowBlur = 12;
    } else {
      ctx.shadowColor = "rgba(255, 100, 60, 0.55)";
      ctx.shadowBlur = 5;
    }
    ctx.beginPath();
    ctx.ellipse(0, size * 0.35, size * 0.55, size * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    var toeOff = [
      [-size * 0.42, -size * 0.35, size * 0.16],
      [-size * 0.14, -size * 0.55, size * 0.15],
      [size * 0.14, -size * 0.55, size * 0.15],
      [size * 0.42, -size * 0.35, size * 0.16],
    ];
    for (var t = 0; t < toeOff.length; t++) {
      ctx.beginPath();
      ctx.arc(toeOff[t][0], toeOff[t][1], toeOff[t][2], 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMovementGuide() {
    if (state !== "playing") {
      return;
    }
    var tx = mouse.inside ? mouse.x : bear.x;
    var ty = mouse.inside ? mouse.y : bear.y - 60;
    var dx = tx - bear.x;
    var dy = ty - bear.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 8) {
      return;
    }
    var ang = Math.atan2(dy, dx) + Math.PI / 2;
    var ux = dx / len;
    var uy = dy / len;
    var step = 34;
    var start = bear.r + 22;
    var end = Math.max(start, len - 24);
    var i = 0;
    for (var d = start; d < end; d += step) {
      var px = bear.x + ux * d;
      var py = bear.y + uy * d;
      var fade = 0.55 + (i % 2) * 0.2;
      drawPaw(px, py, ang, 11, fade, false);
      i += 1;
    }
  }

  function draw() {
    drawOffice();
    drawMovementGuide();
    for (var i = 0; i < zombies.length; i++) {
      drawZombie(zombies[i]);
    }
    drawBear(bear.x, bear.y);
    if (state === "playing") {
      var tx = mouse.inside ? mouse.x : bear.x;
      var ty = mouse.inside ? mouse.y : bear.y - 60;
      var dx = tx - bear.x;
      var dy = ty - bear.y;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len >= 8) {
        var ang = Math.atan2(dy, dx) + Math.PI / 2;
        ctx.save();
        ctx.globalAlpha = 0.65;
        ctx.strokeStyle = "#ffcc99";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 6]);
        ctx.beginPath();
        ctx.arc(tx, ty, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawPaw(tx, ty, ang, 18, 1, true);
      }
    }

    if (state === "intro") {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, W, H);
    }
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function setMouse(e) {
    var rect = canvas.getBoundingClientRect();
    var sx = canvas.width / rect.width;
    var sy = canvas.height / rect.height;
    mouse.x = (e.clientX - rect.left) * sx;
    mouse.y = (e.clientY - rect.top) * sy;
    mouse.inside = true;
  }

  canvas.addEventListener("mousemove", setMouse);
  canvas.addEventListener("mouseenter", setMouse);
  canvas.addEventListener("mouseleave", function () {
    mouse.inside = false;
  });
  canvas.addEventListener(
    "touchmove",
    function (e) {
      if (e.touches[0]) {
        setMouse(e.touches[0]);
      }
      e.preventDefault();
    },
    { passive: false }
  );
  canvas.addEventListener("touchstart", function (e) {
    if (e.touches[0]) {
      setMouse(e.touches[0]);
    }
  });

  overlayBtn.addEventListener("click", function () {
    if (state === "intro" || state === "over") {
      resetGame();
    }
  });

  startIntro();
  requestAnimationFrame(loop);
})();