# Elsewhere — Travel Planner

**Plan thoughtfully. Go somewhere.** Elsewhere is a polished travel-planning workspace for discovering destinations, organizing trips, and keeping the useful details close at hand.

The app runs in the browser without an account or backend. Trips, expenses, favourites, packing lists, journal text, and preferences stay in this browser. It does not offer cloud sync or authentication.

**Live demo:** [Open Elsewhere](https://rianfrankklin.github.io/elsewhere-travel-planner/)

## Features

- Explore **41 curated destinations** across the world (counts stay synced automatically from `data.mjs`) with destination details, attractions, estimated daily budgets, and photography.
- Search by place, country, category, or attraction. Filter by country, budget, and experience, then sort by popularity, name, or estimated daily cost.
- Save and remove favourite destinations.
- Create, edit, delete, and duplicate trips; select multiple destinations, dates, travellers, and an overall budget. Trip duration is calculated automatically.
- Build day-by-day itineraries with activity categories, notes, locations, times, estimated costs, and reordering. Activity dates must fall within the trip dates.
- Track estimated and actual expenses in six categories, see remaining budget and category totals, and get a warning near the planned limit.
- View a personal Overview dashboard framed by a **colourful fullscape scenic backdrop** with a frosted-glass shell, interactive scenery switcher (*Cinque Terre*, *Kyoto*, *Copenhagen*, *Cape Town*), trip counts, saved places, estimated spending, recent journal entries, and quick actions.
- Manage packing lists with built-in or custom categories, packed status, and completion progress.
- Write dated journal entries, attach destinations, and add photos. Images are compressed and saved in browser IndexedDB separately from app text.
- Set currency, distance, and theme preferences. Export and import a JSON backup or clear local app data.
- Use the responsive interface on mobile, tablet, and desktop, with keyboard focus styles and reduced-motion support.

### Estimates and currency

Destination budgets are illustrative daily USD planning estimates, not quotes or live prices. Currency conversion uses fixed example rates of 1 USD = 83.5 INR and 0.92 EUR. These are not live exchange rates. Enter costs in your chosen trip currency for the most useful comparison.

## Technology stack

- Semantic HTML
- CSS custom properties, responsive layouts, and light/dark themes
- Vanilla JavaScript ES modules
- Browser `localStorage` for structured app data
- IndexedDB for compressed journal images
- Node.js built-in test runner (`node:test`)
- GitHub Pages workflow for static hosting

No frontend framework, runtime package dependency, build step, API key, or backend is required.

## Project structure

```text
.
├── app.js                  # UI rendering and interaction controller
├── core.mjs                # Validation, calculations, filtering, and trip helpers
├── data.mjs                # Curated destination records
├── favicon.svg             # Site icon
├── index.html              # Accessible app shell and forms
├── photos.mjs              # Local IndexedDB photo storage and compression
├── storage.mjs             # localStorage, migration, backup, and recovery
├── styles.css              # Responsive visual design and themes
├── tests/
│   └── core.test.mjs       # Automated core and storage tests
└── .github/workflows/
    └── pages.yml           # GitHub Pages deployment workflow
```

## Installation

1. Download or clone this repository.
2. Install Node.js 22 or later if you want to run the automated tests. The app itself has no package installation step.
3. Open a terminal in the project folder.

## Run locally

Run the included no-dependency preview server so the browser can load JavaScript modules:

```powershell
node preview-server.mjs
```

Then open [http://localhost:4173](http://localhost:4173).

## Tests

Run the built-in test suite from the project folder:

```powershell
node --test
```

The tests cover destination data and filters, trip validation and duration, itinerary date boundaries, budget calculations, currency examples, packing and journal validation, trip duplication, dashboard statistics, storage migration and recovery, JSON backups, and duplicate removal.

## Screenshots

Add current screenshots here after launching the app. Suggested captures: desktop overview, destination discovery, trip itinerary, and a mobile layout.

## Privacy and browser storage

This is a local-first static app. Browser storage may be cleared by the user, browser settings, or device limits. Export a JSON backup to keep a portable copy of trips and other text data. Journal photos are stored separately in that browser’s IndexedDB and are not included in JSON backups. Imported photo references may therefore be unavailable on another device. If browser storage is unavailable or full, Elsewhere displays an error rather than claiming the data was saved.

Destination images load from Unsplash, so those images need an internet connection. Application data does not leave the browser.

## GitHub Pages

The included workflow runs the core tests and copies the static app files to GitHub Pages when a change reaches `main`, or when the workflow is started manually. Configure the repository’s Pages source to **GitHub Actions** to enable deployment.
