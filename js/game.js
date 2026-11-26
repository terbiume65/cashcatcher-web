import {
  CARD_BY_ID, CARD_DEFS, CHARACTERS, CHAR_BY_ID, DEITIES, DEITY_KEYS,
  DEFAULT_RULES, MAP_THEME, SAVE_KEY, UI,
} from "./config.js";
import { t, stockNames } from "./data.js";
import {
  clamp, money, pick, rand, sectionHash, shuffle, sleep, weightedPick,
} from "./utils.js";

const MAX_LEVEL = 4;
const MAX_CARDS = 8;
const DAYS_PER_WEEK = 7;
const DAYS_PER_MONTH = 30;
const RENT_FACTOR = [0.10, 0.28, 0.50, 0.78, 1.12];

const PLAYER_EVENT_POOL = [
  { id: "atm1", type: "cash", value: 1000, text: "ATM_1000", img: "qukuanji", mood: "haha", w: 3 },
  { id: "atm3", type: "cash", value: 3000, text: "ATM_3000", img: "qukuanji", mood: "haha", w: 2 },
  { id: "atm5", type: "cash", value: 5000, text: "ATM_5000", img: "qukuanji", mood: "haha", w: 1 },
  { id: "scratch1", type: "cash", value: 1000, text: "scratch_1000", img: "caipiao", mood: "haha", w: 3 },
  { id: "scratch3", type: "cash", value: 3000, text: "scratch_3000", img: "caipiao", mood: "haha", w: 2 },
  { id: "scratch5", type: "cash", value: 5000, text: "scratch_5000", img: "caipiao", mood: "haha", w: 1 },
  { id: "inherit1", type: "cashPct", value: 0.10, text: "inheritance_1", img: "yichan", mood: "haha", w: 2 },
  { id: "inherit2", type: "cashPct", value: 0.20, text: "inheritance_2", img: "yichan", mood: "haha", w: 1 },
  { id: "inherit3", type: "cashPct", value: 0.30, text: "inheritance_3", img: "yichan", mood: "haha", w: 1 },
  { id: "traffic1", type: "cash", value: -1000, text: "traffic_violation_1", img: "weizhang", mood: "ar", w: 3 },
  { id: "traffic3", type: "cash", value: -3000, text: "traffic_violation_3", img: "weizhang", mood: "ar", w: 2 },
  { id: "traffic5", type: "cash", value: -5000, text: "traffic_violation_5", img: "weizhang", mood: "ar", w: 1 },
  { id: "shopping1", type: "cash", value: -1000, text: "home_shopping_1", img: "dianshigouwu", mood: "ai", w: 3 },
  { id: "shopping3", type: "cash", value: -3000, text: "home_shopping_3", img: "dianshigouwu", mood: "ai", w: 2 },
  { id: "shopping5", type: "cash", value: -5000, text: "home_shopping_5", img: "dianshigouwu", mood: "ai", w: 1 },
  { id: "robber1", type: "cashPct", value: -0.10, text: "robber_1", img: "dajie", mood: "ar", w: 2 },
  { id: "robber2", type: "cashPct", value: -0.20, text: "robber_2", img: "dajie", mood: "ar", w: 1 },
  { id: "robber3", type: "cashPct", value: -0.30, text: "robber_3", img: "dajie", mood: "ar", w: 1 },
  { id: "jail", type: "jail", value: 5, text: "arrest_jail_5", img: "jinggai", mood: "ar", w: 2 },
  { id: "hospital3", type: "hospital", value: 3, text: "hospital_manhole", img: "caijiao", mood: "ai", w: 2 },
  { id: "hospital3b", type: "hospital", value: 3, text: "hospital_computer", img: "diannao", mood: "ai", w: 2 },
  { id: "hospital5", type: "hospital", value: 5, text: "hospital_ambulance", img: "jiuhuche", mood: "ar", w: 1 },
  { id: "hospital5b", type: "hospital", value: 5, text: "hospital_milk", img: "niunai", mood: "ai", w: 1 },
  { id: "hospital5c", type: "hospital", value: 5, text: "hospital_shark", img: "shayu", mood: "ar", w: 1 },
];

const WORLD_EVENT_POOL = [
  { id: "propup1", type: "prop", value: 0.10, text: "property_price_up_1", img: "dijiabiaosheng" },
  { id: "propup2", type: "prop", value: 0.20, text: "property_price_up_2", img: "dijiabiaosheng" },
  { id: "propup3", type: "prop", value: 0.30, text: "property_price_up_3", img: "dijiabiaosheng" },
  { id: "propdown1", type: "prop", value: -0.10, text: "property_price_down_1", img: "dijiaxiadie" },
  { id: "propdown2", type: "prop", value: -0.20, text: "property_price_down_2", img: "dijiaxiadie" },
  { id: "propdown3", type: "prop", value: -0.30, text: "property_price_down_3", img: "dijiaxiadie" },
  { id: "rewardprop1", type: "rewardProp", value: 0.05, text: "reward_property_1", img: "jianglidiwang" },
  { id: "rewardprop2", type: "rewardProp", value: 0.08, text: "reward_property_2", img: "jianglidiwang" },
  { id: "punishprop1", type: "punishProp", value: 0.05, text: "punishment_property_1", img: "dajidiwang" },
  { id: "punishprop2", type: "punishProp", value: 0.08, text: "punishment_property_2", img: "dajidiwang" },
  { id: "taxreward", type: "taxReward", value: 0.06, text: "tax_reward", img: "jianglinashui" },
  { id: "taxaudit", type: "taxAudit", value: 0.06, text: "tax_audit", img: "yanchatoushui" },
  { id: "saving1", type: "saving", value: 0.02, text: "promote_saving_1", img: "gulichuxu" },
  { id: "saving2", type: "saving", value: 0.03, text: "promote_saving_2", img: "gulichuxu" },
  { id: "buying1", type: "buying", value: -0.01, text: "promote_buying_1", img: "gulixiaofei" },
  { id: "buying2", type: "buying", value: -0.02, text: "promote_buying_2", img: "gulixiaofei" },
  { id: "buying3", type: "buying", value: -0.03, text: "promote_buying_3", img: "gulixiaofei" },
  { id: "stockrise1", type: "stock", value: 0.05, text: "stock_market_rise_1", img: "stockup" },
  { id: "stockrise2", type: "stock", value: 0.10, text: "stock_market_rise_2", img: "stockup" },
  { id: "stockrise3", type: "stock", value: 0.15, text: "stock_market_rise_3", img: "stockup" },
  { id: "stockdown1", type: "stock", value: -0.10, text: "stock_market_down_1", img: "stockdown" },
  { id: "stockdown2", type: "stock", value: -0.20, text: "stock_market_down_2", img: "stockdown" },
  { id: "stockdown3", type: "stock", value: -0.30, text: "stock_market_down_3", img: "stockdown" },
  { id: "biglandlord", type: "bigLandlord", value: 0.10, text: "news_jianglidiwang", img: "jianglidiwang" },
  { id: "biglandlord2", type: "bigLandlordFine", value: 0.10, text: "news_dajidiwang", img: "dajidiwang" },
  { id: "bigtax", type: "bigLandlordTax", value: 0.05, text: "news_jiaonashuikuan", img: "jianglinashui" },
  { id: "saver", type: "saverGain", value: 0.05, text: "news_gulichuxu", img: "gulichuxu" },
  { id: "saverloss", type: "saverLoss", value: 0.05, text: "news_sunshilixi", img: "gulixiaofei" },
];

function estateKey(e) {
  return `${e.x},${e.y}`;
}

export class Game {
  constructor({ map, seats, rules, ui, board }) {
    this.map = map;
    this.seats = seats;
    this.rules = { ...DEFAULT_RULES, ...rules };
    this.ui = ui;
    this.board = board;
    this.players = [];
    this.estates = {};
    this.sections = {};
    this.stocks = [];
    this.deities = [];
    this.logs = [];
    this.current = 0;
    this.round = 1;
    this.day = 1;
    this.month = 1;
    this.year = 2012;
    this.dayIndex = 0;
    this.priceIndex = 1;
    this.depositRate = 0.02;
    this.playerDeck = [];
    this.worldDeck = [];
    this.phase = "idle";
    this.running = false;
    this.gameOver = false;
    this.winner = null;
    this.turnSeq = 0;
    this.lastDice = [1, 1];
    this.moveToken = null;
    this._started = false;
  }

  // ---------------------------------------------------------------- setup
  init() {
    this.estates = {};
    for (const e of this.map.estates) {
      const key = estateKey(e);
      this.estates[key] = {
        ...e, key, owner: -1, level: 0, built: 0, basePrice: e.price, price: e.price,
      };
    }
    this.sections = {};
    for (const [name, list] of Object.entries(this.map.sections)) {
      this.sections[name] = list.map((p) => this.estates[`${p.x},${p.y}`]).filter(Boolean);
    }
    this.stocks = stockNames(this.map).map((s, i) => ({
      ...s, index: i, price: s.basePrice || 100,
      history: Array.from({ length: 10 }, () => s.basePrice || 100),
      trend: 0, trendDays: 0,
    }));
    this.players = this.seats.map((seat, i) => {
      const char = CHAR_BY_ID[seat.charId] || CHARACTERS[i % CHARACTERS.length];
      const start = this.map.starts[i % this.map.starts.length];
      return {
        id: i, charId: char.id, char, name: char.name, color: char.color, dark: char.dark,
        isAI: !!seat.isAI, aiName: seat.aiName,
        cash: this.rules.startCash, deposit: 0,
        pos: { ...start }, prev: { ...start }, dir: { x: 0, y: 0 },
        cards: [], stocks: {}, status: { type: "normal", days: 0 },
        deity: null, turtle: 0, skip: 0, reverse: false, alive: true, bankrupt: false,
        isMoving: false, walkFrame: 0, facing: "down", lastIncome: 0,
      };
    });
    // give everyone a starting direction towards a neighbour
    for (const p of this.players) {
      const g = this.gridAt(p.pos);
      if (g?.n?.length) {
        const n = pick(g.n);
        p.dir = { x: Math.sign(n.x - p.pos.x), y: Math.sign(n.y - p.pos.y) };
        p.facing = p.dir.y > 0 ? "down" : p.dir.y < 0 ? "up" : p.dir.x > 0 ? "right" : "left";
      }
    }
    this.spawnDeities();
    this.playerDeck = shuffle(PLAYER_EVENT_POOL.flatMap((ev) => Array(ev.w || 1).fill(ev)));
    this.worldDeck = shuffle([...WORLD_EVENT_POOL]);
    this.log(`游戏开始：${this.map.name}`, "system");
    this.log(`模式：${UI.modeName?.[this.rules.mode] || this.rules.mode}`, "system");
  }

  start() {
    if (this._started) return;
    this._started = true;
    this.running = true;
    this.phase = "idle";
    this.ui.updateHUD();
    this.startTurn();
  }

  stop() {
    this.running = false;
    this.phase = "stopped";
    this.board?.cancelPrompts();
    this.board?.freeze();
    this.ui?.closeTransient?.();
  }

  gridAt(pos) {
    return this.map.grids.find((g) => g.x === pos.x && g.y === pos.y);
  }

  gridKey(x, y) {
    return `${x},${y}`;
  }

  gridMap() {
    if (!this._gridMap) {
      this._gridMap = new Map(this.map.grids.map((g) => [this.gridKey(g.x, g.y), g]));
    }
    return this._gridMap;
  }

  estateAt(x, y) {
    return this.estates[`${x},${y}`];
  }

  estateOfGrid(g) {
    if (!g) return null;
    const e = g.g?.find((o) => o.type === "estate");
    return e ? this.estateAt(e.x, e.y) : null;
  }

  playerAt(x, y) {
    return this.players.find((p) => p.alive && p.pos.x === x && p.pos.y === y);
  }

  sectionOwnerCount(section, playerId) {
    const list = this.sections[section] || [];
    return list.filter((e) => e.owner === playerId).length;
  }

  ownsSection(section, playerId) {
    const list = this.sections[section] || [];
    return list.length > 0 && list.every((e) => e.owner === playerId);
  }

  estateBuildValue(e) {
    return Math.round(e.basePrice * (0.55 + 0.22 * Math.max(0, e.level - 1)) * (e.level > 0 ? 1 : 0));
  }

  buildCost(e) {
    return Math.round(e.basePrice * (0.45 + 0.22 * e.level) * this.priceIndex);
  }

  buyPrice(e) {
    return Math.round(e.basePrice * this.priceIndex);
  }

  rentFor(e) {
    if (e.owner < 0) return 0;
    let rent = e.basePrice * this.priceIndex * RENT_FACTOR[clamp(e.level, 0, MAX_LEVEL)];
    if (this.ownsSection(e.section, e.owner)) rent *= 2;
    return Math.round(rent);
  }

  estateValue(e) {
    return Math.round(e.basePrice * this.priceIndex) + this.estateBuildValue(e);
  }

  totalEstateValue(p) {
    return Object.values(this.estates).filter((e) => e.owner === p.id)
      .reduce((s, e) => s + this.estateValue(e), 0);
  }

  stockValueOf(p) {
    let v = 0;
    for (const [idx, h] of Object.entries(p.stocks)) {
      const s = this.stocks[Number(idx)];
      if (s) v += h.qty * s.price;
    }
    return Math.round(v);
  }

  totalAssets(p) {
    return Math.round(p.cash + p.deposit + this.stockValueOf(p) + this.totalEstateValue(p));
  }

  netWorth(p) {
    return this.totalAssets(p);
  }

  log(text, kind = "info") {
    const entry = { text, kind, time: `${this.month}/${this.day}`, id: ++this.turnSeq };
    this.logs.unshift(entry);
    if (this.logs.length > 40) this.logs.pop();
    this.ui?.log?.(entry);
  }

  say(p, text, mood = "heihei") {
    this.ui?.say?.(p, text, mood);
  }

  // ---------------------------------------------------------------- turn flow
  currentPlayer() {
    return this.players[this.current];
  }

  alivePlayers() {
    return this.players.filter((p) => p.alive);
  }

  nextAlive(from, includeFrom = false) {
    const n = this.players.length;
    for (let k = includeFrom ? 0 : 1; k <= n; k++) {
      const i = (from + k) % n;
      if (this.players[i].alive) return i;
    }
    return from;
  }

  async startTurn() {
    if (this.gameOver || !this.running) return;
    const p = this.currentPlayer();
    if (!p || !p.alive) {
      this.current = this.nextAlive(this.current, false);
      return this.startTurn();
    }
    this.phase = "idle";
    this.ui.updateHUD();
    this.ui.focus(this.current);
    if (p.status.type !== "normal") {
      const left = p.status.days;
      const label = p.status.type === "jail" ? "坐牢" : p.status.type === "hospital" ? "住院" : "昏睡";
      p.status.days -= 1;
      if (p.status.days <= 0) {
        p.status = { type: "normal", days: 0 };
        this.log(`${p.name} 的${label}状态结束，下回合恢复行动`, "state");
        this.ui.toast(`${p.name} 下回合恢复行动`);
      } else {
        this.log(`${p.name} ${label}中，还剩 ${p.status.days} 天`, "state");
      }
      await this.ui.delay(left > 0 ? 450 : 120);
      return this.endTurn();
    }
    if (p.skip > 0) {
      p.skip -= 1;
      this.log(`${p.name} 停留一回合`, "state");
      this.ui.toast(`${p.name} 停留一回合`);
      await this.ui.delay(450);
      return this.endTurn();
    }
    if (p.turtle > 0) {
      this.log(`${p.name} 乌龟状态：本回合只走 1 步（还剩 ${p.turtle} 回合）`, "state");
    }
    if (p.deity) await this.applyDeityTurnStart(p);
    this.checkWin();
    if (this.gameOver) return;

    if (p.isAI) {
      this.ui.setControls({ roll: false, end: false, busy: true });
      await this.ui.delay(250);
      await this.aiTurn(p);
    } else {
      this.phase = "awaiting-roll";
      this.ui.setControls({ roll: true, end: false, busy: false });
      this.ui.toast(UI.yourTurn);
    }
  }

  async playerRoll() {
    const p = this.currentPlayer();
    if (!p || p.isAI || this.phase !== "awaiting-roll") return;
    this.board?.focusPlayer(p, true);
    await this.rollAndMove(p);
  }

  async rollAndMove(p) {
    if (!this.running) return;
    if (this.phase === "rolling" || this.phase === "moving") return;
    this.board?.focusPlayer(p, true);
    this.phase = "rolling";
    this.ui.setControls({ roll: false, end: false, busy: true });
    const d1 = rand(6) + 1;
    const d2 = rand(6) + 1;
    this.lastDice = [d1, d2];
    this.ui.animateDice(d1, d2);
    this.ui.playSfx("dice");
    await this.ui.delay(p.isAI ? 320 : 700);
    let steps = d1 + d2;
    if (p.turtle > 0) {
      steps = 1;
      p.turtle -= 1;
      this.ui.toast(`${p.name} 处于乌龟状态，只前进 1 步${p.turtle > 0 ? `（还剩 ${p.turtle} 回合）` : ""}`);
    }
    this.log(`${p.name} 掷出 ${d1} + ${d2} = ${steps} 点`, "dice");
    await this.movePlayer(p, steps);
    if (!p.alive) return this.endTurn();
    this.phase = "resolve";
    await this.resolveLanding(p);
    if (this.gameOver) return;
    if (!p.alive) return this.endTurn();
    this.checkWin();
    if (this.gameOver) return;
    if (p.isAI) {
      await this.ui.delay(120);
      return this.endTurn();
    }
    this.phase = "post";
    this.ui.setControls({ roll: false, end: true, busy: false });
  }

  async playerEndTurn() {
    if (this.phase !== "post") return;
    await this.endTurn();
  }

  async endTurn() {
    if (this.gameOver || !this.running) return;
    this.phase = "ending";
    this.ui.closeTransient();
    const prev = this.current;
    const next = this.nextAlive(prev, false);
    this.current = next;
    if (next <= prev) {
      await this.endRound();
    }
    if (this.gameOver) return;
    this.save();
    await this.ui.delay(100);
    this.startTurn();
  }

  async endRound() {
    this.round += 1;
    this.dayIndex += 1;
    this.day += 1;
    if (this.day > DAYS_PER_MONTH) {
      this.day = 1;
      this.month += 1;
      if (this.month > 12) {
        this.month = 1;
        this.year += 1;
      }
    }
    await this.updateStocks();
    if (this.round % DAYS_PER_WEEK === 0) {
      await this.weeklySettlement();
    }
    this.ui.updateHUD();
    if (this.rules.mode === "time" && this.dayIndex >= this.rules.months * DAYS_PER_MONTH) {
      return this.finishByTime();
    }
    if (this.gameOver) return;
    this.checkWin();
    if (!this.gameOver) this.save();
  }

  async updateStocks() {
    for (const s of this.stocks) {
      if (s.trendDays > 0) {
        s.price = Math.max(5, Math.round(s.price * (1 + s.trend)));
        s.trendDays -= 1;
      } else {
        const drift = (Math.random() - 0.46) * 0.07;
        s.price = Math.max(5, Math.round(s.price * (1 + drift)));
      }
      s.history.push(s.price);
      if (s.history.length > 30) s.history.shift();
    }
    this.ui.updateHUD();
  }

  async weeklySettlement() {
    // deposit interest
    for (const p of this.players) {
      if (!p.alive || p.deposit <= 0) continue;
      const interest = Math.round(p.deposit * this.depositRate);
      if (interest > 0) {
        p.deposit += interest;
        this.log(`${p.name} 获得存款利息 ${money(interest)}`, "interest");
      }
    }
    // stock chairman dividend
    for (const s of this.stocks) {
      let top = null;
      for (const p of this.players) {
        if (!p.alive) continue;
        const h = p.stocks[s.index];
        if (!h || h.qty <= 0) continue;
        if (!top || h.qty > top.qty) top = { p, qty: h.qty };
      }
      if (top) {
        const bonus = Math.round(top.qty * s.price * 0.10);
        if (bonus > 0) {
          top.p.cash += bonus;
          this.log(`${top.p.name} 获得 ${s.name} 大股东分红 ${money(bonus)}`, "stock");
          this.ui.toast(`${top.p.name} 获得大股东分红 ${money(bonus)}`);
        }
      }
    }
    this.ui.updateHUD();
    await this.ui.delay(300);
  }

  // ---------------------------------------------------------------- movement
  async movePlayer(p, steps) {
    this.phase = "moving";
    p.isMoving = true;
    for (let i = 0; i < steps; i++) {
      if (!this.running) break;
      const grid = this.gridAt(p.pos);
      if (!grid) break;
      const hasPrev = p.prev && (p.prev.x !== p.pos.x || p.prev.y !== p.pos.y);
      let from = hasPrev
        ? { ...p.prev }
        : { x: p.pos.x - (p.dir?.x || 0), y: p.pos.y - (p.dir?.y || 0) };
      if (p.reverse) {
        p.reverse = false;
        const ahead = { x: p.pos.x + (p.dir?.x || 0), y: p.pos.y + (p.dir?.y || 0) };
        if ((grid.n || []).some((n) => n.x === ahead.x && n.y === ahead.y)) from = ahead;
      }
      const next = await this.chooseNextGrid(p, grid, from);
      if (!next) break;
      p.prev = { ...p.pos };
      p.pos = { x: next.x, y: next.y };
      p.walkFrame = (p.walkFrame + 1) % 8;
      const dx = next.x - from.x;
      const dy = next.y - from.y;
      p.facing = dy > 0 ? "down" : dy < 0 ? "up" : dx > 0 ? "right" : "left";
      p.dir = { x: Math.sign(dx), y: Math.sign(dy) };
      this.ui.playSfx("step", { volume: 0.25 });
      this.board?.focusPlayer(p, false);
      this.ui.updateHUD();
      await this.ui.delay(p.isAI ? 65 : 130);
      this.checkPassing(p);
    }
    p.isMoving = false;
    this.ui.updateHUD();
  }

  checkPassing(p) {
    // deity tiles are picked up on landing; nothing else triggers on pass
  }

  async chooseNextGrid(p, grid, from) {
    let options = (grid.n || []).filter((n) => !(n.x === from.x && n.y === from.y));
    const back = (grid.n || []).filter((n) => n.x === from.x && n.y === from.y);
    if (!options.length) options = back;
    if (!options.length) return null;
    if (options.length === 1) return options[0];
    if (!p.isAI && back.length && p.cards.includes("xuanluka")) {
      p.cards.splice(p.cards.indexOf("xuanluka"), 1);
      options = options.concat(back);
      this.log(`${p.name} 自动使用选路卡：本路口可以掉头`, "card");
      this.ui.toast("选路卡发动：可以自由选择方向");
      this.ui.updateHUD();
    }

    // prefer continuing straight if that is a choice
    const straight = options.find((n) => {
      const dx = Math.sign(n.x - grid.x);
      const dy = Math.sign(n.y - grid.y);
      return dx === p.dir.x && dy === p.dir.y;
    });

    if (p.isAI) {
      return this.aiChooseDirection(p, grid, options) || straight || pick(options);
    }

    // human: ask, with a preview. If a direction is straight we still let choice happen.
    const choice = await this.board.askDirection(p, grid, options, straight);
    return choice || straight || pick(options);
  }

  aiChooseDirection(p, grid, options) {
    const scored = options.map((n) => {
      let score = 1 + Math.random();
      const target = this.gridMap().get(this.gridKey(n.x, n.y));
      const e = this.estateOfGrid(target);
      if (e) {
        if (e.owner < 0) score += 2.5;
        else if (e.owner === p.id) score += 1.2;
        else score -= 1.5 + e.level * 0.3;
      }
      const gpos = target?.g || [];
      if (gpos.some((o) => o.type === "bank")) score += 0.6;
      if (gpos.some((o) => o.type === "event_player")) score += 0.5;
      if (gpos.some((o) => o.type === "cardshop" || o.type === "freecard")) score += 0.8;
      if (gpos.some((o) => o.type === "event_world")) score -= 0.2;
      if (this.deityAt(n.x, n.y)) score += 1.2;
      if (p.dir.x && Math.sign(n.x - grid.x) === p.dir.x && Math.sign(n.y - grid.y) === p.dir.y) score += 0.8;
      return { n, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].n;
  }

  // ---------------------------------------------------------------- landing
  async resolveLanding(p) {
    const grid = this.gridAt(p.pos);
    if (!grid) return;
    const deity = this.deityAt(p.pos.x, p.pos.y);
    if (deity) {
      await this.possessDeity(p, deity);
      return;
    }
    const gpos = grid.g || [];
    if (!gpos.length) {
      if (!p.isAI) {
        await this.ui.message({
          title: "休息一下",
          text: UI.place_empty || "休息一下~",
          character: p,
          mood: "heihei",
        });
      }
      return;
    }
    for (const obj of gpos) {
      if (obj.type === "estate") {
        const e = this.estateAt(obj.x, obj.y);
        if (e) await this.landOnEstate(p, e);
        return;
      }
      if (obj.type === "bank") return this.landOnBank(p);
      if (obj.type === "cardshop") return this.landOnCardShop(p);
      if (obj.type === "freecard") return this.landOnFreeCard(p);
      if (obj.type === "event_player") return this.landOnPlayerEvent(p);
      if (obj.type === "event_world") return this.landOnWorldEvent(p);
      if (obj.type === "start") return;
    }
  }

  async landOnEstate(p, e) {
    if (e.owner < 0) {
      const price = this.buyPrice(e);
      if (p.cash < price) {
        this.log(`${p.name} 现金不足，无法购买 ${e.section}`, "estate");
        await this.ui.message({
          title: e.section, text: `${e.section}\n地价 ${money(price)}\n你的现金不足，买不起这块地。`,
          character: p, mood: "ai",
        });
        return;
      }
      let buy = false;
      if (p.isAI) {
        buy = this.aiWantsBuy(p, e);
      } else {
        buy = await this.ui.offerBuy(e, p);
      }
      if (buy && p.deity?.type === "ShuaiShen" && Math.random() < 0.45) {
        this.log(`${p.name} 的衰神显灵，买地失败`, "deity");
        await this.ui.message({
          title: "衰神显灵", text: "衰神显灵\n买地失败……", character: p, mood: "ar", sfx: "badluck",
        });
        return;
      }
      if (buy) {
        this.buyEstate(p, e);
        await this.ui.message({
          title: "购地成功", text: `${p.name} 买下了「${e.section}」\n地价 ${money(price)}`,
          character: p, mood: "haha", sfx: "buy",
        });
      } else {
        this.log(`${p.name} 放弃了 ${e.section}`, "estate");
      }
      return;
    }
    if (e.owner === p.id) {
      if (e.level >= MAX_LEVEL) {
        await this.ui.message({
          title: e.section, text: `「${e.section}」已经是满级建筑。\n当前租金 ${money(this.rentFor(e))}`,
          character: p, mood: "heihei",
        });
        return;
      }
      const cost = this.buildCost(e);
      let build = false;
      if (p.cash < cost) {
        await this.ui.message({
          title: e.section, text: `${e.section}\n加盖需要 ${money(cost)}\n现金不足。`,
          character: p, mood: "ai",
        });
        return;
      }
      if (p.isAI) build = this.aiWantsBuild(p, e);
      else build = await this.ui.offerBuild(e, p);
      if (build && p.deity?.type === "ShuaiShen" && Math.random() < 0.45) {
        this.log(`${p.name} 的衰神显灵，加盖失败`, "deity");
        await this.ui.message({
          title: "衰神显灵", text: "衰神显灵\n加盖失败……", character: p, mood: "ar", sfx: "badluck",
        });
        return;
      }
      if (build) {
        this.buildEstate(p, e);
        await this.ui.message({
          title: e.level >= 4 ? "旅馆建成" : "加盖成功",
          text: e.level >= 4
            ? `${e.section} 改建成了旅馆！\n花费 ${money(cost)}\n租金提升到 ${money(this.rentFor(e))}`
            : `${e.section} 升到 ${e.level} 级\n花费 ${money(cost)}\n租金提升到 ${money(this.rentFor(e))}`,
          character: p, mood: "haha", sfx: "build",
        });
      }
      return;
    }
    const owner = this.players[e.owner];
    if (!owner || !owner.alive) {
      e.owner = -1;
      e.level = 0;
      return;
    }
    if (owner.status.type !== "normal") {
      await this.ui.message({
        title: e.section, text: `${e.section} 属于 ${owner.name}\n但业主目前状态异常，免交地租。`,
        character: p, mood: "haha",
      });
      return;
    }
    if (p.deity?.type === "CaiShen") {
      p.deity.days = Math.max(0, p.deity.days - 1);
      this.log(`${p.name} 有财神附体，免交 ${e.section} 地租`, "deity");
      await this.ui.message({
        title: "财神显灵", text: `财神显灵，免交地租！\n${e.section} 属于 ${owner.name}`,
        character: p, mood: "haha", sfx: "miracle",
      });
      return;
    }
    let rent = this.rentFor(e);
    if (p.deity?.type === "QiongShen") {
      rent = Math.round(rent * 2);
      this.log(`${p.name} 穷神附体，地租加倍`, "deity");
    }
    this.log(`${p.name} 在 ${e.section} 向 ${owner.name} 支付 ${money(rent)}`, "rent");
    const paidOk = await this.payPlayer(p, owner, rent, `rent:${e.key}`);
    if (this.gameOver || !p.alive) return;
    await this.ui.message({
      title: "缴纳地租",
      text: `${e.section}\n此地属于：${owner.name}\n地租：${money(rent)}${p.deity?.type === "QiongShen" ? "\n（穷神显灵，租金加倍）" : ""}`,
      character: p, mood: rent > p.cash * 0.2 ? "ar" : "ai",
      sfx: p.deity?.type === "QiongShen" ? "badluck" : "pay",
    });
    if (paidOk) this.checkWin();
  }

  buyEstate(p, e, price = null) {
    const cost = price ?? this.buyPrice(e);
    if (p.cash < cost) return false;
    p.cash -= cost;
    e.owner = p.id;
    e.level = 0;
    e.price = this.buyPrice(e);
    this.log(`${p.name} 以 ${money(cost)} 买下 ${e.section}`, "estate");
    this.ui.playSfx("buy");
    this.ui.updateHUD();
    return true;
  }

  buildEstate(p, e, free = false) {
    if (e.owner !== p.id || e.level >= MAX_LEVEL) return false;
    const cost = free ? 0 : this.buildCost(e);
    if (!free && p.cash < cost) return false;
    if (!free) p.cash -= cost;
    e.level += 1;
    e.built = (e.built || 0) + 1;
    this.log(`${p.name} 在 ${e.section} 加盖到 ${e.level} 级${free ? "（免费）" : `，花费 ${money(cost)}`}`, "estate");
    this.ui.playSfx("build");
    this.ui.updateHUD();
    return true;
  }

  async landOnBank(p) {
    if (p.isAI) {
      if (p.cash > 30000) {
        const dep = Math.round((p.cash - 20000) * 0.5);
        p.cash -= dep;
        p.deposit += dep;
        this.log(`${p.name} 在银行存入 ${money(dep)}`, "bank");
      }
      return this.ui.delay(250);
    }
    await this.ui.showBank(p);
    this.ui.updateHUD();
  }

  async landOnCardShop(p) {
    if (p.isAI) {
      if (p.cash > 25000 && Math.random() < 0.7) {
        const card = weightedPick(CARD_DEFS, (c) => 5 - c.rarity);
        if (p.cards.length < MAX_CARDS && p.cash >= card.price) {
          p.cash -= card.price;
          p.cards.push(card.id);
          this.log(`${p.name} 在卡片商店买了「${card.name}」`, "card");
        }
      }
      return this.ui.delay(250);
    }
    await this.ui.showCardShop(p);
    this.ui.updateHUD();
  }

  async landOnFreeCard(p) {
    if (p.cards.length >= MAX_CARDS) {
      this.ui.toast(UI.maxCards);
      return;
    }
    const card = this.randomCard(p);
    p.cards.push(card.id);
    this.log(`${p.name} 获得卡片「${card.name}」`, "card");
    await this.ui.message({
      title: "获得卡片", text: `获得「${card.name}」！\n${card.desc}`,
      character: p, mood: "haha", image: `assets/art/Card/card_${card.id}.png`, sfx: "card",
    });
    this.ui.updateHUD();
  }

  randomCard(p) {
    return weightedPick(CARD_DEFS, (c) => {
      let w = 6 - c.rarity * 1.5;
      if (p.cash < 15000 && c.id === "junfuka") w += 1;
      return w;
    });
  }

  async landOnPlayerEvent(p) {
    const ev = this.playerDeck.pop() || pick(PLAYER_EVENT_POOL);
    await this.applyPlayerEvent(p, ev);
    this.playerDeck.unshift(ev);
  }

  async landOnWorldEvent() {
    const ev = this.worldDeck.pop() || pick(WORLD_EVENT_POOL);
    await this.applyWorldEvent(ev);
    this.worldDeck.unshift(ev);
  }

  async applyPlayerEvent(p, ev) {
    if (ev.type === "jail") {
      if (p.cards.includes("mianzaika")) {
        p.cards.splice(p.cards.indexOf("mianzaika"), 1);
        this.log(`${p.name} 使用免灾卡，避免了入狱`, "card");
        return this.ui.message({
          title: "免灾卡", text: `免灾卡自动发动！\n${p.name} 避免了入狱。`,
          character: p, mood: "haha", image: "assets/art/Card/card_mianzaika.png", sfx: "miracle",
        });
      }
      await this.ui.message({
        title: "突发事件", text: t(ev.text), character: p, mood: ev.mood,
        image: `assets/art/GameEvent/player/${ev.img}.png`, sfx: "jail",
      });
      await this.sendToJail(p, ev.value);
      return;
    }
    if (ev.type === "hospital") {
      if (p.cards.includes("mianzaika")) {
        p.cards.splice(p.cards.indexOf("mianzaika"), 1);
        this.log(`${p.name} 使用免灾卡，避免了住院`, "card");
        return this.ui.message({
          title: "免灾卡", text: `免灾卡自动发动！\n${p.name} 避免了住院。`,
          character: p, mood: "haha", image: "assets/art/Card/card_mianzaika.png", sfx: "miracle",
        });
      }
      await this.ui.message({
        title: "突发事件", text: t(ev.text), character: p, mood: ev.mood,
        image: `assets/art/GameEvent/player/${ev.img}.png`, sfx: ev.img === "jiuhuche" ? "ambulance" : "hospital",
      });
      await this.sendToHospital(p, ev.value);
      return;
    }
    let amount = ev.value;
    if (ev.type === "cashPct") {
      amount = Math.round(p.cash * ev.value);
    }
    let text = t(ev.text, money(Math.abs(amount)).replace("$", ""));
    if (amount >= 0) {
      p.cash += amount;
      this.log(`${p.name} 获得 ${money(amount)}（${ev.id}）`, "event");
    } else {
      this.log(`${p.name} 损失 ${money(-amount)}（${ev.id}）`, "event");
      await this.payPlayer(p, null, -amount, "event");
      if (this.gameOver || !p.alive) return;
    }
    this.ui.updateHUD();
    await this.ui.message({
      title: amount >= 0 ? "飞来横财" : "突发事件",
      text: `${t(ev.text, money(Math.abs(amount)).replace("$", ""))}\n\n${amount >= 0 ? "+" : "-"}${money(Math.abs(amount))}`,
      character: p, mood: ev.mood,
      image: `assets/art/GameEvent/player/${ev.img}.png`,
      sfx: amount >= 0 ? (ev.img === "caipiao" ? "lucky" : "coin") : "badluck",
    });
  }

  async applyWorldEvent(ev) {
    let detail = "";
    let headline = t(ev.text);
    if (ev.type === "prop") {
      this.priceIndex = clamp(this.priceIndex * (1 + ev.value), 0.35, 3.2);
      detail = `地产价格指数：${Math.round(this.priceIndex * 100)}%`;
    } else if (ev.type === "rewardProp" || ev.type === "punishProp") {
      let count = 0;
      for (const p of this.players) {
        if (!p.alive) continue;
        const v = Math.round(this.totalEstateValue(p) * ev.value);
        if (v <= 0) continue;
        if (ev.type === "rewardProp") p.cash += v;
        else await this.payPlayer(p, null, v, "world");
        if (this.gameOver) return;
        count += 1;
      }
      detail = `${count} 位业主受到影响`;
    } else if (ev.type === "taxReward" || ev.type === "taxAudit") {
      const ranked = this.alivePlayers().slice().sort((a, b) => b.cash - a.cash);
      for (const p of ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 2)))) {
        const v = Math.round(p.cash * ev.value);
        if (ev.type === "taxReward") p.cash += v;
        else await this.payPlayer(p, null, v, "tax");
        if (this.gameOver) return;
      }
      detail = "税务风暴席卷全场";
    } else if (ev.type === "saving" || ev.type === "buying") {
      this.depositRate = clamp(this.depositRate + ev.value, 0.005, 0.08);
      detail = `存款周利率：${(this.depositRate * 100).toFixed(1)}%`;
    } else if (ev.type === "stock") {
      for (const s of this.stocks) {
        s.price = Math.max(5, Math.round(s.price * (1 + ev.value)));
        s.history.push(s.price);
      }
      detail = "股市全线波动";
    } else if (ev.type === "bigLandlord" || ev.type === "bigLandlordFine" || ev.type === "bigLandlordTax") {
      const ranked = this.alivePlayers().slice().sort((a, b) => this.totalEstateValue(b) - this.totalEstateValue(a));
      const p = ranked[0];
      if (p) {
        const v = Math.round(this.totalEstateValue(p) * ev.value);
        if (ev.type === "bigLandlord") {
          p.cash += v;
          detail = `${p.name} 获得 ${money(v)}`;
          headline = t("news_jianglidiwang", p.name, money(v));
        } else {
          await this.payPlayer(p, null, v, "tax");
          if (this.gameOver) return;
          detail = `${p.name} 缴纳 ${money(v)}`;
          headline = t(ev.type === "bigLandlordTax" ? "news_jiaonashuikuan" : "news_dajidiwang", p.name, money(v));
        }
      }
    } else if (ev.type === "saverGain" || ev.type === "saverLoss") {
      const ranked = this.alivePlayers().slice().sort((a, b) => b.deposit - a.deposit);
      const p = ranked[0];
      if (p && p.deposit > 0) {
        const v = Math.round(p.deposit * ev.value);
        if (ev.type === "saverGain") p.cash += v;
        else await this.payPlayer(p, null, v, "tax");
        if (this.gameOver) return;
        detail = `${p.name} ${ev.type === "saverGain" ? "获利" : "损失"} ${money(v)}`;
        headline = t(ev.type === "saverGain" ? "news_gulichuxu" : "news_sunshilixi", p.name, money(v));
      }
    }
    this.ui.updateHUD();
    await this.ui.message({
      title: "新闻快报", text: `${headline}\n\n${detail}`, world: true,
      image: `assets/art/GameEvent/news/${ev.img}.png`, sfx: "news",
    });
  }

  async sendToJail(p, days = 5) {
    p.status = { type: "jail", days };
    const ex = this.map.jailExit;
    if (ex) {
      p.prev = { ...p.pos };
      p.pos = { ...ex };
    }
    p.dir = { x: 0, y: 0 };
    this.log(`${p.name} 被判入狱 ${days} 天`, "state");
    this.ui.updateHUD();
    this.board?.focusPlayer(p, true);
    await this.ui.delay(350);
  }

  async sendToHospital(p, days = 3) {
    p.status = { type: "hospital", days };
    const ex = this.map.hospitalExit;
    if (ex) {
      p.prev = { ...p.pos };
      p.pos = { ...ex };
    }
    p.dir = { x: 0, y: 0 };
    this.log(`${p.name} 住院 ${days} 天`, "state");
    this.ui.updateHUD();
    this.board?.focusPlayer(p, true);
    await this.ui.delay(350);
  }

  // ---------------------------------------------------------------- economy
  async payPlayer(from, to, amount, reason = "") {
    amount = Math.max(0, Math.round(amount));
    if (!from || amount <= 0) return true;
    let remaining = amount;
    if (from.cash < remaining) {
      const need = remaining - from.cash;
      const withdraw = Math.min(from.deposit, need);
      if (withdraw > 0) {
        from.deposit -= withdraw;
        from.cash += withdraw;
        this.log(`${from.name} 从银行取出 ${money(withdraw)}`, "bank");
      }
    }
    if (from.cash < remaining) {
      // sell stocks at 92%
      for (const s of this.stocks) {
        if (from.cash >= remaining) break;
        const h = from.stocks[s.index];
        if (!h || h.qty <= 0) continue;
        const sold = h.qty;
        const value = Math.round(sold * s.price * 0.92);
        from.cash += value;
        delete from.stocks[s.index];
        this.log(`${from.name} 被迫卖出 ${s.name} ${sold} 股，得到 ${money(value)}`, "stock");
      }
    }
    if (from.cash < remaining) {
      // sell estates at 60%
      const owned = Object.values(this.estates).filter((e) => e.owner === from.id)
        .sort((a, b) => this.estateValue(a) - this.estateValue(b));
      for (const e of owned) {
        if (from.cash >= remaining) break;
        const value = Math.round(this.estateValue(e) * 0.6);
        from.cash += value;
        e.owner = -1;
        e.level = 0;
        e.built = 0;
        this.log(`${from.name} 被迫变卖 ${e.section}，得到 ${money(value)}`, "estate");
      }
    }
    const paid = Math.min(from.cash, remaining);
    from.cash -= paid;
    remaining -= paid;
    if (to) to.cash += paid;
    this.ui.updateHUD();
    if (remaining > 0) {
      await this.bankrupt(from, to);
      return false;
    }
    return true;
  }

  async bankrupt(p, creditor) {
    if (!p.alive) return;
    p.alive = false;
    p.bankrupt = true;
    p.cash = 0;
    p.deposit = 0;
    p.stocks = {};
    p.cards = [];
    p.deity = null;
    for (const e of Object.values(this.estates)) {
      if (e.owner === p.id) {
        e.owner = -1;
        e.level = 0;
        e.built = 0;
      }
    }
    this.log(`${p.name} 破产出局！`, "bankrupt");
    await this.ui.message({
      title: "破产出局", text: `${p.name} 已经破产，退出游戏。`,
      character: p, mood: "ar", image: `assets/art/GameEvent/${p.char.face}_bankrupt.png`, sfx: "lose",
    });
    this.ui.updateHUD();
    this.checkWin();
  }

  // ---------------------------------------------------------------- deities
  spawnDeities() {
    const occupied = new Set(this.map.estates.map((e) => `${e.x},${e.y}`));
    const base = this.map.grids.filter((g) => {
      const k = `${g.x},${g.y}`;
      if (occupied.has(k)) return false;
      if (this.map.starts.some((s) => s.x === g.x && s.y === g.y)) return false;
      if (this.map.jailExit && this.map.jailExit.x === g.x && this.map.jailExit.y === g.y) return false;
      if (this.map.hospitalExit && this.map.hospitalExit.x === g.x && this.map.hospitalExit.y === g.y) return false;
      return true;
    });
    let candidates = base.filter((g) => !g.g?.length);
    if (!candidates.length) {
      candidates = base.filter((g) => !g.g?.some((o) => ["estate", "bank", "cardshop", "freecard"].includes(o.type)));
    }
    if (!candidates.length) candidates = base;
    if (!candidates.length) {
      this.deities = [];
      this.log("棋盘太拥挤，神仙们今天不来了", "deity");
      return;
    }
    const shuffled = shuffle(candidates);
    this.deities = DEITY_KEYS.map((type, i) => {
      const g = shuffled[i % shuffled.length];
      return { id: i, type, x: g.x, y: g.y, holder: null, days: 0, respawn: 0 };
    });
    this.log("四位神仙降临棋盘", "deity");
  }

  deityAt(x, y) {
    return this.deities.find((d) => !d.holder && d.x === x && d.y === y);
  }

  async possessDeity(p, deity) {
    if (p.deity) {
      this.deities.push({ ...p.deity, holder: null, days: 0 });
    }
    const info = DEITIES[deity.type];
    deity.holder = p.id;
    p.deity = { ...deity, type: deity.type, days: 7 + rand(3) };
    const unlucky = deity.type === "QiongShen" || deity.type === "ShuaiShen";
    this.log(`${p.name} 获得了${info.name}附体`, "deity");
    await this.ui.message({
      title: unlucky ? "厄运附体" : "神仙附体",
      text: `${p.name} 获得了 ${info.name}！\n${info.desc}\n持续 ${p.deity.days} 天。`,
      character: p, mood: unlucky ? "ar" : "haha", deity: info,
      sfx: unlucky ? "badgod" : "miracle",
    });
    this.ui.updateHUD();
  }

  async applyDeityTurnStart(p) {
    const d = p.deity;
    if (!d) return;
    d.days -= 1;
    const info = DEITIES[d.type];
    if (d.days <= 0) {
      p.deity = null;
      this.deities.push({ ...d, holder: null, days: 0 });
      this.log(`${info.name}离开了${p.name}`, "deity");
      return;
    }
    if (d.type === "FuShen") {
      if (p.cards.length < MAX_CARDS && Math.random() < 0.4) {
        const c = this.randomCard(p);
        p.cards.push(c.id);
        this.log(`${p.name} 的福神送来「${c.name}」`, "deity");
        this.ui.toast(`福神送你「${c.name}」`);
        this.ui.playSfx("miracle");
      } else {
        const mine = Object.values(this.estates).filter((e) => e.owner === p.id && e.level < MAX_LEVEL);
        if (mine.length && Math.random() < 0.5) {
          const e = pick(mine);
          this.buildEstate(p, e, true);
          this.ui.toast(`福神显灵：${e.section} 免费加盖！`);
        }
      }
    } else if (d.type === "CaiShen") {
      if (Math.random() < 0.55) {
        const bonus = Math.min(8000, Math.round(p.cash * 0.04));
        p.cash += bonus;
        this.log(`${p.name} 的财神送来 ${money(bonus)}`, "deity");
        this.ui.toast(`财神显灵：+${money(bonus)}`);
        this.ui.playSfx("coin");
      }
    } else if (d.type === "QiongShen") {
      if (Math.random() < 0.5) {
        const loss = Math.min(8000, Math.round(p.cash * 0.04));
        p.cash = Math.max(0, p.cash - loss);
        this.log(`${p.name} 被穷神拿走 ${money(loss)}`, "deity");
        this.ui.toast(`穷神显灵：-${money(loss)}`);
        this.ui.playSfx("badgod");
      }
    } else if (d.type === "ShuaiShen") {
      if (p.cards.length && Math.random() < 0.45) {
        const idx = rand(p.cards.length);
        const removed = p.cards.splice(idx, 1)[0];
        this.log(`${p.name} 的衰神弄丢了「${CARD_BY_ID[removed]?.name || removed}」`, "deity");
        this.ui.toast("衰神显灵：丢失一张卡片");
        this.ui.playSfx("badluck");
      }
    }
    this.ui.updateHUD();
    await this.ui.delay(250);
  }

  // ---------------------------------------------------------------- cards
  canUseCard(p, cardId) {
    if (!p || p.isAI) return false;
    if (this.phase !== "awaiting-roll" && this.phase !== "post") return false;
    const card = CARD_BY_ID[cardId];
    if (!card) return false;
    if (card.target === "auto") return false;
    if (!p.cards.includes(cardId)) return false;
    if (card.target === "stock" && !this.stocks.length) return false;
    return true;
  }

  async useCard(cardId) {
    const p = this.currentPlayer();
    if (!this.canUseCard(p, cardId)) return false;
    const card = CARD_BY_ID[cardId];
    let handled = false;
    if (card.target === "direct") handled = await this.useDirectCard(p, card);
    else if (card.target === "player") handled = await this.usePlayerCard(p, card);
    else if (card.target === "estate") handled = await this.useEstateCard(p, card);
    else if (card.target === "deity") handled = await this.useDeityCard(p, card);
    else if (card.target === "stock") handled = await this.useStockCard(p, card);
    if (!handled) return false;
    p.cards.splice(p.cards.indexOf(cardId), 1);
    this.log(`${p.name} 使用了「${card.name}」`, "card");
    this.ui.playSfx("usecard");
    this.ui.voice(p, "heihei");
    this.ui.updateHUD();
    this.checkWin();
    return true;
  }

  async useDirectCard(p, card) {
    if (card.id === "dongmianka") {
      let count = 0;
      for (const q of this.alivePlayers()) {
        if (q.id === p.id) continue;
        q.status = { type: "sleep", days: 3 };
        q.skip = 0;
        count += 1;
      }
      await this.ui.message({
        title: card.name, text: `冬眠卡发动！\n${count} 位对手昏睡 3 回合。`, character: p, mood: "haha",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "sleep",
      });
      return true;
    }
    if (card.id === "junfuka") {
      const all = this.alivePlayers();
      const total = all.reduce((s, q) => s + q.cash, 0);
      const share = Math.floor(total / all.length);
      for (const q of all) q.cash = share;
      await this.ui.message({
        title: card.name, text: `均富卡发动！\n全场现金重新分配，每人 ${money(share)}。`, character: p, mood: "haha",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "miracle",
      });
      this.ui.updateHUD();
      return true;
    }
    if (card.id === "wuguika") {
      p.turtle = 3;
      await this.ui.message({
        title: card.name, text: `乌龟卡发动！\n接下来 3 回合每回合只能前进 1 步。`, character: p, mood: "heng",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "usecard",
      });
      return true;
    }
    if (card.id === "songshenfu") {
      if (!p.deity) {
        await this.ui.message({ title: card.name, text: "你现在没有神仙附体。", character: p, mood: "ai" });
        return false;
      }
      const info = DEITIES[p.deity.type];
      this.deities.push({ ...p.deity, holder: null, days: 0 });
      p.deity = null;
      await this.ui.message({
        title: card.name, text: `${info.name} 已经被送走。`, character: p, mood: "heihei",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "portal",
      });
      this.ui.updateHUD();
      return true;
    }
    if (card.id === "goudika") {
      const grid = this.gridAt(p.pos);
      const e = this.estateOfGrid(grid);
      if (!e) {
        await this.ui.message({ title: card.name, text: "你现在没有站在任何房产上。", character: p, mood: "ai" });
        return false;
      }
      if (e.owner === p.id) {
        await this.ui.message({ title: card.name, text: "这处房产已经是你的了。", character: p, mood: "heihei" });
        return false;
      }
      const cost = e.owner < 0 ? this.buyPrice(e) : Math.round(this.estateValue(e) * 1.5);
      if (p.cash < cost) {
        await this.ui.message({ title: card.name, text: `需要 ${money(cost)}，现金不足。`, character: p, mood: "ai", sfx: "error" });
        return false;
      }
      const old = e.owner >= 0 ? this.players[e.owner] : null;
      p.cash -= cost;
      if (old) old.cash += cost;
      e.owner = p.id;
      await this.ui.message({
        title: card.name,
        text: `购地卡发动！\n${p.name} 以 ${money(cost)} 获得「${e.section}」。${old ? `\n原业主：${old.name}` : ""}`,
        character: p, mood: "haha", image: `assets/art/Card/card_${card.id}.png`, sfx: "buy",
      });
      this.ui.updateHUD();
      return true;
    }
    return false;
  }

  async usePlayerCard(p, card) {
    const canTargetSelf = card.id === "tinliuka";
    const targets = this.alivePlayers().filter((q) => q.id !== p.id || canTargetSelf);
    if (!targets.length) return false;
    const target = await this.ui.chooseTargetPlayer(targets, card);
    if (!target) return false;
    if (card.id === "tinliuka") {
      if (target.id === p.id) {
        await this.ui.message({
          title: card.name,
          text: "你在原地停留本回合。\n如果脚下是自己的地产，可以趁此机会加盖。",
          character: p, mood: "heihei",
          image: `assets/art/Card/card_${card.id}.png`,
        });
        const grid = this.gridAt(p.pos);
        const e = this.estateOfGrid(grid);
        if (e && e.owner === p.id && e.level < MAX_LEVEL) {
          await this.landOnEstate(p, e);
        }
        this.phase = "post";
        this.ui.setControls({ roll: false, end: true, busy: false });
      } else {
        target.skip += 1;
        await this.ui.message({
          title: card.name, text: `${target.name} 被停留卡击中，下一回合原地停留。`,
          character: p, mood: "heihei", image: `assets/art/Card/card_${card.id}.png`,
        });
      }
    } else if (card.id === "zhuanxiangka") {
      target.reverse = true;
      await this.ui.message({
        title: card.name, text: `${target.name} 的方向被调转了！`, character: p, mood: "heihei",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "portal",
      });
    } else if (card.id === "junpingka") {
      const total = p.cash + target.cash;
      const share = Math.floor(total / 2);
      p.cash = share;
      target.cash = total - share;
      await this.ui.message({
        title: card.name, text: `均贫卡发动！\n${p.name} 与 ${target.name} 平分现金，各得 ${money(share)}。`,
        character: p, mood: "haha", image: `assets/art/Card/card_${card.id}.png`, sfx: "money",
      });
      this.ui.updateHUD();
    } else if (card.id === "cuimianka") {
      target.status = { type: "sleep", days: 3 };
      await this.ui.message({
        title: card.name, text: `${target.name} 被催眠，昏睡 3 回合。`, character: p, mood: "haha",
        image: `assets/art/Card/card_${card.id}.png`, sfx: "sleep",
      });
    }
    return true;
  }

  async useEstateCard(p, card) {
    let filter = () => true;
    if (card.id === "chaiwuka" || card.id === "guaishouka") {
      filter = (e) => e.level > 0 && e.owner >= 0;
    } else if (card.id === "mowangka") {
      filter = (e) => e.level > 0 && e.owner >= 0;
    }
    const candidates = Object.values(this.estates).filter(filter);
    if (!candidates.length) {
      await this.ui.message({ title: card.name, text: "地图上还没有可以破坏的建筑。", character: p, mood: "ai" });
      return false;
    }
    const e = await this.ui.chooseEstate(candidates, card);
    if (!e) return false;
    if (card.id === "chaiwuka") {
      e.level = Math.max(0, e.level - 1);
      await this.ui.message({
        title: card.name, text: `${e.section} 的建筑被拆掉一级，现在等级 ${e.level}。`,
        character: p, mood: "heng", image: `assets/art/Card/card_${card.id}.png`, sfx: "destroy",
      });
    } else if (card.id === "guaishouka") {
      e.level = 0;
      await this.ui.message({
        title: card.name, text: `怪兽摧毁了 ${e.section} 的所有建筑！`,
        character: p, mood: "heng", image: `assets/art/Card/card_${card.id}.png`, sfx: "monster",
      });
    } else if (card.id === "mowangka") {
      let count = 0;
      for (const q of this.sections[e.section] || []) {
        if (q.level > 0) {
          q.level = 0;
          count += 1;
        }
      }
      await this.ui.message({
        title: card.name, text: `魔王降临！${e.section} 一整条街的 ${count} 处建筑化为乌有。`,
        character: p, mood: "haha", image: `assets/art/Card/card_${card.id}.png`, sfx: "monster",
      });
    }
    this.ui.updateHUD();
    return true;
  }

  async useDeityCard(p, card) {
    const free = this.deities.filter((d) => !d.holder);
    if (!free.length) {
      await this.ui.message({ title: card.name, text: "地图上暂时没有游离的神仙。", character: p, mood: "ai" });
      return false;
    }
    const d = await this.ui.chooseDeity(free);
    if (!d) return false;
    await this.possessDeity(p, d);
    return true;
  }

  async useStockCard(p, card) {
    const s = await this.ui.chooseStock(this.stocks, card);
    if (!s) return false;
    s.trend = card.id === "hongka" ? 0.07 : -0.07;
    s.trendDays = 3;
    await this.ui.message({
      title: card.name, text: `${card.id === "hongka" ? "红卡" : "黑卡"}发动！\n${s.name} 将连续 ${card.id === "hongka" ? "上涨" : "下跌"} 3 天。`,
      character: p, mood: card.id === "hongka" ? "haha" : "heng",
      image: `assets/art/Card/card_${card.id}.png`, sfx: card.id === "hongka" ? "lucky" : "badluck",
    });
    return true;
  }

  // ---------------------------------------------------------------- stocks
  buyStock(p, index, qty) {
    const s = this.stocks[index];
    if (!s) return false;
    qty = Math.floor(qty);
    if (qty <= 0) return false;
    const cost = qty * s.price;
    if (p.cash < cost) return false;
    p.cash -= cost;
    const h = p.stocks[index] || { qty: 0, cost: 0 };
    h.cost += cost;
    h.qty += qty;
    p.stocks[index] = h;
    this.log(`${p.name} 买入 ${s.name} ${qty} 股，花费 ${money(cost)}`, "stock");
    this.ui.playSfx("buy");
    this.ui.updateHUD();
    return true;
  }

  sellStock(p, index, qty) {
    const s = this.stocks[index];
    const h = p.stocks[index];
    if (!s || !h || h.qty <= 0) return false;
    qty = Math.min(Math.floor(qty), h.qty);
    if (qty <= 0) return false;
    const value = qty * s.price;
    p.cash += value;
    h.qty -= qty;
    h.cost = Math.max(0, h.cost - (h.cost / (h.qty + qty)) * qty);
    if (h.qty === 0) delete p.stocks[index];
    this.log(`${p.name} 卖出 ${s.name} ${qty} 股，得到 ${money(value)}`, "stock");
    this.ui.playSfx("coin");
    this.ui.updateHUD();
    this.checkWin();
    return true;
  }

  setDeityHolder() {}

  // ---------------------------------------------------------------- AI
  async aiTurn(p) {
    await this.aiManageAssets(p);
    if (!this.running || this.gameOver) return;
    await this.aiUseCards(p);
    if (!this.running || this.gameOver) return;
    await this.rollAndMove(p);
  }

  async aiManageAssets(p) {
    // take profits
    for (const s of this.stocks) {
      const h = p.stocks[s.index];
      if (!h || h.qty <= 0) continue;
      const avg = h.cost / h.qty;
      if (s.price > avg * 1.28 && Math.random() < 0.55) {
        this.sellStock(p, s.index, Math.ceil(h.qty / 2));
      }
    }
    // invest spare cash
    if (p.cash > 45000 && Math.random() < 0.5) {
      const options = this.stocks.slice().sort((a, b) => a.price - b.price);
      const s = options[0];
      const budget = Math.min(p.cash * 0.16, 28000);
      const qty = Math.floor(budget / s.price);
      if (qty > 0) this.buyStock(p, s.index, qty);
    }
    // keep some money safe in the bank
    if (p.cash > 65000 && Math.random() < 0.4) {
      const dep = Math.round((p.cash - 30000) * 0.4);
      p.cash -= dep;
      p.deposit += dep;
      this.log(`${p.name} 在银行存入 ${money(dep)}`, "bank");
    }
    await this.ui.delay(60);
  }

  async aiUseCards(p) {
    if (!p.cards.length) return;
    // red/black on stock
    for (const id of ["hongka", "heika"]) {
      if (p.cards.includes(id)) {
        const s = this.bestStockForCard(p, id === "hongka");
        if (s) {
          s.trend = id === "hongka" ? 0.07 : -0.07;
          s.trendDays = 3;
          p.cards.splice(p.cards.indexOf(id), 1);
          this.log(`${p.name} 使用「${CARD_BY_ID[id].name}」影响 ${s.name}`, "card");
          this.ui.toast(`${p.name} 使用了「${CARD_BY_ID[id].name}」`);
          await this.ui.delay(250);
        }
      }
    }
    // destroy leader's building
    if (p.cards.includes("mowangka") || p.cards.includes("guaishouka") || p.cards.includes("chaiwuka")) {
      const leader = this.alivePlayers().slice().sort((a, b) => this.totalEstateValue(b) - this.totalEstateValue(a))[0];
      if (leader && leader.id !== p.id) {
        const candidates = Object.values(this.estates)
          .filter((e) => e.owner === leader.id && e.level > 0)
          .sort((a, b) => this.estateValue(b) - this.estateValue(a));
        if (candidates.length) {
          const e = candidates[0];
          let id = p.cards.includes("mowangka") ? "mowangka" : p.cards.includes("guaishouka") ? "guaishouka" : "chaiwuka";
          if (id === "mowangka") {
            for (const q of this.sections[e.section] || []) q.level = 0;
          } else if (id === "guaishouka") e.level = 0;
          else e.level = Math.max(0, e.level - 1);
          p.cards.splice(p.cards.indexOf(id), 1);
          this.log(`${p.name} 使用「${CARD_BY_ID[id].name}」破坏 ${e.section}`, "card");
          this.ui.toast(`${p.name} 使用了「${CARD_BY_ID[id].name}」`);
          await this.ui.delay(250);
        }
      }
    }
    // sleep everyone
    if (p.cards.includes("dongmianka")) {
      const leader = this.alivePlayers().slice().sort((a, b) => this.totalAssets(b) - this.totalAssets(a))[0];
      if (leader && leader.id !== p.id && Math.random() < 0.6) {
        for (const q of this.alivePlayers()) if (q.id !== p.id) q.status = { type: "sleep", days: 3 };
        p.cards.splice(p.cards.indexOf("dongmianka"), 1);
        this.log(`${p.name} 使用冬眠卡`, "card");
        this.ui.toast(`${p.name} 使用了「冬眠卡」`);
        await this.ui.delay(300);
      }
    }
    // cash equalizer if behind
    if (p.cards.includes("junfuka")) {
      const avg = this.alivePlayers().reduce((s, q) => s + q.cash, 0) / this.alivePlayers().length;
      if (p.cash < avg * 0.7) {
        const all = this.alivePlayers();
        const share = Math.floor(all.reduce((s, q) => s + q.cash, 0) / all.length);
        all.forEach((q) => (q.cash = share));
        p.cards.splice(p.cards.indexOf("junfuka"), 1);
        this.log(`${p.name} 使用均富卡`, "card");
        this.ui.toast(`${p.name} 使用了「均富卡」`);
        await this.ui.delay(300);
      }
    }
  }

  bestStockForCard(p, up) {
    if (!this.stocks.length) return null;
    return this.stocks.slice().sort((a, b) => {
      const ha = p.stocks[a.index]?.qty || 0;
      const hb = p.stocks[b.index]?.qty || 0;
      const va = ha * a.price;
      const vb = hb * b.price;
      if (up) return vb - va;
      return (va - vb) * -1;
    })[0];
  }

  aiWantsBuy(p, e) {
    if (p.cash < this.buyPrice(e)) return false;
    if (p.cash > this.buyPrice(e) * 5) return true;
    if (p.cash > this.buyPrice(e) * 2.2) return Math.random() < 0.88;
    return Math.random() < 0.45;
  }

  aiWantsBuild(p, e) {
    if (p.cash < this.buildCost(e) * 2.5) return Math.random() < 0.4;
    if (this.ownsSection(e.section, p.id)) return Math.random() < 0.92;
    return Math.random() < 0.72;
  }

  // ---------------------------------------------------------------- win / save
  checkWin() {
    if (this.gameOver) return;
    const alive = this.alivePlayers();
    if (alive.length === 0) {
      return this.finish(this.players[0], "last");
    }
    if (alive.length === 1 && this.players.length > 1) {
      return this.finish(alive[0], "last");
    }
    if (this.rules.mode === "target") {
      const target = this.rules.target;
      const winner = alive.find((p) => p.cash + p.deposit >= target);
      if (winner) return this.finish(winner, "target");
    }
  }

  finishByTime() {
    if (this.gameOver) return;
    const ranked = this.alivePlayers().slice().sort((a, b) => this.totalAssets(b) - this.totalAssets(a));
    this.finish(ranked[0] || this.players[0], "time");
  }

  finish(winner, reason) {
    if (this.gameOver) return;
    this.gameOver = true;
    this.running = false;
    this.winner = winner;
    this.phase = "over";
    const key = reason === "target" ? "winByTarget" : reason === "time" ? "winByTime" : "winByLast";
    const text = (UI[key] || "%1% 获胜！").replace("%1%", winner?.name || "");
    this.log(text, "win");
    this.ui.playSfx("win");
    this.ui.gameOver({ winner, reason, text, ranking: this.ranking() });
  }

  ranking() {
    return this.players.slice().sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      return this.totalAssets(b) - this.totalAssets(a);
    });
  }

  toJSON() {
    return {
      mapId: this.map.id,
      seats: this.seats,
      rules: this.rules,
      players: this.players.map((p) => ({
        ...p, char: undefined,
      })),
      estates: this.estates,
      stocks: this.stocks,
      deities: this.deities,
      logs: this.logs.slice(0, 20),
      current: this.current,
      round: this.round, day: this.day, month: this.month, year: this.year,
      dayIndex: this.dayIndex, priceIndex: this.priceIndex, depositRate: this.depositRate,
      playerDeck: this.playerDeck.map((e) => e.id),
      worldDeck: this.worldDeck.map((e) => e.id),
      lastDice: this.lastDice,
    };
  }

  save() {
    try {
      const data = this.toJSON();
      data.mapId = this.map.id;
      data.savedAt = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn("save failed", err);
    }
  }

  static fromJSON(data, { map, ui, board }) {
    const g = new Game({ map, seats: data.seats, rules: data.rules, ui, board });
    g.estates = data.estates;
    g.stocks = data.stocks;
    g.deities = data.deities;
    g.logs = data.logs || [];
    g.current = data.current;
    g.round = data.round;
    g.day = data.day;
    g.month = data.month;
    g.year = data.year;
    g.dayIndex = data.dayIndex;
    g.priceIndex = data.priceIndex;
    g.depositRate = data.depositRate;
    g.lastDice = data.lastDice || [1, 1];
    g.sections = {};
    for (const [name, list] of Object.entries(map.sections)) {
      g.sections[name] = list.map((p) => g.estates[`${p.x},${p.y}`]).filter(Boolean);
    }
    g.players = data.players.map((p) => {
      const char = CHAR_BY_ID[p.charId] || CHARACTERS[0];
      return { ...p, char, color: char.color, dark: char.dark };
    });
    // restore decks by id
    const byId = Object.fromEntries(PLAYER_EVENT_POOL.map((e) => [e.id, e]));
    g.playerDeck = (data.playerDeck || []).map((id) => byId[id]).filter(Boolean);
    if (!g.playerDeck.length) g.playerDeck = shuffle(PLAYER_EVENT_POOL.flatMap((ev) => Array(ev.w || 1).fill(ev)));
    const byW = Object.fromEntries(WORLD_EVENT_POOL.map((e) => [e.id, e]));
    g.worldDeck = (data.worldDeck || []).map((id) => byW[id]).filter(Boolean);
    if (!g.worldDeck.length) g.worldDeck = shuffle([...WORLD_EVENT_POOL]);
    g._started = false;
    g.running = true;
    return g;
  }
}

export { estateKey, RENT_FACTOR, MAX_LEVEL, MAX_CARDS, DAYS_PER_MONTH, DAYS_PER_WEEK };
