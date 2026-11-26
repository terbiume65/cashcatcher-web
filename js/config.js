export const ASSET = "assets";

export const CHARACTERS = [
  {
    id: "caogen", name: "李草根", short: "草根", color: "#2f8fe8", dark: "#135a9c",
    role: "assets/art/Character/role_boy_caogen.png", hud: "assets/art/UI/Hud/licaogen_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_li.png", face: "caogen",
    tagline: "小富靠勤，大富靠命！", voice: "caogen",
  },
  {
    id: "baijin", name: "钱莉莉", short: "莉莉", color: "#e64b64", dark: "#8d1c30",
    role: "assets/art/Character/role_girl_jin.png", hud: "assets/art/UI/Hud/qianlili_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_qian.png", face: "baijin",
    tagline: "看老娘的厉害！", voice: "baijin",
  },
  {
    id: "dot", name: "多特", short: "多特", color: "#f0b429", dark: "#9a6b00",
    role: "assets/art/Character/role_yellow_dot.png", hud: "assets/art/UI/Hud/duote_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_dot.png", face: "dot",
    tagline: "<(￣︶￣)> 计算中……", voice: "dot",
  },
  {
    id: "xiaohong", name: "蒋小红", short: "小红", color: "#4d9e54", dark: "#245c2b",
    role: "assets/art/Character/role_hongweibing.png", hud: "assets/art/UI/Hud/jiangxiaohong_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_jiang.png", face: "xiaohong",
    tagline: "革命不是请客吃饭！", voice: "xiaohong",
  },
  {
    id: "nima", name: "乖乖马", short: "乖乖", color: "#d8dfe6", dark: "#7c8b99",
    role: "assets/art/Character/role_white_caonima.png", hud: "assets/art/UI/Hud/caonima_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_cao.png", face: "nima",
    tagline: "不好意思咩！", voice: "nima",
  },
  {
    id: "dehua", name: "赛德华", short: "德华", color: "#8c7a52", dark: "#4c4026",
    role: "assets/art/Character/role_brown_saidehua.png", hud: "assets/art/UI/Hud/saidehua_HUD.png",
    head: "assets/art/UI/Hud/minimap/minihead_sai.png", face: "dehua",
    tagline: "嘎嘎！长眠前的演习……", voice: "dehua",
  },
];

export const CHAR_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));

export const CARD_DEFS = [
  {
    id: "tinliuka", name: "停留卡", target: "player", price: 1200, rarity: 1,
    desc: "让自己原地停留本回合（可趁机加盖脚下地产），或让指定对手下一回合停留。",
  },
  {
    id: "dongmianka", name: "冬眠卡", target: "direct", price: 2600, rarity: 2,
    desc: "除自己以外的所有玩家昏睡 3 回合。",
  },
  {
    id: "zhuanxiangka", name: "转向卡", target: "player", price: 1400, rarity: 1,
    desc: "让指定对手调转前进方向。",
  },
  {
    id: "junpingka", name: "均贫卡", target: "player", price: 2000, rarity: 2,
    desc: "与指定对手平分两人的现金。",
  },
  {
    id: "junfuka", name: "均富卡", target: "direct", price: 3200, rarity: 2,
    desc: "与所有对手平分现金，先算总额再均分。",
  },
  {
    id: "cuimianka", name: "催眠卡", target: "player", price: 2400, rarity: 2,
    desc: "使指定对手昏睡 3 回合。",
  },
  {
    id: "chaiwuka", name: "拆屋卡", target: "estate", price: 1800, rarity: 1,
    desc: "将指定房产的建筑等级降低 1 级。",
  },
  {
    id: "guaishouka", name: "怪兽卡", target: "estate", price: 3000, rarity: 2,
    desc: "彻底摧毁指定房产上的所有建筑。",
  },
  {
    id: "mowangka", name: "魔王卡", target: "estate", price: 4200, rarity: 3,
    desc: "摧毁指定街道一整条街的所有建筑。",
  },
  {
    id: "goudika", name: "购地卡", target: "direct", price: 3600, rarity: 3,
    desc: "买下自己当前停留处的房产；若已有业主，需支付其 1.5 倍身价。",
  },
  {
    id: "wuguika", name: "乌龟卡", target: "direct", price: 2200, rarity: 2,
    desc: "自己每回合只能前进 1 步，持续 3 回合。",
  },
  {
    id: "qingshenfu", name: "请神符", target: "deity", price: 2000, rarity: 2,
    desc: "选择地图上的一位神仙，直接附体。",
  },
  {
    id: "songshenfu", name: "送神符", target: "direct", price: 900, rarity: 1,
    desc: "送走当前附体的神仙。",
  },
  {
    id: "hongka", name: "红卡", target: "stock", price: 2800, rarity: 2,
    desc: "使一支股票连续上涨 3 天。",
  },
  {
    id: "heika", name: "黑卡", target: "stock", price: 2800, rarity: 2,
    desc: "使一支股票连续下跌 3 天。",
  },
  {
    id: "mianzaika", name: "免灾卡", target: "auto", price: 1600, rarity: 1,
    desc: "免除入院或入狱的灾祸，自动使用。",
  },
  {
    id: "xuanluka", name: "选路卡", target: "auto", price: 1500, rarity: 1,
    desc: "在路口可以自由选择方向（包括掉头），自动使用。",
  },
];

export const CARD_BY_ID = Object.fromEntries(CARD_DEFS.map((c) => [c.id, c]));

export const DEITIES = {
  FuShen: { name: "福神", char: "福", color: "#e7b33a", dark: "#7a4d00", desc: "随机送卡、免费加盖房屋。" },
  CaiShen: { name: "财神", char: "财", color: "#d94f4f", dark: "#6d1010", desc: "送现金、免交地租。" },
  QiongShen: { name: "穷神", char: "穷", color: "#7e6bb5", dark: "#33215c", desc: "让你破财，地租加倍。" },
  ShuaiShen: { name: "衰神", char: "衰", color: "#72806f", dark: "#2f3b2d", desc: "丢卡片，买地/加盖失败。" },
};
export const DEITY_KEYS = Object.keys(DEITIES);

export const MAP_THEME = {
  beijing: {
    ground: "#d7c7a2", ground2: "#c9b78d", road: "#737a83", road2: "#666d76",
    sidewalk: "#efe7d1", line: "#f2c84b", water: "#5d9bc4", accent: "#b7362f",
    base: "#b58c5e", base2: "#8f6a42", roof: "#8e2f2f", roof2: "#5e1b1b",
    window: "#ffe6a1", tree: "#5f8f4e", sky: "#cfe2e9",
  },
  shanghai: {
    ground: "#b8c9c5", ground2: "#a6b9b6", road: "#68727c", road2: "#5b646d",
    sidewalk: "#e8eee8", line: "#f5d35c", water: "#3f87ae", accent: "#c0392b",
    base: "#5b8997", base2: "#3d6675", roof: "#2f4553", roof2: "#1b2a33",
    window: "#bfe8f5", tree: "#4f8a5b", sky: "#c8dee5",
  },
  hongkong: {
    ground: "#aeb6bf", ground2: "#99a3ae", road: "#5f6873", road2: "#525b66",
    sidewalk: "#e6e9ec", line: "#f6cf4a", water: "#377fa4", accent: "#e63946",
    base: "#4d6480", base2: "#354b64", roof: "#1d2b3a", roof2: "#101a25",
    window: "#ffe7a8", tree: "#4c7d4f", sky: "#c2d8e2",
  },
  africa: {
    ground: "#ddc98b", ground2: "#ceb874", road: "#8e8068", road2: "#7d705b",
    sidewalk: "#f4e9c7", line: "#f3c84b", water: "#4f98a8", accent: "#b35c2e",
    base: "#c99a5b", base2: "#a5783e", roof: "#7a5230", roof2: "#553719",
    window: "#f7e2a5", tree: "#5b8b3f", sky: "#e8d8a8",
  },
  desert: {
    ground: "#e8cf9a", ground2: "#d7bb80", road: "#8a7a63", road2: "#796a55",
    sidewalk: "#f6e8c6", line: "#f4c94d", water: "#3e8fa8", accent: "#c2703d",
    base: "#d8b47a", base2: "#b48c56", roof: "#a06c3c", roof2: "#744a24",
    window: "#ffe9a8", tree: "#7a8f43", sky: "#f1ddb0",
  },
  iceland: {
    ground: "#dceaf0", ground2: "#c7dce6", road: "#8996a5", road2: "#788593",
    sidewalk: "#f7fbfd", line: "#f1d35b", water: "#79b7d4", accent: "#4a7fa3",
    base: "#a9d6e5", base2: "#7fbed3", roof: "#5c8fa8", roof2: "#3c6c84",
    window: "#fffbd1", tree: "#688a73", sky: "#dcecf4",
  },
  rabbit: {
    ground: "#c7dda0", ground2: "#b4cf87", road: "#7f8c71", road2: "#6e7a61",
    sidewalk: "#edf4d8", line: "#f2dc62", water: "#4d9dab", accent: "#d47b3a",
    base: "#8fbf6a", base2: "#6c9c4b", roof: "#4f772d", roof2: "#34521b",
    window: "#f8efad", tree: "#3f7c3a", sky: "#d9e8c5",
  },
  magic: {
    ground: "#cdbfdf", ground2: "#baa9d1", road: "#7a6c8e", road2: "#695b7c",
    sidewalk: "#ece3f7", line: "#f0cf5b", water: "#7b6cc1", accent: "#9d4edd",
    base: "#7b5ea7", base2: "#5c4285", roof: "#3c096c", roof2: "#240046",
    window: "#f2d4ff", tree: "#6a8f4a", sky: "#ded0ef",
  },
  checker: {
    ground: "#e8e7e2", ground2: "#d8d7d2", road: "#8f9298", road2: "#7d8086",
    sidewalk: "#ffffff", line: "#f0c93e", water: "#6ba3bd", accent: "#e63946",
    base: "#d9d9d9", base2: "#b9b9b9", roof: "#8d99ae", roof2: "#657084",
    window: "#fbfbfb", tree: "#7fa05e", sky: "#eef0f1",
  },
  desk2: {
    ground: "#e8e7e2", ground2: "#d8d7d2", road: "#8f9298", road2: "#7d8086",
    sidewalk: "#ffffff", line: "#f0c93e", water: "#6ba3bd", accent: "#e63946",
    base: "#d9d9d9", base2: "#b9b9b9", roof: "#8d99ae", roof2: "#657084",
    window: "#fbfbfb", tree: "#7fa05e", sky: "#eef0f1",
  },
  cnny2012: {
    ground: "#f3dfb2", ground2: "#e5c98d", road: "#9b6d58", road2: "#855a48",
    sidewalk: "#fff0cf", line: "#ffd60a", water: "#4f8fa8", accent: "#c1121f",
    base: "#c1121f", base2: "#8d0b16", roof: "#ffd60a", roof2: "#d4a600",
    window: "#fff3b0", tree: "#5c8a4a", sky: "#f6e4bb",
  },
};

// Indices into the 128px icon strip at the bottom of every tileset.
export const SPECIAL_ICONS = {
  africa: { news: 0, bank: 1, luck: 2, card: 3, hospital: 4, jail: 5 },
  beijing: { airport: 0, bank: 1, pit: 2, hospital: 3, news: 4, mall: 5, card: 6, luck: 7 },
  checker: { hospital: 0, jail: 1, bank: 2, luck: 3, news: 4, card: 5 },
  desk2: { hospital: 0, jail: 1, bank: 2, luck: 3, news: 4, card: 5 },
  desert: { news: 0, bank: 1, luck: 2, card: 3, hospital: 4, jail: 5 },
  hongkong: { airport: 0, bank: 1, pit: 2, hospital: 3, news: 4, mall: 5, card: 6, luck: 7 },
  iceland: { news: 0, bank: 1, luck: 2, card: 3, hospital: 4, jail: 5 },
  magic: { bank: 1, jail: 2, hospital: 3, news: 4, card: 6, luck: 7 },
  rabbit: { news: 0, bank: 1, luck: 2, card: 3, hospital: 4, jail: 5 },
  shanghai: { airport: 0, bank: 1, pit: 2, hospital: 3, news: 4, mall: 5, card: 6, luck: 7 },
  cnny2012: { bank: 1, news: 4, mall: 6, card: 3, luck: 7 },
};

export const FALLBACK_ICON = { news: "africa_0", bank: "africa_1", luck: "africa_2", card: "africa_3", hospital: "africa_4", jail: "africa_5" };

export const SPECIAL_LABEL = {
  bank: "银行", cardshop: "卡片商店", freecard: "卡片点", event_player: "运气",
  event_world: "新闻", jail: "监狱", hospital: "医院", start: "起点",
};

export const GAME_MODES = {
  last: { id: "last", name: "笑到最后", desc: "最后没有破产的选手获得胜利。" },
  time: { id: "time", name: "限定时间", desc: "在限定回合数结束时，总资产最高的选手获胜。" },
  target: { id: "target", name: "限定资金", desc: "现金和存款的总值最先达到目标的选手获胜。" },
};

export const AI_NAMES = ["电脑玩家"];

export const DEFAULT_RULES = {
  mode: "target",
  startCash: 100000,
  target: 500000,
  months: 2,
  speed: 1,
};

export const SAVE_KEY = "cashcatcher_web_save_v1";
export const SETTINGS_KEY = "cashcatcher_web_settings_v1";

export const UI = {
  title: "大家来抢钱",
  subtitle: "高清网页复刻版",
  newGame: "新游戏",
  continueGame: "读取存档",
  back: "上一步",
  next: "下一步",
  start: "开始抢钱！",
  roll: "掷骰子",
  endTurn: "结束回合",
  buy: "买下此地",
  pass: "放弃",
  build: "加盖房屋",
  cancel: "取消",
  confirm: "确定",
  close: "关闭",
  cash: "现金",
  deposit: "存款",
  estateValue: "地产",
  stockValue: "股票",
  total: "总资产",
  cards: "卡片",
  stock: "股市",
  detail: "财产",
  menu: "菜单",
  day: "第 %1% 天",
  month: "第 %1% 月",
  round: "第 %1% 回合",
  weekday: ["日", "一", "二", "三", "四", "五", "六"],
  target: "目标",
  insufficient: "现金不足。",
  yourTurn: "轮到你行动了",
  aiTurn: "电脑玩家思考中……",
  bankrupt: "破产",
  winner: "获得胜利！",
  gameOver: "游戏结束",
  playAgain: "再来一局",
  mainMenu: "返回主菜单",
  saveOk: "游戏已保存",
  loadOk: "存档已读取",
  noSave: "没有找到存档",
  maxCards: "卡片栏已满。",
  cardUsed: "使用了「%1%」",
  boughtCard: "购买了「%1%」",
  soldCard: "卖出了「%1%」",
  noCards: "还没有卡片",
  stockHelp: "每支股票持股最多的人是大股东，每周可领取持股金额 10% 的分红。",
  depositHelp: "存款每周获得 2% 利息，且不会被抢劫。",
  estateHelp: "走到无主地产可以购买；走到自己的地产可以加盖。集齐同一街道的全部地产，租金翻倍。",
  cardHelp: "卡片可以在自己的回合使用。红卡/黑卡用于股市，拆屋/怪兽/魔王卡用于地产。",
  selectTarget: "请选择目标",
  selectEstate: "请在地图上选择一处房产",
  selectDeity: "请在地图上选择一位神仙",
  selectStock: "请选择一支股票",
  chooseDirection: "选择前进方向",
  confirmQuit: "确定要退出当前游戏吗？未保存的进度将丢失。",
  rentPaid: "向 %1% 支付地租 %2%",
  rentReceived: "%1% 向你支付地租 %2%",
  boughtEstate: "买下了 %1%",
  builtEstate: "在 %1% 加盖了房屋（等级 %2%）",
  cannotAfford: "资金不足，无法完成交易。",
  autoSave: "已自动保存",
  mapPlayers: "%1% 人",
  mapSize: "%1% × %2%",
  mapEstates: "%1% 处地产",
  human: "玩家",
  ai: "电脑",
  off: "关闭",
  clickChar: "点击角色切换：玩家 / 电脑 / 关闭",
  playersTitle: "选择游戏角色",
  mapsTitle: "选择游玩地图",
  rulesTitle: "设置游戏模式",
  startingCash: "选择初始资金",
  targetCash: "胜利资产目标",
  months: "限定时间",
  speed: "游戏速度",
  speedSlow: "慢",
  speedNormal: "正常",
  speedFast: "快",
  sound: "音效",
  music: "音乐",
  save: "保存",
  quit: "退出",
  estate: "地产",
  level: "等级",
  owner: "业主",
  unowned: "无主",
  price: "地价",
  rent: "地租",
  buildPrice: "加盖价",
  section: "街道",
  fullSection: "整条街",
  shares: "股",
  priceToday: "今日股价",
  cost: "成本",
  holding: "持股",
  buyIn: "买入",
  sellOut: "卖出",
  amount: "数量",
  max: "全部",
  stockClosed: "今日休市",
  chairman: "大股东",
  dividend: "分红",
  noStock: "未持股",
  notices: "消息",
  turn: "回合",
  bankruptOut: "%1% 破产出局！",
  winByTarget: "%1% 率先达到资产目标！",
  winByTime: "时间到！%1% 的总资产最高！",
  winByLast: "%1% 是最后的赢家！",
  log: "记录",
  welcome: "欢迎来到《大家来抢钱》网页复刻版。原版资源均来自你本地的 IPA。",
  ipNotice: "仅供个人本地游玩，请勿传播游戏素材。",
  place_empty: "休息一下~",
  modeName: { last: "笑到最后", time: "限定时间", target: "限定资金" },
};
