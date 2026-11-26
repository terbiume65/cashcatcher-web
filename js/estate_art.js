/**
 * Shared estate visuals.
 *
 * Level 0: three empty house outlines.
 * Level 1-3: one/two/three filled houses.
 * Level 4: the three slots are replaced by a hotel, with four gold stars.
 *
 * All sizes are derived from `plotW`, so the same code works on the board
 * and in the smaller dialog preview canvas.
 */

function rr(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function star(ctx, cx, cy, r, fill = "#f4c13d") {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.46 : r;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(104, 66, 5, .8)";
  ctx.lineWidth = Math.max(0.8, r * 0.2);
  ctx.stroke();
}

export function drawHouse(ctx, cx, baseY, w, filled, ownerColor) {
  const h = w * 0.94;
  const x = cx - w / 2;
  const roofTop = baseY - h;
  const wallTop = baseY - h * 0.5;
  const wallBottom = baseY;
  const wallX = x + w * 0.16;
  const wallW = w * 0.68;
  const line = Math.max(1, w * 0.045);
  const dark = filled ? "rgba(89, 58, 24, .72)" : "rgba(146, 126, 98, .55)";

  ctx.save();
  // Ground shadow
  ctx.fillStyle = "rgba(64, 47, 24, .14)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + w * 0.035, w * 0.5, w * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wall
  rr(ctx, wallX, wallTop, wallW, wallBottom - wallTop, Math.max(1, w * 0.035));
  ctx.fillStyle = filled ? "#f7e3b2" : "rgba(255, 253, 246, .92)";
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = line;
  ctx.stroke();

  // Roof
  ctx.beginPath();
  ctx.moveTo(cx, roofTop);
  ctx.lineTo(x + w * 0.03, wallTop + h * 0.075);
  ctx.lineTo(x + w * 0.97, wallTop + h * 0.075);
  ctx.closePath();
  ctx.fillStyle = filled ? ownerColor : "rgba(255, 253, 246, .92)";
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = line;
  ctx.lineJoin = "round";
  ctx.stroke();

  if (filled) {
    // Soft roof highlight
    ctx.beginPath();
    ctx.moveTo(cx, roofTop + h * 0.035);
    ctx.lineTo(x + w * 0.15, wallTop + h * 0.045);
    ctx.lineTo(x + w * 0.87, wallTop + h * 0.045);
    ctx.closePath();
    ctx.fillStyle = "rgba(255,255,255,.20)";
    ctx.fill();
    // Chimney
    ctx.fillStyle = ownerColor;
    ctx.fillRect(x + w * 0.67, roofTop + h * 0.17, w * 0.1, h * 0.16);
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.8, line * 0.7);
    ctx.strokeRect(x + w * 0.67, roofTop + h * 0.17, w * 0.1, h * 0.16);
  }

  // Door
  const dw = w * 0.18;
  const dh = h * 0.27;
  rr(ctx, cx - dw / 2, wallBottom - dh, dw, dh, Math.max(0.8, w * 0.025));
  ctx.fillStyle = filled ? "#8a572b" : "rgba(255,255,255,.6)";
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(0.7, line * 0.7);
  ctx.stroke();

  // Windows
  const ww = w * 0.13;
  const wh = h * 0.16;
  for (const side of [-1, 1]) {
    const wx = cx + side * w * 0.24 - ww / 2;
    const wy = wallTop + h * 0.12;
    rr(ctx, wx, wy, ww, wh, Math.max(0.7, w * 0.018));
    ctx.fillStyle = filled ? "#ffd86b" : "rgba(255,255,255,.65)";
    ctx.fill();
    ctx.strokeStyle = filled ? "rgba(125, 83, 31, .75)" : dark;
    ctx.lineWidth = Math.max(0.6, line * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawHouseMeter(ctx, cx, baseY, plotW, level, ownerColor) {
  const w = plotW * 0.265;
  const gap = plotW * 0.30;
  for (let i = 0; i < 3; i++) {
    drawHouse(ctx, cx + (i - 1) * gap, baseY, w, i < level, ownerColor);
  }
}

export function drawHotel(ctx, cx, baseY, plotW, ownerColor) {
  const w = plotW * 0.62;
  const h = w * 0.78;
  const x = cx - w / 2;
  const y = baseY - h;
  const line = Math.max(1, w * 0.035);

  ctx.save();
  // Shadow
  ctx.fillStyle = "rgba(64, 47, 24, .16)";
  ctx.beginPath();
  ctx.ellipse(cx, baseY + w * 0.045, w * 0.58, w * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  rr(ctx, x, y, w, h, Math.max(1.5, w * 0.035));
  const grad = ctx.createLinearGradient(x, y, x + w, baseY);
  grad.addColorStop(0, "#fdf0d2");
  grad.addColorStop(1, "#efd7a5");
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = "rgba(82, 53, 22, .72)";
  ctx.lineWidth = line;
  ctx.stroke();

  // Owner-coloured awning
  rr(ctx, x - w * 0.035, y, w * 1.07, h * 0.19, Math.max(1, w * 0.025));
  ctx.fillStyle = ownerColor;
  ctx.fill();
  ctx.strokeStyle = "rgba(74, 46, 18, .75)";
  ctx.lineWidth = Math.max(0.9, line * 0.85);
  ctx.stroke();

  // Gold HOTEL sign
  const signW = w * 0.72;
  const signH = h * 0.15;
  const signX = cx - signW / 2;
  const signY = y + h * 0.035;
  rr(ctx, signX, signY, signW, signH, Math.max(1, w * 0.018));
  ctx.fillStyle = "#f2c443";
  ctx.fill();
  ctx.strokeStyle = "rgba(126, 80, 8, .85)";
  ctx.lineWidth = Math.max(0.8, line * 0.7);
  ctx.stroke();
  if (w >= 64) {
    ctx.fillStyle = "#5a3300";
    ctx.font = `800 ${Math.max(6, Math.round(w * 0.115))}px 'PingFang SC','Microsoft YaHei',sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOTEL", cx, signY + signH / 2 + w * 0.012);
  }

  // Windows
  const cols = 3;
  const rows = 2;
  const winW = w * 0.15;
  const winH = h * 0.13;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + w * 0.5 + (c - 1) * (w * 0.25) - winW / 2;
      const wy = y + h * 0.31 + r * (h * 0.19);
      rr(ctx, wx, wy, winW, winH, Math.max(0.7, w * 0.012));
      ctx.fillStyle = "#ffdc78";
      ctx.fill();
      ctx.strokeStyle = "rgba(126, 82, 27, .8)";
      ctx.lineWidth = Math.max(0.6, line * 0.55);
      ctx.stroke();
    }
  }

  // Door
  const dw = w * 0.19;
  const dh = h * 0.18;
  rr(ctx, cx - dw / 2, baseY - dh, dw, dh, Math.max(0.8, w * 0.02));
  ctx.fillStyle = "#7b4b23";
  ctx.fill();
  ctx.strokeStyle = "rgba(70, 43, 16, .8)";
  ctx.lineWidth = Math.max(0.7, line * 0.55);
  ctx.stroke();

  // Owner stripe at the base
  ctx.fillStyle = ownerColor;
  ctx.fillRect(x + w * 0.08, baseY - h * 0.045, w * 0.84, Math.max(1.2, h * 0.045));

  // Four gold stars above the hotel
  const sr = Math.max(3.2, w * 0.07);
  const gap = sr * 2.15;
  const sy = y - sr * 1.15;
  for (let i = 0; i < 4; i++) {
    star(ctx, cx + (i - 1.5) * gap, sy, sr);
  }

  ctx.restore();
}
