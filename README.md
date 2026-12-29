# Starline Cadet

![Concept art: A four-engined starfighter charges a burning dreadnought near a rotating cylindrical station.](docs/concept-art.svg)

Start as a flight cadet, earn promotions and better ships, and bring down a capital ship in top-down space combat.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://starline-cadet.vercel.app

![starline-cadet Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["parts, ship, drawShipIcon, text"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Promotion ladder** — Pilot → Flight Leader → Squadron
  Leader → Commander → Captain → Fleet Admiral, announced
  in-game at kill milestones (8/20/36/56/80/120).
- **Enemy AI** — seek/orbit behavior with standoff range,
  aim-gated firing, strafe weave, and ram penalties; enemy HP
  and spawn pressure scale with progress.
- **Parallax starfield + Starline station** — procedural canvas
  backdrop with a ringed station silhouette.
- **Headless-testable sim** — `tests/smoke.js` exercises ship
  roster, spawning, damage both directions, ranks, and a
  20,000-tick stability run under Node.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no
server required.

1. Press **Enter** at the title screen.
2. Choose a ship with **←/→** or **A/D**, press **Enter** to
   launch (**Esc** returns to title).
3. In the arena: **mouse** aims, **click** or **Space** fires,
   **W** applies thrust.
4. Destroy enemies to earn promotions; at Fleet Admiral, kill
   the capital ship to win. Lose your hull and you can retry or
   return to ship select.

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Pick a ship and fight.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

The arena is a single Starline sector with a decorative ringed station. Enemy waves mix faction fighters (Veyl, Talon, Rakh, Sky Adder, and Shadow raiders flying Stormbolt hulls) whose health and aggression scale with the player's kill count. Bullets are hitscan-fast bolts with friendly/enemy coloring; explosions spawn particle bursts with screen shake.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Ship roster, ranks, factions, texts
  js/sim.js      Dogfight sim core (GF_SIM.step = SIM.step)
  js/render.js   Starfield, ships, HUD, title/select/win/lose
  js/game.js     Keyboard/mouse input shell
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 06-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
