# Elsewhere

**Find your kind of elsewhere.** A calm, editorial travel planner for people who like a little space between the stops.

**Live demo:** [Open Elsewhere](https://rianfrankklin.github.io/elsewhere-travel-planner/)

Elsewhere is a zero-dependency, responsive front-end travel planner. Browse eight handpicked destinations with detailed editorial guides, filter by mood, build a day-by-day slow itinerary, pack light with a categorized checklist, estimate your trip budget across currencies, jot down personal field notes, and export your entire plan as JSON. Everything persists locally in your browser via `localStorage`.

## What you can do

### Curated Destinations & Guide Modal
- Explore **8 destinations** across Coast, City, Nature, and Slow categories: Vernazza, Kyoto, Lofoten, Azenhas do Mar, Copenhagen, Milos, Hampi, and Oaxaca.
- Open any destination guide to view coordinates, pace, budget tier, seasonal timing, highlights, getting-around advice, and a local tip.
- Filter by mood, jump to search with `/`, sort featured or A–Z, pick a surprise place, or save favourites under the **Saved** filter.

### Trip Planning Workbench
- **Trip Summary Card:** Edit title, route, and travel dates; copy a text summary, print a clean getaway card, or export a full **JSON snapshot** (`↓`).
- **Day-by-Day Itinerary Builder:** Add or remove up to 14 days, slot stops into Morning, Midday, Afternoon, or Evening, or send destinations directly from the guide modal with **Add to itinerary +**.
- **Smart Packing Checklist:** Track essentials, clothing, and slow-travel items with a live progress bar, custom items, removal controls, and one-click check resets.
- **Travel Budget Estimator:** Switch between `INR ₹`, `USD $`, and `EUR €` with live Stay, Food & Coffee, Local Transit, and Experiences totals, per-person and per-day breakdowns, and a segmented visual bar.

### Field Notes & Reading Experience
- **Slow-Travel Essays:** Three concise notes on *Light & Timing*, *Eating Slowly*, and *Packing Light*.
- **Personal Field Notes Journal:** Write, timestamp, persist, and remove short travel observations locally.
- **Evening Reading Mode:** Toggle between calm **Paper** light and **Evening** dark palettes from the header; preference persists across reloads.

## Local Storage Keys

All planning data stays in your browser with no account, server, or API key required:

| Key | Purpose |
| --- | --- |
| `elsewhere:saved:v1` | Saved destination IDs |
| `elsewhere:trip:v1` | Trip title, route, and optional dates |
| `elsewhere:itinerary:v1` | Day-by-day stops and time slots |
| `elsewhere:packing:v1` | Checklist items and checked state |
| `elsewhere:budget:v1` | Currency, travelers, nights, and daily rates |
| `elsewhere:notes:v1` | Personal field notes journal entries |
| `elsewhere:theme:v1` | Reading theme (`light` or `dark`) |

## Project Structure

- `index.html` — Semantic layout, modals, planner workbench, essays, and journal markup.
- `styles.css` — Editorial typography (`Playfair Display` + `DM Sans`), responsive layout, print styles, and Evening dark theme tokens.
- `app.js` — Destination catalog, search/filter/sort controls, saved list, guide modal, and trip summary card.
- `features.js` — Itinerary builder, packing checklist, budget estimator, personal field notes journal, evening theme toggle, and JSON export.
- `favicon.svg` — Custom compass mark.
- `.github/workflows/pages.yml` — Automated static deployment to GitHub Pages.

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Stack & Accessibility

Semantic HTML, CSS custom properties, and vanilla JavaScript with zero build step or runtime dependencies. Includes keyboard-friendly controls, high-contrast overrides, forced-colors support, and reduced-motion preferences. Destination photography is loaded from Unsplash.

## Deploy

The included GitHub Actions workflow publishes `index.html`, `styles.css`, `app.js`, `features.js`, and `favicon.svg` to GitHub Pages on every push to `main`.
