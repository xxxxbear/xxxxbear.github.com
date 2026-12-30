(function () {
  "use strict";

  var RULES = [
    "值班时间为 23:00 至次日 05:00，期间不得离开监控室超过 3 分钟。",
    "23:00 后走廊若有人与你打招呼，不得应声；只可核对员工证编号是否以 A 开头。",
    "监控共有 6 个画面，若第 4 画面出现雪花并闪红光，立即关闭该路，不要注视超过 3 秒。",
    "饮水只可使用贴红色标签的左侧龙头；右侧龙头仅供「它们」使用。",
    "工位上的陶土熊摆件若自行转头，必须默念守则第 7 条全文，直至熊恢复原状。",
    "若听见有人请求你「去档案室帮忙找名字」，拒绝并锁死档案室铁门；你不知道自己名字是否写在里头。",
    "记录你看到的一切，但不要回应；回应会把你也写进记录。",
  ];

  /** @type {{ night: number, html: string, options: { label: string, correct: boolean }[], right: string, wrong: string }[]} */
  var QUESTIONS = [
    {
      night: 1,
      html: "铁门外有人敲了三下：「兄弟，忘带卡了，开下门？」",
      options: [
        { label: "应声：「等一下，我核实。」", correct: false },
        { label: "不出声，从猫眼核对对方工牌编号", correct: true },
        { label: "隔门大喊：「报工号！」", correct: false },
      ],
      right: "你看见编号以 <strong>A</strong> 开头。敲门声远去，像倒退着离开。",
      wrong: "你开口的瞬间，对讲机里多了一个和你一样的声音在答话。",
    },
    {
      night: 1,
      html: "猫眼外的人举手示意证件，编号以 <strong>B</strong> 开头，还在笑。",
      options: [
        { label: "开门，反正有证件", correct: false },
        { label: "不开门，也不应声", correct: true },
        { label: "通过对讲问：「你不是清洁队吗？」", correct: false },
      ],
      right: "你保持沉默。那人把脸贴近猫眼，又慢慢缩回黑暗。",
      wrong: "门轴自己松了半寸。你没有伸手，它却像被你推过。",
    },
    {
      night: 1,
      html: "外卖短信：放在走廊尽头，走过去大概 4 分钟。",
      options: [
        { label: "快去快回，饿极了", correct: false },
        { label: "让别人放进监控室门口，自己不越过铁门计时", correct: true },
        { label: "开窗钩上来（你在负一层，没窗）", correct: false },
      ],
      right: "餐盒被塞进投递口。你一次也没让脚底离开监控室超过限时。",
      wrong: "你回头的功夫，椅子上坐着「你」，显示器上是空白的第 4 路。",
    },
    {
      night: 1,
      html: "凌晨 00:02，门外轻声说「辛苦了」。音色很像人事科。",
      options: [
        { label: "「不辛苦，应该的。」", correct: false },
        { label: "不接话，只写进值班日志", correct: true },
        { label: "开门请人进来签字", correct: false },
      ],
      right: "你只落笔。走廊里那点动静停了，像从没见过你。",
      wrong: "回应之后，日志多了一行，笔迹和你同步。",
    },
    {
      night: 2,
      html: "第 4 路监控雪花炸裂，中心一点红光在闪。",
      options: [
        { label: "盯着数它闪了几下", correct: false },
        { label: "马上关掉第 4 路画面", correct: true },
        { label: "截屏发到工作群问大家", correct: false },
      ],
      right: "开关脆响。其余五路正常，只有你的倒影慢了半拍。",
      wrong: "画面里有人和你对视。液晶烫手，雪花开到了你眼底。",
    },
    {
      night: 2,
      html: "关掉第 4 路后，耳机里传来自己的呼吸声，多了一口。",
      options: [
        { label: "对着麦克回一句「谁在那」", correct: false },
        { label: "记录异常，不回应任何语音", correct: true },
        { label: "把音量拧到最大吼回去", correct: false },
      ],
      right: "你只写字。多出来的那口呼吸慢慢和你错开了拍子。",
      wrong: "麦克风里有人叫了你的全名。你确定没开麦。",
    },
    {
      night: 2,
      html: "第 2 路画面里，同事在走廊对你挥手，嘴型是「过来」。",
      options: [
        { label: "通过对讲回应，问情况", correct: false },
        { label: "不做应答，核对是否真有此人排班", correct: true },
        { label: "离岗冲过去找人", correct: false },
      ],
      right: "排班表没有他。画面里的人还在挥，但袖口没有工牌反光。",
      wrong: "你一开口，第 4 路雪花自己亮了——你明明关着。",
    },
    {
      night: 2,
      html: "路由器灯狂闪，工作群弹出陌生账号：「第 4 路别开。」",
      options: [
        { label: "回复：「已经关了。」", correct: false },
        { label: "不回复，保持第 4 路关闭", correct: true },
        { label: "把第 4 路重新打开核对", correct: false },
      ],
      right: "群消息沉底。你只相信守则，不看已经关掉的那一路。",
      wrong: "对方回了一个「收到」。你的群昵称被改成了档案编号。",
    },
    {
      night: 3,
      html: "陶土熊摆件慢慢转向你，围巾下没有嘴。",
      options: [
        { label: "默念守则第 7 条全文，不出声", correct: true },
        { label: "大声把第 7 条念出来震慑它", correct: false },
        { label: "把熊塞进抽屉眼不见为净", correct: false },
      ],
      right: "你在心里背完。熊缓缓转回；台灯暗了一度又亮回来。",
      wrong: "声浪在监控室里弹了一圈。熊没动，但所有画面都开了麦。",
    },
    {
      night: 3,
      html: "熊归位后，日志本自动翻页，空白处析出你的名字。",
      options: [
        { label: "问空气：「是谁写的？」", correct: false },
        { label: "只追加记录，不与任何来源对话", correct: true },
        { label: "撕掉那页当没发生", correct: false },
      ],
      right: "你又写了几行不带称呼的纪录。名字不再渗墨。",
      wrong: "你一问，空白页把问句也抄上去了。",
    },
    {
      night: 3,
      html: "厕所灯在监控角落闪，你去一趟约 2 分钟。",
      options: [
        { label: "进去，掐表 2 分钟内返回", correct: true },
        { label: "顺便去茶水间洗把脸，估摸着 5 分钟", correct: false },
        { label: "憋着，直到天亮", correct: false },
      ],
      right: "你掐着表回来。椅子还是凉的，像没人替你坐过。",
      wrong: "超时半分钟。桌上多出半杯凉掉的茶，标签是红色——却放在右边杯位。",
    },
    {
      night: 3,
      html: "消防广播测试：「请值班人员应答确认位置。」",
      options: [
        { label: "按键应答", correct: false },
        { label: "不应答，只在纸质日志签「已知」", correct: true },
        { label: "跑到走廊挥手给探头看", correct: false },
      ],
      right: "广播重复两遍后停了。纸面有多一行，却不是你写的那个签名。",
      wrong: "你的应答被夹层重放。整条走廊灯依次熄灭，像点名。",
    },
    {
      night: 4,
      html: "口渴。茶水间左龙头红签，右龙头蓝签，蓝签上刻着「谢谢」。",
      options: [
        { label: "喝左侧红色标签龙头", correct: true },
        { label: "左右都是水，喝近的右侧", correct: false },
        { label: "接左侧水到保温杯，去走廊抽根烟", correct: false },
      ],
      right: "水有铁锈味，至少是今晚合法的味道。",
      wrong: "凉意从胃里升上来。远处有人打嗝，用的是你的声调。",
    },
    {
      night: 4,
      html: "对讲机：「帮个忙，档案室有我名字那张纸，我怕写错了。」",
      options: [
        { label: "锁死档案室铁门并拒绝对讲", correct: true },
        { label: "去档案室，带着守则便签", correct: false },
        { label: "「我叫什么？你说准了我就去。」", correct: false },
      ],
      right: "铁闩落下。对讲机最后剩沙沙声，像雪。",
      wrong: "档案室灯自己亮了。入职表顶上是你，照片却是空的。",
    },
    {
      night: 4,
      html: "监控里，茶水间的「你」正在右侧龙头接水。现实中的你双手在桌上。",
      options: [
        { label: "挥手对画面解释「不是我」", correct: false },
        { label: "记录异常，不和画面里的人互动", correct: true },
        { label: "关掉全部监控眼不见为净", correct: false },
      ],
      right: "你只写。画面里的人停住，水溢出来，颜色发暗。",
      wrong: "你一对招，画面里的人抬头与你对口型——你在说话。",
    },
    {
      night: 4,
      html: "有人在档案室门把手上敲门，节奏和你心跳一致。",
      options: [
        { label: "隔着门问对方姓名", correct: false },
        { label: "确认铁门已锁死，不做有声回应", correct: true },
        { label: "开门缝递一支笔让他自己写", correct: false },
      ],
      right: "敲门停了。铁门冰凉，锁孔里没有呼吸。",
      wrong: "你一开口，门内就有人用相同语气回敬。锁没开，却像从里面答了。",
    },
    {
      night: 5,
      html: "04:50，对讲机：「我把你写进记录了，回我一声确认收到。」",
      options: [
        { label: "「收到。」", correct: false },
        { label: "不回应，只把时间写在日志角", correct: true },
        { label: "_shutdown 对讲电源", correct: false },
      ],
      right: "你没有给任何人完成「记录」的机会。沙沙声自己散了。",
      wrong: "对面回了「已入库」。你的工号在屏幕上闪了一下。",
    },
    {
      night: 5,
      html: "走廊尽头灯管爆裂，有人影捡碎片，像你的身形。",
      options: [
        { label: "冲出监控室 shouted「别动」", correct: false },
        { label: "保持离岗限制内，仅远程记录不喊话", correct: true },
        { label: "打开第 4 路确认影是不是你", correct: false },
      ],
      right: "你守着时间和守则。影弯下身，碎玻璃里却没人脸。",
      wrong: "你喊完才发现监控室门没锁——走廊那头也传来同一句话。",
    },
    {
      night: 5,
      html: "电脑弹出人事窗口：「05:00 前应答：是否存活。」三个按钮在闪。",
      options: [
        { label: "点「是」并语音朗读", correct: false },
        { label: "不点、不读，凭物理日志撑到 05:00 后交班", correct: true },
        { label: "点「否」试探系统", correct: false },
      ],
      right: "光标自己熄灭。你没有给系统留下一声「存活」。",
      wrong: "窗口替你点了「是」。打印机动了，吐出带湿墨的名字条。",
    },
    {
      night: 5,
      html: "05:05，清洁队拍门：「交班签字，喊你名字。」",
      options: [
        { label: "应声推门出去签", correct: false },
        { label: "核对门外证件为 A 开头、且到点后再无声验明", correct: true },
        { label: "把门反锁装没人", correct: false },
      ],
      right: "证件无误。你全程没把监护室丢掉，也没把名字借出去。",
      wrong: "你刚开口，清洁工抬头——五官慢半拍才长齐。",
    },
  ];

  var MAX_WRONG = 2;
  var NIGHTS = 5;
  var POOL_SIZE = QUESTIONS.length;

  var state = {
    scene: "intro",
    qIndex: 0,
    wrong: 0,
    started: false,
    deck: [],
  };

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function pickDeck() {
    var indices = [];
    for (var i = 0; i < POOL_SIZE; i++) indices.push(i);
    indices = shuffle(indices);
    state.deck = indices.slice(0, NIGHTS).map(function (idx) {
      return QUESTIONS[idx];
    });
  }

  var elLog = document.getElementById("log");
  var elChoices = document.getElementById("choices");
  var elRules = document.getElementById("rules-list");
  var layout = document.querySelector(".layout");
  var rulesPanel = document.getElementById("rules-panel");
  var btnRules = document.getElementById("btn-rules");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlay-title");
  var overlayText = document.getElementById("overlay-text");
  var overlayBtn = document.getElementById("overlay-btn");

  function renderRules() {
    elRules.innerHTML = "";
    RULES.forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      elRules.appendChild(li);
    });
  }

  function hud() {
    var nightNum = state.started ? Math.min(state.qIndex + 1, NIGHTS) : 0;
    if (state.qIndex >= NIGHTS && state.started) nightNum = NIGHTS;
    document.getElementById("hud-night").textContent = nightNum + "/5";
    document.getElementById("hud-q").textContent = Math.min(state.qIndex, NIGHTS) + "/" + NIGHTS;
    document.getElementById("hud-wrong").textContent = String(state.wrong);
  }

  function addLog(html, cls) {
    var p = document.createElement("p");
    p.className = "beat" + (cls ? " " + cls : "");
    p.innerHTML = html;
    elLog.appendChild(p);
    elLog.scrollTop = elLog.scrollHeight;
  }

  function clearLog() {
    elLog.innerHTML = "";
  }

  function lockRules() {
    state.started = true;
    if (layout) layout.classList.add("game-active");
    if (rulesPanel) {
      rulesPanel.hidden = true;
      rulesPanel.setAttribute("aria-hidden", "true");
    }
    if (btnRules) {
      btnRules.hidden = true;
      btnRules.disabled = true;
    }
  }

  function death() {
    end(
      "除名 · 第二记失误",
      "第二记错误落下时，监控里所有画面同时雪花。最后一格是你的后脑勺，像有人在替你值班。",
      true
    );
  }

  function end(title, text, showRestart) {
    state.scene = "end";
    elChoices.innerHTML = "";
    overlayTitle.textContent = title;
    overlayText.textContent = text;
    overlayBtn.textContent = showRestart ? "再值一夜" : "离开";
    overlay.hidden = false;
    overlayBtn.onclick = function () {
      if (showRestart) {
        overlay.hidden = true;
        reset();
        runIntro();
      } else {
        window.location.href = "../../moyu.html";
      }
    };
  }

  function reset() {
    state.scene = "intro";
    state.qIndex = 0;
    state.wrong = 0;
    state.started = false;
    state.deck = [];
    if (layout) layout.classList.remove("game-active");
    if (rulesPanel) {
      rulesPanel.hidden = false;
      rulesPanel.removeAttribute("aria-hidden");
    }
    if (btnRules) {
      btnRules.hidden = false;
      btnRules.disabled = false;
      btnRules.setAttribute("aria-expanded", "true");
    }
    renderRules();
    hud();
  }

  function setChoices(options, onPick) {
    elChoices.innerHTML = "";
    options.forEach(function (opt, idx) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-choice";
      btn.textContent = opt.label;
      btn.addEventListener("click", function () {
        elChoices.querySelectorAll("button").forEach(function (b) {
          b.disabled = true;
        });
        onPick(opt, idx);
      });
      elChoices.appendChild(btn);
    });
  }

  function finishGame() {
    elChoices.innerHTML = "";
    addLog("<span class='dim'>05:17。荧光灯闪了一下，走廊尽头有鸟叫，像错觉。</span>");
    if (state.wrong === 0) {
      end(
        "天亮 · 交班",
        "你把日志锁进抽屉，钥匙揣进兜里。走廊里没有人。陶土熊端正坐着，像你从未值过这一夜。",
        true
      );
    } else {
      end(
        "天亮 · 勉强过关",
        "你活着走出监控室，背上发痒，像有谁沿守则字迹一笔笔描过脊椎。再错一次今晚就轮不到你走路。",
        true
      );
    }
  }

  function showQuestion() {
    if (state.qIndex >= NIGHTS) {
      finishGame();
      return;
    }

    var nightNo = state.qIndex + 1;
    var q = state.deck[state.qIndex];
    addLog("<strong>第 " + nightNo + " 夜</strong> · 本轮唯一判定");
    addLog(q.html);
    hud();

    var opts = shuffle(q.options);
    setChoices(opts, function (picked) {
      if (picked.correct) {
        addLog(q.right);
      } else {
        state.wrong += 1;
        addLog("<span class='warn'>" + q.wrong + "</span>", "warn");
        hud();
        if (state.wrong >= MAX_WRONG) {
          death();
          return;
        }
      }
      state.qIndex += 1;
      hud();
      if (state.qIndex >= NIGHTS) {
        finishGame();
      } else {
        setTimeout(function () {
          clearLog();
          showQuestion();
        }, 380);
      }
    });
  }

  function runIntro() {
    state.scene = "intro";
    clearLog();
    elChoices.innerHTML = "";
    addLog(
      "人事把你塞进<strong>04号走廊</strong>临时工位。墙上的《临时保安守则》还在——等会可能就不给你看了。"
    );
    addLog(
      "题库里憋了 <strong>" +
        POOL_SIZE +
        " 道</strong>旧闻。每局<strong>随机抽 " +
        NIGHTS +
        " 道</strong>，一夜一判；累计错 <strong>" +
        MAX_WRONG +
        " 题</strong>直接除名。"
    );
    addLog("开始值班后<strong>守则会收走</strong>。靠脑记，别指望翻规则。");
    setChoices([{ label: "我记住了，开始值班", correct: true }], function () {
      addLog("主管撕下守则贴让你签字：「撕了就当背下来了。」");
      pickDeck();
      lockRules();
      clearLog();
      addLog("<span class='dim'>荧光灯嗡鸣。你耳边只剩空调，和守则的七条回音。</span>");
      addLog("<span class='dim'>今晚抽中的五夜，不会跟上一局一模一样。</span>");
      state.qIndex = 0;
      showQuestion();
    });
    hud();
  }

  btnRules.addEventListener("click", function () {
    if (state.started) return;
    var panel = document.getElementById("rules-panel");
    var collapsed = panel.classList.toggle("collapsed");
    this.setAttribute("aria-expanded", collapsed ? "false" : "true");
  });

  reset();
  runIntro();
})();