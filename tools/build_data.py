#!/usr/bin/env python3
"""Extract the original data-driven board definitions and localisation."""
import json
import os
import re
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(os.path.dirname(ROOT), "monopoly_ipa_work", "extracted", "Payload", "Lesson03.app")
OUT = os.path.join(ROOT, "data", "game_data.json")

META = {
    "demo": dict(display="古都北京 · 快速", icon="beijing.png", tile="beijing", category="quick",
                 music="beijing.mp3", stock="default_stock", desc="北京四环路的小型快速棋盘"),
    "beijing": dict(display="古都北京", icon="beijing.png", tile="beijing", category="classic",
                    music="beijing.mp3", stock="stock_beijing", desc="四合院、皇城根与长安街"),
    "shanghai": dict(display="上海滩", icon="shanghai.png", tile="shanghai", category="classic",
                     music="shanghai.mp3", stock="stock_shanghai", desc="外滩、城隍庙与黄浦江"),
    "hongkong": dict(display="香港之旅", icon="hongkong.png", tile="hongkong", category="classic",
                     music="hongkong.mp3", stock="stock_hongkong", desc="太平山下的摩天楼森林"),
    "desert": dict(display="沙漠绿洲", icon="desert.png", tile="desert", category="classic",
                   music="desert.mp3", stock="stock_desert", desc="驼铃、沙丘与海市蜃楼"),
    "iceland": dict(display="冰雪村", icon="iceland.png", tile="iceland", category="classic",
                    music="iceland.mp3", stock="stock_ice", desc="雪孩子与北极熊的故乡"),
    "rabbit": dict(display="狡兔三窟", icon="rabbit.png", tile="rabbit", category="classic",
                   music="rabbit.mp3", stock="stock_rabbit", desc="森林里的兔子洞经济学"),
    "africa": dict(display="非洲部落", icon="africa12.png", tile="africa", category="plus",
                   music="africa.mp3", stock="stock_africa", desc="斑马、长颈鹿与图腾的国度"),
    "desert2": dict(display="无尽沙漠", icon="desert12.png", tile="desert", category="plus",
                    music="desert.mp3", stock="stock_desert", desc="更大的沙漠，更狠的垄断"),
    "iceland2": dict(display="冰雪城", icon="iceland12.png", tile="iceland", category="plus",
                     music="iceland.mp3", stock="stock_ice", desc="冰封之城的资本游戏"),
    "rabbit2": dict(display="狡兔六窟", icon="rabbit12.png", tile="rabbit", category="plus",
                    music="rabbit.mp3", stock="stock_rabbit", desc="六窟连环，狡兔的终极棋盘"),
    "magic": dict(display="宝石森林", icon="magicicon.png", tile="magic", category="plus",
                  music="magic.mp3", stock="stock_magic", desc="蘑菇、宝石与魔法学院"),
    "magic2": dict(display="魔法世界", icon="magic2icon.png", tile="magic", category="plus",
                   music="magic.mp3", stock="stock_magic", desc="更大的魔法世界"),
    "checker": dict(display="桌面战争", icon="checker.png", tile="checker", category="plus",
                    music="checker.mp3", stock="stock_desk", desc="回形针、橡皮与图钉的战争"),
    "desk2": dict(display="超级桌面战争", icon="checker12.png", tile="desk2", category="plus",
                  music="checker.mp3", stock="stock_desk", desc="超级办公桌上的地产大亨"),
    "cnny2012": dict(display="龙年吉祥", icon="cnny2012_icon.png", tile="cnny2012", category="plus",
                     music="cnny2012.mp3", stock="stock_cnny2012", desc="龙年新春特别棋盘"),
}

# The four map slots in the original intro; order used for the gallery.
MAP_ORDER = [
    "beijing", "shanghai", "hongkong", "desert", "iceland", "rabbit",
    "africa", "desert2", "iceland2", "rabbit2", "magic", "magic2",
    "checker", "desk2", "cnny2012", "demo",
]


def parse_localisation(path):
    texts = {}
    key = None
    with open(path, encoding="utf-8-sig") as fh:
        for raw in fh:
            line = raw.rstrip("\n\r")
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            m = re.match(r"^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$", line)
            if m:
                key = m.group(1)
                texts[key] = m.group(2)
            elif key:
                texts[key] += "\n" + line.strip()
    return texts


def parse_map(path, map_id):
    tree = ET.parse(path)
    root = tree.getroot()
    info = root.find("MapInfo")
    jail = info.find("JailExit") if info is not None else None
    hosp = info.find("HospitalExit") if info is not None else None
    starts = []
    if info is not None:
        ps = info.find("PlayerStarts")
        if ps is not None:
            starts = [{"x": int(c.get("x")), "y": int(c.get("y"))} for c in ps.findall("Coord2D")]

    grids = []
    estates = []
    specials = []
    sections = {}
    for ge in root.findall("Grids/Grid"):
        gx, gy = int(ge.get("x")), int(ge.get("y"))
        neighbours = []
        nb = ge.find("Neighbours")
        if nb is not None:
            neighbours = [{"x": int(c.get("x")), "y": int(c.get("y"))} for c in nb.findall("Coord2D")]
        gpos = []
        go = ge.find("GameplayObjects")
        if go is not None:
            for obj in list(go):
                tag = obj.tag
                if tag == "Estate":
                    ex, ey = int(obj.get("x")), int(obj.get("y"))
                    sec = obj.get("Section") or ""
                    estate = {
                        "x": ex, "y": ey, "gridX": gx, "gridY": gy,
                        "section": sec, "price": int(float(obj.get("BasePrice") or 0)),
                        "level": int(obj.get("Level") or 0),
                        "owner": int(obj.get("OwnerID") or -1),
                    }
                    estates.append(estate)
                    sections.setdefault(sec, []).append(estate)
                    gpos.append({"type": "estate", "x": ex, "y": ey})
                elif tag == "EventContainer":
                    etype = (obj.get("type") or "World").lower()
                    specials.append({"type": "event_" + etype, "x": gx, "y": gy, "gridX": gx, "gridY": gy})
                    gpos.append({"type": "event_" + etype})
                elif tag == "Bank":
                    specials.append({"type": "bank", "x": gx, "y": gy, "gridX": gx, "gridY": gy})
                    gpos.append({"type": "bank"})
                elif tag == "CardShop":
                    specials.append({"type": "cardshop", "x": gx, "y": gy, "gridX": gx, "gridY": gy})
                    gpos.append({"type": "cardshop"})
                elif tag == "FreeCard":
                    specials.append({"type": "freecard", "x": gx, "y": gy, "gridX": gx, "gridY": gy})
                    gpos.append({"type": "freecard"})
                else:
                    specials.append({"type": tag.lower(), "x": gx, "y": gy, "gridX": gx, "gridY": gy})
                    gpos.append({"type": tag.lower()})
        grids.append({"x": gx, "y": gy, "n": neighbours, "g": gpos})

    xs = [g["x"] for g in grids] + [e["x"] for e in estates]
    ys = [g["y"] for g in grids] + [e["y"] for e in estates]
    start_cash = 100000
    m = META[map_id]
    result = {
        "id": map_id,
        "name": m["display"],
        "desc": m["desc"],
        "icon": m["icon"],
        "tile": m["tile"],
        "category": m["category"],
        "music": m["music"],
        "stock": m["stock"],
        "maxPlayers": len(starts),
        "starts": starts,
        "jailExit": {"x": int(jail.get("x")), "y": int(jail.get("y"))} if jail is not None else None,
        "hospitalExit": {"x": int(hosp.get("x")), "y": int(hosp.get("y"))} if hosp is not None else None,
        "bounds": {"minX": min(xs), "maxX": max(xs), "minY": min(ys), "maxY": max(ys)},
        "grids": grids,
        "estates": estates,
        "specials": specials,
        "sections": {k: [{"x": e["x"], "y": e["y"], "price": e["price"]} for e in v] for k, v in sections.items()},
        "startCash": start_cash,
    }
    return result


def main():
    game = {"maps": {}, "mapOrder": MAP_ORDER, "localization": {}, "sections": {}}
    for map_id in MAP_ORDER:
        path = os.path.join(APP, "chs", "Maps", map_id)
        game["maps"][map_id] = parse_map(path, map_id)

    for lang in ("chs", "cht", "eng"):
        game["localization"][lang] = parse_localisation(
            os.path.join(APP, "Localization", f"{lang}.txt")
        )

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(game, fh, ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT, os.path.getsize(OUT), "bytes")
    for mid, m in game["maps"].items():
        print(f"  {mid:9} {m['name']:12} players={m['maxPlayers']} grids={len(m['grids'])} "
              f"estates={len(m['estates'])} sections={len(m['sections'])} "
              f"size={m['bounds']['maxX']-m['bounds']['minX']+1}x{m['bounds']['maxY']-m['bounds']['minY']+1}")


if __name__ == "__main__":
    main()
