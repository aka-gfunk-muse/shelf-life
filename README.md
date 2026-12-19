# Shelf Life

A tiny, local-first kitchen inventory app. One HTML file, no server, no account.
Your data lives in your browser's local storage on your device.

## Features
- Track items by category (meal ingredients, lunch, snacks, sweets, drinks, pantry, household)
- Multi-packs counted per unit; quantities support tenths for half-open packs
- Tap a quantity to type an exact number; zero archives the item
- Camera UPC scanning with free Open Food Facts lookup (typed UPC works too)
- Stats: value on hand, total tracked spend, category breakdown, days in inventory
- Export/import JSON backup, CSV export
- Installable PWA; works offline after first load

## Use
Open `index.html` in a browser, or serve the folder with any static host.
On Android Chrome, use "Install app" / "Add to Home screen" for the full-screen version.
Camera scanning needs a secure context (https or localhost) and camera permission.

## Notes
Local storage is per-browser and can be cleared by the browser, so export a JSON
backup from the Backup tab now and then.
