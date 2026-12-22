(function () {
  "use strict";

  var PRESETS = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 16, cols: 16, mines: 40 },
    hard: { rows: 16, cols: 30, mines: 99 },
  };

  var boardEl = document.getElementById("board");
  var statusEl = document.getElementById("status");
  var minesLeftEl = document.getElementById("mines-left");
  var timerEl = document.getElementById("timer");
  var levelEl = document.getElementById("level");
  var newGameBtn = document.getElementById("new-game");

  var rows = 9;
  var cols = 9;
  var mineCount = 10;
  var grid = [];
  var revealedCount = 0;
  var flaggedCount = 0;
  var gameOver = false;
  var won = false;
  var minesPlaced = false;
  var timer = 0;
  var timerId = null;
  var longPressTimer = null;

  function Cell() {
    return {
      mine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    };
  }

  function resetGrid() {
    grid = [];
    for (var r = 0; r < rows; r++) {
      var row = [];
      for (var c = 0; c < cols; c++) {
        row.push(new Cell());
      }
      grid.push(row);
    }
    revealedCount = 0;
    flaggedCount = 0;
    gameOver = false;
    won = false;
    minesPlaced = false;
    stopTimer();
    timer = 0;
    timerEl.textContent = "0";
    updateMinesLeft();
    setStatus("左键翻开，右键插旗；手机长按插旗");
    statusEl.className = "status";
  }

  function stopTimer() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function startTimer() {
    if (timerId !== null) {
      return;
    }
    timerId = setInterval(function () {
      timer += 1;
      timerEl.textContent = String(timer);
    }, 1000);
  }

  function updateMinesLeft() {
    var left = mineCount - flaggedCount;
    minesLeftEl.textContent = String(left < 0 ? 0 : left);
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function inBounds(r, c) {
    return r >= 0 && r < rows && c >= 0 && c < cols;
  }

  function neighbors(r, c) {
    var list = [];
    for (var dr = -1; dr <= 1; dr++) {
      for (var dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) {
          continue;
        }
        var nr = r + dr;
        var nc = c + dc;
        if (inBounds(nr, nc)) {
          list.push([nr, nc]);
        }
      }
    }
    return list;
  }

  function placeMines(safeR, safeC) {
    var placed = 0;
    while (placed < mineCount) {
      var r = Math.floor(Math.random() * rows);
      var c = Math.floor(Math.random() * cols);
      if (grid[r][c].mine) {
        continue;
      }
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) {
        continue;
      }
      grid[r][c].mine = true;
      placed += 1;
    }
    for (var rr = 0; rr < rows; rr++) {
      for (var cc = 0; cc < cols; cc++) {
        if (grid[rr][cc].mine) {
          grid[rr][cc].adjacent = -1;
          continue;
        }
        var n = 0;
        neighbors(rr, cc).forEach(function (pair) {
          if (grid[pair[0]][pair[1]].mine) {
            n += 1;
          }
        });
        grid[rr][cc].adjacent = n;
      }
    }
    minesPlaced = true;
  }

  function revealCell(r, c) {
    var cell = grid[r][c];
    if (cell.revealed || cell.flagged || gameOver) {
      return;
    }
    if (!minesPlaced) {
      placeMines(r, c);
      startTimer();
    }
    cell.revealed = true;
    revealedCount += 1;
    if (cell.mine) {
      endGame(false);
      return;
    }
    if (cell.adjacent === 0) {
      neighbors(r, c).forEach(function (pair) {
        revealCell(pair[0], pair[1]);
      });
    }
    if (revealedCount === rows * cols - mineCount) {
      endGame(true);
    }
  }

  function endGame(isWin) {
    gameOver = true;
    won = isWin;
    stopTimer();
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cell = grid[r][c];
        if (cell.mine) {
          cell.revealed = true;
        }
      }
    }
    if (isWin) {
      setStatus("恭喜通关！用时 " + timer + " 秒");
      statusEl.className = "status win";
    } else {
      setStatus("踩雷了… 点「新游戏」再来");
      statusEl.className = "status lose";
    }
    renderBoard();
  }

  function toggleFlag(r, c) {
    var cell = grid[r][c];
    if (cell.revealed || gameOver) {
      return;
    }
    cell.flagged = !cell.flagged;
    flaggedCount += cell.flagged ? 1 : -1;
    updateMinesLeft();
    renderBoard();
  }

  function cellClass(cell) {
    var cls = "cell";
    if (cell.flagged) {
      cls += " flagged";
    }
    if (cell.revealed) {
      cls += " revealed";
      if (cell.mine) {
        cls += " mine";
      } else if (cell.adjacent > 0) {
        cls += " n" + cell.adjacent;
      }
    }
    return cls;
  }

  function cellLabel(cell) {
    if (!cell.revealed || cell.flagged) {
      return "";
    }
    if (cell.mine) {
      return "";
    }
    return cell.adjacent > 0 ? String(cell.adjacent) : "";
  }

  function renderBoard() {
    boardEl.style.gridTemplateColumns = "repeat(" + cols + ", 28px)";
    boardEl.innerHTML = "";
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cell = grid[r][c];
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = cellClass(cell);
        btn.textContent = cellLabel(cell);
        btn.disabled = gameOver && !cell.mine && !won;
        if (cell.flagged) {
          btn.textContent = "";
        }
        (function (rr, cc, el) {
          el.addEventListener("click", function (e) {
            if (e.button !== 0) {
              return;
            }
            revealCell(rr, cc);
            renderBoard();
          });
          el.addEventListener("contextmenu", function (e) {
            e.preventDefault();
            toggleFlag(rr, cc);
          });
          el.addEventListener("touchstart", function (e) {
            clearTimeout(longPressTimer);
            longPressTimer = setTimeout(function () {
              toggleFlag(rr, cc);
            }, 450);
          }, { passive: true });
          el.addEventListener("touchend", function () {
            clearTimeout(longPressTimer);
          });
          el.addEventListener("touchmove", function () {
            clearTimeout(longPressTimer);
          });
        })(r, c, btn);
        boardEl.appendChild(btn);
      }
    }
  }

  function newGame() {
    var preset = PRESETS[levelEl.value] || PRESETS.easy;
    rows = preset.rows;
    cols = preset.cols;
    mineCount = preset.mines;
    resetGrid();
    renderBoard();
  }

  newGameBtn.addEventListener("click", newGame);
  levelEl.addEventListener("change", newGame);

  newGame();
})();