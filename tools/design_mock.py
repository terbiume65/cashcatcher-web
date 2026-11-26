#!/usr/bin/env python3
"""Generate a concept board for the estate upgrade states."""
from PIL import Image, ImageDraw, ImageFont
import os

W, H = 1900, 1050
im = Image.new("RGB", (W, H), (27, 20, 34))
d = ImageDraw.Draw(im)
for y in range(H):
    k = y / H
    d.line([(0, y), (W, y)], fill=(int(33 + 8 * k), int(24 + 5 * k), int(42 + 8 * k)))
for x in range(0, W, 80):
    d.line([(x, 0), (x, H)], fill=(48, 37, 58), width=1)
for y in range(0, H, 80):
    d.line([(0, y), (W, y)], fill=(48, 37, 58), width=1)


def font(sz):
    for p in ["/System/Library/Fonts/PingFang.ttc", "/System/Library/Fonts/STHeiti Medium.ttc", "/System/Library/Fonts/Hiragino Sans GB.ttc"]:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, sz, index=0)
            except Exception:
                pass
    return ImageFont.load_default()


F_TITLE = font(42)
F_SUB = font(20)
F_LABEL = font(22)
F_SMALL = font(15)
F_TINY = font(13)
F_BIG = font(28)
OWNER = (64, 150, 235)
OWNER_DARK = (35, 95, 160)
GOLD = (244, 192, 63)
CREAM = (247, 240, 221)
INK = (74, 58, 42)

d.text((70, 48), "地产升级表现 · 设计草案", font=F_TITLE, fill=(255, 226, 150))
d.text((72, 105), "Level 0 = 空地；Level 1–3 = 填满 1/2/3 个空白房位；Level 4 = 特殊形态", font=F_SUB, fill=(205, 188, 168))


def house(cx, cy, s, filled, gold=False, owner=OWNER):
    w = s
    h = s * 0.82
    x = cx - w / 2
    y = cy - h / 2
    roof_h = h * 0.42
    body_y = y + roof_h * 0.62
    d.ellipse([cx - w * 0.42, cy + h * 0.34, cx + w * 0.42, cy + h * 0.48], fill=(190, 170, 135))
    if filled:
        d.rectangle([x + w * 0.14, body_y, x + w * 0.86, y + h * 0.94], fill=(255, 238, 170) if gold else (250, 232, 191), outline=(120, 82, 34), width=2)
        d.polygon([(cx, y), (x + w * 0.04, body_y + h * 0.05), (x + w * 0.96, body_y + h * 0.05)], fill=(196, 133, 20) if gold else OWNER_DARK, outline=(70, 50, 25))
        d.polygon([(cx, y + 4), (x + w * 0.11, body_y + h * 0.02), (x + w * 0.89, body_y + h * 0.02)], fill=GOLD if gold else owner)
    else:
        d.rectangle([x + w * 0.14, body_y, x + w * 0.86, y + h * 0.94], fill=(255, 253, 245), outline=(185, 167, 140), width=2)
        d.polygon([(cx, y), (x + w * 0.04, body_y + h * 0.05), (x + w * 0.96, body_y + h * 0.05)], fill=(255, 253, 245), outline=(185, 167, 140))
    dw = w * 0.22
    dh = h * 0.32
    d.rounded_rectangle([cx - dw / 2, y + h * 0.94 - dh, cx + dw / 2, y + h * 0.94 - 2], radius=3, fill=(122, 79, 38) if filled else (255, 255, 255), outline=(120, 82, 34), width=2)
    for wx in [x + w * 0.27, x + w * 0.63]:
        d.rectangle([wx, y + h * 0.51, wx + w * 0.14, y + h * 0.65], fill=(255, 246, 190) if gold else ((255, 218, 110) if filled else (255, 255, 255)), outline=(139, 98, 44) if filled else (206, 190, 164), width=1)


def plot(cx, cy, state, variant=None):
    size = 210
    x = cx - size / 2
    y = cy - size / 2
    d.rounded_rectangle([x - 8, y - 8, x + size + 8, y + size + 10], radius=26, fill=(52, 43, 34))
    d.rounded_rectangle([x, y, x + size, y + size], radius=20, fill=CREAM, outline=(255, 255, 255) if state == "unowned" else OWNER, width=3 if state == "unowned" else 6)
    d.rounded_rectangle([x + 12, y + size - 34, x + size - 12, y + size - 13], radius=8, fill=OWNER)
    d.text((cx, y + size - 30), "五道口", font=F_TINY, fill=(255, 255, 255), anchor="ma")
    if state != "unowned":
        d.rounded_rectangle([x + 12, y + 12, x + 48, y + 38], radius=7, fill=OWNER)
        d.text((x + 30, y + 25), "李", font=F_TINY, fill=(255, 255, 255), anchor="mm")
    if state == "unowned":
        for i in range(3):
            house(cx + (i - 1) * 48, cy + 18, 58, False)
        d.text((cx, y + 38), "$1,200", font=F_LABEL, fill=INK, anchor="ma")
    elif state == 0:
        for i in range(3):
            house(cx + (i - 1) * 48, cy + 18, 58, False)
        d.text((cx, y + 38), "空地", font=F_SMALL, fill=(140, 115, 78), anchor="ma")
    elif state in (1, 2, 3):
        for i in range(3):
            house(cx + (i - 1) * 48, cy + 18, 58, i < state)
    elif state == 4:
        if variant == "A":
            for i in range(3):
                house(cx + (i - 1) * 48, cy + 20, 56, True, gold=True)
            cy2 = y + 44
            d.polygon([(cx - 26, cy2 + 8), (cx - 26, cy2 - 8), (cx - 12, cy2 + 2), (cx, cy2 - 16), (cx + 12, cy2 + 2), (cx + 26, cy2 - 8), (cx + 26, cy2 + 8)], fill=GOLD, outline=(125, 80, 10))
            d.text((cx, y + size - 52), "MAX", font=F_TINY, fill=(255, 255, 255), anchor="ma")
        elif variant == "B":
            hx = cx - 62
            hy = cy - 54
            hw = 124
            hh = 112
            d.ellipse([cx - 72, cy + 50, cx + 72, cy + 72], fill=(190, 170, 135))
            d.rectangle([hx, hy + 20, hx + hw, hy + hh], fill=(252, 235, 194), outline=(120, 82, 34), width=3)
            d.rectangle([hx - 8, hy + 8, hx + hw + 8, hy + 28], fill=OWNER_DARK, outline=(70, 50, 25), width=2)
            d.rectangle([hx + 8, hy + 2, hx + hw - 8, hy + 12], fill=GOLD, outline=(125, 80, 10), width=2)
            for r in range(2):
                for c in range(3):
                    wx = hx + 16 + c * 38
                    wy = hy + 42 + r * 32
                    d.rectangle([wx, wy, wx + 20, wy + 16], fill=(255, 218, 110), outline=(139, 98, 44))
            d.rectangle([cx - 14, hy + 78, cx + 14, hy + hh], fill=(122, 79, 38), outline=(70, 50, 25), width=2)
            d.rectangle([hx + 10, hy + 24, hx + hw - 10, hy + 38], fill=GOLD)
            d.text((cx, hy + 31), "HOTEL", font=F_TINY, fill=(80, 45, 0), anchor="mm")
        elif variant == "C":
            for i in range(3):
                house(cx - 52 + i * 44, cy + 18, 54, True)
            house(cx + 92, cy + 18, 58, True, gold=True)
            d.text((cx + 92, y + 36), "旅馆", font=F_TINY, fill=(140, 85, 20), anchor="ma")


states = [("未购买", "unowned"), ("购买 Lv.0", 0), ("升级 Lv.1", 1), ("升级 Lv.2", 2), ("升级 Lv.3", 3)]
x0, gap, cy = 150, 330, 330
for i, (label, st) in enumerate(states):
    cx = x0 + i * gap
    plot(cx, cy, st)
    d.text((cx, cy - 145), label, font=F_LABEL, fill=(255, 226, 150), anchor="ma")
    note = {"unowned": "三个空白房位 + 地价", 0: "业主色边框，不画建筑"}.get(st, "")
    if note:
        d.text((cx, cy + 140), note, font=F_SMALL, fill=(190, 174, 154), anchor="ma")
    if i < 4:
        d.line([(cx + 125, cy), (cx + gap - 125, cy)], fill=(244, 192, 63), width=3)
        d.polygon([(cx + gap - 120, cy), (cx + gap - 135, cy - 8), (cx + gap - 135, cy + 8)], fill=(244, 192, 63))

d.text((70, 520), "Level 4 的三种处理方式", font=F_BIG, fill=(255, 226, 150))
opts = [("A · 皇冠 + MAX", "3 个房位全部填满，加皇冠/金色描边", "A"), ("B · 旅馆替换（推荐）", "三个房位收起，变成一栋金色旅馆", "B"), ("C · 增加第 4 格", "右侧新增旅馆槽位，布局更挤", "C")]
ox, oy, og = 190, 710, 520
for i, (title, desc, var) in enumerate(opts):
    cx = ox + i * og
    plot(cx, oy, 4, var)
    d.text((cx, oy - 135), title, font=F_LABEL, fill=(255, 226, 150), anchor="ma")
    d.text((cx, oy + 140), desc, font=F_SMALL, fill=(200, 184, 162), anchor="ma")

d.text((70, 1000), "推荐：B 作为满级变化最清楚；如果希望始终保留“三格”语义，则用 A。Lv.0 不画建筑，只保留业主色边框和空地标识。", font=F_SMALL, fill=(220, 205, 182))
im.save("docs/upgrade-design.png")
print("saved docs/upgrade-design.png")
