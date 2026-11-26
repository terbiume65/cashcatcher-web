let DATA = null;
let LANG = "chs";

export async function loadData() {
  if (DATA) return DATA;
  const res = await fetch("data/game_data.json");
  if (!res.ok) throw new Error("无法读取 data/game_data.json");
  DATA = await res.json();
  return DATA;
}

export function data() {
  return DATA;
}

export function setLang(lang) {
  if (["chs", "cht", "eng"].includes(lang)) LANG = lang;
}

export function getLang() {
  return LANG;
}

export function rawText(key) {
  if (!DATA) return key;
  return DATA.localization[LANG]?.[key] ?? DATA.localization.chs?.[key] ?? DATA.localization.eng?.[key] ?? key;
}

export function t(key, ...args) {
  let s = rawText(key).replace(/\\n/g, "\n");
  args.forEach((v, i) => {
    s = s.split(`%${i + 1}%`).join(String(v));
  });
  return s;
}

const cache = new Map();

export function loadImage(src) {
  if (cache.has(src)) return cache.get(src);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("图片加载失败: " + src));
    img.src = src;
  });
  cache.set(src, p);
  return p;
}

export async function preloadImages(list) {
  return Promise.allSettled(list.map((src) => loadImage(src)));
}

export function getImage(src) {
  const p = cache.get(src);
  if (!p) return loadImage(src);
  return p;
}

export function mapList() {
  if (!DATA) return [];
  return DATA.mapOrder.map((id) => DATA.maps[id]).filter(Boolean);
}

export function stockNames(map) {
  const prefix = map.stock;
  const names = [];
  for (let i = 1; i <= 5; i++) {
    names.push({
      id: i - 1,
      name: t(`${prefix}${i}`),
      long: t(`${prefix}${i}_long`),
      basePrice: Number(t(`${prefix}${i}_price`)) || 100,
    });
  }
  return names;
}
