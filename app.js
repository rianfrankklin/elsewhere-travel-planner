const destinations = [
  {
    id: "vernazza",
    title: "Vernazza",
    region: "Ligurian coast · Italy",
    category: "Coast",
    mood: "Sea air",
    stay: "3–5 easy days",
    season: "Late May to September",
    coordinates: "44°08′ N · 9°41′ E",
    pace: "Slow",
    budget: "$$",
    image: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Pastel houses tucked into the Ligurian coastline",
    note: "The water changes colour by the hour.",
    description: "A small harbour, steep lanes, and the kind of long lunch that quietly becomes the whole afternoon. Come early for the path above the sea, then let the day decide the rest.",
    highlights: ["Sunrise walk along the Sentiero Azzurro cliff trail", "Focaccia and espresso by the small harbour square", "Evening swim off the flat rocks below Doria Castle", "Local pesto tasting in a quiet upper-lane trattoria"],
    gettingAround: "Arrive by regional coastal train — the village itself is completely car-free and best explored on foot.",
    localTip: "Walk the headland trail before 8:00 AM to beat day-trippers and catch soft eastern light over the roofs.",
  },
  {
    id: "kyoto",
    title: "Kyoto",
    region: "Kansai · Japan",
    category: "City",
    mood: "Quiet mornings",
    stay: "4–6 unhurried days",
    season: "March to May · October",
    coordinates: "35°00′ N · 135°46′ E",
    pace: "Moderate",
    budget: "$$$",
    image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Traditional Kyoto street framed by a wooden temple gate",
    note: "Let the first train take you somewhere.",
    description: "A city best met on foot, before the shutters open. Follow the river north, linger in a garden, and leave a full morning for getting pleasantly lost in the old lanes.",
    highlights: ["Early stroll along the Philosopher's Path canal", "Pour-over coffee inside a wooden machiya townhouse", "Moss temple gardens after light rain", "Twilight lantern walk along the Kamo River banks"],
    gettingAround: "Pair a rechargeable IC transit card with a rented city bicycle for flat river paths.",
    localTip: "Visit major shrines in the final hour before closing for calmer light and quieter courtyards.",
  },
  {
    id: "lofoten",
    title: "Lofoten",
    region: "Nordland · Norway",
    category: "Nature",
    mood: "Wide open",
    stay: "5–7 days",
    season: "June to August · February",
    coordinates: "68°12′ N · 13°33′ E",
    pace: "Wandering",
    budget: "$$$",
    image: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Quiet northern landscape beneath a wide open sky",
    note: "There is a lot of sky out here.",
    description: "A chain of islands where the mountains lean straight into the sea. Take the slower road between fishing villages, bring a warm layer, and keep an eye on the changing light.",
    highlights: ["Midnight sun reflections across Reinefjord", "Red rorbu fisherman cabins in Hamnøy", "Ridge hike overlooking turquoise Haukland Beach", "Warm cinnamon buns in a quiet Henningsvær bakery"],
    gettingAround: "Rent a compact car to follow the E10 scenic spine across bridges and coastal ferries.",
    localTip: "Pack a windproof shell even in July — fjord weather can shift from sun to mist in twenty minutes.",
  },
  {
    id: "azenhas",
    title: "Azenhas do Mar",
    region: "Sintra coast · Portugal",
    category: "Slow",
    mood: "Do very little",
    stay: "2–4 soft days",
    season: "April to October",
    coordinates: "38°50′ N · 9°27′ W",
    pace: "Slow",
    budget: "$$",
    image: "https://images.unsplash.com/photo-1506377585622-bedcbb027afc?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "White coastal village above the Atlantic",
    note: "A good book and nowhere else to be.",
    description: "A whitewashed village perched above a salty Atlantic pool. Arrive with a book, walk down to the water when the tide is kind, and stay for the last light on the cliffs.",
    highlights: ["Morning dip inside the cliffside ocean seawater pool", "Cliff-top sunset viewpoint facing the open Atlantic", "Short coastal hop to Sintra's forested palace hills", "Unrushed grilled seafood lunch listening to the surf"],
    gettingAround: "Easy day bus or 45-minute coastal drive from Lisbon via Sintra.",
    localTip: "Check tide times before heading down to the seawater pool — mid-to-high tide gives the calmest swim.",
  },
  {
    id: "copenhagen",
    title: "Copenhagen",
    region: "Zealand · Denmark",
    category: "City",
    mood: "Neighbourhood walks",
    stay: "3–5 days",
    season: "May to September",
    coordinates: "55°40′ N · 12°34′ E",
    pace: "Moderate",
    budget: "$$$",
    image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Colourful waterfront buildings along a Copenhagen canal",
    note: "A city that makes a bike feel like a key.",
    description: "A harbour city made for small discoveries: bakery windows, design shops, swimming ladders, and a bench you decide to keep. Take the bike lanes slowly and follow the water.",
    highlights: ["Cardamom buns on a quiet Nørrebro side street", "Harbour bath jump along Islands Brygge", "Independent bookshops & Nordic craft studios", "Golden hour ferry ride across the inner canals"],
    gettingAround: "Public harbour buses and bike rentals cover almost every neighbourhood faster than taxis.",
    localTip: "Signal clearly with your hand before stopping in bike lanes — cyclists keep a steady rhythm.",
  },
  {
    id: "milos",
    title: "Milos",
    region: "Cyclades · Greece",
    category: "Coast",
    mood: "Salt and stone",
    stay: "4–6 sunlit days",
    season: "May to October",
    coordinates: "36°44′ N · 24°25′ E",
    pace: "Slow",
    budget: "$$",
    image: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "White Cycladic houses looking out over a blue sea",
    note: "Find a different cove every morning.",
    description: "Lunar rock, fishing villages, and hidden coves reached by a little patience. Rent a small car, pack water and fruit, and leave the afternoon open for a swim.",
    highlights: ["White volcanic rock shelves at Sarakiniko", "Painted boathouses (syrmata) in Klima at sunset", "Sail along sea caves at Kleftiko", "Late-evening village square dinner in Plaka"],
    gettingAround: "A small rental car or scooter unlocks quiet beaches beyond the main bus loop.",
    localTip: "Carry water shoes for rocky coves and check wind direction — pick the sheltered coast each day.",
  },
  {
    id: "hampi",
    title: "Hampi",
    region: "Karnataka · India",
    category: "Slow",
    mood: "Timeless stone",
    stay: "3–4 golden days",
    season: "November to February",
    coordinates: "15°20′ N · 76°27′ E",
    pace: "Slow",
    budget: "$",
    image: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Warm stone temple architecture in South India",
    note: "Ancient boulders glowing in amber dusk.",
    description: "A surreal valley of granite boulders, palm groves, and quiet river ruins. Cycle between centuries-old pavilions at dawn, cross the Tungabhadra by coracle, and sit high above the ruins as the sky turns copper.",
    highlights: ["Sunrise from Matanga Hill above misty boulders", "Stone chariot courtyard at Vittala Temple", "Lazy afternoon café overlooking paddy fields across the river", "Evening bells around Virupaksha Temple gopuram"],
    gettingAround: "Hire a bicycle or moped for the sprawling ruins; local auto-rickshaws cover longer stretches.",
    localTip: "Start early and rest indoors between noon and 3 PM when granite boulders radiate peak heat.",
  },
  {
    id: "oaxaca",
    title: "Oaxaca",
    region: "Sierra Madre · Mexico",
    category: "City",
    mood: "Warm colour",
    stay: "4–5 rich days",
    season: "October to April",
    coordinates: "17°04′ N · 96°43′ W",
    pace: "Moderate",
    budget: "$",
    image: "https://images.unsplash.com/photo-1518638150340-f706e86654de?auto=format&fit=crop&w=1000&q=82",
    imageAlt: "Vibrant streets and historic stonework under soft light",
    note: "Smoky mezcal, terracotta walls, and open courtyards.",
    description: "A city built around craft, markets, and conversation. Wander past sunlit pastel doorways, taste heirloom mole straight from the market stall, and take a slow day trip into the mountain villages.",
    highlights: ["Morning hot chocolate and pan de yema in the market", "Courtyard galleries in the Jalatlaco neighbourhood", "Day trip to Monte Albán's mountain-top plaza", "Handwoven textile cooperatives in Teotitlán del Valle"],
    gettingAround: "The historic centre is wonderfully walkable; shared colectivos reach surrounding craft towns.",
    localTip: "Bring small bills for markets and ask permission before photographing artisans' looms.",
  },
];

const categories = ["All", "Coast", "City", "Nature", "Slow", "Saved"];
const storageKeys = { saved: "elsewhere:saved:v1", trip: "elsewhere:trip:v1" };
const readStorage = (key, fallback) => {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};
const writeStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};
const storedSaved = readStorage(storageKeys.saved, []);
const storedTrip = readStorage(storageKeys.trip, {});
const defaultTrip = { title: "A long weekend away", start: "Somewhere close", end: "Somewhere new", departure: "", returnDate: "" };
const cleanTripValue = (value, fallback, maxLength) => typeof value === "string"
  ? value.trim().slice(0, maxLength) || fallback
  : fallback;
const state = {
  category: "All",
  query: "",
  sort: "featured",
  saved: new Set(Array.isArray(storedSaved) ? storedSaved.filter((id) => destinations.some((place) => place.id === id)) : []),
  activePlace: null,
  trip: {
    title: cleanTripValue(storedTrip?.title, defaultTrip.title, 48),
    start: cleanTripValue(storedTrip?.start, defaultTrip.start, 40),
    end: cleanTripValue(storedTrip?.end, defaultTrip.end, 40),
    departure: /^\d{4}-\d{2}-\d{2}$/.test(storedTrip?.departure || "") ? storedTrip.departure : "",
    returnDate: /^\d{4}-\d{2}-\d{2}$/.test(storedTrip?.returnDate || "") ? storedTrip.returnDate : "",
  },
};

const grid = document.querySelector("#destination-grid");
const filterList = document.querySelector("#filter-list");
const searchInput = document.querySelector("#destination-search");
const toast = document.querySelector("#toast");
const placeDialog = document.querySelector("#place-dialog");
const planDialog = document.querySelector("#plan-dialog");
let toastTimer;

function renderFilters() {
  filterList.innerHTML = categories.map((category) => `
    <button class="filter-chip${state.category === category ? " is-selected" : ""}" type="button"
      data-category="${category}" aria-pressed="${state.category === category}">${category}</button>`).join("");
}

function getVisibleDestinations() {
  const normalizedQuery = state.query.trim().toLocaleLowerCase();
  const visible = destinations.filter((place) => {
    const matchesCategory = state.category === "All"
      || (state.category === "Saved" ? state.saved.has(place.id) : place.category === state.category);
    const searchable = `${place.title} ${place.region} ${place.category} ${place.mood}`.toLocaleLowerCase();
    return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
  });
  return state.sort === "name" ? visible.sort((a, b) => a.title.localeCompare(b.title)) : visible;
}

function renderDestinations() {
  const visible = getVisibleDestinations();
  if (!visible.length) {
    const hasSearch = state.query.trim().length > 0;
    grid.innerHTML = `<div class="empty-state"><strong>${hasSearch ? "No place found just yet." : "Your little list is waiting."}</strong><p>${hasSearch ? "Try another place, region, or feeling." : "Save a destination with the heart and it will find its way here."}</p><button class="empty-reset" type="button" data-reset>Show all places <span aria-hidden="true">↗</span></button></div>`;
    document.querySelector("#result-count").textContent = hasSearch ? "No matches this time" : "Nothing saved just yet";
    return;
  }

  grid.innerHTML = visible.map((place, index) => {
    const isSaved = state.saved.has(place.id);
    return `
      <article class="destination-card" style="animation-delay:${Math.min(index * 45, 225)}ms">
        <div class="card-image-wrap">
          <img class="card-image" src="${place.image}" alt="${place.imageAlt}" loading="lazy" decoding="async" />
          <span class="card-number">E / ${String(destinations.indexOf(place) + 1).padStart(2, "0")}</span>
          <button class="save-button${isSaved ? " is-saved" : ""}" type="button" data-save="${place.id}"
            aria-label="${isSaved ? "Remove " + place.title + " from saved places" : "Save " + place.title}"
            aria-pressed="${isSaved}">${isSaved ? "♥" : "♡"}</button>
          <span class="card-image-caption">${place.note}</span>
        </div>
        <div class="card-content"><div><p class="card-region">${place.region}</p><h3 class="card-title">${place.title}</h3><p class="card-detail">${place.stay}</p></div><span class="card-mood">${place.mood}</span></div>
        <button class="card-open" type="button" data-open="${place.id}">A little more about it <span aria-hidden="true">↗</span></button>
      </article>`;
  }).join("");

  const countLabel = visible.length === 1 ? "1 considered place" : `${visible.length} considered places`;
  document.querySelector("#result-count").textContent = countLabel;
}

function renderPlaces() {
  renderFilters();
  renderDestinations();
  document.querySelector("#saved-count").textContent = String(state.saved.size);
  document.querySelector("#trip-count").textContent = String(state.saved.size);
  renderTrip();
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
}

function toggleSaved(placeId) {
  const place = destinations.find((item) => item.id === placeId);
  if (!place) return;
  if (state.saved.has(placeId)) {
    state.saved.delete(placeId);
    showToast(`${place.title} removed from your saved places.`);
  } else {
    state.saved.add(placeId);
    showToast(`${place.title} saved for later.`);
  }
  const stored = writeStorage(storageKeys.saved, [...state.saved]);
  renderPlaces();
  if (state.activePlace?.id === placeId) updatePlaceSaveButton();
  if (!stored) showToast("Saved for this visit. Browser storage is unavailable.");
}

function updatePlaceSaveButton() {
  const button = document.querySelector("#dialog-save");
  if (!state.activePlace) return;
  const isSaved = state.saved.has(state.activePlace.id);
  button.innerHTML = isSaved ? 'Saved for later <span aria-hidden="true">♥</span>' : 'Save this place <span aria-hidden="true">♡</span>';
  button.setAttribute("aria-pressed", String(isSaved));
}

function openPlace(placeId) {
  const place = destinations.find((item) => item.id === placeId);
  if (!place) return;
  state.activePlace = place;
  document.querySelector("#dialog-region").innerHTML = `<span class="eyebrow-line"></span>${place.region}`;
  document.querySelector("#dialog-title").textContent = place.title;
  document.querySelector("#dialog-description").textContent = place.description;
  document.querySelector("#dialog-photo").style.backgroundImage = `url('${place.image}')`;
  document.querySelector("#dialog-photo").setAttribute("role", "img");
  document.querySelector("#dialog-photo").setAttribute("aria-label", place.imageAlt);
  document.querySelector("#dialog-meta").innerHTML = [place.category, place.mood, place.stay, place.season, `${place.pace} pace`, `Budget ${place.budget}`]
    .map((item) => `<span>${item}</span>`).join("");
  const detailsEl = document.querySelector("#dialog-details");
  if (detailsEl) {
    const highlightsHtml = (place.highlights || []).map((h) => `<li>${h}</li>`).join("");
    detailsEl.innerHTML = `
      <div class="detail-coords">${place.coordinates || ""}</div>
      <div class="detail-block"><h3>Why go slowly here</h3><ul>${highlightsHtml}</ul></div>
      <div class="detail-grid">
        <div class="detail-block"><h3>Getting around</h3><p>${place.gettingAround || ""}</p></div>
        <div class="detail-block"><h3>Local field tip</h3><p>${place.localTip || ""}</p></div>
      </div>`;
  }
  updatePlaceSaveButton();
  placeDialog.showModal();
}

function renderTrip() {
  document.querySelector("#trip-name").textContent = state.trip.title;
  document.querySelector("#route-start").textContent = state.trip.start;
  document.querySelector("#route-end").textContent = state.trip.end;
  const savedNames = destinations.filter((place) => state.saved.has(place.id)).map((place) => place.title);
  const extraSavedCount = Math.max(0, savedNames.length - 3);
  document.querySelector("#trip-saved-preview").textContent = savedNames.length
    ? `${savedNames.slice(0, 3).join(" · ")}${extraSavedCount ? ` · +${extraSavedCount} more` : ""}`
    : "Save places as you find them.";
  const dates = [state.trip.departure, state.trip.returnDate].filter(Boolean).map((value) => {
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(year, month - 1, day));
  });
  document.querySelector("#trip-dates").textContent = dates.length === 2
    ? `${dates[0]} — ${dates[1]}`
    : dates.length === 1 ? dates[0] : "Keep it open. Keep it yours.";
}

function openTripEditor() {
  document.querySelector("#trip-title-input").value = state.trip.title;
  document.querySelector("#trip-start-input").value = state.trip.start;
  document.querySelector("#trip-end-input").value = state.trip.end;
  document.querySelector("#trip-departure-input").value = state.trip.departure;
  document.querySelector("#trip-return-input").value = state.trip.returnDate;
  planDialog.showModal();
}

async function copyTripSummary() {
  const savedPlaces = destinations.filter((place) => state.saved.has(place.id)).map((place) => place.title);
  const dateLine = state.trip.departure || state.trip.returnDate
    ? `\nDates: ${state.trip.departure || "open"} to ${state.trip.returnDate || "open"}`
    : "";
  const savedLine = savedPlaces.length ? `\nSaved places: ${savedPlaces.join(", ")}` : "";
  const summary = `elsewhere. — ${state.trip.title}\n${state.trip.start} → ${state.trip.end}${dateLine}${savedLine}`;
  try {
    if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(summary);
    showToast("Trip details copied to your clipboard.");
  } catch {
    showToast("Clipboard access is unavailable in this browser.");
  }
}

grid.addEventListener("click", (event) => {
  const saveButton = event.target.closest("[data-save]");
  if (saveButton) toggleSaved(saveButton.dataset.save);
  const openButton = event.target.closest("[data-open]");
  if (openButton) openPlace(openButton.dataset.open);
  const resetButton = event.target.closest("[data-reset]");
  if (resetButton) {
    state.category = "All";
    state.query = "";
    state.sort = "featured";
    searchInput.value = "";
    document.querySelector("#destination-sort").value = "featured";
    renderPlaces();
  }
});
grid.addEventListener("error", (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.classList.contains("card-image")) return;
  image.classList.add("is-unavailable");
  image.alt = "Destination photo unavailable";
  image.closest(".card-image-wrap")?.classList.add("has-image-fallback");
}, true);

document.querySelector("#dialog-save").addEventListener("click", () => {
  if (state.activePlace) toggleSaved(state.activePlace.id);
});
placeDialog.querySelector(".dialog-close").addEventListener("click", () => placeDialog.close());
placeDialog.addEventListener("click", (event) => {
  if (event.target === placeDialog) placeDialog.close();
});
document.querySelector("#plan-button").addEventListener("click", openTripEditor);
document.querySelector("#trip-open-button").addEventListener("click", openTripEditor);
document.querySelector("#edit-trip-button").addEventListener("click", openTripEditor);
document.querySelector("#share-trip-button").addEventListener("click", copyTripSummary);
document.querySelector("#print-trip-button").addEventListener("click", () => window.print());
planDialog.querySelector(".dialog-close").addEventListener("click", () => planDialog.close());
planDialog.addEventListener("click", (event) => {
  if (event.target === planDialog) planDialog.close();
});
document.querySelector("#trip-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const departure = String(formData.get("tripDeparture") || "");
  const returnDate = String(formData.get("tripReturn") || "");
  if (departure && returnDate && returnDate < departure) {
    showToast("Choose a return date after you leave.");
    return;
  }
  state.trip = {
    title: String(formData.get("tripTitle") || "").trim() || "A long weekend away",
    start: String(formData.get("tripStart") || "").trim() || "Somewhere close",
    end: String(formData.get("tripEnd") || "").trim() || "Somewhere new",
    departure,
    returnDate,
  };
  const stored = writeStorage(storageKeys.trip, state.trip);
  renderTrip();
  planDialog.close();
  showToast(stored ? "Your getaway plan is saved." : "Your plan is saved for this visit.");
});

const menuToggle = document.querySelector("#menu-toggle");
const mobileMenu = document.querySelector("#mobile-menu");
function closeMobileMenu() {
  mobileMenu.hidden = true;
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
}
menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  mobileMenu.hidden = isExpanded;
});
mobileMenu.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  closeMobileMenu();
});
document.addEventListener("click", (event) => {
  if (!mobileMenu.hidden && !mobileMenu.contains(event.target) && !menuToggle.contains(event.target)) closeMobileMenu();
});

document.querySelectorAll(".nav-link, .mobile-menu a").forEach((link) => {
  link.addEventListener("click", () => {
    const target = link.getAttribute("href");
    document.querySelectorAll(".nav-link").forEach((navLink) => {
      navLink.classList.toggle("is-active", navLink.getAttribute("href") === target);
    });
  });
});

renderPlaces();
renderTrip();

filterList.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-category]");
  if (!chip) return;
  state.category = chip.dataset.category;
  renderPlaces();
});

searchInput.addEventListener("input", () => {
  state.query = searchInput.value;
  renderDestinations();
});

document.querySelector("#destination-sort").addEventListener("change", (event) => {
  state.sort = event.currentTarget.value;
  renderDestinations();
});
document.querySelector("#surprise-button").addEventListener("click", () => {
  const choices = getVisibleDestinations();
  const pool = choices.length ? choices : destinations;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  openPlace(pick.id);
});

document.addEventListener("keydown", (event) => {
  const target = event.target;
  const isTyping = target instanceof HTMLElement
    && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
  if (event.key === "Escape" && !mobileMenu.hidden) closeMobileMenu();
  if (event.key === "/" && !isTyping && !event.altKey && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    searchInput.focus();
  }
});

