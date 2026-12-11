# TicTocToe — Tactical Arena

A modern, responsive Tic-Tac-Toe web application evolved from the original `Tic_TOC_GAME` Flutter project into a polished tactical arena with four AI difficulty tiers, local multiplayer, synthesized Web Audio customization, themes, and persistent match analytics.

---

## Gameplay Video

![TicTocToe Gameplay Preview](docs/gameplay.gif)

- **HD Gameplay Video (MP4)**: [Watch `docs/gameplay.mp4`](docs/gameplay.mp4)
- **Victory Snapshot**: [View `docs/gameplay_preview.png`](docs/gameplay_preview.png)

<details>
<summary>Embedded Video Player (for Markdown viewers supporting HTML5 video)</summary>

<video src="docs/gameplay.mp4" controls width="100%" poster="docs/gameplay_preview.png">
  Your viewer does not support embedded MP4 playback. Open <a href="docs/gameplay.mp4">docs/gameplay.mp4</a> directly.
</video>

</details>

---

## Features

- **Play Against AI (4 Tiers)**:
  - **Easy**: Random legal moves.
  - **Medium**: Combines win/block awareness with occasional mistakes.
  - **Hard**: Prioritizes immediate wins, threat blocks, and strong positional play.
  - **Unbeatable**: Alpha-beta pruned **Minimax** algorithm with depth-adjusted scoring.
- **Local Multiplayer**: Pass-and-play mode with custom player names, geometric avatars, and selectable `X` / `O` symbols.
- **Dedicated Audio Control Panel**: Master volume/mute plus individual toggles, volume sliders, **Test** buttons, and four synthesized tone profiles (**Classic**, **Crystal**, **Warm**, **Arcade**) for **Move Clicks**, **Victory Chime**, **Draw Tone**, **Game Start**, and **UI Button Clicks**.
- **Themes & Customization**: Switch between **Midnight Dark**, **Neon Cyber**, **Purple Galaxy**, and **Minimal Light**, customize `X` and `O` colors, and toggle animations (`prefers-reduced-motion` compliant).
- **Statistics & Match History**: Tracks total matches, wins, draws, defeats, win percentage, current/best streaks, AI-tier breakdown bars, outcome donut chart, and recent match logs persisted in `localStorage`.
- **Keyboard Controls**: `1–9` to place marks, `Arrow` keys to navigate cells, `U` to undo, and `R` to restart.

---

## Tools & Technologies Used

| Tool / Technology | Role in Project |
|---|---|
| **React 19** | Component-driven UI architecture, state management, and clean separation between game engine logic and presentation. |
| **TypeScript 5.7** | Strict type safety across board states, AI evaluation, sound configuration schemas, and persistent storage models. |
| **Vite 6** | Sub-second dev server (`0.0.0.0:3000`) and optimized production bundling. |
| **Web Audio API** | Zero-asset synthesized sound engine generating real-time oscillators and envelopes with customizable profiles and volumes. |
| **Inline SVG & HTML5 Canvas** | Scalable custom icons, stroke-animated `X`/`O` marks, SVG winning-line overlay, outcome donut chart, and 60fps confetti particles without extra UI library overhead. |
| **CSS Custom Properties** | Multi-theme design tokens (`data-theme`), glassmorphic panels, responsive grid layouts, and compositor-only (`transform` / `opacity`) animations. |
| **Browser `localStorage`** | Automatic client-side persistence for player customization, audio settings, and match history. |
| **Playwright & FFmpeg** | Used to record the live browser gameplay session and encode `docs/gameplay.mp4` and `docs/gameplay.gif`. |

---

## Project Structure

```text
├── docs/
│   ├── gameplay.gif           # Animated gameplay preview rendered in README
│   ├── gameplay.mp4           # HD H.264 gameplay recording
│   └── gameplay_preview.png   # High-res victory screen capture
├── src/
│   ├── audio/
│   │   └── soundEngine.ts     # Web Audio API synthesizer & preview player
│   ├── components/
│   │   ├── AudioControlPanel.tsx  # Per-effect sound tester & customizer
│   │   ├── Board.tsx          # 3x3 interactive grid & SVG win-line overlay
│   │   ├── ConfettiCanvas.tsx # Victory particle celebration
│   │   ├── ConfirmDialog.tsx  # Accessible confirmation modal
│   │   ├── GameLogo.tsx       # Custom SVG brand mark & player avatars
│   │   ├── PlayerCard.tsx     # Player identity, active turn & score card
│   │   ├── ScoreBoard.tsx     # Session telemetry & live move log
│   │   ├── SettingsView.tsx   # Modes, AI, themes, players & audio panel
│   │   ├── StatisticsView.tsx # KPIs, SVG charts & match history
│   │   └── SymbolIcon.tsx     # Animated glowing X and O symbols
│   ├── engine/
│   │   ├── aiEngine.ts        # 4-tier AI including alpha-beta Minimax
│   │   └── gameLogic.ts       # Win/draw evaluation & grid coordinate helpers
│   ├── storage/
│   │   └── persistence.ts     # localStorage serialization & defaults
│   ├── types/
│   │   └── game.ts            # Shared TypeScript interfaces and types
│   ├── App.tsx                # Core match state machine & navigation shell
│   ├── index.css              # Multi-theme tokens, layout & animations
│   └── main.tsx               # React root entry point
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Running Locally

```bash
# Install dependencies
npm install

# Start development server on http://localhost:3000
npm run dev

# Run TypeScript type check
npm run lint

# Build production bundle
npm run build
```
