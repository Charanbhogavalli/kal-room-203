# KAL — Room 203

> *"Kal was yesterday. Kal is tomorrow."*

**KAL** is a handcrafted Indian college student survival strategy puzzle set inside a sunlit hostel room. You start Monday morning with **₹500**, a **4×4 spiral notebook schedule**, two friends (**Ravi** and **Meera**), and **7 days** to reach Sunday's exam prepared, fee-stamped, rent-paid, and debt-free.

Every shortcut echoes forward. Postponed tasks return physically larger across the red thread. Money spent today squeezes Saturday's exam fee shutter. Skipping food or rest drains tomorrow's stamina. **And yes—you can actually fail before Day 7.**

---

## Core Gameplay

- **₹500, 7 Days, Zero Free Rescues** — Balance food, phone repair, lab printing, optional errands, a stormy canteen shift, friend commitments, Saturday's exam fee, and Sunday's hostel rent.
- **4×4 Rotatable Spatial Schedule** — Mandatory classes, labs, commutes, queues, and power cuts occupy fixed cells. Irregular polyomino task blocks compete for limited slots and can be rotated with **`R`** (or the Rotate button).
- **The Red Thread (`Push to Kal`)** — Deferring a task pushes it across the red thread into tomorrow, where it **grows larger** (into awkward L/T shapes) and compounds study penalties if pushed repeatedly.
- **Three-Way Trade-Offs** — On Day 2, your cracked phone offers three distinct strategies: **Full Repair** (expensive, permanent), **Temporary Tape** (cheap now, fails predictably on Friday), or **Stay Offline** (saves cash, costs clues, calls, and early-bird fee access).
- **Real Energy & Hunger Simulation** — Energy does **not** automatically refill to full each morning. Rest blocks (`Chai & Rest`, `Power Nap`) are required to recover lost capacity. Skipping Food triggers **Hungry Fog** (`0.7×` study efficiency & `-1` energy cap).
- **Borrowing & Debt Spiral** — Emergency IOUs are available from **Ravi** (`0%`, `-1` trust, locked below `0` trust) or the **Hostel Shop** (interest + Saturday blocked `LEDGER` cell + overdue penalty entering Sunday).
- **Unexpected Mid-Day Interruptions** — Power cuts, late-night calls from Maa, monsoon rain surcharges, and folded notes slipped beneath the door react dynamically to your actual game state and friendships.
- **Tactile Mini-Interactions** — Count out rupee notes, stamp your exam fee receipt, reseal cracked glass strips, and inspect interactive 3D props inside Room 203 (including a hidden `₹50` note waiting to be found from Day 2 onward).
- **Living 3D Hostel Room** — A procedural Three.js Room 203 diorama responds to weather, power cuts, empty wallet, phone condition, lamp toggle, and stress levels (with a Classic 2D mode toggle in Settings).
- **Procedural Web Audio** — Synthesized paper rustles, wooden taps, rain bursts, phone buzzes, door knocks, breaker clicks, and stress clock ticks—no external audio downloads required.

---

## Difficulty Modes

Difficulty is selected when starting a **New Week** (so an active or completed save is never silently altered mid-run):

| Mode | Starting Cash | Exam Target | Max Energy | Phone Repair | Standard Fee | Late Fee | Hostel Rent |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Normal** | ₹500 | 68% | 4 | ₹100 | ₹135 | ₹185 | ₹115 |
| **Hard** *(default)* | ₹500 | 74% | 4 | ₹120 | ₹150 | ₹205 | ₹125 |
| **Nightmare** | ₹500 | 78% | 3 | ₹120 | ₹160 | ₹215 | ₹130 |

---

## Real Failure Conditions & Endings

There is no Undo button and no hidden safety net. A run can collapse **before Day 7** if you mismanage core systems:

- **Exam Fee Shutter Closed** — Refusing the exam fee on Day 6–7 or arriving on Sunday night priced out of the late fee even with borrowing.
- **Collapsed From Exhaustion** — Stacking consecutive nights with `0` energy or skipped meals until stamina gives out.
- **Trapped In A Debt Spiral** — Maxed borrowing with insufficient cash for tomorrow's meal and repeated skipped food.
- **Buried By Tomorrow** — Chronically pushing tasks onto Kal until returning blocks choke the schedule.
- **Shut Out Of Wing 204** — Losing all trust with both Ravi and Meera (`-3 / -3`).

Endings include **Excellent Survival**, **Barely Made It Through**, **Passed, Alone**, **Survived On Fumes & Debt**, **Wallet Survived, Exam Didn't**, **Tomorrow Caught Up**, and **Complete Collapse**. Every failure and ending includes an **Evidence Ledger** citing the trigger decision, resource snapshot, contributing earlier choices, why recovery failed, and a concrete preventive alternative.

---

## Controls

| Action | Control |
| :--- | :--- |
| Select / place task | Click or tap a cutout, then click a grid cell |
| Rotate selected cutout | Press **`R`** or click **Rotate** |
| Lift placed task | Click the placed block on the grid |
| Push to tomorrow (`Kal`) | Select cutout → **Push to Kal** |
| Permanently skip task | Select cutout → **Refuse** |
| Inspect 3D Room 203 | Toggle **Room** view (press **`Esc`** to return to notebook) |
| Toggle desk lamp / inspect props | Click the lamp, wallet, phone, stamp, or door in 3D view |

---

## Tech Stack

- **UI & State:** React 19, TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS 4
- **3D Scene:** Three.js (procedural textures & lighting, zero external model assets)
- **Icons:** Lucide React
- **Audio:** Web Audio API (procedural SFX)
- **Persistence:** Browser `localStorage` (`kal_week_save_v1`, safe non-destructive v1 → v4 migration)
- **External APIs:** None — 100% client-side, zero API keys required

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (http://localhost:3000)
npm run dev

# 3. Type-check
npm run lint

# 4. Build for production
npm run build

# 5. Preview the production bundle locally
npm run preview
```

---

## Deploying to Vercel

This repository is pre-configured for zero-error static deployment on Vercel via [`vercel.json`](./vercel.json).

### Option 1: GitHub Import (Recommended)
1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com/new), click **Add New → Project** and import the repository.
3. Vercel automatically detects the Vite settings from `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. **Environment Variables:** None required (the app runs completely client-side).
5. Click **Deploy**.

### Option 2: Vercel CLI
```bash
npm install -g vercel
vercel --prod
```

---

## Project Structure

```text
├── index.html                  # App entry & metadata / Google Fonts
├── vercel.json                 # Vercel SPA rewrites, build config & headers
├── vite.config.ts              # Vite 8 + React + Tailwind v4 configuration
├── tsconfig.json               # TypeScript compiler configuration
└── src/
    ├── App.tsx                 # Top-level state, 3D scene wiring, modals & save sync
    ├── main.tsx                # React root mount
    ├── styles/                 # Tailwind v4 & handcrafted notebook styling
    ├── types/game.ts           # Core TypeScript types & v4 save schema
    ├── data/
    │   ├── difficultyData.ts   # Normal / Hard / Nightmare balance tables & rotation
    │   ├── prototypeData.ts    # Fixed schedule blocks, daily task decks & growth rules
    │   └── storyData.ts        # 7-day story events, interruptions & reactions
    ├── utils/
    │   ├── survivalEngine.ts   # Mid-week failure checks & evidence diagnostics
    │   ├── endingEvaluator.ts  # Daily simulation, energy/study rules & endings
    │   ├── storage.ts          # Versioned localStorage save & v1→v4 migration
    │   └── sound.ts            # Procedural Web Audio API sound effects
    ├── three/
    │   ├── deskScene.ts        # Three.js Room 203 diorama, camera & prop rays
    │   └── textures.ts         # Procedural canvas textures (notebook, phone, wallet)
    └── components/             # Notebook grid, HUD, modals, 3D canvas & ending ledger
```

---

## Save Data Protection

All progress is stored locally in the browser under `localStorage` key `kal_week_save_v1`. Legacy saves (`v1`–`v3`) migrate automatically and non-destructively to `v4` without clearing completed runs. Starting a new run always asks for explicit confirmation via the **New Week** modal.

---

## License

Private / personal project. See repository settings for distribution terms.
