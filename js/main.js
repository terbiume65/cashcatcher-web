import {
  CARD_DEFS, CHARACTERS, CHAR_BY_ID, DEFAULT_RULES, GAME_MODES, SAVE_KEY, UI,
} from "./config.js";
import { loadData, data, mapList, preloadImages } from "./data.js";
import { audio } from "./audio.js";
import { BoardRenderer } from "./board.js";
import { Game } from "./game.js";
import { UI as GameUI } from "./ui.js";
import { $, $$, el, money, num } from "./utils.js";

const ui = new GameUI();
let board = null;
let currentGame = null;
let currentConfig = null;

const setup = {
  step: 1,
  cat: "classic",
  mapId: "beijing",
  seats: CHARACTERS.map((c, i) => ({
    charId: c.id,
    mode: i === 0 ? "human" : i < 3 ? "ai" : "off",
  })),
  rules: {
    ...DEFAULT_RULES,
    startCash: 100000,
    target: 500000,
    months: 2,
    speed: 1,
  },
};

function activeSeats() {
  return setup.seats.filter((s) => s.mode !== "off");
}

function selectedMap() {
  return data().maps[setup.mapId];
}

// ---------------------------------------------------------------- boot
async function boot() {
  try {
    ui.setBoot(0.08, "读取地图与本地化文本……");
    await loadData();
    ui.setBoot(0.55, "载入界面与角色素材……");
    const images = [
      "assets/art/UI/PregameMenu/game_title.png",
      "assets/art/UI/UI_load.png",
      "assets/art/UI/PregameMenu/mapChosingPage.png",
      "assets/art/UI/PregameMenu/gamechose.png",
      ...CHARACTERS.flatMap((c) => [c.head, c.hud]),
      ...mapList().map((m) => `assets/art/UI/PregameMenu/MapIcon/${m.icon}`),
    ];
    // Warm the cache in the background; never let image decode block the UI.
    for (const src of images) {
      const img = new Image();
      img.src = src;
    }
    ui.setBoot(0.9, "准备棋盘……");
    bindTitle();
    bindSetup();
    buildSetup();
    ui.setBoot(1);
    ui.hideBoot();
    ui.showScreen("title");
    ui.updateTitleSave();
    audio.setMusic("assets/music/titlemusic.mp3");
    window.addEventListener("pointerdown", () => audio.unlock(), { once: true });
    const params = new URLSearchParams(location.search);
    if (params.get("screen") === "setup") {
      resetSetup();
      ui.showScreen("setup");
    } else if (params.get("screen") === "game") {
      if (params.get("map") && data().maps[params.get("map")]) setup.mapId = params.get("map");
      start();
      if (params.get("freeze")) {
        setTimeout(() => {
          if (params.get("built") && currentGame) {
            const g = currentGame;
            const owned = Object.values(g.estates).slice(0, 14);
            owned.forEach((e, i) => {
              e.owner = i % g.players.length;
              e.level = i % 5;
            });
            g.ui.updateHUD();
            g.board.focusPlayer(g.currentPlayer(), true);
          }
          board?.freeze();
        }, 900);
      }
    }
  } catch (err) {
    console.error(err);
    ui.fatal("启动失败：\n" + (err?.message || err)
      + "\n\n请通过 start.command 或 python3 -m http.server 启动，\n不要直接双击 index.html（浏览器会拦截本地数据读取）。");
  }
}

// ---------------------------------------------------------------- title
function bindTitle() {
  $("#btn-new").addEventListener("click", () => {
    audio.unlock();
    audio.playSfx("click");
    resetSetup();
    ui.showScreen("setup");
  });
  $("#btn-continue").addEventListener("click", () => {
    audio.playSfx("click");
    loadSave();
  });
  $("#btn-howto").addEventListener("click", () => ui.showHowTo());
  $("#btn-title-settings").addEventListener("click", () => ui.showSettings());
  ui.closeModal();
  ui.onMainMenu = () => {
    currentGame?.stop();
    ui.closeModal(null);
    ui.showScreen("title");
    ui.updateTitleSave();
    audio.setMusic("assets/music/titlemusic.mp3");
    currentGame = null;
    ui.game = null;
  };
  ui.onQuitRequest = () => {
    currentGame?.stop();
    ui.closeModal(null);
    ui.showScreen("title");
    ui.updateTitleSave();
    audio.setMusic("assets/music/titlemusic.mp3");
    currentGame = null;
    ui.game = null;
  };
  ui.onLoadSave = () => loadSave();
  ui.onRestart = () => {
    if (currentGame) {
      currentConfig = { mapId: currentGame.map.id, seats: currentGame.seats, rules: { ...currentGame.rules } };
      currentGame.stop();
    }
    ui.closeModal(null);
    if (currentConfig) startGame(currentConfig, { fresh: true });
    else {
      ui.showScreen("setup");
    }
  };
}

// add a tiny title helper without touching ui.js's public surface
GameUI.prototype.updateTitleSave = function updateTitleSave() {
  const btn = document.getElementById("btn-continue");
  if (!btn) return;
  let save = null;
  try {
    save = localStorage.getItem(SAVE_KEY);
  } catch {
    save = null;
  }
  btn.classList.toggle("hidden", !save);
  if (save) {
    try {
      const d = JSON.parse(save);
      const map = data().maps[d.mapId];
      btn.textContent = `继续游戏 · ${map?.name || ""}`;
    } catch {
      btn.textContent = "继续游戏";
    }
  }
};

function resetSetup() {
  setup.step = 1;
  setup.cat = "classic";
  setup.mapId = "beijing";
  setup.seats = CHARACTERS.map((c, i) => ({
    charId: c.id,
    mode: i === 0 ? "human" : i < 3 ? "ai" : "off",
  }));
  setup.rules = { ...DEFAULT_RULES, startCash: 100000, target: 500000, months: 2, speed: 1 };
  buildSetup();
}

// ---------------------------------------------------------------- setup
function bindSetup() {
  $("#setup-home").addEventListener("click", () => {
    audio.playSfx("click");
    ui.showScreen("title");
    ui.updateTitleSave();
  });
  $("#setup-back").addEventListener("click", () => {
    audio.playSfx("click");
    if (setup.step > 1) {
      setup.step -= 1;
      renderSetup();
    } else {
      ui.showScreen("title");
    }
  });
  $("#setup-next").addEventListener("click", () => {
    audio.playSfx("click");
    if (setup.step < 3) {
      if (!validateStep()) return;
      setup.step += 1;
      renderSetup();
    } else {
      start();
    }
  });
}

function buildSetup() {
  renderCharacterGrid();
  renderMapTabs();
  renderMapGrid();
  renderRules();
  renderSetup();
}

function renderSetup() {
  $$(".setup-page").forEach((p) => p.classList.toggle("hidden", Number(p.dataset.page) !== setup.step));
  $$(".step").forEach((s) => {
    const n = Number(s.dataset.step);
    s.classList.toggle("active", n === setup.step);
    s.classList.toggle("done", n < setup.step);
  });
  $("#setup-back").textContent = setup.step === 1 ? "返回首页" : UI.back;
  $("#setup-next").textContent = setup.step === 3 ? UI.start : UI.next;
  const active = activeSeats();
  const map = selectedMap();
  const max = map?.maxPlayers || 6;
  if (setup.step === 1) {
    $("#setup-hint").textContent = `已启用 ${active.length} 名角色（至少 2 名）。点击角色可切换玩家/电脑/关闭。`;
  } else if (setup.step === 2) {
    $("#setup-hint").textContent = `当前地图最多 ${max} 人。已启用 ${active.length} 名角色。`;
  } else {
    $("#setup-hint").textContent = summarizeRules();
  }
  $("#setup-next").disabled = !validateStep(true);
  renderRuleSummary();
}

function validateStep(silent = false) {
  const active = activeSeats();
  if (setup.step === 1) {
    if (active.length < 2) {
      if (!silent) ui.toast("至少需要 2 名角色。");
      return false;
    }
    return true;
  }
  if (setup.step === 2) {
    const max = selectedMap()?.maxPlayers || 6;
    if (active.length < 2) {
      if (!silent) ui.toast("至少需要 2 名角色。");
      return false;
    }
    if (active.length > max) {
      if (!silent) ui.toast(`这张地图最多 ${max} 人，请关闭多余角色。`);
      return false;
    }
    return true;
  }
  if (setup.rules.mode === "target" && setup.rules.target <= setup.rules.startCash) {
    if (!silent) ui.toast("胜利资产目标必须大于初始资金。");
    return false;
  }
  return active.length >= 2;
}

function renderCharacterGrid() {
  const grid = $("#character-grid");
  grid.innerHTML = "";
  const modeLabel = { human: UI.human, ai: UI.ai, off: UI.off };
  CHARACTERS.forEach((c, i) => {
    const seat = setup.seats[i];
    const card = el("div", { class: `char-card ${seat.mode === "off" ? "off" : "selected"}`, style: `--char-color:${c.color}` });
    const order = setup.seats.slice(0, i).filter((s) => s.mode !== "off").length + 1;
    card.innerHTML = `
      <div class="char-corner">${seat.mode === "off" ? "—" : "P" + order}</div>
      <div class="char-art"><img src="assets/char/${c.id}_front.png" alt="${c.name}" /></div>
      <div class="char-meta">
        <div class="char-name"><img src="${c.head}" alt="" />${c.name}</div>
        <div class="char-tag">${c.tagline}</div>
        <div class="char-mode"><span class="mode-badge ${seat.mode}">${modeLabel[seat.mode]}</span><span class="char-order">${seat.mode === "off" ? "未参战" : seat.mode === "human" ? "真人操作" : "电脑托管"}</span></div>
      </div>`;
    card.addEventListener("click", () => {
      const modes = ["off", "human", "ai"];
      const idx = modes.indexOf(seat.mode);
      seat.mode = modes[(idx + 1) % 3];
      audio.playSfx("click");
      renderCharacterGrid();
      renderSetup();
    });
    grid.append(card);
  });
}

function renderMapTabs() {
  $$("#map-tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.cat === setup.cat);
    b.onclick = () => {
      setup.cat = b.dataset.cat;
      audio.playSfx("click");
      renderMapTabs();
      renderMapGrid();
    };
  });
}

function renderMapGrid() {
  const grid = $("#map-grid");
  grid.innerHTML = "";
  const maps = mapList().filter((m) => setup.cat === "all" || m.category === setup.cat);
  for (const m of maps) {
    const card = el("div", { class: `map-card ${m.id === setup.mapId ? "active" : ""}` });
    const size = `${m.bounds.maxX - m.bounds.minX + 1}×${m.bounds.maxY - m.bounds.minY + 1}`;
    card.innerHTML = `
      <div class="map-img" style="background-image:url('assets/art/UI/PregameMenu/MapIcon/${m.icon}')">
        <div class="map-size">${size}</div>
        <div class="map-name">${m.name}</div>
      </div>
      <div class="map-desc">${m.desc}</div>
      <div class="map-stats"><span>${m.maxPlayers} 人</span><span>${m.estates.length} 处地产</span><span>${m.category === "classic" ? "经典" : m.category === "plus" ? "进阶" : "快速"}</span></div>`;
    card.onclick = () => {
      setup.mapId = m.id;
      const max = m.maxPlayers;
      const act = activeSeats();
      if (act.length > max) {
        let extra = act.length - max;
        for (let i = setup.seats.length - 1; i >= 0 && extra > 0; i--) {
          if (setup.seats[i].mode !== "off") {
            setup.seats[i].mode = "off";
            extra -= 1;
          }
        }
        ui.toast(`已按地图人数上限关闭多余角色（最多 ${max} 人）`);
      }
      audio.playSfx("click");
      renderMapGrid();
      renderCharacterGrid();
      renderSetup();
    };
    grid.append(card);
  }
}

function renderRules() {
  const modeGrid = $("#mode-grid");
  modeGrid.innerHTML = "";
  Object.values(GAME_MODES).forEach((m) => {
    const card = el("div", { class: `mode-card ${setup.rules.mode === m.id ? "active" : ""}` });
    card.innerHTML = `<b>${m.name}</b><span>${m.desc}</span>`;
    card.onclick = () => {
      setup.rules.mode = m.id;
      audio.playSfx("click");
      renderRules();
      renderSetup();
    };
    modeGrid.append(card);
  });

  const cash = $("#cash-choices");
  cash.innerHTML = "";
  [100000, 200000, 300000].forEach((v) => {
    const b = el("button", { class: `choice ${setup.rules.startCash === v ? "active" : ""}`, text: money(v) });
    b.onclick = () => {
      setup.rules.startCash = v;
      const validTargets = [500000, 1000000, 2000000, 5000000].filter((x) => x > v);
      if (!validTargets.includes(setup.rules.target)) setup.rules.target = validTargets[0];
      audio.playSfx("click");
      renderRules();
      renderSetup();
    };
    cash.append(b);
  });

  const target = $("#target-choices");
  target.innerHTML = "";
  [500000, 1000000, 2000000, 5000000].forEach((v) => {
    const b = el("button", { class: `choice ${setup.rules.target === v ? "active" : ""}`, text: money(v) });
    b.disabled = v <= setup.rules.startCash;
    b.onclick = () => {
      setup.rules.target = v;
      audio.playSfx("click");
      renderRules();
      renderSetup();
    };
    target.append(b);
  });
  $("#rule-target").classList.toggle("hidden", setup.rules.mode !== "target");
  $("#rule-months").classList.toggle("hidden", setup.rules.mode !== "time");

  const months = $("#month-choices");
  months.innerHTML = "";
  [1, 2, 5].forEach((v) => {
    const b = el("button", { class: `choice ${setup.rules.months === v ? "active" : ""}`, text: `${v} 个月` });
    b.onclick = () => {
      setup.rules.months = v;
      audio.playSfx("click");
      renderRules();
      renderSetup();
    };
    months.append(b);
  });

  const speed = $("#speed-choices");
  speed.innerHTML = "";
  [["慢", 0.7], ["正常", 1], ["快", 1.7]].forEach(([label, v]) => {
    const b = el("button", { class: `choice ${Math.abs(setup.rules.speed - v) < 0.01 ? "active" : ""}`, text: label });
    b.onclick = () => {
      setup.rules.speed = v;
      audio.playSfx("click");
      renderRules();
      renderSetup();
    };
    speed.append(b);
  });
}

function renderRuleSummary() {
  const box = $("#rule-summary");
  if (!box) return;
  const g = GAME_MODES[setup.rules.mode];
  const active = activeSeats();
  const map = selectedMap();
  const win = setup.rules.mode === "target" ? `达到 ${money(setup.rules.target)}（现金+存款）`
    : setup.rules.mode === "time" ? `${setup.rules.months} 个月后总资产最高`
    : "最后没有破产的人";
  box.innerHTML = `<b>${selectedMap()?.name || ""}</b> · ${active.length} 名角色 · 初始资金 <b>${money(setup.rules.startCash)}</b><br>
    胜利条件：<b>${g?.name || setup.rules.mode}</b> — ${win}。 速度：${setup.rules.speed >= 1.5 ? "快" : setup.rules.speed <= 0.8 ? "慢" : "正常"}。`;
}

function summarizeRules() {
  const active = activeSeats();
  return `${selectedMap()?.name || ""} · ${active.length} 人 · ${GAME_MODES[setup.rules.mode]?.name || ""} · 初始 ${money(setup.rules.startCash)}`;
}

function start() {
  if (!validateStep()) return;
  const map = selectedMap();
  const seats = activeSeats().map((s) => ({ charId: s.charId, isAI: s.mode === "ai" }));
  const rules = { ...setup.rules };
  currentConfig = { mapId: setup.mapId, seats, rules };
  startGame(currentConfig, { fresh: true });
}

// ---------------------------------------------------------------- game
function startGame(config, { fresh = false } = {}) {
  const map = data().maps[config.mapId];
  if (!map) {
    ui.toast("地图数据缺失。");
    return;
  }
  currentGame?.stop();
  ui.closeModal(null);
  ui.showScreen("game");
  audio.unlock();
  audio.setMusic(`assets/music/${map.music}`);
  if (!board) board = new BoardRenderer($("#board"));
  const game = new Game({ map, seats: config.seats, rules: config.rules, ui, board });
  game.init();
  currentGame = game;
  window.__cashcatcher = game;
  board.setGame(game);
  board.unfreeze();
  ui.attach(game, board);
  ui.setControls({ roll: false, end: false, busy: true });
  game.save();
  game.start();
}

function loadSave() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    raw = null;
  }
  if (!raw) {
    ui.toast(UI.noSave);
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    const map = data().maps[parsed.mapId];
    if (!map) throw new Error("存档中的地图不存在");
    currentGame?.stop();
    ui.closeModal(null);
    ui.showScreen("game");
    audio.unlock();
    audio.setMusic(`assets/music/${map.music}`);
    if (!board) board = new BoardRenderer($("#board"));
    const game = Game.fromJSON(parsed, { map, ui, board });
    currentGame = game;
    window.__cashcatcher = game;
    currentConfig = { mapId: parsed.mapId, seats: parsed.seats, rules: parsed.rules };
    board.setGame(game);
    board.unfreeze();
    ui.attach(game, board);
    ui.setControls({ roll: false, end: false, busy: true });
    game.start();
    ui.toast("存档已读取");
  } catch (err) {
    console.error(err);
    currentGame?.stop();
    ui.closeModal(null);
    ui.showScreen("title");
    ui.updateTitleSave();
    audio.setMusic("assets/music/titlemusic.mp3");
    ui.toast("读取存档失败：" + err.message);
  }
}

document.addEventListener("DOMContentLoaded", boot);
