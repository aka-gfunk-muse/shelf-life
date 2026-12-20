# Shelf Life

A tiny, local-first kitchen inventory app. One HTML file, no server, no account.
Your data lives in your browser's local storage on your device.

## Features
- Track items by category (meal ingredients, lunch, snacks, sweets, drinks, pantry, medicine, household), and add your own categories when none of those fit
- Edit any item from the list: name, category, location, use, quantity, pack size, pack price, expiry date, low-stock warning level, date added, UPC, and notes
- Multi-packs counted per unit, with the pack price divided per unit for you; quantities support tenths for half-open packs
- Tap a quantity to type an exact number; zero archives the item
- Camera UPC scanning with free Open Food Facts / Open Products Facts lookup (typed UPC works too), a suggested price from Open Prices when one exists, and price/category memory by UPC so repeat scans fill themselves in
- Assets tab for non-consumables (Christmas tree, laptop, tools): kept out of the weekly counts and consumable stats, with location, condition, serial number, warranty end, total value, and a once-a-year verify check. Add one with the Consumable / Asset toggle on the Add form, or move an existing item from its edit screen
- Count tab for shelf walks: full count or a rotating 12-item spot-check, check items off as you verify them, progress saved if you pause
- Stats: value on hand, total tracked spend, category breakdown, days in inventory, low stock, and items expiring within 30 days
- Clean item rows with one detail line; tap an item to edit it
- Group the list by category (with optional subcategories) or location, collapse groups, and sort by name, quantity, value, price, age, or expiry; your choices are remembered
- Export/import JSON backup (replace or merge with current items), CSV export
- Installable PWA; works offline after first load

## Use
Open `index.html` in a browser, or serve the folder with any static host.
On Android Chrome, use "Install app" / "Add to Home screen" for the full-screen version.
Camera scanning needs a secure context (https or localhost) and camera permission.
Chrome uses its native BarcodeDetector; Firefox, Safari, and other browsers
without one lazy-load a self-hosted ZXing WebAssembly decoder from `vendor/`
(barcode-detector ponyfill + zxing-wasm reader, MIT, licenses in that folder).

## Notes
Local storage is per-browser and can be cleared by the browser, so export a JSON
backup from the Backup tab now and then.

## Development

![Tests](https://github.com/aka-gfunk-muse/shelf-life/actions/workflows/test.yml/badge.svg)

One HTML file plus a vendored barcode decoder, no build step. Run the test suite with:

```sh
node tests/run-tests.js
```

GitHub Actions runs the same suite on every push and pull request.
See [CHANGELOG.md](CHANGELOG.md) for version history; the running version is
shown in the app under Backup.
