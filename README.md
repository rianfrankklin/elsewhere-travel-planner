# Elsewhere

**Find your kind of elsewhere.** A calm, editorial travel planner for people who like a little space between the stops.

Elsewhere is a zero-dependency, responsive front-end project. Browse handpicked places, narrow the collection by mood, search by name, save favourites, and sketch out a small trip plan. Your saved places and trip stay in this browser with `localStorage`.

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

## Deploy

The included GitHub Actions workflow publishes the static site to GitHub Pages when Pages is configured to use **GitHub Actions** in repository settings.

