import { SETTINGS_KEY } from "./config.js";

const SFX = {
  click: "assets/se/littlebutton.wav",
  dice: "assets/se/dice.wav",
  step: "assets/se/GOpress.wav",
  buy: "assets/se/buyland.wav",
  build: "assets/se/build.wav",
  pay: "assets/se/paymoney.wav",
  card: "assets/se/getcard.wav",
  usecard: "assets/se/usecard.wav",
  lucky: "assets/se/lucky.wav",
  news: "assets/se/news.wav",
  jail: "assets/se/jail.wav",
  hospital: "assets/se/hospital.wav",
  sleep: "assets/se/sleep.wav",
  win: "assets/music/gamewin.mp3",
  lose: "assets/music/gamelost.mp3",
  error: "assets/se/failedbuy.wav",
  destroy: "assets/se/crush.wav",
  monster: "assets/se/monster.wav",
  miracle: "assets/se/goodgod.wav",
  badgod: "assets/se/badgod.wav",
  badluck: "assets/se/badevent.wav",
  money: "assets/se/paymoney.wav",
  coin: "assets/se/paymoney.wav",
  cardFull: "assets/se/failedbuy.wav",
  select: "assets/se/littlebutton.wav",
  portal: "assets/se/movegod.wav",
  ambulance: "assets/se/ambulance.wav",
  police: "assets/se/police.wav",
  park: "assets/se/park.wav",
};

class AudioManager {
  constructor() {
    this.settings = { music: true, sfx: true, volume: 0.7 };
    this.music = new Audio();
    this.music.loop = true;
    this.music.volume = 0.45;
    this.currentMusic = null;
    this.unlocked = false;
    this.pool = new Map();
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      Object.assign(this.settings, s);
    } catch {}
  }

  save() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {}
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (this.settings.music) {
      const p = this.music.play();
      p?.catch?.(() => {});
    }
  }

  playSfx(name, opts = {}) {
    if (!this.settings.sfx) return;
    const src = SFX[name];
    if (!src) return;
    try {
      let a = this.pool.get(src);
      if (!a) {
        a = new Audio(src);
        this.pool.set(src, a);
      }
      a.currentTime = 0;
      a.volume = (opts.volume ?? 0.8) * this.settings.volume;
      a.play().catch(() => {});
    } catch {}
  }

  voice(charId, mood = "heihei") {
    if (!this.settings.sfx) return;
    const src = `assets/se/character/${charId}/${mood}.wav`;
    this.playSfxSrc(src, 0.8);
  }

  playSfxSrc(src, volume = 0.8) {
    if (!this.settings.sfx) return;
    try {
      const a = new Audio(src);
      a.volume = volume * this.settings.volume;
      a.play().catch(() => {});
    } catch {}
  }

  setMusic(src, restart = false) {
    if (!src) return;
    if (this.currentMusic === src && !restart) return;
    this.currentMusic = src;
    this.music.src = src;
    if (this.settings.music) this.music.play().catch(() => {});
  }

  setMusicEnabled(on) {
    this.settings.music = on;
    if (!on) this.music.pause();
    else if (this.currentMusic) this.music.play().catch(() => {});
    this.save();
  }

  setSfxEnabled(on) {
    this.settings.sfx = on;
    this.save();
  }

  setVolume(v) {
    this.settings.volume = v;
    this.music.volume = 0.45 * v;
    this.save();
  }
}

export const audio = new AudioManager();
