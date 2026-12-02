# Handover: My Planner

Read this first when starting a new session on this project.

## What it is
A mobile-first personal planner web app in **plain HTML, CSS and JavaScript** (no build step, no framework, no server).
The owner uses it on an **iPhone**: in Safari, from a home-screen icon, and opened automatically by iOS Shortcuts automations (alarm stopped, bedtime).

- **Live site:** https://sesrina.github.io/Life-tracker-/ (GitHub Pages)
- **Branch that Pages publishes from:** `claude/festive-pasteur-p4pe3z`. Commit and push there. If a new session must use a different branch, the owner has to change the branch in GitHub → Settings → Pages (or merge into it).
- **Always end a change by giving the owner the link above.** They ask for it after almost every change.

## Files
| File | What's in it |
|---|---|
| `index.html` | All markup: views, tab bar, every pop-up sheet (`<dialog class="sheet">`) |
| `style.css` | All styling: base tokens, then feature sections, the six looks, pizzazz, Victorian frames, Cherry "sultry" overrides, print styles |
| `app.js` | One IIFE with all logic (~4,000 lines), organised in `/* ===== Section ===== */` blocks |
| `manifest.webmanifest`, `icon.svg` | Home-screen app icon and name |
| `README.md` | Owner-facing feature list and Google Calendar setup steps |
| `tests/` | Playwright browser tests: `bash tests/run-all.sh` |

## ⚠️ Cache busting: do this on every change
`index.html` loads `style.css?v=…` and `app.js?v=…`. **Bump both `?v=` numbers on every commit** that changes CSS or JS, or the owner's iPhone keeps showing the old version.
One-liner: `V=$(date +%Y%m%d%H%M); sed -i -E "s/(style\.css|app\.js)\?v=[0-9]+/\1?v=$V/g" index.html`

## Data
- Everything is saved in the browser: `localStorage` key **`cute-planner-v1`** (one JSON object). Nothing goes to a server.
- `normState()` near the top of `app.js` defines every field with safe defaults. **Add new fields there.** Old saved data must keep working, so never rename or remove fields.
- If saved JSON can't be read, a rescue copy is kept under `cute-planner-v1-rescue-<time>`.
- The Google access token is kept separately in `cute-planner-gtoken`.
- Safari and the home-screen icon keep **separate** data on iPhone. Backups (⚙️ → Backup, AES-GCM with a password) move data between them.

## Features (all built and tested)
- **Today:** greeting card (centred, framed) with stacked summary, Pip the plant buddy, shortcut emblems row (swipeable, live badges), "Reminder to self" sticky note, Up next countdown, Focus mode, morning/night routines (trigger, forgiving streak, ~66-day habit progress, lights-out countdown), habits card, water tracker (8 glasses), plants card, cycle line, timeline of events (free gaps, now line, lights out), next 3 to-dos, evening "Tomorrow", Verse for today, Brain snack.
- **Finished items leave Today:** ticked to-dos, habits and watered plants fade out. To-dos stay in To-do → Done.
- **Week tab:** Week | Month | Meals. Meals = meal plan per day, "My meals" library with cooking times (filter by 15/30/45/60 min), favourites, shopping list.
- **Goals tab:** life goals with steps linked to to-dos, Weekly reset (look back, pick 3).
- **To-do tab:** smart typing ("Call Mum Friday 3pm", "Bins every Thursday", NZ day/month dates), repeating to-dos, break-it-down steps, Google Tasks.
- **Me tab:** Journal (mood, energy, 2 daily prompts, the second matched to cycle phase; 30-day chart, Year in Pixels, patterns) and Cycle (period log, predictions, phases). Optional 4-digit PIN lock for Me (never on Today).
- **+ button:** to-do, event, brain dump, journal, goal, period started, plant, my plants, habits, meals.
- **Plants:** types with watering schedules, outdoor option, photos (shrunk to small JPEGs), Google reminders.
- **Google Calendar and Tasks** (⚙️ → Extras): implicit OAuth, events shown on Today/Week, "Notify me" reminders created as Google events. Each user needs their own Client ID (setup steps in README).
- **Verse for today:** 82 KJV verses with a plain-English "What it means", heart = favourite, 📖 My favourites list, a calm verse after 9 pm. Can be turned off in Settings.
- **Learn:** 💡 "Why?" buttons with sourced explanations, daily Brain snack facts.
- **Ease of use:** welcome tour, swipe down to close sheets, sheets auto-save on swipe or tap outside (Cancel discards), read aloud, Reading comfort (text size, letter spacing, Nunito/Verdana/Atkinson fonts).
- **Looks (⚙️ → Look):** 🍒 Cherry (default: sultry wine, gold, leopard borders, always dark), 🌸 Soft pink, 🤍 Clean girl, 🍵 Matcha, 🦋 Y2K, 🖤 Midnight. Every look has a faint pattern, floating sticker, Victorian gold frames and cameo ovals in its own metal. Washi tape appears only on the journal page and weekly reset, which are styled as paper.

## Design rules the owner cares about
- Easy to use, but **grown-up, not childish**. Calm wording, few exclamation marks.
- **Dyslexia-friendly:** no ALL CAPS, 1.5+ line height, one fact per line (no "·" separators), never patterns behind text, check contrast (≥4.5:1) when changing colours.
- **ADHD-friendly:** small steps, rewards, low clutter, things that are done disappear.
- Cute and aesthetic. The owner shares Pinterest screenshots as inspiration.
- Explain the "why", citing real research honestly, including when evidence is thin.
- Owner is in Auckland, New Zealand: NZ spelling and day/month dates.

## How to work
- **Editing:** small, exact find-and-replace patches. `node --check app.js` after JS edits.
- **Testing:** `bash tests/run-all.sh`. Every line should end `errors []`. Tests use Playwright's iPhone 13 profile and fake clocks. Old tests sometimes need a wait added after a tick, because ticked items now fade out over 0.55 s. A few early tests (e.g. `test.js`, `t3.js`, `t4.js`) use the real date and were written in late Nov 2026, so they can fail on dates they don't expect. Fix them by adding `await ctx.clock.install({ time: new Date(2026, 10, 27, 9, 0) })` as in the newer tests.
- **Look at screenshots** (saved in `tests/out/`) after visual changes, in more than one look.
- The sandbox can't open the live github.io site, so verify locally.
- Commit messages explain what changed and why.

## Ideas not done yet
- An App Store version: wrap with Capacitor, replace the per-user Google Client ID, privacy policy, exclude the UK for KJV verses (Crown copyright there). Discussed, not started.
- More leopard on Cherry (habits, water), if the owner asks.
