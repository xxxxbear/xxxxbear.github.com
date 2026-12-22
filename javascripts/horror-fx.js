(function () {
  "use strict";

  if (!document.body.classList.contains("horror-theme")) {
    return;
  }

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  var canvas = document.getElementById("dongzhi-snow");
  if (!canvas) {
    return;
  }

  var ctx = canvas.getContext("2d");
  var parts = [];
  var width = 0;
  var height = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.min(90, Math.floor((width * height) / 14000));
    while (parts.length < count) {
      parts.push(makePart(true));
    }
    parts.length = count;
  }

  function makePart(randomY) {
    var ash = Math.random() > 0.82;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 10,
      r: ash ? Math.random() * 1.8 + 0.4 : Math.random() * 2.5 + 1,
      speed: Math.random() * 0.8 + 0.25,
      drift: Math.random() * 0.4 - 0.2,
      ash: ash,
      pulse: Math.random() * Math.PI * 2,
    };
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.y -= p.speed;
      p.x += p.drift + Math.sin(p.pulse) * 0.12;
      p.pulse += 0.02;
      if (p.y < -10) {
        parts[i] = makePart(false);
        parts[i].y = height + 5;
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      if (p.ash) {
        ctx.fillStyle = "rgba(160, 160, 170, " + (0.15 + Math.random() * 0.12) + ")";
      } else {
        ctx.fillStyle = "rgba(220, 50, 45, " + (0.25 + Math.sin(p.pulse) * 0.15) + ")";
      }
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(tick);

  var glitchEvery = 7000 + Math.random() * 5000;
  setInterval(function () {
    document.body.classList.add("horror-glitch-hit");
    setTimeout(function () {
      document.body.classList.remove("horror-glitch-hit");
    }, 180);
  }, glitchEvery);
})();