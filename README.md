# 大家来抢钱 · 高清网页复刻版

**Play in your browser:** <https://terbiume65.github.io/cashcatcher-web/>

![Title](docs/title.png)

![Board](docs/board.png)

More screenshots: [map selection](docs/maps.png) · [stock market](docs/stock.png) · [冰雪村](docs/iceland.png) · [宝石森林](docs/magic.png) · [game over](docs/gameover.png)

Upgrade visuals: [design sheet](docs/upgrade-design.png) · [board states](docs/upgrade-board.png) · [buy dialog](docs/upgrade-buy-dialog.png) · [hotel build dialog](docs/upgrade-build-dialog.png)

A local, offline-friendly web port of the 2011 iOS game **《大家来抢钱 高清版》** (bundle id `com.redwing.dfwgame`, Redwing Games / Yan Li).

The original IPA is a 32-bit ARMv7 app with a FairPlay-encrypted `__TEXT` segment (`cryptid = 1`). A literal binary "recompile" is not possible without the FairPlay decryption key, so this project is a faithful **reimplementation** driven by the original game's readable data and assets:

- All **16 original board layouts** parsed from `chs/Maps/*` XML
- The original **6 characters**, 274 PNG art assets, cards, event illustrations, UI, 15 music tracks and 56 sound effects
- The original **16 cards**, 4 deities, 14 player-event families, 11 news-event families, bank/deposit system and 5-stock market
- A custom 2.5D canvas board that follows the original screenshot's look: roads, estate plots, houses, special buildings, deities, character tokens, full-map view and zoom

## Run it

### macOS

Double-click **`start.command`**. It starts a local web server and opens the game in your browser.

If macOS refuses to open it, right-click → **Open**, or run:

```bash
cd cashcatcher-web
python3 -m http.server 8899
```

Then open <http://127.0.0.1:8899/> (or the port printed in the Terminal window if 8899 is busy).

### Windows

Double-click **`start.bat`** (requires Python 3), or run:

```bat
python -m http.server 8899
```

Then open <http://127.0.0.1:8899/>.

### Linux

```bash
./start.sh
```

The game is fully local. It does not contact any server except your own file server.

## How to play

1. **New game** → choose 2–6 characters (click a card to cycle Player → Computer → Off).
2. Choose one of the 16 maps, then set the win condition, starting cash and speed.
3. Click **掷骰子 / Roll**. At intersections, click the arrow you want (or use the arrow keys).
4. Land on an estate to buy it, or land on your own estate to add a floor. Collect rent from other players.
5. Use the bottom bar for **cards**, **stock market**, **player assets**, **full map** and **menu**.
6. Cards can be used before rolling or after resolving your landing. Red/black cards ask you to choose a stock; demolition cards ask you to click an estate.
7. Reach the asset target, be the last player standing, or have the highest total assets when the time limit ends.

### Controls

| Action | Input |
| --- | --- |
| Pan the board | Drag |
| Zoom | Mouse wheel / trackpad pinch |
| Inspect an estate | Click it |
| Choose a direction | Click an arrow, or arrow keys |
| Roll | The big dice button, or Space |
| Confirm a dialog | Enter, or click the button |

### Features

- 16 maps across the original Classic / Plus / Quick categories
- 6 playable characters and up to 6 players (humans and AI on the same machine)
- Estates with 4 upgrade levels: 1–3 houses fill the three slots, level 4 becomes a hotel; street-completion rent bonus, forced liquidation and bankruptcy
- Full card economy: shop, free-card tiles, 16 card effects, 8-card hand limit. 停留卡 can target yourself to stay on your tile and upgrade the property underfoot.
- Four deities (福神 / 财神 / 穷神 / 衰神) with board pickups and timed effects, each with matching good/ominous sounds
- Bank deposits, weekly interest, robbery protection and auto-withdraw when cash is short
- Five-stock market with daily price movement, red/black cards, weekly chairman dividends and charts
- Player events (ATM, lottery, inheritance, robbery, traffic fine, hospital, jail) and world news events
- Save/load to browser `localStorage`, automatic save each round, manual save from the menu
- Original music and voice/sound effects, with independent music/SFX toggles
- Chinese UI, keyboard shortcuts, responsive layout

## How the data was recovered

- The IPA was unpacked from `Payload/Lesson03.app`; the binary is `Mach-O armv7` and encrypted.
- The board files in `chs/Maps/` are plain UTF-8 XML. They define the grid graph, estate coordinates, street names, prices and special tiles.
- The original `Localization/chs.txt`, `cht.txt` and `eng.txt` files provide all event/card/deity text. They are parsed into `data/game_data.json`.
- The binary's symbol table (`nm`) remains readable even though the code is encrypted. Class/method names such as `DFWEstate::CalcRent`, `DFWCardContainer`, `DFWDeity`, `DFWStockMarket`, `EHModifyPlayerCash`, etc. were used to confirm the rules and system names.
- Rent/build/stock formulas are a close reconstruction, not byte-for-byte original code. Balance values live in `js/config.js` and `js/game.js` and are easy to tune.

## Project layout

```
cashcatcher-web/
├── index.html
├── start.command / start.sh / start.bat
├── css/app.css
├── data/game_data.json
├── js/
│   ├── main.js       boot, title, setup wizard, save/load
│   ├── game.js       rules engine, AI, events, cards, stocks, deities
│   ├── board.js      canvas renderer and board interaction
│   ├── estate_art.js shared house/hotel drawing for board + dialogs
│   ├── ui.js         HUD, dialogs, bank, shop, stock, details, menu
│   ├── config.js     characters, cards, themes, UI strings
│   ├── data.js       localisation + asset loading
│   ├── audio.js      music/SFX/voice manager
│   └── utils.js
├── assets/           original art, music, sounds
└── tools/            data extraction and screenshot helpers
```

## Debug URLs

- `?screen=setup` — open the setup screen
- `?screen=game` — start a default game immediately
- `?screen=game&map=magic&freeze=1&built=1` — static board with a few developed estates (useful for screenshots)

## Notes and limitations

- This is a **preservation/porting project**, not the original binary. The encrypted original code was not decompiled.
- Multiplayer is local same-device only. AI is intentionally simple but competitive.
- Exact original rent factors, AI weights and card prices are reconstructed; the data files make them easy to adjust.
- The original app used Game Center and in-app purchases for extra maps. All maps are unlocked here because the map data ships in the IPA.
- The board art is drawn procedurally (using the original palettes and UI assets) rather than reproducing every original 3D building sprite. Estates use the three-slot house meter and a level-4 hotel. The original characters, cards, events, audio and special-building icons are used directly.

## Legal

The original game, artwork, music, characters and names are © Redwing Games / their respective rights holders. This port uses assets from the copy of the IPA you already own, for personal local use only. **Do not redistribute the game or its assets.** If you want to publish or share a build, you need permission from the rights holders.

Original game: 《大家来抢钱 高清版》 v1.8.2, Redwing Games, 2011–2013.
