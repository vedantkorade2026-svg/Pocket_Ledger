# PocketLedger — Student Budget & Expense Tracker

> Know where your monthly pocket money goes — calm, clear, and built for college students.

PocketLedger is a single-page student expense tracker designed for **MIT AOE** students and college project evaluations. It runs on **pure HTML, CSS, and vanilla JavaScript** with **no chart libraries, no login gate, no bank links, and no database**. All financial figures are fictional and stored locally in the browser (`localStorage`).

## Visual Direction (v4 — Evergreen Ledger Edition)

Replaced the generic dark neon-purple aesthetic with a calm, money-focused editorial palette:
- **Warm Alabaster Paper (`#F6F7F4`)** canvas + crisp white cards + airy misty-sage sidebar (`#ECF1EB`).
- **Deep Pine / Botanical Money Green (`#1E5C45`)** primary brand color paired with muted ochre and terracotta semantic alerts.
- **Earthy Category Accents:** Cinnamon (`Food`), Slate Teal (`Travel`), Olive Moss (`Study`), and Muted Berry (`Fun`).
- **Holiday Add-on:** Subtle, toggleable **Christmas snowfall** canvas (`Snow on / off` button in the header), automatically paused for `prefers-reduced-motion`.
- **Optional Calm Pine Dark Mode** (no neon purple).

## Features (4 Core Sections)

1. **Monthly Budget Summary**
   - Hero balance ("Left to spend this month") with animated count-up transitions and a seamless CSS `conic-gradient` progress ring (masked cleanly with zero color seam).
   - Main threshold progress bar with `60%` and `85%` markers.
   - **Inline editable monthly budget** (`₹6,000` default) — category limits scale automatically.
   - Safe daily spend, days remaining, expenses count, and average spend per entry.
   - **Segmented allocation bar** showing how Food, Travel, Study, Fun, and Remaining divide your pocket money.

2. **Category Spending Breakdown**
   - 4 interactive category cards (`Food`, `Travel`, `Study`, `Fun`) built with plain CSS progress bars.
   - Clear status cues: Green (`<60%`), Ochre (`60–84%`), Brick (`≥85%`), plus subtle animated stripes when a category exceeds 100%.
   - Click any card (or sidebar item) to filter transactions immediately.

3. **Recent Expenses & Filters**
   - Category filter pills with live counts, instant text search, and `Newest / Highest` sort toggle.
   - Live filtered summary (`Showing X of Y expenses · ₹total total`).
   - Delete button on every row with a **5-second Undo toast** and shrinking timer bar.

4. **Add Expense Form**
   - Visual clickable category picker tiles + title, amount (`₹`), and date inputs.
   - One-click quick-add chips (`Chai ₹20`, `Auto ride ₹60`, `Snack ₹80`, `Print-outs ₹10`, `Game pass ₹49`, `Notebook ₹60`).
   - **Live Impact Preview** updates as you type an amount *before* submitting.
   - Keyboard shortcut: press **`N`** anytime to jump straight to the form.

## File Structure

```text
pocketledger/
├── index.html   # Single-page semantic layout (no login gate)
├── style.css    # Evergreen finance design tokens, light/dark modes, responsive grid
├── script.js    # Fictional seed data, state, filters, undo, live preview & snowfall
└── README.md    # Project overview and deployment instructions
```

## Run Locally

Open `index.html` directly in any modern browser — no build step or install required.

## Deploy to GitHub Pages / Vercel

- **GitHub Pages:** Push this folder to a GitHub repo → **Settings → Pages → Deploy from branch `main` (`/root`)**.
- **Vercel:** Import the GitHub repository (or drag-and-drop this folder). Framework preset: **Other**, no build command, output directory `.`.

## Customise

Edit `DEFAULT_BUDGET`, `CATS`, `SEED`, and `QUICK` at the top of `script.js`.
