import { CARD_BY_ID, CARD_DEFS, MAP_THEME, UI as TEXT, GAME_MODES } from "./config.js";
import { t } from "./data.js";
import { audio } from "./audio.js";
import {
  $, clamp, el, money, num, roundRect, sleep,
} from "./utils.js";
import { drawHouseMeter, drawHotel } from "./estate_art.js";

const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export class UI {
  constructor() {
    this.game = null;
    this.board = null;
    this.modalResolve = null;
    this.modalClose = null;
    this.modalTimer = null;
    this.diceTimer = null;
    this.onLoadSave = null;
    this.onQuitRequest = null;
    this.onRestart = null;
    this.onMainMenu = null;
    this.el = {
      boot: $("#boot"),
      bootProgress: $("#boot-progress"),
      bootText: $("#boot-text"),
      title: $("#screen-title"),
      setup: $("#screen-setup"),
      game: $("#screen-game"),
      currentPanel: $("#current-panel"),
      playersStrip: $("#players-strip"),
      datePanel: $("#date-panel"),
      logPanel: $("#log-panel"),
      handStrip: $("#hand-strip"),
      cardCount: $("#card-count"),
      btnRoll: $("#btn-roll"),
      btnEnd: $("#btn-end"),
      btnCards: $("#btn-cards"),
      btnStock: $("#btn-stock"),
      btnDetail: $("#btn-detail"),
      btnFit: $("#btn-fit"),
      btnMenu: $("#btn-menu"),
      dicePair: $("#dice-pair"),
      modalRoot: $("#modal-root"),
      modalHost: $("#modal-host"),
      modalBackdrop: $("#modal-backdrop"),
      toastStack: $("#toast-stack"),
      hoverTip: $("#hover-tip"),
      promptCancel: $("#prompt-cancel"),
      turnBanner: $("#turn-banner"),
      fatal: $("#fatal"),
    };
    this.bindStatic();
  }

  bindStatic() {
    this.el.btnRoll.addEventListener("click", () => {
      audio.unlock();
      audio.playSfx("click");
      this.game?.playerRoll();
    });
    this.el.btnEnd.addEventListener("click", () => {
      audio.playSfx("click");
      this.game?.playerEndTurn();
    });
    this.el.btnCards.addEventListener("click", () => {
      audio.playSfx("click");
      this.showCards();
    });
    this.el.btnStock.addEventListener("click", () => {
      audio.playSfx("click");
      this.showStock();
    });
    this.el.btnDetail.addEventListener("click", () => {
      audio.playSfx("click");
      this.showDetail();
    });
    this.el.btnFit.addEventListener("click", () => {
      audio.playSfx("click");
      if (this.board) {
        this.board.fitBoard();
        this.toast("已切换到全图视图");
      }
    });
    this.el.btnMenu.addEventListener("click", () => this.showMenu());
    this.el.modalBackdrop.addEventListener("click", () => {
      if (this.modalDismissible) this.closeModal(null);
    });
    window.addEventListener("keydown", (e) => {
      const typing = e.target?.matches?.("input, textarea, select");
      if (e.key === "Escape" && this.modalResolve && this.modalDismissible) this.closeModal(null);
      else if (e.key === "Escape" && !this.modalResolve && !this.el.promptCancel.classList.contains("hidden")) {
        this.el.promptCancel.querySelector("button")?.click();
      } else if (e.key === "Escape" && !this.modalResolve) this.showMenu();
      if (e.key === "Enter" && this.modalResolve && !typing) {
        const btn = this.el.modalHost.querySelector(".modal-foot .btn-gold")
          || this.el.modalHost.querySelector(".modal-foot .btn:last-child");
        if (btn) {
          e.preventDefault();
          btn.click();
        }
      }
      if (e.code === "Space" && !this.modalResolve && !typing
        && this.game && !this.game.gameOver && this.game.phase === "awaiting-roll"
        && !this.game.currentPlayer()?.isAI) {
        e.preventDefault();
        this.game.playerRoll();
      }
    });
  }

  attach(game, board) {
    this.game = game;
    this.board = board;
    this.board.onHover = (info) => this.showHover(info);
    this.board.onEstateInspect = (e) => this.showEstateInfo(e);
    this.updateHUD();
    this.renderLogAll();
    this.focus(game.current);
  }

  setBoot(progress, text) {
    if (this.el.bootProgress) this.el.bootProgress.style.width = `${Math.round(progress * 100)}%`;
    if (text) this.el.bootText.textContent = text;
  }

  hideBoot() {
    this.el.boot.style.opacity = "0";
    setTimeout(() => this.el.boot.classList.add("hidden"), 450);
  }

  showScreen(name) {
    for (const key of ["title", "setup", "game"]) {
      this.el[key].classList.toggle("hidden", key !== name);
    }
  }

  fatal(message) {
    this.el.fatal.classList.remove("hidden");
    this.el.fatal.textContent = message;
  }

  // ---------------------------------------------------------------- HUD
  updateHUD() {
    const g = this.game;
    if (!g) return;
    const p = g.currentPlayer();
    if (!p) return;
    this.el.currentPanel.style.setProperty("--pcolor", p.color);
    this.el.currentPanel.innerHTML = `
      <div class="pp-head">
        <img src="${p.char.head}" alt="" />
        <div>
          <div class="pp-name">${p.name}<span class="tag">${p.isAI ? "电脑" : "当前"}</span></div>
          <div class="pp-sub"><span>${g.map.name}</span><span>${p.deity ? "神仙附体" : p.status.type === "normal" ? "状态正常" : p.status.type === "jail" ? "坐牢中" : p.status.type === "hospital" ? "住院中" : "昏睡中"}</span></div>
        </div>
      </div>
      <div class="pp-money">
        <div class="pp-row"><span>现金</span><b>${money(p.cash)}</b></div>
        <div class="pp-row"><span>存款</span><b>${money(p.deposit)}</b></div>
        <div class="pp-row"><span>地产</span><b>${money(g.totalEstateValue(p))}</b></div>
        <div class="pp-row"><span>股票</span><b>${money(g.stockValueOf(p))}</b></div>
        <div class="pp-row pp-total"><span>总资产</span><b>${money(g.totalAssets(p))}</b></div>
      </div>`;

    this.el.playersStrip.innerHTML = g.players.map((q) => {
      const state = !q.alive ? "破产" : q.status.type === "jail" ? `坐牢 ${q.status.days} 天` : q.status.type === "hospital" ? `住院 ${q.status.days} 天` : q.status.type === "sleep" ? `昏睡 ${q.status.days} 回合` : q.deity ? "神仙附体" : "";
      return `<div class="player-mini ${q === p ? "cur" : ""} ${q.alive ? "" : "dead"}" style="--pcolor:${q.color}">
        <img src="${q.char.head}" alt="" />
        <div><div class="pm-name">${q.name}${q.isAI ? " <span class='muted'>AI</span>" : ""}</div><div class="pm-state">${state}</div></div>
        <div class="pm-cash">${money(g.totalAssets(q))}</div>
      </div>`;
    }).join("");

    const weekday = TEXT.weekday[(g.round - 1) % 7];
    let targetHtml = "";
    if (g.rules.mode === "target") {
      const v = p.cash + p.deposit;
      const pct = clamp(v / g.rules.target, 0, 1);
      targetHtml = `<div class="date-target">目标 <b>${money(g.rules.target)}</b><div class="bar"><span style="width:${pct * 100}%"></span></div></div>`;
    } else if (g.rules.mode === "time") {
      const total = g.rules.months * 30;
      targetHtml = `<div class="date-target">时间进度 <b>${g.dayIndex} / ${total}</b> 天</div>`;
    } else {
      targetHtml = `<div class="date-target">存活玩家 <b>${g.alivePlayers().length}</b> / ${g.players.length}</div>`;
    }
    this.el.datePanel.innerHTML = `
      <div class="date-main">${g.month} 月 ${g.day} 日</div>
      <div class="date-sub"><span>星期${weekday}</span><span>第 ${g.round} 回合</span><span>${g.map.name}</span></div>
      ${targetHtml}`;

    const counts = {};
    for (const id of p.cards) counts[id] = (counts[id] || 0) + 1;
    const entries = Object.entries(counts);
    this.el.cardCount.textContent = p.cards.length;
    this.el.handStrip.innerHTML = entries.length
      ? entries.map(([id, c]) => {
        const card = CARD_BY_ID[id];
        return `<div class="hand-card" data-card="${id}" title="${card?.name || id}" style="background-image:url('assets/art/Card/card_${id}_ui.png')">${c > 1 ? `<span class="cnt">${c}</span>` : ""}</div>`;
      }).join("")
      : `<div class="hand-empty">还没有卡片</div>`;
    this.el.handStrip.querySelectorAll(".hand-card").forEach((node) => {
      node.addEventListener("click", () => this.showCards(node.dataset.card));
    });
  }

  renderLogAll() {
    if (!this.game) return;
    this.el.logPanel.innerHTML = "";
    [...this.game.logs].slice(0, 9).reverse().forEach((entry) => this.appendLog(entry));
  }

  appendLog(entry) {
    const div = el("div", { class: `log-item ${entry.kind || "info"}` });
    div.innerHTML = `<b>${entry.time}</b> ${entry.text}`;
    this.el.logPanel.prepend(div);
    while (this.el.logPanel.children.length > 10) this.el.logPanel.lastChild.remove();
  }

  log(entry) {
    this.appendLog(entry);
  }

  setControls({ roll, end, busy }) {
    this.el.btnRoll.classList.toggle("hidden", !roll);
    this.el.btnEnd.classList.toggle("hidden", !end);
    this.el.btnRoll.disabled = !!busy;
    this.el.btnEnd.disabled = !!busy;
    this.el.btnCards.disabled = !!busy && !this.game?.currentPlayer()?.cards?.length;
  }

  focus(index) {
    const g = this.game;
    if (!g) return;
    const p = g.currentPlayer();
    if (!p) return;
    this.board?.focusPlayer(p, true);
    this.showTurnBanner(p);
    this.updateHUD();
  }

  showTurnBanner(p) {
    const banner = this.el.turnBanner;
    banner.textContent = p.isAI ? `${p.name} 的回合` : `轮到你行动 · ${p.name}`;
    banner.classList.add("show");
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => banner.classList.remove("show"), 1700);
    if (!p.isAI) this.playSfx("select");
  }

  toast(text, ms = 2200) {
    if (!text) return;
    const node = el("div", { class: "toast" });
    node.textContent = text;
    this.el.toastStack.append(node);
    setTimeout(() => {
      node.style.opacity = "0";
      node.style.transform = "translateY(-6px)";
      setTimeout(() => node.remove(), 260);
    }, ms);
  }

  say(p, text, mood = "heihei") {
    if (!p || !text) return;
    audio.voice(p.char.voice, mood);
    this.toast(`${p.name}：${text}`, 2000);
  }

  delay(ms) {
    const speed = this.game?.rules?.speed || 1;
    return sleep(Math.max(40, ms / speed));
  }

  playSfx(name, opts) {
    audio.playSfx(name, opts);
  }

  voice(p, mood = "heihei") {
    audio.voice(p.char.voice, mood);
  }

  closeTransient() {
    this.el.turnBanner.classList.remove("show");
    this.el.hoverTip.classList.add("hidden");
    this.el.promptCancel.classList.add("hidden");
    this.board?.cancelPrompts();
  }

  showHover(info) {
    const tip = this.el.hoverTip;
    if (!info?.estate) {
      tip.classList.add("hidden");
      return;
    }
    const e = info.estate;
    const g = this.game;
    const owner = e.owner >= 0 ? g.players[e.owner] : null;
    const rent = g.rentFor(e);
    tip.innerHTML = `
      <h4>${e.section}</h4>
      <div class="row"><span>状态</span><b>${owner ? owner.name : "无主"}</b></div>
      <div class="row"><span>等级</span><b>${e.level} 级</b></div>
      <div class="row"><span>地价</span><b>${money(g.buyPrice(e))}</b></div>
      <div class="row"><span>当前租金</span><b>${owner ? money(rent) : "—"}</b></div>
      <div class="row"><span>整条街</span><b>${(g.sections[e.section] || []).length} 处</b></div>`;
    tip.classList.remove("hidden");
    const pad = 16;
    const x = clamp(info.x + 18, 8, window.innerWidth - 280);
    const y = clamp(info.y + 18, 8, window.innerHeight - 170);
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  // ---------------------------------------------------------------- modal core
  async openModal({
    title = "", sub = "", body = "", buttons = [], wide = false, small = false,
    headClass = "", dismissible = true, noHead = false,
  }) {
    if (this.modalResolve) this.closeModal(null);
    this.el.hoverTip.classList.add("hidden");
    this.el.modalRoot.classList.remove("hidden");
    this.el.modalHost.style.width = wide ? "min(1060px, 94vw)" : small ? "min(460px, 92vw)" : "min(780px, 92vw)";
    const modal = el("div", { class: "modal" });
    if (!noHead && (title || sub)) {
      const head = el("div", { class: `modal-head ${headClass}` });
      head.append(el("h2", { text: title }));
      if (sub) head.append(el("div", { class: "sub", text: sub }));
      modal.append(head);
    }
    const bodyEl = el("div", { class: "modal-body" });
    if (body instanceof HTMLElement) bodyEl.append(body);
    else bodyEl.innerHTML = body;
    modal.append(bodyEl);
    if (buttons.length) {
      const foot = el("div", { class: "modal-foot" });
      buttons.forEach((b) => {
        const btn = el("button", { class: `btn ${b.class || "btn-dark"}` });
        btn.textContent = b.label;
        btn.addEventListener("click", () => {
          if (b.onClick) {
            const r = b.onClick();
            if (r === false) return;
          }
          this.closeModal(b.value ?? b.id);
        });
        foot.append(btn);
      });
      modal.append(foot);
    }
    this.el.modalHost.innerHTML = "";
    this.el.modalHost.append(modal);
    this.modalDismissible = dismissible;
    this.modalBody = bodyEl;
    if (this._modalKeyHandler) window.removeEventListener("keydown", this._modalKeyHandler);
    return new Promise((resolve) => {
      this.modalResolve = resolve;
      this.modalClose = (value) => this.closeModal(value);
    });
  }

  closeModal(value = null) {
    if (this.modalTimer) {
      clearTimeout(this.modalTimer);
      this.modalTimer = null;
    }
    if (!this.modalResolve) {
      this.el.modalRoot.classList.add("hidden");
      return;
    }
    const resolve = this.modalResolve;
    this.modalResolve = null;
    this.modalClose = null;
    this.el.modalRoot.classList.add("hidden");
    this.el.modalHost.innerHTML = "";
    resolve(value);
  }

  animateDice(d1, d2) {
    const host = this.el.dicePair;
    host.innerHTML = "";
    const make = (face) => {
      const die = el("div", { class: "die" });
      for (let i = 0; i < 9; i++) {
        const cell = el("i");
        if (PIPS[face]?.includes(i)) cell.classList.add("on");
        die.append(cell);
      }
      return die;
    };
    const a = make(1);
    const b = make(1);
    a.classList.add("rolling");
    b.classList.add("rolling");
    host.append(a, b);
    let ticks = 0;
    clearInterval(this.diceTimer);
    this.diceTimer = setInterval(() => {
      ticks += 1;
      const f1 = 1 + Math.floor(Math.random() * 6);
      const f2 = 1 + Math.floor(Math.random() * 6);
      const draw = (die, face) => {
        [...die.children].forEach((c, i) => c.classList.toggle("on", PIPS[face].includes(i)));
      };
      draw(a, f1);
      draw(b, f2);
      if (ticks >= 9) {
        clearInterval(this.diceTimer);
        a.classList.remove("rolling");
        b.classList.remove("rolling");
        draw(a, d1);
        draw(b, d2);
        setTimeout(() => {
          if (host.children.length === 2) host.innerHTML = "";
        }, 2200);
      }
    }, 70);
  }

  async message(opts) {
    const {
      title = "消息", text = "", image = "", character = null, world = false,
      deity = null, mood = "heihei", sfx = "", auto = false, buttons = null,
    } = opts;
    const isAI = character?.isAI || (world && this.game?.currentPlayer()?.isAI);
    if (isAI) {
      if (sfx) this.playSfx(sfx);
      if (character) this.voice(character, mood);
      const first = text.split("\n").filter(Boolean).slice(0, 2).join(" · ");
      this.toast(character ? `${character.name}：${first}` : `新闻：${first}`, 1600);
      this.log({ text: character ? `${character.name}：${first}` : first, kind: world ? "event" : "info", time: `${this.game.month}/${this.game.day}` });
      return Promise.resolve("ok");
    }
    if (sfx) this.playSfx(sfx);
    if (character) this.voice(character, mood);
    const layout = el("div", { class: "msg-layout" });
    if (image) {
      const art = el("div", { class: "msg-art" });
      art.innerHTML = `<img src="${image}" alt="" />`;
      layout.append(art);
    } else if (character) {
      const c = el("div", { class: "msg-char", style: `--pcolor:${character.color}` });
      c.innerHTML = `<img src="${character.char.head}" alt="" /><b>${character.name}</b>`;
      layout.append(c);
    } else if (deity) {
      const c = el("div", { class: "msg-char" });
      c.innerHTML = `<div style="width:96px;height:96px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%, ${deity.color}, ${deity.dark});font:900 44px var(--serif);color:#fff8dc;box-shadow:0 10px 24px rgba(0,0,0,.4)">${deity.char}</div><b>${deity.name}</b>`;
      layout.append(c);
    }
    const textEl = el("div", { class: "msg-text" });
    textEl.textContent = text;
    layout.append(textEl);
    const body = el("div", { class: world ? "msg-world" : "" });
    body.append(layout);
    const speed = this.game?.rules?.speed || 1;
    const ms = auto ? clamp(900 + text.length * 28, 1400, 3200) / speed : 0;
    const promise = this.openModal({
      title, body, headClass: world ? "msg-world" : "", dismissible: !isAI,
      buttons: buttons || [{ id: "ok", label: TEXT.confirm, class: "btn-gold" }],
    });
    if (ms) {
      this.modalTimer = setTimeout(() => this.closeModal("ok"), ms);
    }
    return promise;
  }

  // ---------------------------------------------------------------- property
  estateMiniCanvas(e, size = 190) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size * 0.82;
    const ctx = canvas.getContext("2d");
    const theme = MAP_THEME[this.game.map.tile] || MAP_THEME.beijing;
    const w = canvas.width;
    const h = canvas.height;
    const owned = e.owner >= 0;
    const owner = owned ? this.game.players[e.owner] : null;
    const ownerColor = owner?.color || "#b58c5e";

    // soft themed backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, theme.ground);
    bg.addColorStop(1, theme.ground2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(0,0,0,.045)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // plot
    const px = 10;
    const py = 8;
    const pw = w - 20;
    const ph = h - 16;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.22)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    roundRect(ctx, px, py, pw, ph, 12);
    ctx.fillStyle = "#f7f0dd";
    ctx.fill();
    ctx.restore();
    roundRect(ctx, px, py, pw, ph, 12);
    ctx.strokeStyle = owned ? ownerColor : "rgba(255,255,255,.95)";
    ctx.lineWidth = owned ? 5 : 2.5;
    ctx.stroke();

    // owner flag
    if (owned) {
      ctx.fillStyle = ownerColor;
      roundRect(ctx, px + 6, py + 6, 22, 15, 4);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(owner?.name?.slice(0, 1) || "?", px + 17, py + 13.5);
    }

    const cx = px + pw / 2;
    if (e.level >= 4) {
      drawHotel(ctx, cx, py + ph * 0.72, pw, ownerColor);
    } else {
      drawHouseMeter(ctx, cx, py + ph * 0.66, pw, e.level, ownerColor);
      if (!owned) {
        ctx.fillStyle = "#7a5c33";
        ctx.font = "700 13px 'PingFang SC','Microsoft YaHei',sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("待售", cx, py + ph * 0.17);
      } else if (e.level === 0) {
        ctx.fillStyle = "rgba(80,60,30,.62)";
        ctx.font = "600 11px 'PingFang SC','Microsoft YaHei',sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("空地", cx, py + ph * 0.17);
      }
    }
    return canvas;
  }

  async offerBuy(e, p) {
    const g = this.game;
    const price = g.buyPrice(e);
    const secCount = (g.sections[e.section] || []).length;
    const preview = this.estateMiniCanvas(e);
    const body = el("div", { class: "estate-dialog" });
    const left = el("div", { class: "estate-preview" });
    left.append(preview);
    const right = el("div", { class: "estate-info" });
    right.innerHTML = `
      <h3>${e.section}</h3>
      <div class="sub">${g.map.name} · ${secCount} 处地产的街道</div>
      <div class="estate-stats">
        <div class="st"><span>地价</span><b>${money(price)}</b></div>
        <div class="st"><span>预计租金</span><b>${money(Math.round(e.basePrice * g.priceIndex * 0.10))}</b></div>
        <div class="st"><span>你的现金</span><b>${money(p.cash)}</b></div>
        <div class="st"><span>整条街</span><b>${g.sectionOwnerCount(e.section, p.id)} / ${secCount}</b></div>
      </div>
      <div class="estate-hint">买下后可以加盖房屋。集齐同一条街的全部地产，租金翻倍。</div>`;
    body.append(left, right);
    const answer = await this.openModal({
      title: "购买地产", sub: `第 ${g.round} 回合 · ${g.month}月${g.day}日`,
      body, buttons: [
        { id: "pass", label: TEXT.pass, class: "btn-dark" },
        { id: "buy", label: TEXT.buy, class: "btn-gold", onClick: () => (p.cash >= price ? true : (this.toast(TEXT.insufficient), false)) },
      ],
    });
    if (answer === "buy") this.playSfx("buy");
    return answer === "buy";
  }

  async offerBuild(e, p) {
    const g = this.game;
    const cost = g.buildCost(e);
    let nextRent = Math.round(e.basePrice * g.priceIndex * [0.10, 0.28, 0.50, 0.78, 1.12][clamp(e.level + 1, 0, 4)]);
    if (g.ownsSection(e.section, p.id)) nextRent *= 2;
    const preview = this.estateMiniCanvas({ ...e, level: e.level + 1 });
    const isHotel = e.level >= 3;
    const actionLabel = isHotel ? "改建旅馆" : "加盖房屋";
    const body = el("div", { class: "estate-dialog" });
    const left = el("div", { class: "estate-preview" });
    left.append(preview);
    const right = el("div", { class: "estate-info" });
    right.innerHTML = `
      <h3>${e.section}</h3>
      <div class="sub">你的地产 · 当前 ${e.level} 级</div>
      <div class="estate-stats">
        <div class="st"><span>${isHotel ? "改建费用" : "加盖费用"}</span><b>${money(cost)}</b></div>
        <div class="st"><span>${isHotel ? "旅馆租金" : "加盖后租金"}</span><b>${money(nextRent)}</b></div>
        <div class="st"><span>当前租金</span><b>${money(g.rentFor(e))}</b></div>
        <div class="st"><span>你的现金</span><b>${money(p.cash)}</b></div>
      </div>
      <div class="estate-hint">最高 4 级。福神附体时可能免费加盖。</div>`;
    body.append(left, right);
    const answer = await this.openModal({
      title: actionLabel,
      body, buttons: [
        { id: "pass", label: TEXT.pass, class: "btn-dark" },
        { id: "build", label: actionLabel, class: "btn-gold", onClick: () => (p.cash >= cost ? true : (this.toast(TEXT.insufficient), false)) },
      ],
    });
    if (answer === "build") this.playSfx("build");
    return answer === "build";
  }

  async showEstateInfo(e) {
    if (this.modalResolve) return;
    const g = this.game;
    const owner = e.owner >= 0 ? g.players[e.owner] : null;
    const body = el("div", { class: "estate-dialog" });
    const left = el("div", { class: "estate-preview" });
    left.append(this.estateMiniCanvas(e, 220));
    const right = el("div", { class: "estate-info" });
    right.innerHTML = `
      <h3>${e.section}</h3>
      <div class="sub">${owner ? `<span class="estate-owner"><i style="background:${owner.color}"></i>${owner.name}</span>` : "无主地产"} · ${g.owners ? "" : ""}</div>
      <div class="estate-stats">
        <div class="st"><span>等级</span><b>${e.level} / 4</b></div>
        <div class="st"><span>地价</span><b>${money(g.buyPrice(e))}</b></div>
        <div class="st"><span>当前租金</span><b>${owner ? money(g.rentFor(e)) : "—"}</b></div>
        <div class="st"><span>加盖价</span><b>${money(g.buildCost(e))}</b></div>
        <div class="st"><span>整条街</span><b>${(g.sections[e.section] || []).length} 处</b></div>
        <div class="st"><span>街道业主</span><b>${owner ? `${g.sectionOwnerCount(e.section, owner.id)} 处` : "—"}</b></div>
      </div>`;
    body.append(left, right);
    await this.openModal({ title: "地产详情", body, buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }] });
  }

  // ---------------------------------------------------------------- target selection
  async chooseTargetPlayer(list, card) {
    const body = el("div", { class: "shop-grid" });
    const col = el("div", { class: "shop-col" });
    col.innerHTML = `<h3>选择目标 <span>${card.name}</span></h3>`;
    const wrap = el("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:8px" });
    for (const p of list) {
      const btn = el("button", { class: "detail-card", style: `--pcolor:${p.color};text-align:left;cursor:pointer` });
      btn.innerHTML = `<img src="${p.char.head}" alt="" /><div><div class="dc-name">${p.name}${p.id === this.game.currentPlayer().id ? '<span class="no">自己</span>' : ""}</div><div class="dc-grid"><span>现金 <b>${money(p.cash)}</b></span><span>总资产 <b>${money(this.game.totalAssets(p))}</b></span><span>状态 <b>${p.status.type === "normal" ? "正常" : p.status.type}</b></span><span>卡片 <b>${p.cards.length}</b></span></div></div>`;
      btn.addEventListener("click", () => this.closeModal(p));
      wrap.append(btn);
    }
    col.append(wrap);
    body.append(col);
    const res = await this.openModal({
      title: card.name, sub: card.desc, body, wide: true,
      buttons: [{ id: "cancel", label: TEXT.cancel, class: "btn-dark" }],
    });
    return res && typeof res === "object" ? res : null;
  }

  async chooseEstate(candidates, card) {
    this.closeModal(null);
    this.board?.fitBoard();
    this.toast(TEXT.selectEstate, 6000);
    this.el.promptCancel.classList.remove("hidden");
    const cancel = () => {
      this.el.promptCancel.classList.add("hidden");
      this.board.cancelPrompts();
    };
    this.el.promptCancel.querySelector("button").onclick = cancel;
    const picked = await this.board.askEstate(candidates, card);
    this.el.promptCancel.classList.add("hidden");
    if (this.game) this.board?.focusPlayer(this.game.currentPlayer(), true);
    return picked;
  }

  async chooseDeity(candidates) {
    this.closeModal(null);
    this.board?.fitBoard();
    this.toast(TEXT.selectDeity, 6000);
    this.el.promptCancel.classList.remove("hidden");
    this.el.promptCancel.querySelector("button").onclick = () => {
      this.el.promptCancel.classList.add("hidden");
      this.board.cancelPrompts();
    };
    const picked = await this.board.askDeity(candidates);
    this.el.promptCancel.classList.add("hidden");
    if (this.game) this.board?.focusPlayer(this.game.currentPlayer(), true);
    return picked;
  }

  async chooseStock(stocks, card) {
    const body = el("div", { class: "stock-list" });
    for (const s of stocks) {
      const h = this.game.currentPlayer().stocks[s.index];
      const prev = s.history[s.history.length - 2] || s.price;
      const chg = ((s.price - prev) / prev) * 100;
      const row = el("button", { class: "stock-row", style: "width:100%" });
      row.innerHTML = `<div class="nm"><b>${s.name}</b><span>${s.long}</span></div><div class="px"><b>${money(s.price)}</b><span class="${chg >= 0 ? "up" : "down"}">${chg >= 0 ? "+" : ""}${chg.toFixed(1)}%</span></div><div class="px"><b>${h?.qty || 0}</b><span>持股</span></div>`;
      row.addEventListener("click", () => this.closeModal(s));
      body.append(row);
    }
    const res = await this.openModal({
      title: card.name, sub: "选择一支股票", body,
      buttons: [{ id: "cancel", label: TEXT.cancel, class: "btn-dark" }],
    });
    return res && typeof res === "object" ? res : null;
  }

  // ---------------------------------------------------------------- cards
  async showCards(selectedId = null) {
    const p = this.game.currentPlayer();
    if (!p) return;
    const usable = !p.isAI && (this.game.phase === "awaiting-roll" || this.game.phase === "post");
    const counts = {};
    for (const id of p.cards) counts[id] = (counts[id] || 0) + 1;
    const ids = Object.keys(counts);
    const body = el("div", { class: "shop-grid" });
    const left = el("div", { class: "shop-col" });
    left.innerHTML = `<h3>我的卡片 <span>${p.cards.length} / 8</span></h3>`;
    if (!ids.length) {
      left.append(el("div", { class: "muted", text: "还没有卡片。去卡片商店购买，或走到卡片点领取。" }));
    }
    for (const id of ids) {
      const card = CARD_BY_ID[id];
      const row = el("div", { class: "shop-card-row" });
      const isAuto = card.target === "auto";
      const can = usable && !isAuto;
      row.innerHTML = `<img src="assets/art/Card/card_${id}.png" alt="" /><div class="shop-card-info"><b>${card.name} × ${counts[id]}</b><p>${card.desc}</p></div>`;
      const btn = el("button", { class: `btn ${can ? "btn-gold" : "btn-dark"}`, text: isAuto ? "自动" : can ? "使用" : "不可用" });
      btn.disabled = !can;
      if (can) {
        btn.addEventListener("click", async () => {
          this.closeModal(`use:${id}`);
        });
      }
      row.append(btn);
      left.append(row);
    }
    const right = el("div", { class: "shop-col" });
    right.innerHTML = `<h3>使用说明</h3>
      <p class="muted" style="font-size:12px;line-height:1.8">卡片只能在自己回合使用（掷骰前或落点结算后）。<br><br>
      · 红卡 / 黑卡：在股市中指定股票，连续 3 天涨跌。<br>
      · 拆屋 / 怪兽 / 魔王：在地图上点击目标房产。<br>
      · 购地卡：直接买下当前停留处的房产。<br>
      · 免灾卡 / 选路卡：满足条件时自动使用。<br>
      · 卡片上限 8 张。</p>`;
    body.append(left, right);
    const res = await this.openModal({
      title: "卡片", sub: `${p.name} 的卡片栏`, body, wide: true,
      buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }],
    });
    if (typeof res === "string" && res.startsWith("use:")) {
      const id = res.slice(4);
      const ok = await this.game.useCard(id);
      if (!ok) this.toast("这张卡片现在不能使用。");
    }
  }

  // ---------------------------------------------------------------- bank / shop
  async showBank(p) {
    const body = el("div", { class: "panel-page" });
    const sum = el("div", { class: "money-big" });
    const cashEl = el("div", { class: "m" });
    const depEl = el("div", { class: "m" });
    sum.append(cashEl, depEl);
    const help = el("div", { class: "estate-hint", text: TEXT.depositHelp });
    const row = el("div", { class: "field-row" });
    const input = el("input", { class: "input", type: "number", min: "1", step: "1000", value: "10000" });
    const q1 = el("button", { class: "quick", text: "1 万" });
    const q5 = el("button", { class: "quick", text: "5 万" });
    const qAll = el("button", { class: "quick", text: "全部现金" });
    q1.onclick = () => (input.value = 10000);
    q5.onclick = () => (input.value = 50000);
    qAll.onclick = () => (input.value = Math.round(p.cash));
    row.append(el("label", { text: "金额" }), input, q1, q5, qAll);
    const actions = el("div", { class: "field-row" });
    const depositBtn = el("button", { class: "btn btn-gold", text: "存入" });
    const withdrawBtn = el("button", { class: "btn btn-dark", text: "取出" });
    actions.append(depositBtn, withdrawBtn);
    const render = () => {
      cashEl.innerHTML = `<span>现金</span><b>${money(p.cash)}</b>`;
      depEl.innerHTML = `<span>存款</span><b>${money(p.deposit)}</b><span style="font-size:10px;color:#8fd3a5">周利率 ${(this.game.depositRate * 100).toFixed(1)}%</span>`;
    };
    depositBtn.onclick = () => {
      const v = Math.max(0, Math.floor(Number(input.value) || 0));
      if (v <= 0 || p.cash < v) return this.toast(TEXT.insufficient);
      p.cash -= v;
      p.deposit += v;
      this.game.log(`${p.name} 在银行存入 ${money(v)}`, "bank");
      this.playSfx("coin");
      render();
      this.updateHUD();
    };
    withdrawBtn.onclick = () => {
      const v = Math.max(0, Math.floor(Number(input.value) || 0));
      if (v <= 0 || p.deposit < v) return this.toast("存款不足。");
      p.deposit -= v;
      p.cash += v;
      this.game.log(`${p.name} 从银行取出 ${money(v)}`, "bank");
      this.playSfx("coin");
      render();
      this.updateHUD();
    };
    render();
    body.append(sum, help, row, actions);
    await this.openModal({ title: "银行", sub: "保证资金安全，还能获得利息", body, buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }] });
  }

  // ---------------------------------------------------------------- stock market
  async showStock() {
    const g = this.game;
    const p = g.currentPlayer();
    if (!p) return;
    const canTrade = !p.isAI && (g.phase === "awaiting-roll" || g.phase === "post") && !g.gameOver;
    let selected = this._stockSel ?? 0;
    const body = el("div", { class: "stock-layout" });
    const left = el("div", { class: "stock-list" });
    const right = el("div", { class: "chart-wrap" });
    const title = el("div", { style: "display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px" });
    const chart = el("canvas");
    chart.width = 900;
    chart.height = 430;
    const meta = el("div", { class: "stock-meta" });
    const trade = el("div", { class: "stock-trade" });
    const input = el("input", { class: "input", type: "number", min: "1", step: "1", value: "100", style: "width:130px" });
    const buyBtn = el("button", { class: "btn btn-gold btn-sm", text: TEXT.buyIn });
    const sellBtn = el("button", { class: "btn btn-dark btn-sm", text: TEXT.sellOut });
    buyBtn.disabled = !canTrade;
    sellBtn.disabled = !canTrade;
    input.disabled = !canTrade;
    const q10 = el("button", { class: "quick", text: "10" });
    const q50 = el("button", { class: "quick", text: "50" });
    const q100 = el("button", { class: "quick", text: "100" });
    const qMaxBuy = el("button", { class: "quick", text: "可买上限" });
    const qAll = el("button", { class: "quick", text: "全部持股" });
    const quicks = el("div", { class: "quick-row" });
    quicks.append(q10, q50, q100, qMaxBuy, qAll);
    trade.append(el("label", { text: "数量" }), input, buyBtn, sellBtn);
    right.append(title, chart, meta, trade, quicks);
    body.append(left, right);

    const drawChart = (s) => {
      const ctx = chart.getContext("2d");
      const w = chart.width;
      const h = chart.height;
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(52,140,210,.25)");
      grad.addColorStop(1, "rgba(8,16,30,.05)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      const data = s.history.slice(-20);
      if (data.length < 2) data.push(data[0] || s.price);
      const min = Math.min(...data) * 0.94;
      const max = Math.max(...data) * 1.06;
      const padL = 55;
      const padR = 22;
      const padT = 18;
      const padB = 26;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      ctx.strokeStyle = "rgba(120,170,220,.12)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padT + (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillStyle = "rgba(170,200,225,.5)";
        ctx.font = "18px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText(Math.round(max - ((max - min) / 4) * i).toString(), padL - 8, y + 6);
      }
      const pts = data.map((v, i) => ({
        x: padL + (i / (data.length - 1)) * plotW,
        y: padT + (1 - (v - min) / (max - min || 1)) * plotH,
      }));
      ctx.beginPath();
      pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      ctx.lineTo(pts[pts.length - 1].x, h - padB);
      ctx.lineTo(pts[0].x, h - padB);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, padT, 0, h - padB);
      fill.addColorStop(0, s.trendDays > 0 ? "rgba(255,90,105,.25)" : "rgba(80,220,150,.22)");
      fill.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      pts.forEach((pt, i) => (i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)));
      const up = data[data.length - 1] >= data[0];
      ctx.strokeStyle = up ? "#57d99a" : "#ff6e7b";
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.stroke();
      for (const pt of [pts[pts.length - 1]]) {
        ctx.fillStyle = up ? "#57d99a" : "#ff6e7b";
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.7)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    };

    const render = () => {
      const s = g.stocks[selected];
      left.innerHTML = "";
      g.stocks.forEach((st, i) => {
        const h = p.stocks[st.index];
        const prev = st.history[st.history.length - 2] || st.price;
        const chg = ((st.price - prev) / prev) * 100;
        const row = el("button", { class: `stock-row ${i === selected ? "active" : ""}` });
        row.innerHTML = `<div class="nm"><b>${st.name}</b><span>${h ? `${h.qty} 股` : "未持股"}</span></div><div class="px"><b>${money(st.price)}</b><span class="${chg >= 0 ? "up" : "down"}">${chg >= 0 ? "+" : ""}${chg.toFixed(1)}%</span></div>`;
        row.onclick = () => {
          selected = i;
          this._stockSel = i;
          render();
        };
        left.append(row);
      });
      if (!s) return;
      const h = p.stocks[s.index];
      const prev = s.history[s.history.length - 2] || s.price;
      const chg = ((s.price - prev) / prev) * 100;
      title.innerHTML = `<div><div style="font-family:var(--serif);font-size:24px;color:#ffe3a2;font-weight:900">${s.name}</div><div style="color:#9fb5c9;font-size:11px">${s.long}</div></div><div style="text-align:right"><div style="font-size:24px;color:#ffe08a;font-weight:900">${money(s.price)}</div><div class="${chg >= 0 ? "up" : "down"}" style="font-size:12px">${chg >= 0 ? "+" : ""}${chg.toFixed(2)}%</div></div>`;
      const val = (h?.qty || 0) * s.price;
      const cost = h?.cost || 0;
      meta.innerHTML = `
        <span class="pill">持股 <b>${h?.qty || 0}</b> 股</span>
        <span class="pill">成本 <b>${money(cost)}</b></span>
        <span class="pill">市值 <b>${money(val)}</b></span>
        <span class="pill">盈亏 <b class="${val - cost >= 0 ? "up" : "down"}">${val - cost >= 0 ? "+" : ""}${money(val - cost)}</b></span>
        <span class="pill">${s.trendDays > 0 ? (s.trend > 0 ? "红卡上涨中" : "黑卡下跌中") + ` · ${s.trendDays} 天` : "正常交易"}</span>`;
      drawChart(s);
    };
    const getQty = () => Math.max(0, Math.floor(Number(input.value) || 0));
    q10.onclick = () => (input.value = 10);
    q50.onclick = () => (input.value = 50);
    q100.onclick = () => (input.value = 100);
    qMaxBuy.onclick = () => {
      const s = g.stocks[selected];
      input.value = s ? Math.max(0, Math.floor(p.cash / s.price)) : 0;
    };
    qAll.onclick = () => {
      const s = g.stocks[selected];
      input.value = s ? (p.stocks[s.index]?.qty || 0) : 0;
    };
    buyBtn.onclick = () => {
      const s = g.stocks[selected];
      if (!s) return;
      if (!canTrade) return this.toast("现在不能交易，请等待轮到你时再操作。");
      const qty = getQty();
      if (qty <= 0) return;
      if (p.cash < qty * s.price) return this.toast(TEXT.insufficient);
      g.buyStock(p, selected, qty);
      this.updateHUD();
      render();
    };
    sellBtn.onclick = () => {
      if (!canTrade) return this.toast("现在不能交易，请等待轮到你时再操作。");
      const qty = getQty();
      if (qty <= 0) return;
      if (!g.sellStock(p, selected, qty)) return this.toast("持股数量不足。");
      this.updateHUD();
      render();
    };
    render();
    await this.openModal({
      title: "股票市场", sub: "低买高卖 · 大股东每周获得持股金额 10% 的分红", body, wide: true,
      buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }],
    });
  }

  // ---------------------------------------------------------------- details
  async showDetail() {
    const g = this.game;
    const ranked = g.ranking();
    const body = el("div", { class: "detail-grid" });
    ranked.forEach((p, i) => {
      const card = el("div", { class: `detail-card ${p === g.currentPlayer() ? "me" : ""} ${p.alive ? "" : "dead"}`, style: `--pcolor:${p.color}` });
      const estateCount = Object.values(g.estates).filter((e) => e.owner === p.id).length;
      card.innerHTML = `<img src="${p.char.head}" alt="" /><div style="flex:1;min-width:0"><div class="dc-name">${p.name}<span class="no">No.${i + 1}</span>${!p.alive ? '<span class="no">破产</span>' : ""}</div>
        <div class="dc-grid">
          <span>现金 <b>${money(p.cash)}</b></span><span>存款 <b>${money(p.deposit)}</b></span>
          <span>地产 <b>${money(g.totalEstateValue(p))}</b><small> ${estateCount} 处</small></span><span>股票 <b>${money(g.stockValueOf(p))}</b></span>
          <span class="dc-total">总资产 <b>${money(g.totalAssets(p))}</b></span>
        </div></div>`;
      body.append(card);
    });
    const bodyWrap = el("div", { class: "panel-page" });
    bodyWrap.append(body);
    bodyWrap.append(el("div", { class: "estate-hint", text: "总资产 = 现金 + 存款 + 地产估值 + 股票市值。地产估值会随地价指数变化。" }));
    await this.openModal({ title: "玩家财产", sub: `第 ${g.round} 回合 · ${g.month}月${g.day}日`, body: bodyWrap, wide: true, buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }] });
  }

  // ---------------------------------------------------------------- menus
  async showMenu() {
    if (!this.game) return;
    const g = this.game;
    const body = el("div", { class: "panel-page" });
    const grid = el("div", { class: "menu-grid" });
    const saveBtn = el("button", { class: "menu-btn" });
    saveBtn.innerHTML = `保存游戏<span>写入浏览器本地存档</span>`;
    saveBtn.onclick = () => {
      g.save();
      this.toast(TEXT.saveOk);
      audio.playSfx("click");
    };
    const loadBtn = el("button", { class: "menu-btn" });
    loadBtn.innerHTML = `读取存档<span>会覆盖当前进度</span>`;
    loadBtn.onclick = async () => {
      this.closeModal(null);
      this.onLoadSave?.();
    };
    const howBtn = el("button", { class: "menu-btn" });
    howBtn.innerHTML = `玩法说明<span>地产、卡片、股市与神仙</span>`;
    howBtn.onclick = () => this.showHowTo();
    const quitBtn = el("button", { class: "menu-btn" });
    quitBtn.innerHTML = `退出游戏<span>返回主菜单</span>`;
    quitBtn.onclick = async () => {
      this.closeModal(null);
      const ans = await this.openModal({
        title: "退出游戏", body: "<div style='color:#e5d4b5;font-size:14px'>确定要退出当前游戏吗？自动存档会保留在浏览器里。</div>",
        buttons: [{ id: "cancel", label: TEXT.cancel, class: "btn-dark" }, { id: "quit", label: "确定退出", class: "btn-gold" }],
      });
      if (ans === "quit") this.onQuitRequest?.();
    };
    grid.append(saveBtn, loadBtn, howBtn, quitBtn);
    body.append(grid);
    const settings = el("div", { class: "shop-col", style: "margin-top:12px" });
    settings.innerHTML = `<h3>声音与速度</h3>`;
    const musicRow = el("div", { class: "toggle-row" });
    musicRow.innerHTML = `<span>背景音乐</span>`;
    const musicSw = el("button", { class: `switch ${audio.settings.music ? "on" : ""}` });
    musicSw.onclick = () => {
      audio.setMusicEnabled(!audio.settings.music);
      musicSw.classList.toggle("on", audio.settings.music);
    };
    musicRow.append(musicSw);
    const sfxRow = el("div", { class: "toggle-row" });
    sfxRow.innerHTML = `<span>游戏音效</span>`;
    const sfxSw = el("button", { class: `switch ${audio.settings.sfx ? "on" : ""}` });
    sfxSw.onclick = () => {
      audio.setSfxEnabled(!audio.settings.sfx);
      sfxSw.classList.toggle("on", audio.settings.sfx);
    };
    sfxRow.append(sfxSw);
    const speedRow = el("div", { class: "toggle-row" });
    speedRow.innerHTML = `<span>游戏速度</span>`;
    const speedWrap = el("div", { class: "choice-row" });
    [["慢", 0.7], ["正常", 1], ["快", 1.7]].forEach(([label, v]) => {
      const b = el("button", { class: `choice ${Math.abs(g.rules.speed - v) < 0.01 ? "active" : ""}`, text: label });
      b.onclick = () => {
        g.rules.speed = v;
        speedWrap.querySelectorAll(".choice").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      };
      speedWrap.append(b);
    });
    speedRow.append(speedWrap);
    settings.append(musicRow, sfxRow, speedRow);
    body.append(settings);
    body.append(el("div", { class: "estate-hint", text: TEXT.ipNotice }));
    await this.openModal({ title: "游戏菜单", sub: `${g.map.name} · 第 ${g.round} 回合`, body, buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }] });
  }

  async showHowTo() {
    const body = el("div", { class: "panel-page" });
    body.innerHTML = `
      <div class="rule-block"><div class="rule-title">目标</div><div style="color:#c9bba4;font-size:13px;line-height:1.8">
      买地、加盖、收租、炒股，让对手破产或率先达到资产目标。支持「笑到最后」「限定时间」「限定资金」三种胜利条件。</div></div>
      <div class="rule-block"><div class="rule-title">地产</div><div style="color:#c9bba4;font-size:13px;line-height:1.8">
      走到无主地产可购买；走到自己的地产可加盖（最高 4 级）；走到别人的地产要交租。集齐同一条街的全部地产，租金翻倍。业主坐牢、住院或昏睡时免收地租。</div></div>
      <div class="rule-block"><div class="rule-title">卡片</div><div style="color:#c9bba4;font-size:13px;line-height:1.8">
      卡片商店购买，卡片点免费领取，上限 8 张。红卡/黑卡影响股市；拆屋/怪兽/魔王破坏建筑；均富/均贫改变现金；免灾卡自动避免入狱住院。</div></div>
      <div class="rule-block"><div class="rule-title">股市与银行</div><div style="color:#c9bba4;font-size:13px;line-height:1.8">
      5 支股票每日波动，最大持股人每周获得持股金额 10% 的分红。存款每周 2% 利息，且不会被抢劫。现金不足时会自动取款、卖股票、变卖地产。</div></div>
      <div class="rule-block"><div class="rule-title">神仙</div><div style="color:#c9bba4;font-size:13px;line-height:1.8">
      福神送卡/免费加盖；财神送钱并免租；穷神让你破财、地租加倍；衰神让你丢卡、买地失败。走到神仙格即可附体。</div></div>`;
    await this.openModal({ title: "玩法说明", body, wide: true, buttons: [{ id: "close", label: TEXT.close, class: "btn-gold" }] });
  }

  async showSettings() {
    const body = el("div", { class: "panel-page" });
    const musicRow = el("div", { class: "toggle-row" });
    musicRow.innerHTML = `<span>背景音乐</span>`;
    const musicSw = el("button", { class: `switch ${audio.settings.music ? "on" : ""}` });
    musicSw.onclick = () => { audio.setMusicEnabled(!audio.settings.music); musicSw.classList.toggle("on", audio.settings.music); };
    musicRow.append(musicSw);
    const sfxRow = el("div", { class: "toggle-row" });
    sfxRow.innerHTML = `<span>游戏音效</span>`;
    const sfxSw = el("button", { class: `switch ${audio.settings.sfx ? "on" : ""}` });
    sfxSw.onclick = () => { audio.setSfxEnabled(!audio.settings.sfx); sfxSw.classList.toggle("on", audio.settings.sfx); };
    sfxRow.append(sfxSw);
    body.append(musicRow, sfxRow, el("div", { class: "estate-hint", text: "所有素材都来自你本地的原版 IPA。请勿将游戏素材上传或再分发。" }));
    await this.openModal({ title: "设置", body, buttons: [{ id: "close", label: TEXT.close, class: "btn-gold" }] });
  }

  async gameOver(result) {
    const g = this.game;
    if (this.modalResolve) this.closeModal(null);
    this.setControls({ roll: false, end: false, busy: true });
    const w = result.winner;
    const body = el("div", { class: "gameover" });
    if (w) {
      const img = el("img", { src: `assets/art/GameEvent/${w.char.face}_win.png`, alt: "" });
      body.append(img);
    }
    body.append(el("h2", { text: result.text || (w ? `${w.name} 获得胜利！` : "游戏结束") }));
    body.append(el("div", { class: "sub", text: `${g.map.name} · 第 ${g.round} 回合 · ${g.month}月${g.day}日` }));
    const rank = el("div", { class: "rank-list" });
    result.ranking.forEach((p, i) => {
      const row = el("div", { class: "rank-row", style: `--pcolor:${p.color}` });
      row.innerHTML = `<span class="rk">${i + 1}</span><img src="${p.char.head}" alt="" /><span>${p.name}${p.alive ? "" : "（破产）"}</span><span class="tot">${money(g.totalAssets(p))}</span>`;
      rank.append(row);
    });
    body.append(rank);
    const answer = await this.openModal({
      title: "游戏结束", body, wide: true, dismissible: false,
      buttons: [
        { id: "menu", label: TEXT.mainMenu, class: "btn-dark" },
        { id: "restart", label: TEXT.playAgain, class: "btn-gold" },
      ],
    });
    if (answer === "restart") this.onRestart?.();
    else this.onMainMenu?.();
  }

  async showCardShop(p) {
    let offers = [this.game.randomCard(p), this.game.randomCard(p), this.game.randomCard(p)];
    const body = el("div", { class: "shop-grid" });
    let left;
    let right;
    const render = () => {
      body.innerHTML = "";
      left = el("div", { class: "shop-col" });
      left.innerHTML = `<h3>店内出售 <span>随机上架 3 张</span></h3>`;
      offers.forEach((card, i) => {
        const row = el("div", { class: "shop-card-row" });
        row.innerHTML = `<img src="assets/art/Card/card_${card.id}.png" alt="" /><div class="shop-card-info"><b>${card.name}</b><p>${card.desc}</p><div class="shop-price">${money(card.price)}</div></div>`;
        const btn = el("button", { class: "btn btn-gold", text: "购买" });
        btn.disabled = p.cash < card.price || p.cards.length >= 8;
        btn.onclick = () => {
          if (p.cash < card.price) return this.toast(TEXT.insufficient);
          if (p.cards.length >= 8) return this.toast(TEXT.maxCards);
          p.cash -= card.price;
          p.cards.push(card.id);
          this.game.log(`${p.name} 购买「${card.name}」花费 ${money(card.price)}`, "card");
          this.playSfx("buy");
          offers[i] = this.game.randomCard(p);
          this.updateHUD();
          render();
        };
        row.append(btn);
        left.append(row);
      });
      right = el("div", { class: "shop-col" });
      const counts = {};
      for (const id of p.cards) counts[id] = (counts[id] || 0) + 1;
      right.innerHTML = `<h3>我的卡片 <span>${p.cards.length} / 8</span></h3>`;
      const ids = Object.keys(counts);
      if (!ids.length) right.append(el("div", { class: "muted", text: "卡片栏空空如也。" }));
      for (const id of ids) {
        const card = CARD_BY_ID[id];
        const row = el("div", { class: "shop-card-row" });
        row.innerHTML = `<img src="assets/art/Card/card_${id}.png" alt="" /><div class="shop-card-info"><b>${card.name} × ${counts[id]}</b><p>回收价 ${money(Math.floor(card.price * 0.5))}</p></div>`;
        const btn = el("button", { class: "btn btn-dark btn-sm", text: "卖出" });
        btn.onclick = () => {
          p.cards.splice(p.cards.indexOf(id), 1);
          p.cash += Math.floor(card.price * 0.5);
          this.game.log(`${p.name} 卖出「${card.name}」`, "card");
          this.playSfx("coin");
          this.updateHUD();
          render();
        };
        row.append(btn);
        right.append(row);
      }
      right.append(el("div", { class: "estate-hint", text: "提示：卡片上限 8 张。红卡/黑卡适合在股市大额持有时使用。" }));
      body.append(left, right);
    };
    render();
    await this.openModal({ title: "卡片商店", sub: "买卡、卖卡、改变战局", body, wide: true, buttons: [{ id: "close", label: TEXT.close, class: "btn-dark" }] });
  }
}
