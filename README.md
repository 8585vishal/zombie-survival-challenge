# ZOMBIE SURVIVAL CHALLENGE

**An immersive 3D browser-based zombie survival shooter featuring third-person tactical gameplay, realistic ballistics, intelligent A\* zombie AI, open-world exploration, survivor companions, boss encounters, and cinematic intro storytelling.**

**Repository:** [https://github.com/8585vishal/zombie-survival-challenge](https://github.com/8585vishal/zombie-survival-challenge)  
**Developer:** **Vishal Raj Purohit** (`Software Developer | Game Developer`)

---

## Introduction & Gameplay Overview

After a catastrophic biological outbreak devastates Quarantine Sector 09, you play as one of three specialized survivors (**Marcus Vance** — City Ranger, **Dr. Elena Cross** — Field Trauma Medic, or **Jax Mercer** — Combat Engineer) fighting to stay alive inside an abandoned city.

Scavenge ruined city districts, manage health, stamina, hunger, thirst, flashlight battery, and weapon condition, fabricate firearm attachments at your field workbench, rescue and command survivor companions, battle three unique boss infected, and complete the 6-mission **Outbreak Protocol** campaign—or test your endurance in **Endless Survival** waves.

---

## Key Features

- **Cinematic Startup & Intro Video:** Pre-boot WebGL check & procedural asset loading screen transitions into the full-screen `game-intro.mp4` opening sequence (with Skip Intro, Sound On/Off toggle for autoplay compliance, `localStorage` one-time memory, and Replay Intro in Settings/Credits).
- **Precision Third-Person Combat & Over-the-Shoulder Camera:** Camera-crosshair-to-muzzle raycast convergence, solid cover bullet occlusion, headshot critical multipliers (`1.75x`), spinning brass shell ejection, reload lockouts, left/right camera shoulder switching (`Q`), recoil climb, and ADS zoom.
- **5 Weapons, 6 Attachments & Durability Workbench:** Knife, M9 Tactical Pistol, Breacher Shotgun, M4 Carbine (`auto`), and AMR-50 Sniper (`semi`). Craft or loot Holo Red-Dot, 4x ACOG Scope, Heavy Suppressor, Extended Magazine, Flashlight Module, and Angled Foregrip with real stat and 3D model changes, plus Scrap durability repair.
- **Open-World Interconnected Districts & Doors:** Explore the Survival Shelter, Central City Ruins, Abandoned Shops, Underground Parking Bunker, Precinct 14 Police Station, Mercy General Hospital, Military Checkpoint Alpha, Forest Woods, Bioscience Research Lab Sector 04, Old Mill Abandoned Village, and Extraction Helipad—with interactive/destructible doors.
- **Intelligent A\* Horde AI & 3 Distinct Boss Encounters:** State-machine infected (`Walker`, `Runner`, `Crawler`, `Tank`) using 2m-grid A* pathfinding, line-of-sight/sound/flashlight perception, night aggression scaling, flanking surrounds, and door bashing—plus **The Stalker**, **The Brute**, and **The Experiment** bosses with telegraphed abilities and dedicated Boss HUD bars.
- **Outbreak Protocol 6-Mission Campaign & Companion AI:** Six story missions (*The Beginning*, *Silent Hospital*, *The Last Signal*, *Military Checkpoint*, *The Experiment*, *Extraction*) with radio dialogue, skippable cutscenes, threat-clearing survivor rescues, and active companions obeying `Follow`, `Hold`, `Attack`, and `Return to Shelter` orders.
- **24-Hour Day/Night Cycle & 6 Dynamic Weather States:** Smooth dawn/noon/dusk/midnight lighting, automatic night street lighting, battery-powered flashlight, wet glossy roads, wind-swaying pine trees, fog visibility scaling, rain particles, and lightning/thunder.
- **Desktop & Mobile Ready + Resilient Persistence:** Scalable `Low / Medium / High / Ultra` presets, WebGL context-loss recovery, and schema-validated `localStorage` checkpoints.

---

## Controls & Cross-Platform Compatibility

### Supported Platforms
- **Desktop & Laptop:** Windows, macOS, and Linux (Chrome, Edge, Firefox, Safari with WebGL 1 / WebGL 2).
- **Mobile & Tablet:** Android phones/tablets and iPhone/iPad browsers (`viewport-fit=cover`, safe-area padding, anti-scroll `touch-action: none`, landscape gameplay recommended).

### Desktop Controls (Keyboard & Mouse)
| Input | Action |
| --- | --- |
| `W A S D` / Arrow Keys | Camera-relative movement |
| Mouse | Pointer-lock camera look |
| `Left Click` | Fire / Melee attack |
| `Right Click` | Over-the-shoulder Aim (ADS) |
| `Q` | Switch camera shoulder (Left / Right) |
| `Space` | Jump |
| `Shift` | Sprint |
| `C` / `Ctrl` | Toggle crouch (stealth & tighter spread) |
| `R` | Reload weapon |
| `E` | Open/Close doors, collect loot, rescue/revive survivors, repair chopper |
| `F` | Toggle Flashlight (uses Battery / Power Cells) |
| `1` – `5` | Switch weapons |
| `F1` – `F4` | Companion orders (`Follow`, `Hold`, `Attack`, `Safe`) |
| `I` / `M` / `Esc` | Backpack & Workbench / Missions / Pause |

### Mobile & Tablet Controls
- **Left Virtual Analog Joystick:** Smooth 360° movement
- **Right-Side Touch Pad:** Multi-touch camera rotation & pitch
- **Dedicated Touch Pads:** Fire, Aim, Jump, Sprint, Reload, Interact, Flashlight, Backpack (`Move / Swap` tap support), and Weapon Switch (with adjustable touch sensitivity and `Standard / Compact` layouts in Settings)

---

## Technologies Used

Based directly on `package.json`:
- **UI & State:** React 18, TypeScript, Tailwind CSS, Zustand, Lucide React
- **3D Rendering & Post-Processing:** Three.js, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`
- **Physics:** `@react-three/rapier`
- **Audio:** Howler.js + procedural Web Audio synthesis
- **Build & Tooling:** Vite 6

---

## Project Structure

```text
zombie-survival-challenge/
├── public/
│   └── videos/
│       └── game-intro.mp4            # Official opening intro cinematic MP4
├── src/
│   ├── audio/
│   │   └── soundEngine.ts            # Howler.js 3D spatial & procedural synth audio
│   ├── components/
│   │   ├── game/
│   │   │   ├── collisionUtils.ts     # Camera collision, raycast & obstacle push-out
│   │   │   ├── EffectsLayer.tsx      # Bullet tracers, blood/spark/dust & shell casings
│   │   │   ├── EnvironmentMap.tsx    # PBR city, lab, village, doors, trees & loot
│   │   │   ├── GameWorld.tsx         # R3F Canvas, sky/fog lighting, WebGL guard, Post-FX
│   │   │   ├── pathfinding.ts        # 2m nav grid, LOS & bounded A* pathfinder
│   │   │   ├── PlayerRig.tsx         # Third-person controller, camera & humanoid rig
│   │   │   ├── WeaponMesh.tsx        # Multi-part 3D firearms & visual attachments
│   │   │   ├── WeatherSystem.tsx     # Rain instancing, lightning, clouds & embers
│   │   │   └── ZombieManager.tsx     # State-machine AI, bosses & horde separation
│   │   └── ui/
│   │       ├── CharacterSelect.tsx   # Survivor class selection screen
│   │       ├── GameHUD.tsx           # Reticle, vitals, radar, clock, boss & radio UI
│   │       ├── InventoryModal.tsx    # 16-slot bag, attachment bench, repair & crafting
│   │       ├── LoadingScreen.tsx     # Pre-boot WebGL & texture warm-up gate
│   │       ├── MainMenu.tsx          # Responsive animated main menu
│   │       ├── MissionsModal.tsx     # 6-mission tracker, dailies & achievements
│   │       ├── MobileControlsOverlay.tsx # Multi-touch joystick, look swipe & pads
│   │       ├── OpeningIntro.tsx      # Full-screen MP4 intro video player
│   │       └── Overlays.tsx          # Pause, Settings, Controls, Credits & End screens
│   ├── data/
│   │   ├── developerConfig.ts        # Centralized developer credits & env override
│   │   └── gameData.ts               # Weapons, attachments, buildings, bosses & missions
│   ├── graphics/
│   │   └── pbrTextures.ts            # Procedural albedo/bump/roughness CanvasTextures
│   ├── store/
│   │   ├── runtimeState.ts           # Live 60 FPS physics/AI/reticle shared refs
│   │   ├── saveManager.ts            # localStorage validation & legacy save migration
│   │   ├── useGameStore.ts           # Zustand game state, combat & mission logic
│   │   └── weaponUtils.ts            # Dynamic weapon stats from attachments/durability
│   ├── types/
│   │   └── game.ts                   # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── deviceDetector.ts         # Touch/tablet/desktop detection & fullscreen helper
│   │   └── webglDetector.ts          # WebGL 1/2 capability probe
│   ├── App.tsx                       # App shell, lazy modal routes & error boundary
│   ├── index.css                     # Safe-area padding, anti-scroll & animations
│   ├── main.tsx                      # Entry point
│   └── vite-env.d.ts                 # Vite client type declarations
├── .env.example                      # Optional VITE_* environment variables template
├── .gitignore                        # Excludes node_modules, dist, env secrets & caches
├── CONTRIBUTING.md                   # Contributor guidelines
├── index.html                        # Viewport & Google Fonts setup
├── LICENSE                           # MIT License (with third-party & media notices)
├── package.json                      # Dependencies and npm scripts
├── tsconfig.json                     # Strict TypeScript config
├── vercel.json                       # Vite SPA rewrites & immutable asset/video caching
└── vite.config.ts                    # Code-splitting chunks & build config
```

---

## Installation & Local Development

Requires **Node.js 18+** and **npm**.

```bash
# Clone the repository
git clone https://github.com/8585vishal/zombie-survival-challenge.git
cd zombie-survival-challenge

# Install dependencies
npm install

# Run local development server (http://localhost:5173)
npm run dev
```

### Production Build & Local Preview

```bash
# Type-check and compile optimized bundle into dist/
npm run build

# Serve the production dist/ bundle locally
npm run preview
```

---

## Vercel Deployment

This repository includes [`vercel.json`](vercel.json) pre-configured for static Vite hosting:
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Routing:** Rewrites `/(.*)` cleanly to `/index.html` so browser refresh works on any path.
- **Asset & Video Caching:** Long-lived immutable cache headers on `/assets/(.*)` and `/videos/(.*)`.
- **Optional Environment Variable:** Copy [`.env.example`](.env.example) if you want to set `VITE_CONTACT_EMAIL` in Vercel Project Settings; no API keys or backend server are required.

---

## License

This project's source code is licensed under the **MIT License** — see [`LICENSE`](LICENSE) for full details.

- **Source Code Copyright:** `Copyright (c) 2026 Vishal Raj Purohit`
- **Media & Third-Party Notices:** `public/videos/game-intro.mp4` and upstream third-party packages/fonts remain subject to their respective rights and open-source licenses as documented in [`LICENSE`](LICENSE).

---

## Developer Credits

**ZOMBIE SURVIVAL CHALLENGE**  
**DEVELOPED BY**  
**VISHAL RAJ PUROHIT**  
*Software Developer | Game Developer*  
GitHub: [@8585vishal](https://github.com/8585vishal)  
Email: `vishalvrajpurohit6@gmai.com`
