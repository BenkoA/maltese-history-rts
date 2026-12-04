# Chronicles of Malta — Agent Governance & Architecture Rules (`AGENTS.md`)

This document defines the non-negotiable architectural, UX, cultural, and QA rules for **Chronicles of Malta**. Every Antigravity agent session must follow these rules.

---

## 1. Technical Stack & Hosting Readiness
- **Engine & Tooling:** TypeScript (`strict: true`), Phaser 3, Vite, `vite-plugin-pwa`, and `@playwright/test`.
- **Offline-First PWA:** `vite-plugin-pwa` must be configured for full offline caching (`registerType: 'autoUpdate'`), "Add to Home Screen" manifest metadata, and `orientation: 'landscape'`.
- **Asset Pipeline & Procedural Fallback:**
  - Sprites are packed into `public/assets/malta_atlas.png` + `public/assets/malta_atlas.json` (Phaser 3 JSON Hash format) using `scripts/build_sprites.py`.
  - `BootScene.ts` MUST attempt to load the texture atlas and automatically fall back to crisp, high-contrast procedural textures whenever the atlas or any individual frame key is missing. Incremental sprite drops in `raw_sprites/` must work seamlessly without breaking gameplay.
- **Instant Auto-Save (`src/services/SaveManager.ts`):**
  - Persist campaign progress, star ratings (per mission), unlocked Heritage Codex cards, Archipelago restoration state, audio mute state, and active mid-mission state to `localStorage`.
  - Trigger saves automatically on `visibilitychange` (when hidden), `pagehide`, and key gameplay events (resource milestones, building completion, unit creation, mission victory).
  - When an active mid-mission save exists on load, `ArchipelagoMapScene` presents a prominent **"Resume Mission"** card/button alongside an option to **Start Fresh**.
- **Decoupled Monetization & Parent Gate (`src/services/LicenseManager.ts`):**
  - Missions 1 & 2 are permanently free (`isFree: true`, zero login required).
  - Missions 3–5 and Skirmish Mode check a local unlock token validated via a clean interface ready for Lemon Squeezy / itch.io checkout callbacks.
  - Any action opening external checkout or unlock screens MUST pass through a **Parent Gate** (kid-proof math/PIN verification modal) so parents can safely hand their phone to a child.

---

## 2. Mobile-First Responsive UX, Onboarding & "Juice"
- **Target Viewports:** Mobile landscape (`360x800` to `932x430` CSS px, e.g. `844x390` iPhone 14 landscape) is primary, scaling smoothly to iPad/tablets and desktop browsers via `Phaser.Scale.RESIZE` or responsive `FIT`/`EXPAND` with crisp HUD anchoring.
- **Zero-Frustration Touch Controls (`src/systems/TouchInputController.ts`):**
  - NEVER rely on right-click, hover states, or keyboard hotkeys.
  - Every interactive unit and building MUST have at least a `48x48px` touch hitbox.
  - **Tap-to-Select:** Opens a clean, thumb-sized **radial action ring** around the selected entity.
  - **Always Display Resource Costs:** Every build, train, or upgrade button—both in radial action rings and HUD quick-build bars—MUST display its exact resource cost (e.g., `40🪨 25🪵`, `10🪨/step`, `35🥐 10🪵`) so players see affordability before tapping.
  - **Always Display Resource Node Capacity (`remaining/max`):** Every gatherable resource node on the map (limestone quarries, olive/carob trees, fish shoals) MUST display its remaining vs. full amount (`remaining/maxRemaining`, e.g., `342/350`) and update live as units gather.
  - **Context-Sensitive Tap-to-Act:** Tapping a builder and then tapping a limestone quarry, olive/carob tree, fishing spot, or construction site issues the gather/build order automatically.
  - **Squad & Quick-Action Buttons:** Large bottom-corner buttons ("All Builders", "All Warriors", "Build Pastizzerija", "Build Rubble Wall") plus smooth pinch-to-zoom, mouse-wheel zoom, and single-finger drag-pan.
- **Hybrid UI Architecture:**
  - Phaser (`BattleScene`, `HudScene`, `ArchipelagoMapScene`) renders the game world, unit/building sprites, radial action rings, and HUD resource/squad bars.
  - Lightweight HTML/DOM overlay (`src/ui/ModalOverlay.ts`) renders crisp, accessible modals for the **Parent Gate**, **Heritage Codex**, **Victory / Star Summary**, and **Resume Mission** prompt.
- **Zero-Text First-30-Second Onboarding:**
  - On Mission 1 start (when not resuming), display a gentle pulsing animated pointer guiding the child's first tap on a builder and then onto a Globigerina limestone quarry—no walls of tutorial text.
- **Tactile Audio & Haptics (`src/systems/FeedbackManager.ts`):**
  - Use procedural Web Audio API sound effects (stone chisel clinks, wave splashes, bell chimes, bakery ding—zero external MP3 dependency required).
  - Pair key events (building completion, Pastizzi bake, Codex unlock, victory) with subtle `navigator.vibrate()` pulses (guarded safely for browsers/devices without Vibration API).
  - Provide a prominent **Mute** toggle persisted in `SaveManager`.
- **Difficulty Modes:**
  - `Explorer Mode` (kid-friendly: peaceful Mission 1, slower enemy timers in later missions, glowing objective arrows, forgiving resource costs).
  - `Commander Mode` (classic RTS resource pressure and periodic raider/enemy waves).

---

## 3. Authentic Maltese Cultural, Culinary & Geographic Identity
- **Real Archipelago Map (`src/scenes/ArchipelagoMapScene.ts`):**
  - Stylized interactive map of **Malta, Gozo, and Comino** serving as both mission selector and **Living Restoration Hub**.
  - Earning stars visually restores landmarks on the overworld map (Megalithic temples in Qrendi/Xagħra, Mdina's walls, Marsaxlokk *luzzu* boats, Valletta's bastions, Grand Harbour beacons) alongside a visible relic counter (`X / 25 Maltese Relics Found`).
- **Authentic Resources (`src/systems/EconomySystem.ts`):**
  - `limestone`: Honey-gold Globigerina limestone (*Ġebla tal-Franka*) mined from open quarries (*barrieri*).
  - `provisions`: Era-authentic Maltese foods (prehistoric *Ħobż tax-Xgħir*, classical *Żejt u Għasel*, medieval/Knights UNESCO *Ftira*, and modern *Pastizzi*), coastal salt (*Salini*), olives, and fish.
  - `timber`: Scarce wood gathered from carob/olive trees or coastal trade.
- **Iconic Maltese Mechanics & Canonical Terminology:**
  - Use **one consistent Maltese term** for every object/structure across all UI surfaces (bottom HUD, radial menus, mission objectives, banners, and briefings—never mix synonyms like `Rubble Wall` / `Bastion` / `Terraces`):
    - **Era-Authentic Maltese Kitchens (`getEraFoodConfig(missionId)`):**
      - `Kenur` (*Ħobż tax-Xgħir* barley bread in 3600 BC), `Forn Antiku` (*Żejt u Għasel* olive oil & honey in 218 BC–60 AD), `Forn tal-Ftira` (UNESCO *Ftira* sourdough in c. 1050–1566 AD), and `Pastizzerija` (*Pastizzi* in 1798–1942 & Skirmish)—each passively/on-tap produces `provisions` and triggers a 15-second `+40%` movement/gather speed aura.
    - `Luzzu`: Brightly painted traditional boat (yellow, red, blue, green) with the **Eye of Horus/Osiris (*Għajn*)** on the bow for coastal fishing, rescue, and clearing fog of war.
    - `Ħajt tas-Sejjieħ`: Dry-stone rubble walls protected under Maltese heritage law that slow enemy movement and protect quarries/temples (always labeled **`Ħajt tas-Sejjieħ`** in HUD, radial menus, and mission tasks).
    - `Torri`: Coastal watchtowers (De Redin / Wignacourt style) that link rooftop signal fires along the coast, reveal wide coastal fog of war, and rally defenders.
    - `Bir` & `Salini`: Rock-cut rainwater cisterns (*Bir*) and coastal limestone salt pans (*Salini*).
- **3-Star Mastery & Heritage Codex:**
  - Every mission has 3 distinct mastery stars to encourage waiting-room replayability.
  - Concise 2-sentence kid-friendly **Heritage Codex** cards unlock dynamically when players build or discover Maltese icons.

---

## 4. Verification Standards
- Always run `npx tsc --noEmit` (zero TypeScript errors) and `npx playwright test` (mobile landscape `844x390` suite) before considering any milestone complete.
- Never ship console errors or uncaught page exceptions.
