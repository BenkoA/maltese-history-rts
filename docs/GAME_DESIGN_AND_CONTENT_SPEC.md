# Chronicles of Malta — Game Design & Content Specification

## 1. Vision & Audience
**Chronicles of Malta** is a mobile-first, responsive 2D real-time strategy (RTS) game inspired by *Age of Empires*, designed for kids and families playing on phones during travel or waiting rooms (10–15 minutes per mission), as well as tablets and desktop browsers.

- **Core Loop:** Gather authentic Maltese resources (`limestone`, `provisions`, `timber`) → Build iconic Maltese structures (*Pastizzerija*, *Ħajt tas-Sejjieħ*, *Torri*, *Luzzu* dock) → Complete historical objectives → Earn up to 3 Stars & unlock **Heritage Codex** cards → Watch **Malta, Gozo, and Comino** visually restore on the Archipelago Map (`X / 25 Maltese Relics Found`).
- **Difficulty Modes:**
  - **Explorer Mode:** Kid-friendly pacing, peaceful Mission 1, slower enemy timers in Missions 2–5, glowing objective arrows, and forgiving resource costs.
  - **Commander Mode:** Classic RTS resource pressure, periodic coastal raider scouts in Mission 1, and full tactical waves in Missions 2–5.

---

## 2. Authentic Maltese Economy & Units

### Resources
| Resource Key | Maltese Name | Source | Role |
| :--- | :--- | :--- | :--- |
| `limestone` | *Ġebla tal-Franka* (Globigerina Limestone) | Open quarries (*barrieri*) | Primary building material for temples, walls, towers, and docks |
| `provisions` | *Pastizzi*, *Ħobż biż-Żejt*, Olives, Fish | *Pastizzerija* bakery, *Luzzu* coastal fishing, olive groves | Trains units, fuels Pastizzi speed boosts |
| `timber` | Carob & Olive Wood | Carob/olive trees, coastal trade | Builds *Luzzu* boats, scaffolds, and siege defenses |

> **Resource Node Visibility:** Every gatherable resource node on the map (limestone quarries, olive/carob trees, fish shoals) displays its live remaining vs. full capacity (`remaining/maxRemaining`, e.g. `342/350`), updating as builders and *Luzzu* boats harvest.

### Iconic Units & Structures
1. **Maltese Builder (*Bennej*):** Gathers `limestone` and `timber`, constructs structures, and raises megaliths.
2. **Maltese Militia / Sentinel (*Għassies*):** Defensive/tactical unit for Commander Mode and Missions 2–5.
3. **Luzzu:** Traditional brightly painted fishing/scouting boat (yellow, red, blue, green) featuring the **Eye of Horus (*Għajn*)** on the bow. Navigates water tiles, gathers `provisions` from fish shoals, and clears coastal fog of war.
4. **Pastizzerija:** Traditional bakery. Passively and on-tap bakes batches of *Pastizzi*, adding `provisions`, incrementing the mission bake counter, and emitting a **15-second `+40%` movement & gather speed aura** for nearby units.
5. **Ħajt tas-Sejjieħ (Dry-Stone Rubble Wall):** Fast-to-build mortarless limestone wall that slows enemy movement and channels raiders away from quarries and temples.
6. **Torri (Coastal Watchtower):** De Redin / Wignacourt style stone tower that reveals wide coastal fog of war and fires warning beacons.

---

## 3. Five-Mission Historical Campaign

### Mission 1: 3600 BC — The Megalith Builders *(Free)*
- **Location:** Qrendi (Ħaġar Qim) & Xagħra (Ġgantija)
- **Historical Hook:** Older than the pyramids of Egypt, Malta's Neolithic builders quarried massive Globigerina limestone slabs and raised monumental temples aligned with the sun.
- **Objectives:**
  1. Quarry Globigerina limestone and gather carob/olive timber.
  2. Build a **Pastizzerija** and bake *Pastizzi* to energize builders.
  3. Raise the **Megalithic Temple Complex** (target: `100%` construction).
- **Mode Nuance:** Peaceful in `Explorer Mode`; periodic coastal raider scouts test your *Ħajt tas-Sejjieħ* walls in `Commander Mode`.
- **3-Star Mastery Challenges:**
  - ★ Complete the Megalithic Temple Complex.
  - ★ Bake 8 batches of *Pastizzi* at the *Pastizzerija*.
  - ★ Complete the mission in under 10 minutes (with all *Luzzu* boats undamaged).
- **Codex Unlocks:** *Globigerina Limestone (Ġebla tal-Franka)*, *Pastizzi*, *Luzzu & Eye of Horus (Għajn)*.

### Mission 2: 218 BC — The Siege of Melite *(Free)*
- **Location:** Mdina / Rabat High Plateau
- **Historical Hook:** During the Second Punic War, Roman forces under Tiberius Sempronius Longus landed on Malta to seize the fortified hilltop city of Melite.
- **Objectives:**
  1. Fortify the plateau approaches with *Ħajt tas-Sejjieħ* rubble walls.
  2. Use high-ground elevation bonuses to repel Roman scouting landings.
  3. Hold Melite's citadel until the truce signal.
- **3-Star Mastery Challenges:**
  - ★ Hold Melite's citadel.
  - ★ Build 6 segments of *Ħajt tas-Sejjieħ* rubble walls.
  - ★ Repel all landings without losing a quarry or *Pastizzerija*.
- **Codex Unlocks:** *Ħajt tas-Sejjieħ (Dry-Stone Wall)*, *Mdina: The Silent City*.

### Mission 3: 1565 AD — The Great Siege of Malta *(Paid — Parent Gated)*
- **Location:** Grand Harbour Peninsulas (Birgu, Senglea, Fort St. Elmo)
- **Historical Hook:** The Knights of St. John and Maltese militia defended the harbour forts for months against a massive Ottoman armada until the *Gran Soccorso* arrived.
- **Objectives:**
  1. Maintain supply lines across the harbour with *Luzzu* boats.
  2. Fortify Fort St. Elmo and Birgu's bastions with *Torri* watchtowers.
  3. Survive the siege waves until the *Gran Soccorso* relief fleet arrives.
- **3-Star Mastery Challenges:**
  - ★ Survive until the *Gran Soccorso* arrives.
  - ★ Keep Fort St. Elmo standing above 50% integrity.
  - ★ Operate 3 *Luzzu* supply boats simultaneously.
- **Codex Unlocks:** *Knights of St. John*, *Grand Harbour Bastions*.

### Mission 4: 1798–1800 — The Maltese Insurrection *(Paid — Parent Gated)*
- **Location:** Countryside & Valletta Perimeter
- **Historical Hook:** Maltese villagers formed local *Battaglioni* and used coastal *Torri* watchtower beacons to coordinate a blockade of French forces inside Valletta.
- **Objectives:**
  1. Establish countryside *Pastizzerija* and quarry supply camps.
  2. Construct and light 3 *Torri* signal towers around the blockade perimeter.
  3. Cut off Valletta's landward supply routes.
- **3-Star Mastery Challenges:**
  - ★ Complete the Valletta blockade.
  - ★ Light all 3 *Torri* beacons within 8 minutes.
  - ★ Train 6 *Battaglioni* militia without losing a camp.
- **Codex Unlocks:** *Torri Watchtowers*, *Maltese Battaglioni*.

### Mission 5: August 1942 — Operation Pedestal *(Paid — Parent Gated)*
- **Location:** Grand Harbour Approaches & Valletta
- **Historical Hook:** Known as *Il-Konvoj ta' Santa Marija*, the battered tanker *SS Ohio* was towed into Grand Harbour, saving Malta from starvation during WWII.
- **Objectives:**
  1. Escort and repair the damaged *SS Ohio* along the harbour channel.
  2. Use *Luzzu* rescue craft and coastal *Torri* AA/spotter beacons to clear the path.
  3. Dock *SS Ohio* safely inside Grand Harbour.
- **3-Star Mastery Challenges:**
  - ★ Dock *SS Ohio* in Grand Harbour.
  - ★ Keep *SS Ohio* hull integrity above 60%.
  - ★ Rescue all stranded convoy crews with *Luzzu* boats.
- **Codex Unlocks:** *Operation Pedestal (Santa Marija Convoy)*, *George Cross Malta*.

---

## 4. Archipelago Living Restoration & Relic System
- **25 Maltese Relics (`X / 25 Maltese Relics Found`):**
  - 15 Campaign Stars (3 stars × 5 missions)
  - 10 Heritage Codex Cards (unlocked via in-mission discoveries and milestones)
- **Visual Map Progression:**
  - Earning stars in Mission 1 raises the Ħaġar Qim & Ġgantija megaliths on Malta and Gozo.
  - Mission 2 restores Mdina's golden plateau walls.
  - Mission 3 animates *Luzzu* fleets in Marsaxlokk & Grand Harbour.
  - Mission 4 lights coastal *Torri* beacons around the islands.
  - Mission 5 illuminates Valletta's Grand Harbour bastions.

---

## 5. Monetization & Parent Gate Specification
- **Free Tier:** Missions 1 & 2 are 100% free with zero login.
- **Full Campaign Unlock (Missions 3–5 + Skirmish Mode):** Validated by `LicenseManager.ts` via a clean token/provider interface ready for Lemon Squeezy or itch.io checkout callbacks.
- **Parent Gate:** Before opening any checkout/unlock modal, display a kid-proof math challenge (e.g., `14 + 27 = ?` or `8 × 7 = ?`) so children cannot accidentally trigger purchases.
