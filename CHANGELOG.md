# Changelog

All notable changes to Shelf Life. Versions are shown in the app under Backup.

Versioning note (2026-12-19): releases were originally numbered 1.0.0 to
1.8.0, which overstated maturity. Shelf Life is pre-release, so the history
was renumbered to 0.x: minor bumps for features, patch for fixes and
tooling. 1.0.0 is reserved for the first stable public release. Early bug
fixes (quantity stepper wrapping, decimal-quantity save) shipped before
versioning began and are folded into 0.1.0.

## 0.13.1 - 2026-12-20
- The item edit screen can scan a UPC into its barcode field, for
  attaching barcodes to imported items that lack them. Saving warns
  first if that UPC already belongs to a different item.

## 0.13.0 - 2026-12-20
- Add during a count: the Count tab gains Scan item and search-or-add.
  Scanning or searching finds the item in hand and opens its quantity
  dialog to confirm the absolute amount, completing it in the session;
  archived items offer restore-and-count. Unknown barcodes and new
  manual items (pantry containers count in tenths, 0.5 is half full)
  detour through the Add form and join the count as complete on save.

## 0.12.1 - 2026-12-20
- Count fixes found during the first real count: the quantity stepper no
  longer checks an item off after one tap, and the check-off button is
  renamed from Same to Complete, since it confirms a final count rather
  than an unchanged quantity. Expanding or collapsing the Complete
  section now goes through the full render, so Undo, steppers, and item
  taps in Complete (and the rest of the count list) keep working instead
  of going dead.

## 0.12.0 - 2026-12-19
- Purchase history is visible: tapping an item shows every recorded
  purchase (date, quantity, price each, line total) and total spent on
  that item in the edit screen.
- Scan prefill no longer overwrites fields you have already typed in
  while a UPC lookup is still running.

## 0.11.0 - 2026-12-19
- Firefox scanning: browsers without a native BarcodeDetector (Firefox,
  Safari, desktop Chrome on Windows) now lazy-load a self-hosted ZXing
  WebAssembly decoder from vendor/ (barcode-detector 3.2.6 ponyfill +
  zxing-wasm 3.1.9 reader, MIT licenses included) with the same API.
  Chrome keeps its native detector. EAN-13 reads with a leading zero are
  normalized back to 12-digit UPC-A so UPC memory still matches.

## 0.10.0 - 2026-12-19
- Purchase ledger: every add, restock, and restore records a purchase
  (date, quantity, price each, category, subcategory), and category
  spending sums that history instead of current quantity times price.
  Consuming, archiving, restoring, or correcting a count no longer
  changes money already spent. Stats gains spend this month, CSV gains
  spent_total and purchase count, merge imports union purchase history
  without double-counting, and deleting an item warns that its purchase
  history goes with it. Existing items seed one purchase from current
  quantity and price on first load.

## 0.9.1 - 2026-12-19
- Restock/restore fixes: blank form fields no longer erase the subcategory,
  location, use, notes, low-stock level, or pricing already on file, and a
  name-matched restock keeps the item's category instead of taking the form
  default. Restoring an archived item sets the quantity to what was entered
  (archived stock no longer inflates it) and clears the stale expiry and
  last-counted date. A consumable whose UPC matches an asset no longer
  merges into that asset.

## 0.9.0 - 2026-12-19
- Restocking an archived item: adding an item whose name matches an
  archived item (even without a UPC) now offers Restore item, which
  un-archives it with the new quantity, updated details, and today's
  date added, or Separate batch to keep both records.

## 0.8.4 - 2026-12-19
- Confirmation dialog moved after the edit modal in the DOM with a higher
  stacking order, and the service worker is now network-first so updates
  are not stuck behind a cached copy of the app.

## 0.8.3 - 2026-12-19
- The message/confirmation dialog now stacks above the item edit modal
  instead of opening underneath it.

## 0.8.2 - 2026-12-19
- All confirmation prompts (delete, reset, replace import, count restart,
  finish, and cancel, duplicate UPC) now use the in-app Shelf Life dialog
  with buttons that say what they do, like Delete item / Keep item and
  Reset inventory / Keep my inventory, instead of browser dialogs titled
  with the site address and generic OK/Cancel buttons. Fixes #3 and #4.

## 0.8.1 - 2026-12-19
- Messages (import results, count summaries, errors) now use an in-app
  Shelf Life dialog instead of browser alerts titled with the site address.
  Fixes #1.
- Assets tab description shortened to one generic line. Fixes #2.

## 0.8.0 - 2026-12-19
- Assets tab for non-consumables (tree, laptop, tools): separate list with
  location, condition, serial number, warranty end, and total value,
  excluded from Inventory, Count, and consumable Stats. Annual check:
  each asset carries a last-verified date and flags when a year passes.
- Add form gets one Consumable / Asset toggle that swaps the field set;
  scanning still defaults to Consumable. Edit screen gets Move to Assets /
  Move to Consumables. Asset fields round-trip through backup and CSV.

## 0.7.0 - 2026-12-19
- Count tab: full count or 12-item spot-check (longest-uncounted first),
  tap Same or fix the quantity to check an item off into a collapsed
  Complete section, progress bar, session saved on-device so a count can
  pause and resume, finish summary listing every quantity change.
- Items carry a stable id and a last-counted date (also in CSV export).

## 0.6.1 - 2026-12-19
- Test suite in `tests/run-tests.js` (17 tests, no dependencies), run by
  GitHub Actions on every push and pull request.
- App version shown in the Backup tab; this changelog.

## 0.6.0 - 2026-12-19
- Share backup and Copy backup buttons for sending inventory to Muse after a
  count; exports are dated JSON files.

## 0.5.0 - 2026-12-19
- Merge import can keep current quantities and prices while only filling in
  category, subcategory, location, use, and notes.

## 0.4.0 - 2026-12-19
- Group the list by category or location with collapsible headers showing
  item, unit, and value totals.
- Sort by name, quantity, value, price, age, or expiry; choices remembered.
- Optional subcategories, shown as subheaders, searchable, broken out in Stats.

## 0.3.0 - 2026-12-19
- Cleaner item rows: one quiet detail line, badges only when they matter,
  tap an item to edit it.
- Merge option for JSON import that keeps hand-added items.

## 0.2.0 - 2026-12-19
- Custom categories plus a built-in Medicine category.
- Full item editing: category, subcategory-ready fields, location, quantity,
  pack size and pack price with price-each divided automatically, expiry,
  low-stock warning, date added, UPC, notes, archive, delete.
- Open Prices suggested-price lookup and UPC memory for price and category.

## 0.1.0 - 2026-12-19
- First pre-release: local-first inventory PWA with camera UPC scanning,
  multi-pack per-unit counting, stats, and JSON/CSV backup.
