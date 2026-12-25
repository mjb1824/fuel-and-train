# Fuel & Train

A personal workout, meal-plan and food-tracking web app. Install on iPhone: open the site in Safari → Share → Add to Home Screen.

- `data.js` — the plan: workouts, recipes, shopping lists and food database.
- `quotes.js` — the daily header quotes (one per day, no repeats for over a year; add new ones at the end).
- `app.js` — the app. All logs are stored on the phone (localStorage); use More → Export backup. The app also keeps a snapshot of the log for each of the last 14 days in IndexedDB (More → Backup → Daily snapshots).
- `vendor/zxing.min.js` — barcode scanning library (ZXing, Apache-2.0). Product data comes from Open Food Facts.

## Releases

The app opens from the copy on the phone, so it starts at once on a weak signal. To publish, raise the version in `sw.js` (`V`), the three `?v=` in `index.html` and the text under More → App version. Phones only fetch new files when `V` changes.

## Tests

`npm install` once (it fetches Playwright), then `npm test`. It runs:

- `tests/unit.test.js`: the maths (rotation week, day totals, recipe macros, calorie targets, day-complete rule, 7-day weight average, weight trend, next-session weights) and checks that every recipe, food and workout in `data.js` exists.
- `tests/again.test.js`: the one-tap "Often" and "Recent" rows in Foods and the remembered amount per food, in the code and at iPhone size.
- `tests/smoke.test.js`: opens every tab at iPhone size with empty, realistic and damaged data and fails on any error; then exports a backup and restores it on an empty phone. Set `FT_SHOTS=folder` to save screenshots.
- `tests/update.test.js`: the app opens without a network and moves to a new release by itself, and the coach sends Claude the right messages.
- `tests/fixes.test.js`: the bugs from the 17 Dec 2026 bug check stay fixed (new day after midnight on every tab, Restore of My kitchen, no NaN meal totals, no negative quick add, Done can be unticked).
- `tests/coach.test.js`: the question you type to the coach is never lost, the coach hears about every change to the log, editing a food needs an amount above 0, and text in place of numbers in a backup can't break a tab.
- `tests/safety.test.js`: a booby-trapped backup restores as plain data and never runs code, and Train shows "Clear what's logged" after the first set.

GitHub runs the same tests (Chromium and WebKit) on every pull request. Add a test with every change.
