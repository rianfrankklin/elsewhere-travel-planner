# Elsewhere

**Find your kind of elsewhere.** A calm, editorial travel planner for people who like a little space between the stops.

**Live demo:** [Open Elsewhere](https://rianfrankklin.github.io/elsewhere-travel-planner/)

Elsewhere is a zero-dependency, responsive front-end project. Browse handpicked places, narrow the collection by mood, search by name, save favourites, and sketch out a small trip plan. Your saved places and trip stay in this browser with `localStorage`.

## What you can do

- Explore a small destination collection with editorial notes and seasonal hints.
- Filter by mood or use `/` to jump straight into search.
- Save places and revisit them in the **Saved** filter.
- Add route details and optional travel dates to a getaway plan.
- Copy a compact version of the plan to share or keep in your notes.
- Print a clean one-card itinerary from the trip summary.
- Use the layout on a phone, tablet, or desktop; the core app works without a build tool.

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server:

```powershell
python -m http.server 4173
```

Then visit `http://localhost:4173`.

## Project notes

- Plain HTML, CSS, and JavaScript; no build step or account required.
- Responsive layout with keyboard-friendly controls and reduced-motion support.
- Destination photography is loaded from Unsplash; an internet connection is needed for photos.
- Planning data is intentionally local and editable in `app.js`.

## Stack

Semantic HTML, CSS custom properties, and modern browser JavaScript. No framework, third-party runtime library, API key, or backend is required.

## Deploy

The included GitHub Actions workflow publishes the static site to GitHub Pages when Pages is configured to use **GitHub Actions** in repository settings.

