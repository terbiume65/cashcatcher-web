import { MAP_THEME, SPECIAL_ICONS, FALLBACK_ICON, SPECIAL_LABEL } from "./config.js";
import { getImage } from "./data.js";
import { clamp, easeOut, lerp, polygon, roundRect, sectionHash } from "./utils.js";
import { drawHouseMeter, drawHotel } from "./estate_art.js";

const CELL = 100;
const CHAR_W = 64;
const CHAR_H = 128;

function hash2(x, y, seed = 0) {
  return sectionHash(`${x}:${y}:${seed}`);
}

function rngFrom(x, y, seed = 0) {
  let s = hash2(x, y, seed) || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

export class BoardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.game = null;
    this.camera = { x: 0, y: 0, zoom: 0.82 };
    this.target = { x: 0, y: 0, zoom: 0.82 };
    this.drag = null;
    this.hover = null;
    this.pointer = { x: 0, y: 0 };
    this.images = new Map();
    this.tokens = new Map();
    this.directionPrompt = null;
    this.estatePrompt = null;
    this.deityPrompt = null;
    this.promptPulse = 0;
    this.time = 0;
    this.lastFrame = performance.now();
    this.follow = true;
    this.frozen = false;
    this.onHover = null;
    this.onEstateInspect = null;
    this.specials = [];
    this.gridIndex = new Map();
    this.estateList = [];
    this.parks = [];
    this.parkCells = new Set();
    this.minimap = false;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement || canvas);
    this.resize();
    this.bindEvents();
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const parent = this.canvas.parentElement || this.canvas;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(320, rect.width);
    this.h = Math.max(320, rect.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.canvas.style.width = this.w + "px";
    this.canvas.style.height = this.h + "px";
    this.dpr = dpr;
    if (this.theme) this.buildBackdrop();
  }

  buildBackdrop() {
    if (!this.theme) return;
    const c = document.createElement("canvas");
    c.width = this.w;
    c.height = this.h;
    const ctx = c.getContext("2d");
    const theme = this.theme;
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, theme.sky);
    g.addColorStop(1, theme.water);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
    const sun = ctx.createRadialGradient(this.w * 0.75, this.h * 0.12, 0, this.w * 0.75, this.h * 0.12, this.w * 0.6);
    sun.addColorStop(0, "rgba(255,255,240,.45)");
    sun.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.2;
    for (let y = 24; y < this.h; y += 46) {
      ctx.beginPath();
      for (let x = 0; x <= this.w; x += 18) {
        const yy = y + Math.sin((x + 28) * 0.03 + y) * 4;
        x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
    this.backdrop = c;
  }

  setGame(game) {
    this.game = game;
    this.frozen = false;
    this.theme = MAP_THEME[game.map.tile] || MAP_THEME.beijing;
    this.buildBackdrop();
    this.gridIndex = new Map(game.map.grids.map((g) => [`${g.x},${g.y}`, g]));
    this.estateList = Object.values(game.estates);
    this.loadImages();
    this.buildSpecials();
    this.buildParks();
    this.tokens.clear();
    this.camera.zoom = this.target.zoom = Math.max(0.72, this.defaultZoom());
    const p = game.currentPlayer();
    if (p) {
      this.camera.x = this.target.x = (p.pos.x + 0.5) * CELL;
      this.camera.y = this.target.y = (p.pos.y + 0.55) * CELL;
      this.follow = true;
    }
  }

  async loadImages() {
    const tile = this.game.map.tile;
    const map = SPECIAL_ICONS[tile] || {};
    const list = [];
    for (const [kind, idx] of Object.entries(map)) {
      const src = `assets/special/${tile}_${idx}.png`;
      list.push([`special:${kind}`, src]);
    }
    for (const [kind, file] of Object.entries(FALLBACK_ICON)) {
      list.push([`special_fallback:${kind}`, `assets/special/${file}.png`]);
    }
    for (const p of this.game.players) {
      list.push([`char:${p.charId}`, p.char.role]);
    }
    for (const [key, src] of list) {
      try {
        this.images.set(key, await getImage(src));
      } catch {}
    }
  }

  getIcon(kind) {
    return this.images.get(`special:${kind}`) || this.images.get(`special_fallback:${kind}`);
  }

  buildSpecials() {
    this.specials = [];
    for (const s of this.game.map.specials) {
      let kind = s.type;
      if (s.type === "cardshop" || s.type === "freecard") kind = "card";
      else if (s.type === "event_player") kind = "luck";
      else if (s.type === "event_world") kind = "news";
      this.specials.push({ ...s, kind, draw: this.specialDrawPos(s, kind) });
    }
    if (this.game.map.jailExit) this.specials.push({ type: "jail", kind: "jail", x: this.game.map.jailExit.x, y: this.game.map.jailExit.y, draw: this.specialDrawPos(this.game.map.jailExit, "jail") });
    if (this.game.map.hospitalExit) this.specials.push({ type: "hospital", kind: "hospital", x: this.game.map.hospitalExit.x, y: this.game.map.hospitalExit.y, draw: this.specialDrawPos(this.game.map.hospitalExit, "hospital") });
  }

  buildParks() {
    const occupied = new Set();
    for (const g of this.game.map.grids) occupied.add(`${g.x},${g.y}`);
    for (const e of this.game.map.estates) occupied.add(`${e.x},${e.y}`);
    for (const s of this.specials) occupied.add(`${s.draw.x},${s.draw.y}`);
    for (const s of this.game.map.starts) occupied.add(`${s.x},${s.y}`);
    for (const key of ["jailExit", "hospitalExit"]) {
      const p = this.game.map[key];
      if (p) occupied.add(`${p.x},${p.y}`);
    }
    const b = this.game.map.bounds;
    const candidates = [];
    for (let y = b.minY + 2; y <= b.maxY - 2; y++) {
      for (let x = b.minX + 2; x <= b.maxX - 2; x++) {
        let free = true;
        for (let dy = -2; dy <= 2 && free; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (occupied.has(`${x + dx},${y + dy}`)) {
              free = false;
              break;
            }
          }
        }
        if (free) candidates.push({ x, y });
      }
    }
    // spread the chosen parks out
    const picks = [];
    for (const c of candidates.sort((a, z) => (hash2(a.x, a.y, 31) % 1000) - (hash2(z.x, z.y, 31) % 1000))) {
      if (picks.length >= 3) break;
      if (picks.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) < 7)) continue;
      picks.push({ ...c, seed: hash2(c.x, c.y, 41) });
    }
    this.parks = picks;
    this.parkCells = new Set();
    for (const p of picks) {
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) this.parkCells.add(`${p.x + dx},${p.y + dy}`);
      }
    }
  }

  specialDrawPos(s, kind) {
    const eventLike = kind === "event_player" || kind === "event_world" || kind === "luck" || kind === "news";
    if (kind === "card") return { x: s.x, y: s.y, scale: 0.68, onRoad: false };
    if (eventLike) return { x: s.x, y: s.y, scale: 0.82, onRoad: true };
    const occupied = new Set(this.game.map.estates.map((e) => `${e.x},${e.y}`));
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]];
    for (const [dx, dy] of dirs) {
      const x = s.x + dx;
      const y = s.y + dy;
      if (this.gridIndex.has(`${x},${y}`)) continue;
      if (occupied.has(`${x},${y}`)) continue;
      return { x, y, scale: kind === "card" ? 0.78 : 0.92, onRoad: false };
    }
    return { x: s.x, y: s.y, scale: kind === "card" ? 0.7 : 0.82, onRoad: true };
  }

  defaultZoom() {
    if (!this.game) return 0.82;
    const b = this.game.map.bounds;
    const w = (b.maxX - b.minX + 4) * CELL;
    const h = (b.maxY - b.minY + 4) * CELL;
    return clamp(Math.min(this.w / w, this.h / h) * 1.15, 0.2, 1.15);
  }

  fitBoard() {
    if (!this.game) return;
    const b = this.game.map.bounds;
    const z = this.defaultZoom();
    this.target.zoom = z;
    this.target.x = ((b.minX + b.maxX) / 2 + 0.5) * CELL;
    this.target.y = ((b.minY + b.maxY) / 2 + 0.5) * CELL;
    this.follow = false;
  }

  focusPlayer(p, immediate = true) {
    if (!p || !this.game) return;
    this.follow = true;
    this.target.x = (p.pos.x + 0.5) * CELL;
    this.target.y = (p.pos.y + 0.55) * CELL;
    if (immediate) {
      this.camera.x = this.target.x;
      this.camera.y = this.target.y;
    }
    if (this.camera.zoom < 0.55) this.target.zoom = 0.88;
  }

  centerOn(x, y, immediate = false) {
    this.target.x = x * CELL;
    this.target.y = y * CELL;
    if (immediate) {
      this.camera.x = this.target.x;
      this.camera.y = this.target.y;
    }
  }

  zoomAt(factor, sx = this.w / 2, sy = this.h / 2) {
    const before = this.screenToWorld(sx, sy);
    this.target.zoom = clamp(this.target.zoom * factor, 0.16, 1.8);
    this.camera.zoom = this.target.zoom;
    const after = this.screenToWorld(sx, sy);
    this.target.x += before.x - after.x;
    this.target.y += before.y - after.y;
    this.camera.x += before.x - after.x;
    this.camera.y += before.y - after.y;
    this.follow = false;
  }

  screenToWorld(sx, sy) {
    const z = this.camera.zoom;
    return {
      x: (sx - this.w / 2) / z + this.camera.x,
      y: (sy - this.h / 2) / z + this.camera.y,
    };
  }

  worldToScreen(wx, wy) {
    const z = this.camera.zoom;
    return {
      x: (wx - this.camera.x) * z + this.w / 2,
      y: (wy - this.camera.y) * z + this.h / 2,
    };
  }

  isVisible(cx, cy, pad = 2.5) {
    const z = this.camera.zoom;
    const halfW = this.w / (2 * z) / CELL;
    const halfH = this.h / (2 * z) / CELL;
    const vx = this.camera.x / CELL;
    const vy = this.camera.y / CELL;
    return cx >= vx - halfW - pad && cx <= vx + halfW + pad
      && cy >= vy - halfH - pad && cy <= vy + halfH + pad;
  }

  // ------------------------------------------------------------- interaction
  bindEvents() {
    const c = this.canvas;
    c.addEventListener("pointerdown", (e) => {
      const rect = c.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      this.pointer = { x: sx, y: sy };
      if (e.button === 2) return;
      this.drag = { sx, sy, cx: this.camera.x, cy: this.camera.y, moved: false };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener("pointermove", (e) => {
      const rect = c.getBoundingClientRect();
      this.pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      if (this.drag) {
        const dx = this.pointer.x - this.drag.sx;
        const dy = this.pointer.y - this.drag.sy;
        if (Math.abs(dx) + Math.abs(dy) > 5) this.drag.moved = true;
        if (this.drag.moved) {
          this.camera.x = this.drag.cx - dx / this.camera.zoom;
          this.camera.y = this.drag.cy - dy / this.camera.zoom;
          this.target.x = this.camera.x;
          this.target.y = this.camera.y;
          this.follow = false;
        }
      }
      this.updateHover();
    });
    c.addEventListener("pointerup", (e) => {
      const wasDrag = this.drag?.moved;
      this.drag = null;
      if (!wasDrag) this.handleClick(this.pointer.x, this.pointer.y);
    });
    c.addEventListener("pointerleave", () => {
      this.hover = null;
      this.onHover?.(null);
    });
    c.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = c.getBoundingClientRect();
      this.zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });
    c.addEventListener("contextmenu", (e) => e.preventDefault());
    window.addEventListener("keydown", (e) => {
      if (!this.directionPrompt) return;
      const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
      const d = dirs[e.key];
      if (!d) return;
      e.preventDefault();
      const { grid } = this.directionPrompt;
      const hit = this.directionPrompt.options.find((o) => o.x - grid.x === d[0] && o.y - grid.y === d[1]);
      if (hit) {
        const resolve = this.directionPrompt.resolve;
        this.directionPrompt = null;
        resolve(hit);
      }
    });
  }

  updateHover() {
    const w = this.screenToWorld(this.pointer.x, this.pointer.y);
    const ex = Math.floor(w.x / CELL);
    const ey = Math.floor(w.y / CELL);
    const e = this.game?.estateAt(ex, ey);
    const info = e ? { type: "estate", estate: e, x: this.pointer.x, y: this.pointer.y } : null;
    this.hover = info;
    this.onHover?.(info);
  }

  handleClick(sx, sy) {
    const w = this.screenToWorld(sx, sy);
    if (this.directionPrompt) {
      const hit = this.directionPrompt.options.find((o) => {
        const dx = (o.x + 0.5) * CELL - w.x;
        const dy = (o.y + 0.5) * CELL - w.y;
        return Math.hypot(dx, dy) < CELL * 0.55;
      });
      if (hit) {
        const resolve = this.directionPrompt.resolve;
        this.directionPrompt = null;
        resolve(hit);
      }
      return;
    }
    if (this.estatePrompt) {
      const ex = Math.floor(w.x / CELL);
      const ey = Math.floor(w.y / CELL);
      const hit = this.estatePrompt.candidates.find((e) => e.x === ex && e.y === ey);
      if (hit) {
        const resolve = this.estatePrompt.resolve;
        this.estatePrompt = null;
        resolve(hit);
      }
      return;
    }
    if (this.deityPrompt) {
      const hit = this.deityPrompt.candidates.find((d) => {
        const dx = (d.x + 0.5) * CELL - w.x;
        const dy = (d.y + 0.5) * CELL - w.y;
        return Math.hypot(dx, dy) < CELL * 0.55;
      });
      if (hit) {
        const resolve = this.deityPrompt.resolve;
        this.deityPrompt = null;
        resolve(hit);
      }
      return;
    }
    const ex = Math.floor(w.x / CELL);
    const ey = Math.floor(w.y / CELL);
    const e = this.game?.estateAt(ex, ey);
    if (e) this.onEstateInspect?.(e);
  }

  askDirection(player, grid, options, straight) {
    return new Promise((resolve) => {
      this.directionPrompt = { player, grid, options, straight, resolve };
      this.follow = true;
      this.focusPlayer(player, false);
    });
  }

  askEstate(candidates, card) {
    return new Promise((resolve) => {
      this.estatePrompt = { candidates: candidates.slice(), card, resolve };
    });
  }

  askDeity(candidates) {
    return new Promise((resolve) => {
      this.deityPrompt = { candidates: candidates.slice(), resolve };
    });
  }

  cancelPrompts() {
    if (this.directionPrompt) this.directionPrompt.resolve(null);
    if (this.estatePrompt) this.estatePrompt.resolve(null);
    if (this.deityPrompt) this.deityPrompt.resolve(null);
    this.directionPrompt = null;
    this.estatePrompt = null;
    this.deityPrompt = null;
  }

  // ------------------------------------------------------------- rendering
  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;
    this.promptPulse = (Math.sin(this.time * 3.2) + 1) / 2;
    const lerpAmt = 1 - Math.pow(0.001, dt);
    this.camera.x = lerp(this.camera.x, this.target.x, lerpAmt);
    this.camera.y = lerp(this.camera.y, this.target.y, lerpAmt);
    this.camera.zoom = lerp(this.camera.zoom, this.target.zoom, lerpAmt);
    this.draw();
    if (!this.frozen) requestAnimationFrame((t) => this.frame(t));
  }

  freeze() {
    this.frozen = true;
  }

  unfreeze() {
    if (this.frozen) {
      this.frozen = false;
      requestAnimationFrame((t) => this.frame(t));
    }
  }

  draw() {
    if (!this.game) return;
    const ctx = this.ctx;
    const dpr = this.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    this.drawBackdrop(ctx);

    ctx.save();
    ctx.translate(this.w / 2, this.h / 2);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    const b = this.game.map.bounds;
    this.drawIsland(ctx, b);
    this.drawParks(ctx);
    this.drawScenery(ctx, b);
    for (const e of this.estateList) this.drawEstatePlot(ctx, e);
    this.drawRoads(ctx);
    this.drawSpecials(ctx);
    this.drawDeities(ctx);
    this.drawStartMarkers(ctx);
    this.drawPlayers(ctx);
    if (this.directionPrompt) this.drawDirectionPrompt(ctx);
    if (this.estatePrompt) this.drawEstatePrompt(ctx);
    if (this.deityPrompt) this.drawDeityPrompt(ctx);
    if (this.hover?.estate) this.drawEstateHover(ctx, this.hover.estate);
    ctx.restore();

    if (this.minimap) this.drawMinimap(ctx);
  }

  drawBackdrop(ctx) {
    if (this.backdrop) {
      ctx.drawImage(this.backdrop, 0, 0, this.w, this.h);
      return;
    }
    const theme = this.theme;
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, theme?.sky || "#cfe2e9");
    g.addColorStop(1, theme?.water || "#4f98a8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  drawIsland(ctx, b) {
    const theme = this.theme;
    const x = (b.minX - 2.2) * CELL;
    const y = (b.minY - 2.2) * CELL;
    const w = (b.maxX - b.minX + 5.4) * CELL;
    const h = (b.maxY - b.minY + 5.4) * CELL;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.35)";
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, x, y, w, h, 60);
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, theme.ground);
    g.addColorStop(0.55, theme.ground);
    g.addColorStop(1, theme.ground2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    // shoreline
    ctx.save();
    roundRect(ctx, x, y, w, h, 60);
    ctx.strokeStyle = "rgba(255,255,255,.55)";
    ctx.lineWidth = 7;
    ctx.stroke();
    roundRect(ctx, x + 10, y + 10, w - 20, h - 20, 52);
    ctx.strokeStyle = "rgba(0,0,0,.08)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    // faint grid pattern
    ctx.save();
    ctx.globalAlpha = 0.045;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    for (let gx = b.minX - 2; gx <= b.maxX + 2; gx++) {
      ctx.beginPath();
      ctx.moveTo(gx * CELL, (b.minY - 2) * CELL);
      ctx.lineTo(gx * CELL, (b.maxY + 3) * CELL);
      ctx.stroke();
    }
    for (let gy = b.minY - 2; gy <= b.maxY + 2; gy++) {
      ctx.beginPath();
      ctx.moveTo((b.minX - 2) * CELL, gy * CELL);
      ctx.lineTo((b.maxX + 3) * CELL, gy * CELL);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawParks(ctx) {
    const tile = this.game.map.tile;
    const theme = this.theme;
    for (const park of this.parks) {
      if (!this.isVisible(park.x + 0.5, park.y + 0.5, 3)) continue;
      const cx = (park.x + 0.5) * CELL;
      const cy = (park.y + 0.5) * CELL;
      const size = CELL * 4.2;
      const r = rngFrom(park.x, park.y, 91);
      const isDesert = tile === "desert" || tile === "africa";
      const isIce = tile === "iceland";
      const isMagic = tile === "magic";
      const isDesk = tile === "checker" || tile === "desk2";
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.18)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 7;
      roundRect(ctx, cx - size / 2, cy - size / 2, size, size, 32);
      ctx.fillStyle = isDesert ? "rgba(201,170,112,.55)" : isIce ? "rgba(210,235,245,.8)" : isDesk ? "rgba(240,240,235,.9)" : "rgba(90,145,80,.35)";
      ctx.fill();
      ctx.restore();
      ctx.save();
      roundRect(ctx, cx - size / 2, cy - size / 2, size, size, 32);
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      // pond / ice / magic pool
      const pondW = size * (0.38 + r() * 0.12);
      const pondH = pondW * (0.55 + r() * 0.15);
      ctx.save();
      ctx.fillStyle = isIce ? "rgba(185,230,245,.95)" : isMagic ? "rgba(145,110,210,.8)" : isDesert ? "rgba(90,160,180,.9)" : "rgba(80,160,190,.9)";
      ctx.beginPath();
      ctx.ellipse(cx + (r() - 0.5) * size * 0.14, cy + size * 0.08, pondW / 2, pondH / 2, (r() - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.28)";
      ctx.beginPath();
      ctx.ellipse(cx - pondW * 0.12, cy + size * 0.02, pondW * 0.2, pondH * 0.12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // surrounding trees / crystals
      const n = 4 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + r() * 0.4;
        const rad = size * (0.32 + r() * 0.1);
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad * 0.75;
        this.drawSceneryItem(ctx, px, py, CELL * (0.22 + r() * 0.12), r(), theme);
      }
    }
  }

  drawScenery(ctx, b) {
    const theme = this.theme;
    const placed = new Set();
    for (const g of this.game.map.grids) placed.add(`${g.x},${g.y}`);
    for (const e of this.estateList) placed.add(`${e.x},${e.y}`);
    for (const s of this.specials) placed.add(`${s.draw.x},${s.draw.y}`);
    for (let y = b.minY - 1; y <= b.maxY + 1; y++) {
      for (let x = b.minX - 1; x <= b.maxX + 1; x++) {
        if (placed.has(`${x},${y}`)) continue;
        if (this.parkCells.has(`${x},${y}`)) continue;
        if (!this.isVisible(x + 0.5, y + 0.5, 3)) continue;
        const r = rngFrom(x, y, 7);
        if (r() > 0.29) continue;
        const variant = r();
        const px = (x + 0.15 + r() * 0.7) * CELL;
        const py = (y + 0.15 + r() * 0.7) * CELL;
        const size = (0.24 + r() * 0.22) * CELL;
        this.drawSceneryItem(ctx, px, py, size, variant, theme);
      }
    }
  }

  drawSceneryItem(ctx, x, y, s, variant, theme) {
    const kind = this.game.map.tile;
    ctx.save();
    ctx.translate(x, y);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,.16)";
    ctx.beginPath();
    ctx.ellipse(0, 4, s * 0.55, s * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    if (kind === "desert" || kind === "africa") {
      if (variant < 0.4) {
        // palm
        ctx.strokeStyle = "#8a6a3e";
        ctx.lineWidth = Math.max(2, s * 0.08);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.08, -s * 0.55, s * 0.02, -s * 0.9);
        ctx.stroke();
        ctx.fillStyle = "#4f8a3b";
        for (let i = 0; i < 5; i++) {
          ctx.save();
          ctx.rotate(-0.9 + i * 0.45);
          ctx.beginPath();
          ctx.ellipse(s * 0.28, 0, s * 0.32, s * 0.1, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (variant < 0.7) {
        // rock
        ctx.fillStyle = "#b59d78";
        polygon(ctx, [[-s * 0.45, 0], [-s * 0.2, -s * 0.35], [s * 0.25, -s * 0.28], [s * 0.5, 0]]);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.18)";
        polygon(ctx, [[-s * 0.2, -s * 0.35], [s * 0.05, -s * 0.45], [s * 0.25, -s * 0.28], [0, -s * 0.2]]);
        ctx.fill();
      } else {
        // dry bush
        ctx.strokeStyle = "#7c8c45";
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.28;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
          ctx.stroke();
        }
      }
    } else if (kind === "iceland") {
      if (variant < 0.5) {
        // pine
        ctx.fillStyle = "#3f6f5a";
        for (let i = 0; i < 3; i++) {
          polygon(ctx, [[0, -s * (0.4 + i * 0.28)], [-s * (0.3 - i * 0.05), -s * (0.12 + i * 0.2)], [s * (0.3 - i * 0.05), -s * (0.12 + i * 0.2)]]);
          ctx.fill();
        }
        ctx.fillStyle = "#6b4e34";
        ctx.fillRect(-s * 0.05, -s * 0.12, s * 0.1, s * 0.18);
      } else {
        // ice crystal
        ctx.fillStyle = "rgba(180,235,255,.9)";
        polygon(ctx, [[0, -s * 0.6], [-s * 0.22, 0], [0, s * 0.08], [s * 0.22, 0]]);
        ctx.fill();
      }
    } else if (kind === "magic") {
      if (variant < 0.55) {
        // crystal
        const colors = ["#c77dff", "#9d4edd", "#5a189a"];
        ctx.fillStyle = colors[Math.floor(variant * 10) % 3];
        polygon(ctx, [[0, -s * 0.95], [-s * 0.24, -s * 0.15], [0, s * 0.05], [s * 0.3, -s * 0.25]]);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.35)";
        polygon(ctx, [[0, -s * 0.95], [-s * 0.05, -s * 0.2], [s * 0.1, -s * 0.35]]);
        ctx.fill();
      } else {
        // mushroom
        ctx.fillStyle = "#f0e6d2";
        ctx.fillRect(-s * 0.08, -s * 0.3, s * 0.16, s * 0.32);
        ctx.fillStyle = "#c77dff";
        ctx.beginPath();
        ctx.ellipse(0, -s * 0.32, s * 0.3, s * 0.18, 0, Math.PI, 0);
        ctx.fill();
      }
    } else if (kind === "checker" || kind === "desk2") {
      // paper stack / doodle
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.save();
      ctx.rotate((variant - 0.5) * 0.7);
      ctx.fillRect(-s * 0.4, -s * 0.3, s * 0.8, s * 0.6);
      ctx.strokeStyle = "rgba(80,120,180,.55)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.12 + i * s * 0.14);
        ctx.lineTo(s * 0.3, -s * 0.12 + i * s * 0.14);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // tree
      ctx.fillStyle = "#6b4e34";
      ctx.fillRect(-s * 0.07, -s * 0.3, s * 0.14, s * 0.34);
      ctx.fillStyle = theme.tree;
      ctx.beginPath();
      ctx.arc(0, -s * 0.42, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-s * 0.2, -s * 0.3, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * 0.2, -s * 0.32, s * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.18)";
      ctx.beginPath();
      ctx.arc(-s * 0.08, -s * 0.52, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawRoads(ctx) {
    const theme = this.theme;
    const allGrids = this.game.map.grids;
    const grids = allGrids.filter((g) => this.isVisible(g.x + 0.5, g.y + 0.5, 2.5));
    const gridSet = this.gridIndex;
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    // shadow / sidewalk edge
    for (const g of grids) {
      for (const n of g.n || []) {
        if (n.y < g.y || (n.y === g.y && n.x < g.x)) continue;
        if (!gridSet.has(`${n.x},${n.y}`)) continue;
        const x1 = (g.x + 0.5) * CELL;
        const y1 = (g.y + 0.5) * CELL;
        const x2 = (n.x + 0.5) * CELL;
        const y2 = (n.y + 0.5) * CELL;
        ctx.strokeStyle = "rgba(0,0,0,.18)";
        ctx.lineWidth = CELL * 0.82;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 3);
        ctx.lineTo(x2, y2 + 3);
        ctx.stroke();
        ctx.strokeStyle = theme.sidewalk;
        ctx.lineWidth = CELL * 0.78;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.lineCap = "round";
        ctx.strokeStyle = theme.road;
        ctx.lineWidth = CELL * 0.68;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.lineCap = "butt";
      }
    }
    // dashed centre lines
    ctx.setLineDash([CELL * 0.15, CELL * 0.13]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme.line;
    for (const g of grids) {
      for (const n of g.n || []) {
        if (n.y < g.y || (n.y === g.y && n.x < g.x)) continue;
        if (!gridSet.has(`${n.x},${n.y}`)) continue;
        const x1 = (g.x + 0.5) * CELL;
        const y1 = (g.y + 0.5) * CELL;
        const x2 = (n.x + 0.5) * CELL;
        const y2 = (n.y + 0.5) * CELL;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    // subtle crosswalk marks near nodes
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#fff";
    for (const g of grids) {
      if ((g.n?.length || 0) < 3) continue;
      const x = (g.x + 0.5) * CELL;
      const y = (g.y + 0.5) * CELL;
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(x + i * 9 - 3, y - CELL * 0.38, 5, 7);
        ctx.fillRect(x + i * 9 - 3, y + CELL * 0.32, 5, 7);
      }
    }
    ctx.restore();
  }

  drawEstatePlot(ctx, e) {
    if (!this.isVisible(e.x + 0.5, e.y + 0.5, 2)) return;
    const theme = this.theme;
    ctx.globalAlpha = 1;
    const x = e.x * CELL + CELL * 0.04;
    const y = e.y * CELL + CELL * 0.04;
    const w = CELL * 0.92;
    const h = CELL * 0.92;
    const owned = e.owner >= 0;
    const owner = owned ? this.game.players[e.owner] : null;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.2)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    roundRect(ctx, x, y, w, h, 13);
    ctx.fillStyle = owned ? "#f4ead2" : "#f7f0dd";
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRect(ctx, x, y, w, h, 13);
    ctx.strokeStyle = owned ? (owner?.color || "#aaa") : "rgba(255,255,255,.9)";
    ctx.lineWidth = owned ? 5 : 3;
    ctx.stroke();
    if (!owned) {
      ctx.setLineDash([7, 6]);
      roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 10);
      ctx.strokeStyle = "rgba(120,100,70,.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // section strip
    const color = sectionColor(e.section);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    roundRect(ctx, x + 6, y + h - 23, w - 12, 17, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fff";
    ctx.font = "600 11px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e.section, x + w / 2, y + h - 14, w - 16);

    const cx = x + w / 2;
    const ownerColor = owner?.color || "#b58c5e";
    if (!owned) {
      drawHouseMeter(ctx, cx, y + h * 0.64, w, 0, ownerColor);
      ctx.fillStyle = "#7a5c33";
      ctx.font = "700 13px 'PingFang SC','Microsoft YaHei',sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`$${this.game.buyPrice(e).toLocaleString()}`, cx, y + h * 0.17);
    } else {
      // owner flag
      ctx.fillStyle = owner?.color || "#666";
      roundRect(ctx, x + 6, y + 6, 20, 14, 4);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "700 9px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(owner?.name?.slice(0, 1) || "?", x + 16, y + 13);

      if (e.level >= 4) {
        drawHotel(ctx, cx, y + h * 0.70, w, ownerColor);
      } else {
        drawHouseMeter(ctx, cx, y + h * 0.64, w, e.level, ownerColor);
        if (e.level === 0) {
          ctx.fillStyle = "rgba(80,60,30,.62)";
          ctx.font = "600 10px 'PingFang SC','Microsoft YaHei',sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("空地", cx, y + h * 0.17);
        }
      }
    }
    ctx.restore();
  }

  drawSpecials(ctx) {
    for (const s of this.specials) {
      if (!this.isVisible(s.draw.x + 0.5, s.draw.y + 0.5, 3)) continue;
      const icon = this.getIcon(s.kind);
      const x = (s.draw.x + 0.5) * CELL;
      const y = (s.draw.y + 0.62) * CELL;
      const size = CELL * (s.draw.scale || 1);
      ctx.save();
      if (!icon) {
        ctx.fillStyle = "rgba(0,0,0,.3)";
        ctx.beginPath();
        ctx.arc(x, y - size * 0.4, size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.shadowColor = "rgba(0,0,0,.35)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 6;
        ctx.drawImage(icon, x - size / 2, y - size, size, size);
      }
      ctx.restore();
      if (s.draw.onRoad) {
        // small label plate for road events
        ctx.save();
        ctx.fillStyle = "rgba(0,0,0,.55)";
        roundRect(ctx, x - 30, y + 2, 60, 16, 8);
        ctx.fill();
        ctx.fillStyle = "#ffe9a8";
        ctx.font = "600 10px 'PingFang SC','Microsoft YaHei',sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(SPECIAL_LABEL[s.type] || SPECIAL_LABEL[s.kind] || "", x, y + 10);
        ctx.restore();
      }
    }
  }

  drawDeities(ctx) {
    for (const d of this.game.deities) {
      if (d.holder) continue;
      if (!this.isVisible(d.x + 0.5, d.y + 0.5, 2)) continue;
      const x = (d.x + 0.5) * CELL;
      const y = (d.y + 0.5) * CELL - Math.sin(this.time * 2 + d.id) * 6;
      const info = this.game.constructor === undefined ? null : null;
      const palettes = {
        FuShen: ["#ffd35c", "#a85b00"],
        CaiShen: ["#ff8f6b", "#8f1d1d"],
        QiongShen: ["#b39ddb", "#4b2a82"],
        ShuaiShen: ["#9e9e9e", "#3d3d3d"],
      };
      const [c1, c2] = palettes[d.type] || ["#ccc", "#555"];
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.35)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      const g = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, 24 + this.promptPulse * 3);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 20 + this.promptPulse * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8dc";
      ctx.font = "700 20px 'PingFang SC','Microsoft YaHei',serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText({ FuShen: "福", CaiShen: "财", QiongShen: "穷", ShuaiShen: "衰" }[d.type], x, y + 1);
      ctx.restore();
    }
  }

  drawStartMarkers(ctx) {
    for (let i = 0; i < this.game.map.starts.length; i++) {
      const s = this.game.map.starts[i];
      if (!this.isVisible(s.x + 0.5, s.y + 0.5, 2)) continue;
      const x = (s.x + 0.5) * CELL;
      const y = (s.y + 0.5) * CELL;
      const pal = ["#2f8fe8", "#e64b64", "#f0b429", "#4d9e54", "#d8dfe6", "#8c7a52"][i % 6];
      ctx.save();
      ctx.strokeStyle = pal;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(x, y, CELL * 0.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawPlayers(ctx) {
    const list = this.game.players.filter((p) => p.alive);
    const groups = new Map();
    for (const p of list) {
      const k = `${p.pos.x},${p.pos.y}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    list.sort((a, b) => a.pos.y - b.pos.y);
    for (const p of list) {
      const key = `tok:${p.id}`;
      let t = this.tokens.get(key);
      if (!t) {
        t = { x: (p.pos.x + 0.5) * CELL, y: (p.pos.y + 0.5) * CELL };
        this.tokens.set(key, t);
      }
      const group = groups.get(`${p.pos.x},${p.pos.y}`) || [p];
      const idx = group.indexOf(p);
      const offset = group.length > 1 ? (idx - (group.length - 1) / 2) * 22 : 0;
      const tx = (p.pos.x + 0.5) * CELL + offset;
      const ty = (p.pos.y + 0.5) * CELL;
      t.x = lerp(t.x, tx, 0.24);
      t.y = lerp(t.y, ty, 0.24);
      const bob = p.isMoving ? Math.abs(Math.sin(this.time * 14)) * 5 : Math.sin(this.time * 2.4 + p.id) * 2;
      const w = CHAR_W * 1.05;
      const h = CHAR_H * 1.05;
      ctx.save();
      ctx.translate(t.x, t.y + 8 - bob);
      // shadow
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.beginPath();
      ctx.ellipse(0, 12, 24, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // player ring
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      const sheet = this.images.get(`char:${p.charId}`);
      if (sheet) {
        let row = 0;
        if (p.facing === "right") row = 1;
        else if (p.facing === "left") row = 2;
        else if (p.facing === "up") row = 3;
        let col = 0;
        if (p.isMoving) col = p.walkFrame % 8;
        ctx.drawImage(sheet, col * CHAR_W, row * CHAR_H, CHAR_W, CHAR_H, -w / 2, -h + 10, w, h);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, -20, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      // name plate
      const label = p.name;
      ctx.font = "700 11px 'PingFang SC','Microsoft YaHei',sans-serif";
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = "rgba(20,24,32,.78)";
      roundRect(ctx, -tw / 2, -h + 2, tw, 16, 8);
      ctx.fill();
      ctx.fillStyle = p.color;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, -h + 10);
      // status badge
      if (p.status.type !== "normal") {
        const icon = p.status.type === "jail" ? "🔒" : p.status.type === "hospital" ? "🏥" : "💤";
        ctx.font = "16px sans-serif";
        ctx.fillText(icon, 0, -h - 8);
      }
      if (p.deity) {
        const info = { FuShen: "福", CaiShen: "财", QiongShen: "穷", ShuaiShen: "衰" }[p.deity.type];
        const c = { FuShen: "#ffd35c", CaiShen: "#ff8f6b", QiongShen: "#b39ddb", ShuaiShen: "#9e9e9e" }[p.deity.type];
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(20, -h - 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3a2600";
        ctx.font = "700 12px 'PingFang SC',serif";
        ctx.fillText(info, 20, -h - 3);
      }
      // current arrow
      if (p === this.game.currentPlayer() && !this.game.gameOver) {
        const ay = -h - 24 + Math.sin(this.time * 3) * 4;
        ctx.fillStyle = p.color;
        polygon(ctx, [[0, ay], [-9, ay - 12], [9, ay - 12]]);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawDirectionPrompt(ctx) {
    const { grid, options, player } = this.directionPrompt;
    const cx = (grid.x + 0.5) * CELL;
    const cy = (grid.y + 0.5) * CELL;
    ctx.save();
    ctx.globalAlpha = 0.35 + this.promptPulse * 0.25;
    ctx.strokeStyle = player.color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, CELL * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    for (const n of options) {
      const nx = (n.x + 0.5) * CELL;
      const ny = (n.y + 0.5) * CELL;
      const dx = nx - cx;
      const dy = ny - cy;
      const len = Math.hypot(dx, dy);
      const ux = dx / len;
      const uy = dy / len;
      const px = cx + ux * CELL * 0.72;
      const py = cy + uy * CELL * 0.72;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.shadowColor = "rgba(0,0,0,.4)";
      ctx.shadowBlur = 8;
      ctx.fillStyle = `rgba(255,213,74,${0.75 + this.promptPulse * 0.25})`;
      polygon(ctx, [[22, 0], [-12, -16], [-6, 0], [-12, 16]]);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,70,0,.65)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      // node pulse
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${0.35 + this.promptPulse * 0.35})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(nx, ny, CELL * (0.3 + this.promptPulse * 0.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = "rgba(20,24,32,.78)";
    const txt = "点击方向箭头";
    ctx.font = "600 14px 'PingFang SC','Microsoft YaHei',sans-serif";
    const tw = ctx.measureText(txt).width + 22;
    roundRect(ctx, cx - tw / 2, cy - CELL * 0.95, tw, 26, 12);
    ctx.fill();
    ctx.fillStyle = "#ffe9a8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, cx, cy - CELL * 0.95 + 13);
    ctx.restore();
  }

  drawEstatePrompt(ctx) {
    for (const e of this.estatePrompt.candidates) {
      const x = e.x * CELL;
      const y = e.y * CELL;
      ctx.save();
      ctx.strokeStyle = `rgba(255,210,60,${0.55 + this.promptPulse * 0.45})`;
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]);
      roundRect(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 14);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawDeityPrompt(ctx) {
    for (const d of this.deityPrompt.candidates) {
      const x = (d.x + 0.5) * CELL;
      const y = (d.y + 0.5) * CELL;
      ctx.save();
      ctx.strokeStyle = `rgba(255,255,255,${0.5 + this.promptPulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, CELL * (0.38 + this.promptPulse * 0.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawEstateHover(ctx, e) {
    const x = e.x * CELL;
    const y = e.y * CELL;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,.85)";
    ctx.lineWidth = 3;
    roundRect(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 14);
    ctx.stroke();
    ctx.restore();
  }

  drawMinimap(ctx) {
    if (!this.game) return;
    const b = this.game.map.bounds;
    const pad = 10;
    const maxW = 172;
    const maxH = 150;
    const bw = b.maxX - b.minX + 1;
    const bh = b.maxY - b.minY + 1;
    const sc = Math.min((maxW - pad * 2) / bw, (maxH - pad * 2) / bh);
    const w = bw * sc + pad * 2;
    const h = bh * sc + pad * 2;
    const x = this.w - w - 18;
    const y = 152;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = "rgba(16,22,32,.78)";
    roundRect(ctx, x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,220,120,.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const ox = x + pad - b.minX * sc;
    const oy = y + pad - b.minY * sc;
    ctx.strokeStyle = "rgba(255,255,255,.4)";
    ctx.lineWidth = Math.max(1, sc * 0.22);
    for (const g of this.game.map.grids) {
      for (const n of g.n || []) {
        if (n.y < g.y || (n.y === g.y && n.x < g.x)) continue;
        ctx.beginPath();
        ctx.moveTo(ox + (g.x + 0.5) * sc, oy + (g.y + 0.5) * sc);
        ctx.lineTo(ox + (n.x + 0.5) * sc, oy + (n.y + 0.5) * sc);
        ctx.stroke();
      }
    }
    for (const e of this.estateList) {
      ctx.fillStyle = e.owner >= 0 ? this.game.players[e.owner]?.color || "#fff" : "rgba(255,255,255,.18)";
      ctx.fillRect(ox + e.x * sc + 1, oy + e.y * sc + 1, Math.max(2, sc - 2), Math.max(2, sc - 2));
    }
    for (const p of this.game.players.filter((q) => q.alive)) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(ox + (p.pos.x + 0.5) * sc, oy + (p.pos.y + 0.5) * sc, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawLegend(ctx) {
    // subtle control hint
    ctx.save();
    ctx.font = "600 11px 'PingFang SC','Microsoft YaHei',sans-serif";
    ctx.fillStyle = "rgba(255,255,255,.75)";
    ctx.textAlign = "left";
    ctx.fillText("拖动平移 · 滚轮缩放 · 点击地产查看", 18, this.h - 18);
    ctx.restore();
  }
}

function sectionColor(name) {
  const h = sectionHash(name);
  const hue = h % 360;
  return `hsl(${hue}, 42%, 46%)`;
}
