(function () {
  "use strict";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  var canvas = document.getElementById("dongzhi-snow");
  if (!canvas) {
    return;
  }

  var ctx = canvas.getContext("2d");
  var flakes = [];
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

    var count = Math.min(140, Math.floor((width * height) / 9000));
    if (flakes.length < count) {
      for (var i = flakes.length; i < count; i++) {
        flakes.push(makeFlake(true));
      }
    } else if (flakes.length > count) {
      flakes.length = count;
    }
  }

  function makeFlake(randomY) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -10,
      r: Math.random() * 2.2 + 0.6,
      speed: Math.random() * 1.2 + 0.4,
      drift: Math.random() * 0.6 - 0.3,
      opacity: Math.random() * 0.45 + 0.35,
    };
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.speed;
      f.x += f.drift + Math.sin(f.y * 0.008 + i) * 0.15;

      if (f.y > height + 8) {
        flakes[i] = makeFlake(false);
        continue;
      }

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 255, 255, " + f.opacity + ")";
      ctx.fill();
    }

    requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(tick);
})();