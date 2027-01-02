import { DESTINATIONS, DESTINATION_CATEGORIES } from "./data.mjs";
import {
  ACTIVITY_CATEGORIES, CURRENCIES, EXPENSE_CATEGORIES, PACKING_CATEGORIES,
  calculateBudgetSummary, calculateTripDuration, convertCurrency, createId, createTrip,
  duplicateTrip, filterAndSortDestinations, getDashboardStats, getTripStatus, packingProgress,
  validateActivityInput, validateExpenseInput, validateJournalEntry, validatePackingItem,
} from "./core.mjs";
import { exportBackup, loadState, parseBackup, resetState, saveState } from "./storage.mjs";
import { clearJournalPhotos, deleteJournalPhoto, getJournalPhoto, saveJournalPhoto } from "./photos.mjs";

const destinationIds = new Set(DESTINATIONS.map((place) => place.id));
let { state, warning: storageWarning } = loadState(globalThis.localStorage, destinationIds);
let activeView = "dashboard";
let tripStatusFilter = "upcoming";
let onlyFavorites = false;
let toastTimer;
let journalRenderToken = 0;
const photoUrls = new Set();
const byId = (id) => document.getElementById(id);
const destinationMap = new Map(DESTINATIONS.map((place) => [place.id, place]));

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function showToast(message, kind = "") {
  const region = byId("toast-region");
  const toast = document.createElement("div");
  toast.className = `toast${kind ? ` toast-${kind}` : ""}`;
  toast.textContent = message;
  region.replaceChildren(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 4200);
}

function persist(successMessage = "") {
  state.updatedAt = new Date().toISOString();
  const result = saveState(state);
  if (!result.ok) showToast(result.error, "error");
  else if (successMessage) showToast(successMessage, "success");
  return result.ok;
}

function money(amount, currency = state.settings.currency) {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  try { return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(safeAmount); }
  catch { return `${currency} ${Math.round(safeAmount).toLocaleString()}`; }
}

function tripMoney(amount, trip) {
  return money(convertCurrency(Number(amount) || 0, trip.currency || "USD", state.settings.currency));
}

function dateLabel(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "Dates to come";
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.valueOf()) ? "Dates to come" : new Intl.DateTimeFormat(undefined, options).format(date);
}

function dateRange(trip) {
  return `${dateLabel(trip.startDate)} – ${dateLabel(trip.endDate)}`;
}

function tripDestinationNames(trip) {
  return trip.destinationIds.map((id) => destinationMap.get(id)?.name).filter(Boolean);
}

function getTrip(id) {
  return state.trips.find((trip) => trip.id === id) || null;
}

function getSelectedTrip(selectId) {
  return getTrip(byId(selectId)?.value);
}

function switchView(name) {
  if (!document.querySelector(`[data-panel="${CSS.escape(name)}"]`)) return;
  activeView = name;
  document.body.dataset.view = name;
  document.querySelectorAll("[data-panel]").forEach((panel) => {
    const active = panel.dataset.panel === name;
    panel.hidden = !active;
    panel.classList.toggle("is-visible", active);
  });
  document.querySelectorAll(".side-link[data-view]").forEach((button) => {
    const active = button.dataset.view === name;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });
  const mobileSelect = byId("mobile-view-select");
  if (mobileSelect) mobileSelect.value = name;
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (name === "journal") renderJournal();
}

function selectOptions(select, values, firstLabel, selected = "") {
  select.innerHTML = `<option value="">${escapeHTML(firstLabel)}</option>${values.map((value) => `<option value="${escapeHTML(value)}"${selected === value ? " selected" : ""}>${escapeHTML(value)}</option>`).join("")}`;
}

function populateStaticControls() {
  const totalPlaces = String(DESTINATIONS.length);
  const navCount = byId("nav-explore-count");
  const quickCount = byId("quick-explore-count");
  if (navCount) navCount.textContent = totalPlaces;
  if (quickCount) quickCount.textContent = totalPlaces;
  const countries = [...new Set(DESTINATIONS.map((place) => place.country))].sort((a, b) => a.localeCompare(b));
  selectOptions(byId("country-filter"), countries, "Everywhere");
  selectOptions(byId("category-filter"), DESTINATION_CATEGORIES, "All experiences");
  selectOptions(document.querySelector('#activity-form select[name="category"]'), ACTIVITY_CATEGORIES, "Choose a category");
  selectOptions(document.querySelector('#expense-form select[name="category"]'), EXPENSE_CATEGORIES, "Choose a category");
  selectOptions(document.querySelector('#packing-form select[name="category"]'), PACKING_CATEGORIES, "Choose a category");
}

function syncTripSelectors() {
  for (const id of ["itinerary-trip-select", "budget-trip-select", "packing-trip-select", "journal-trip-select"]) {
    const select = byId(id);
    const previous = select.value;
    const allowAll = id === "journal-trip-select";
    select.innerHTML = `${allowAll ? '<option value="all">All trips</option>' : ""}${state.trips.map((trip) => `<option value="${escapeHTML(trip.id)}">${escapeHTML(trip.name)}</option>`).join("")}`;
    if (!state.trips.length) select.innerHTML = `<option value="">Create a trip first</option>`;
    else if (state.trips.some((trip) => trip.id === previous)) select.value = previous;
    else select.value = allowAll ? "all" : state.trips[0].id;
  }
}

function renderStat(label, value, note, icon) {
  return `<article class="stat-card"><div class="stat-top"><span>${escapeHTML(label)}</span><span class="stat-icon" aria-hidden="true">${icon}</span></div><strong>${escapeHTML(value)}</strong><small>${escapeHTML(note)}</small></article>`;
}

function renderDashboard() {
  const stats = getDashboardStats(state);
  byId("dashboard-stats").innerHTML = [
    renderStat("Total trips", stats.totalTrips, "Every idea you’ve kept", "◷"),
    renderStat("Upcoming", stats.upcomingTrips, "Places still ahead", "↗"),
    renderStat("Completed", stats.completedTrips, "Stories already lived", "✓"),
    renderStat("Saved places", stats.savedDestinations, "For a day just like this", "♡"),
    renderStat("Estimated spend", money(stats.totalEstimate), "Across your trip plans", "◌"),
  ].join("");
  byId("nav-trip-count").textContent = String(state.trips.length);

  const upcoming = state.trips.filter((trip) => getTripStatus(trip) === "upcoming")
    .sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 3);
  byId("dashboard-upcoming").innerHTML = upcoming.length ? upcoming.map((trip) => `<article class="upcoming-row"><span class="upcoming-date"><strong>${escapeHTML(dateLabel(trip.startDate, { month: "short", day: "numeric" }))}</strong><small>${calculateTripDuration(trip.startDate, trip.endDate)} days</small></span><div class="upcoming-details"><strong>${escapeHTML(trip.name)}</strong><span>${escapeHTML(tripDestinationNames(trip).join(" · "))}</span></div><button class="round-arrow" type="button" data-action="edit-trip" data-id="${escapeHTML(trip.id)}" aria-label="Edit ${escapeHTML(trip.name)}">↗</button></article>`).join("") : `<div class="mini-empty"><span>✳</span><p>No trips on the horizon yet.</p><button class="text-button" data-action="new-trip" type="button">Plan the first one ↗</button></div>`;

  const featured = [...DESTINATIONS].sort((a, b) => b.popularity - a.popularity).slice(0, 3);
  byId("featured-grid").innerHTML = featured.map((place) => `<article class="featured-card" data-destination="${escapeHTML(place.id)}"><div class="featured-image" style="background-image:url('${place.image}')"><span class="trending-badge">TRENDING · ${place.popularity}</span><button class="featured-save" type="button" data-favorite="${place.id}" aria-label="${state.favorites.includes(place.id) ? "Remove" : "Save"} ${escapeHTML(place.name)}" aria-pressed="${state.favorites.includes(place.id)}">${state.favorites.includes(place.id) ? "♥" : "♡"}</button></div><button class="featured-open" type="button" data-destination="${place.id}"><span>${escapeHTML(place.country)} · ${escapeHTML(place.category)}</span><strong>${escapeHTML(place.name)}</strong><small>From ${money(convertCurrency(place.dailyUsd, "USD", state.settings.currency))} / day · est.</small></button></article>`).join("");

  const recent = stats.recent.slice(0, 3);
  byId("dashboard-recent").innerHTML = recent.length ? recent.map((entry) => `<article class="recent-row"><span class="journal-date-mark">${escapeHTML(dateLabel(entry.date, { month: "short", day: "numeric" }))}</span><div><strong>${escapeHTML(entry.title)}</strong><small>${escapeHTML(entry.tripName)}</small></div><button class="round-arrow" data-view="journal" type="button" aria-label="Open journal">↗</button></article>`).join("") : `<div class="mini-empty"><span>✎</span><p>Your travel moments will find a home here.</p><button class="text-button" data-view="journal" type="button">Open your journal ↗</button></div>`;

  const activities = state.trips.flatMap((trip) => trip.itinerary.map((item) => ({ ...item, tripId: trip.id, tripName: trip.name })))
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)).slice(0, 4);
  byId("dashboard-activities").innerHTML = activities.length ? activities.map((item) => `<article class="recent-row"><span class="journal-date-mark">${escapeHTML(dateLabel(item.date, { month: "short", day: "numeric" }))}</span><div><strong>${escapeHTML(item.name)}</strong><small>${escapeHTML(item.tripName)} · ${escapeHTML(item.category)}</small></div><button class="round-arrow" data-action="open-trip-view" data-id="${escapeHTML(item.tripId)}" data-view="itinerary" type="button" aria-label="Open ${escapeHTML(item.name)} itinerary">↗</button></article>`).join("") : `<div class="mini-empty"><span>◷</span><p>Your planned activities will show here.</p><button class="text-button" data-view="itinerary" type="button">Open an itinerary ↗</button></div>`;
}

function renderDestinationCard(place) {
  const saved = state.favorites.includes(place.id);
  const daily = convertCurrency(place.dailyUsd, "USD", state.settings.currency);
  return `<article class="destination-card" data-destination="${escapeHTML(place.id)}"><div class="destination-photo" style="background-image:url('${place.image}')"><span class="destination-category">${escapeHTML(place.category)}</span><button class="favorite-button${saved ? " is-saved" : ""}" type="button" data-favorite="${escapeHTML(place.id)}" aria-label="${saved ? "Remove" : "Save"} ${escapeHTML(place.name)}" aria-pressed="${saved}">${saved ? "♥" : "♡"}</button><span class="popularity">↗ ${place.popularity}</span></div><div class="destination-info"><div><span class="destination-country">${escapeHTML(place.country)} · ${escapeHTML(place.continent)}</span><h2>${escapeHTML(place.name)}</h2><p>${escapeHTML(place.description)}</p><span class="daily-budget">${money(daily)} <small>/ person · day · est.</small></span></div><button class="destination-open" type="button" data-destination="${escapeHTML(place.id)}" aria-label="View ${escapeHTML(place.name)} details">↗</button></div></article>`;
}

function renderExplore() {
  const filters = {
    query: byId("destination-search").value,
    country: byId("country-filter").value,
    budget: byId("budget-filter").value,
    category: byId("category-filter").value,
    sort: byId("sort-filter").value,
  };
  let places = filterAndSortDestinations(DESTINATIONS, filters);
  if (onlyFavorites) places = places.filter((place) => state.favorites.includes(place.id));
  byId("favorite-count").textContent = String(state.favorites.length);
  byId("show-favorites").classList.toggle("is-selected", onlyFavorites);
  byId("destination-results").innerHTML = places.map(renderDestinationCard).join("");
  byId("destination-empty").hidden = places.length > 0;
}

function renderTrips() {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = state.trips.filter((trip) => getTripStatus(trip, today) === "upcoming");
  const completed = state.trips.filter((trip) => getTripStatus(trip, today) === "completed");
  byId("upcoming-count").textContent = String(upcoming.length);
  byId("completed-count").textContent = String(completed.length);
  document.querySelectorAll("[data-trip-status]").forEach((tab) => {
    const active = tab.dataset.tripStatus === tripStatusFilter;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  const shown = tripStatusFilter === "all" ? state.trips : tripStatusFilter === "completed" ? completed : upcoming;
  byId("trip-empty").hidden = shown.length > 0;
  byId("trip-list").innerHTML = shown.map((trip) => {
    const status = getTripStatus(trip, today);
    const destinationNames = tripDestinationNames(trip);
    const primary = destinationMap.get(trip.destinationIds[0]);
    const duration = calculateTripDuration(trip.startDate, trip.endDate);
    return `<article class="trip-card-full"><div class="trip-cover" style="background-image:url('${primary?.image || ""}')"><span class="trip-status status-${status}">${status}</span><span class="trip-duration">${duration} ${duration === 1 ? "day" : "days"}</span></div><div class="trip-card-body"><div class="trip-card-title"><div><span class="destination-country">${escapeHTML(dateRange(trip))}</span><h2>${escapeHTML(trip.name)}</h2><p>${escapeHTML(destinationNames.join(" · "))} · ${trip.travelers} ${trip.travelers === 1 ? "traveller" : "travellers"}</p></div><div class="trip-budget-mini"><small>TRIP BUDGET</small><strong>${tripMoney(trip.budget, trip)}</strong></div></div><div class="trip-card-footer"><button class="secondary-button small-button" type="button" data-action="edit-trip" data-id="${escapeHTML(trip.id)}">Edit trip</button><button class="quiet-button" type="button" data-action="open-trip-view" data-id="${escapeHTML(trip.id)}" data-view="itinerary">Itinerary</button><span class="spacer"></span><button class="quiet-button" type="button" data-action="duplicate-trip" data-id="${escapeHTML(trip.id)}">Duplicate</button><button class="danger-text-button" type="button" data-action="delete-trip" data-id="${escapeHTML(trip.id)}">Delete</button></div></div></article>`;
  }).join("");
}

function syncTripFormDestinations(selected = []) {
  byId("trip-destination-options").innerHTML = DESTINATIONS.map((place) => `<label class="destination-option"><input type="checkbox" name="destinationIds" value="${escapeHTML(place.id)}"${selected.includes(place.id) ? " checked" : ""} /><span>${escapeHTML(place.name)}<small>${escapeHTML(place.country)}</small></span></label>`).join("");
}

function openTripDialog(trip = null) {
  const form = byId("trip-form");
  form.reset();
  form.elements.id.value = trip?.id || "";
  form.elements.name.value = trip?.name || state.draft.name || "";
  form.elements.startDate.value = trip?.startDate || state.draft.startDate || "";
  form.elements.endDate.value = trip?.endDate || state.draft.endDate || "";
  form.elements.travelers.value = trip?.travelers || state.draft.travelers || 1;
  form.elements.budget.value = trip?.budget ?? state.draft.budget ?? 0;
  syncTripFormDestinations(trip?.destinationIds || []);
  byId("trip-dialog-heading").textContent = trip ? "Edit your trip" : "Plan a trip";
  byId("trip-form-error").textContent = "";
  byId("trip-dialog").showModal();
}

function deleteTrip(trip) {
  if (!window.confirm(`Delete “${trip.name}” and its itinerary, budget, checklist and journal entries?`)) return;
  const photoIds = trip.journal.map((entry) => entry.photoId).filter(Boolean);
  state.trips = state.trips.filter((item) => item.id !== trip.id);
  persist("Trip deleted.");
  photoIds.forEach((id) => deleteJournalPhoto(id).catch(() => {}));
  renderAll();
}

function renderItinerary() {
  syncTripSelectors();
  const trip = getSelectedTrip("itinerary-trip-select");
  const host = byId("itinerary-content");
  if (!trip) { host.innerHTML = emptyModule("Create a trip before building an itinerary.", "new-trip"); return; }
  const duration = calculateTripDuration(trip.startDate, trip.endDate);
  const dates = Array.from({ length: Math.min(duration, 366) }, (_, index) => {
    return new Date(Date.parse(`${trip.startDate}T00:00:00Z`) + index * 86400000).toISOString().slice(0, 10);
  });
  const grouped = new Map(dates.map((date) => [date, trip.itinerary.filter((item) => item.date === date)]));
  const daysHtml = dates.map((date, index) => {
    const activities = grouped.get(date);
    const dailyTotal = activities.reduce((sum, item) => sum + Number(item.cost || 0), 0);
    return `<section class="day-card"><div class="day-heading"><div><span class="day-kicker">DAY ${String(index + 1).padStart(2, "0")}</span><h2>${escapeHTML(dateLabel(date, { weekday: "long", month: "long", day: "numeric" }))}</h2></div><span class="day-total">${tripMoney(dailyTotal, trip)} <small>estimated</small></span></div>${activities.length ? activities.map((item, itemIndex) => `<article class="activity-row"><span class="activity-time">${escapeHTML(item.time || "Anytime")}</span><div class="activity-main"><div><span class="activity-category">${escapeHTML(item.category)}</span><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(item.description || item.location || "Leave a little room around this one.")}</p>${item.location ? `<small class="activity-location">⌖ ${escapeHTML(item.location)}</small>` : ""}</div><strong>${tripMoney(item.cost, trip)}</strong></div><div class="activity-actions"><button class="icon-mini" type="button" data-action="move-activity" data-id="${escapeHTML(item.id)}" data-direction="up" aria-label="Move ${escapeHTML(item.name)} earlier"${itemIndex === 0 ? " disabled" : ""}>↑</button><button class="icon-mini" type="button" data-action="move-activity" data-id="${escapeHTML(item.id)}" data-direction="down" aria-label="Move ${escapeHTML(item.name)} later"${itemIndex === activities.length - 1 ? " disabled" : ""}>↓</button><button class="quiet-button" type="button" data-action="edit-activity" data-id="${escapeHTML(item.id)}">Edit</button><button class="danger-text-button" type="button" data-action="delete-activity" data-id="${escapeHTML(item.id)}">Delete</button></div></article>`).join("") : `<div class="day-empty">A day with breathing room. Add a plan when you’re ready.</div>`}<button class="add-inline" type="button" data-action="new-activity" data-date="${date}">＋ Add an activity</button></section>`;
  }).join("");
  host.innerHTML = `<div class="itinerary-summary surface"><div><span class="eyebrow-small">${escapeHTML(tripDestinationNames(trip).join(" · "))}</span><h2>${escapeHTML(trip.name)}</h2><p>${escapeHTML(dateRange(trip))} · ${duration} days · ${trip.travelers} travellers</p></div><div class="itinerary-actions"><button class="secondary-button" data-action="edit-trip" data-id="${escapeHTML(trip.id)}" type="button">Trip details</button><button class="primary-button" data-action="new-activity" type="button">＋ Add activity</button></div></div><div class="day-list">${daysHtml}</div>`;
}

function emptyModule(message, action) {
  return `<div class="empty-state module-empty"><span class="empty-illustration">✳</span><h2>Start with a trip</h2><p>${escapeHTML(message)}</p><button class="primary-button" type="button" data-action="${action}">Create a trip <span>↗</span></button></div>`;
}

function renderBudget() {
  syncTripSelectors();
  const trip = getSelectedTrip("budget-trip-select");
  const host = byId("budget-content");
  if (!trip) { host.innerHTML = emptyModule("Your trip budget and expenses will live here.", "new-trip"); return; }
  const summary = calculateBudgetSummary(trip);
  const spent = summary.hasActual ? summary.actual : summary.estimated;
  const percent = summary.budget ? Math.min(100, Math.round(spent / summary.budget * 100)) : 0;
  const chart = EXPENSE_CATEGORIES.map((category) => {
    const values = summary.byCategory[category];
    const amount = values.actualCount ? values.actual : values.estimated;
    const width = summary.budget ? Math.min(100, amount / summary.budget * 100) : 0;
    return `<div class="budget-category-row"><div><span>${escapeHTML(category)}</span><strong>${tripMoney(amount, trip)}</strong></div><div class="bar-track"><span style="width:${width}%"></span></div><small>${values.actualCount ? "Actual" : "Estimated"}</small></div>`;
  }).join("");
  host.innerHTML = `<div class="budget-overview"><section class="surface budget-main-card"><div class="surface-heading"><div><span class="eyebrow-small">${escapeHTML(trip.name.toUpperCase())}</span><h2>Your trip budget</h2></div><button class="secondary-button small-button" type="button" data-action="edit-trip" data-id="${escapeHTML(trip.id)}">Edit budget</button></div><div class="budget-numbers"><div><small>SET BUDGET</small><strong>${tripMoney(summary.budget, trip)}</strong></div><div><small>${summary.hasActual ? "ACTUAL SPEND" : "ESTIMATED SPEND"}</small><strong>${tripMoney(spent, trip)}</strong></div><div><small>LEFT TO PLAN</small><strong class="${summary.budget - spent < 0 ? "negative" : "positive"}">${tripMoney(summary.budget - spent, trip)}</strong></div></div><div class="budget-progress"><div><span>${percent}% of budget planned</span><span>${tripMoney(summary.budget, trip)} total</span></div><div class="bar-track large"><span style="width:${percent}%"></span></div></div>${summary.warning ? `<p class="budget-warning" role="status">⚠ You’re approaching or over this trip’s budget.</p>` : ""}<p class="rate-footnote">Converted to ${state.settings.currency} with fixed example rates; not live.</p></section><section class="surface category-breakdown"><div class="surface-heading"><div><span class="eyebrow-small">WHERE IT GOES</span><h2>By category</h2></div></div>${chart}</section></div><section class="surface expense-surface"><div class="surface-heading"><div><span class="eyebrow-small">ESTIMATES & ACTUALS</span><h2>Every expense, in view</h2></div><button class="primary-button" data-action="new-expense" type="button">＋ Add expense</button></div><div class="expense-list">${trip.expenses.length ? trip.expenses.map((expense) => `<article class="expense-row"><span class="expense-icon">${categoryIcon(expense.category)}</span><div class="expense-main"><strong>${escapeHTML(expense.name)}</strong><small>${escapeHTML(expense.category)}${expense.date ? ` · ${escapeHTML(dateLabel(expense.date))}` : ""}</small></div><div class="expense-value"><small>EST. ${tripMoney(expense.estimated, trip)}</small><strong>${expense.actual == null ? "—" : tripMoney(expense.actual, trip)}</strong></div><div class="row-actions"><button class="quiet-button" type="button" data-action="edit-expense" data-id="${escapeHTML(expense.id)}">Edit</button><button class="danger-text-button" type="button" data-action="delete-expense" data-id="${escapeHTML(expense.id)}">Delete</button></div></article>`).join("") : `<div class="day-empty">No expenses yet. Add estimates now, then fill in actuals as you go.</div>`}</div></section>`;
}

function categoryIcon(category) {
  return ({ "Flights and transportation": "↗", Accommodation: "⌂", Food: "✳", Activities: "◉", Shopping: "◇", Other: "＋" })[category] || "＋";
}

function renderPacking() {
  syncTripSelectors();
  const trip = getSelectedTrip("packing-trip-select");
  const host = byId("packing-content");
  if (!trip) { host.innerHTML = emptyModule("Make a trip to start collecting your essentials.", "new-trip"); return; }
  const progress = packingProgress(trip.packing);
  const categories = [...PACKING_CATEGORIES.filter((category) => category !== "Custom"), ...new Set(trip.packing.map((item) => item.category).filter((category) => !PACKING_CATEGORIES.includes(category)))];
  const groups = categories.map((category) => ({ category, items: trip.packing.filter((item) => item.category === category) })).filter((group) => group.items.length);
  host.innerHTML = `<section class="surface packing-progress-card"><div><span class="eyebrow-small">${escapeHTML(trip.name.toUpperCase())}</span><h2>Everything you need, nothing you don’t.</h2><p>${progress.packed} of ${progress.total} packed</p></div><div class="progress-ring" style="--progress:${progress.percentage}%"><strong>${progress.percentage}%</strong></div></section><div class="packing-toolbar"><p>Keep a light list. Add the one thing you always forget.</p><button class="primary-button" data-action="new-packing" type="button">＋ Add an item</button></div><div class="packing-grid">${groups.length ? groups.map((group) => `<section class="surface packing-group"><div class="packing-group-heading"><h2>${escapeHTML(group.category)}</h2><span>${group.items.filter((item) => item.packed).length}/${group.items.length}</span></div>${group.items.map((item) => `<article class="packing-row${item.packed ? " is-packed" : ""}"><label class="packing-check"><input type="checkbox" data-pack-toggle="${escapeHTML(item.id)}"${item.packed ? " checked" : ""} /><span class="custom-check" aria-hidden="true">✓</span><span>${escapeHTML(item.name)}</span></label><div class="row-actions"><button class="quiet-button" type="button" data-action="edit-packing" data-id="${escapeHTML(item.id)}">Edit</button><button class="danger-text-button" type="button" data-action="delete-packing" data-id="${escapeHTML(item.id)}">Delete</button></div></article>`).join("")}</section>`).join("") : `<div class="empty-state module-empty"><span class="empty-illustration">▤</span><h2>Start with the essentials.</h2><p>Add your first item and build a list that works for you.</p></div>`}</div>`;
}

function clearPhotoUrls() {
  photoUrls.forEach((url) => URL.revokeObjectURL(url));
  photoUrls.clear();
}

async function renderJournal() {
  syncTripSelectors();
  const token = ++journalRenderToken;
  clearPhotoUrls();
  const tripId = byId("journal-trip-select").value;
  const trips = tripId === "all" ? state.trips : state.trips.filter((trip) => trip.id === tripId);
  const entries = trips.flatMap((trip) => trip.journal.map((entry) => ({ ...entry, tripName: trip.name, tripId: trip.id })))
    .sort((a, b) => b.date.localeCompare(a.date));
  byId("journal-empty").hidden = entries.length > 0;
  byId("journal-list").innerHTML = entries.map((entry) => `<article class="journal-card" data-journal-card="${escapeHTML(entry.id)}"><div class="journal-photo" data-journal-photo="${escapeHTML(entry.id)}"><span>✳</span></div><div class="journal-card-body"><div class="journal-card-meta"><span>${escapeHTML(dateLabel(entry.date))}</span><span>${escapeHTML(entry.tripName)}</span></div><h2>${escapeHTML(entry.title)}</h2><p>${escapeHTML(entry.body)}</p><div class="journal-card-footer"><span>${escapeHTML(destinationMap.get(entry.destinationId)?.name || "Travel notes")}</span><div class="row-actions"><button class="quiet-button" type="button" data-action="edit-journal" data-id="${escapeHTML(entry.id)}" data-trip="${escapeHTML(entry.tripId)}">Edit</button><button class="danger-text-button" type="button" data-action="delete-journal" data-id="${escapeHTML(entry.id)}" data-trip="${escapeHTML(entry.tripId)}">Delete</button></div></div></div></article>`).join("");
  for (const entry of entries.filter((item) => item.photoId)) {
    try {
      const blob = await getJournalPhoto(entry.photoId);
      if (!blob || token !== journalRenderToken) continue;
      const url = URL.createObjectURL(blob);
      photoUrls.add(url);
      const target = document.querySelector(`[data-journal-photo="${CSS.escape(entry.id)}"]`);
      if (target) target.innerHTML = `<img src="${url}" alt="Photo from ${escapeHTML(entry.title)}" loading="lazy" /><span class="photo-tag">ON THE ROAD</span>`;
      else URL.revokeObjectURL(url);
    } catch {
      const target = document.querySelector(`[data-journal-photo="${CSS.escape(entry.id)}"]`);
      if (target) target.innerHTML = `<span>Photo unavailable</span>`;
    }
  }
}

function renderAll() {
  document.documentElement.dataset.theme = state.settings.theme;
  byId("settings-currency").value = state.settings.currency;
  byId("settings-distance").value = state.settings.distance;
  updateThemeButtons();
  renderDashboard();
  renderExplore();
  renderTrips();
  renderItinerary();
  renderBudget();
  renderPacking();
  renderJournal();
}

function updateThemeButtons() {
  const dark = state.settings.theme === "dark";
  byId("theme-toggle").setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  byId("theme-toggle").title = dark ? "Switch to light theme" : "Switch to dark theme";
  byId("theme-toggle").innerHTML = `<span aria-hidden="true">${dark ? "☀" : "☾"}</span>`;
  byId("settings-theme-toggle").textContent = dark ? "Dark mode" : "Light mode";
  byId("settings-theme-toggle").setAttribute("aria-pressed", String(dark));
}

function openDestination(place) {
  const saved = state.favorites.includes(place.id);
  const daily = convertCurrency(place.dailyUsd, "USD", state.settings.currency);
  byId("destination-detail").innerHTML = `<div class="destination-detail-hero" style="background-image:url('${place.image}')"><span class="destination-category">${escapeHTML(place.category)}</span></div><div class="destination-detail-body"><span class="destination-country">${escapeHTML(place.country)} · ${escapeHTML(place.continent)}</span><h2 id="destination-detail-heading">${escapeHTML(place.name)}</h2><p class="detail-description">${escapeHTML(place.description)}</p><div class="detail-facts"><div><small>POPULARITY</small><strong>${place.popularity} / 100</strong></div><div><small>DAILY BUDGET · EST.</small><strong>${money(daily)}</strong></div><div><small>BUDGET STYLE</small><strong>${escapeHTML(place.budget)}</strong></div></div><section class="attraction-section"><h3>A few places to start</h3><ul>${place.attractions.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul></section><p class="estimate-note">Prices are illustrative USD planning estimates, converted with fixed example rates. They are not live prices or exchange rates.</p><div class="dialog-actions"><button class="secondary-button" type="button" data-favorite="${escapeHTML(place.id)}" aria-pressed="${saved}">${saved ? "♥ Saved" : "♡ Save place"}</button><button class="primary-button" type="button" data-action="add-place-to-trip" data-id="${escapeHTML(place.id)}">Add to a trip <span>↗</span></button></div></div>`;
  byId("destination-dialog").showModal();
}

function openActivityDialog(trip, activity = null, date = "") {
  const form = byId("activity-form");
  form.reset();
  form.elements.id.value = activity?.id || "";
  form.elements.name.value = activity?.name || "";
  form.elements.description.value = activity?.description || "";
  form.elements.location.value = activity?.location || "";
  form.elements.date.value = activity?.date || date || trip.startDate;
  form.elements.date.min = trip.startDate;
  form.elements.date.max = trip.endDate;
  form.elements.time.value = activity?.time || "";
  form.elements.cost.value = activity?.cost ?? 0;
  form.elements.category.value = activity?.category || "Sightseeing";
  byId("activity-form-error").textContent = "";
  byId("activity-dialog-heading").textContent = activity ? "Edit activity" : "Add an activity";
  byId("activity-dialog").showModal();
}

function openExpenseDialog(trip, expense = null) {
  const form = byId("expense-form");
  form.reset();
  form.elements.id.value = expense?.id || "";
  form.elements.name.value = expense?.name || "";
  form.elements.category.value = expense?.category || "Flights and transportation";
  form.elements.date.value = expense?.date || "";
  form.elements.estimated.value = expense?.estimated ?? 0;
  form.elements.actual.value = expense?.actual ?? "";
  byId("expense-form-error").textContent = "";
  byId("expense-dialog-heading").textContent = expense ? "Edit expense" : "Add an expense";
  byId("expense-dialog").showModal();
}

function openPackingDialog(trip, item = null) {
  const form = byId("packing-form");
  form.reset();
  form.elements.id.value = item?.id || "";
  form.elements.name.value = item?.name || "";
  const isCustom = item && !PACKING_CATEGORIES.includes(item.category);
  form.elements.category.value = isCustom ? "Custom" : item?.category || "Essentials";
  form.elements.customCategory.value = isCustom ? item.category : "";
  form.querySelector("[data-custom-packing-field]").hidden = !isCustom;
  byId("packing-form-error").textContent = "";
  byId("packing-dialog-heading").textContent = item ? "Edit packing item" : "Add to packing list";
  byId("packing-dialog").showModal();
}

function openJournalDialog(trip, entry = null) {
  const form = byId("journal-form");
  form.reset();
  form.elements.id.value = entry?.id || "";
  form.elements.photoId.value = entry?.photoId || "";
  form.elements.title.value = entry?.title || "";
  form.elements.date.value = entry?.date || new Date().toISOString().slice(0, 10);
  form.elements.body.value = entry?.body || "";
  selectOptions(form.elements.destinationId, DESTINATIONS.map((place) => place.id), "Choose a destination", entry?.destinationId || trip.destinationIds[0] || "");
  [...form.elements.destinationId.options].forEach((option) => { if (option.value) option.textContent = destinationMap.get(option.value)?.name || option.value; });
  form.elements.photo.value = "";
  byId("journal-photo-status").textContent = entry?.photoId ? "An existing photo is attached. Choose a new image to replace it." : "Photos are compressed and stored separately from text.";
  byId("journal-form-error").textContent = "";
  byId("journal-dialog-heading").textContent = entry ? "Edit journal entry" : "New journal entry";
  byId("journal-dialog").showModal();
}

function openNewJournal() {
  if (!state.trips.length) return showToast("Create a trip first, then attach journal moments to it.");
  const trip = getSelectedTrip("journal-trip-select") || state.trips[0];
  openJournalDialog(trip);
}

function moveActivity(trip, activityId, direction) {
  const activity = trip.itinerary.find((item) => item.id === activityId);
  if (!activity) return;
  const sameDay = trip.itinerary.filter((item) => item.date === activity.date);
  const position = sameDay.findIndex((item) => item.id === activityId);
  const target = sameDay[position + (direction === "up" ? -1 : 1)];
  if (!target) return;
  const first = trip.itinerary.findIndex((item) => item.id === activity.id);
  const second = trip.itinerary.findIndex((item) => item.id === target.id);
  [trip.itinerary[first], trip.itinerary[second]] = [trip.itinerary[second], trip.itinerary[first]];
  persist();
  renderItinerary();
}

function exportJson() {
  const blob = new Blob([exportBackup(state)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `elsewhere-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("Your Elsewhere backup is ready.", "success");
}

async function importJson(file) {
  if (!file) return;
  if (!window.confirm("Importing replaces the current Elsewhere workspace. Continue?")) return;
  try {
    const imported = parseBackup(await file.text(), destinationIds);
    state = imported;
    persist("Backup imported.");
    renderAll();
  } catch (error) {
    showToast(error.message || "Could not import that backup.", "error");
  } finally {
    byId("import-file").value = "";
  }
}

function toggleFavorite(id) {
  if (!destinationIds.has(id)) return;
  state.favorites = state.favorites.includes(id) ? state.favorites.filter((favorite) => favorite !== id) : [...state.favorites, id];
  persist();
  renderDashboard();
  renderExplore();
}

function handleAction(button) {
  const action = button.dataset.action;
  const selectorId = action?.includes("expense") ? "budget-trip-select" : action?.includes("packing") ? "packing-trip-select" : "itinerary-trip-select";
  const trip = button.dataset.id ? getTrip(button.dataset.id) : getSelectedTrip(selectorId);
  if (action === "new-trip") return openTripDialog();
  if (action === "edit-trip" && trip) return openTripDialog(trip);
  if (action === "delete-trip" && trip) return deleteTrip(trip);
  if (action === "duplicate-trip" && trip) {
    const copy = duplicateTrip(trip);
    state.trips.push(copy);
    persist("Trip duplicated.");
    renderAll();
    switchView("trips");
    return;
  }
  if (action === "open-trip-view" && trip) {
    byId("itinerary-trip-select").value = trip.id;
    switchView(button.dataset.view || "itinerary");
    renderItinerary();
    return;
  }
  if (action === "new-activity" && trip) return openActivityDialog(trip, null, button.dataset.date || "");
  if (action === "edit-activity" && trip) return openActivityDialog(trip, trip.itinerary.find((item) => item.id === button.dataset.id));
  if (action === "delete-activity" && trip) {
    trip.itinerary = trip.itinerary.filter((item) => item.id !== button.dataset.id);
    persist("Activity removed."); renderItinerary(); return;
  }
  if (action === "move-activity" && trip) return moveActivity(trip, button.dataset.id, button.dataset.direction);
  if (action === "new-expense") return trip ? openExpenseDialog(trip) : showToast("Create a trip before adding expenses.");
  if (action === "edit-expense" && trip) return openExpenseDialog(trip, trip.expenses.find((item) => item.id === button.dataset.id));
  if (action === "delete-expense" && trip) {
    trip.expenses = trip.expenses.filter((item) => item.id !== button.dataset.id);
    persist("Expense removed."); renderBudget(); return;
  }
  if (action === "new-packing") return trip ? openPackingDialog(trip) : showToast("Create a trip before packing for it.");
  if (action === "edit-packing" && trip) return openPackingDialog(trip, trip.packing.find((item) => item.id === button.dataset.id));
  if (action === "delete-packing" && trip) {
    trip.packing = trip.packing.filter((item) => item.id !== button.dataset.id);
    persist("Packing item removed."); renderPacking(); return;
  }
  if (action === "new-journal") return openNewJournal();
  if (action === "edit-journal") {
    const entryTrip = getTrip(button.dataset.trip);
    if (entryTrip) openJournalDialog(entryTrip, entryTrip.journal.find((entry) => entry.id === button.dataset.id));
    return;
  }
  if (action === "delete-journal") {
    const entryTrip = getTrip(button.dataset.trip);
    const entry = entryTrip?.journal.find((item) => item.id === button.dataset.id);
    if (!entryTrip || !entry) return;
    if (!window.confirm(`Delete “${entry.title}”?`)) return;
    entryTrip.journal = entryTrip.journal.filter((item) => item.id !== entry.id);
    if (entry.photoId) deleteJournalPhoto(entry.photoId).catch(() => {});
    persist("Journal entry deleted."); renderJournal(); renderDashboard();
  }
  if (action === "add-place-to-trip") {
    const destinationId = button.dataset.id;
    byId("destination-dialog").close();
    if (state.trips.length) {
      const selectedTrip = getTrip(byId("itinerary-trip-select").value) || state.trips[0];
      if (!selectedTrip.destinationIds.includes(destinationId)) selectedTrip.destinationIds.push(destinationId);
      persist("Destination added to your trip."); renderAll();
    } else {
      state.draft = { ...state.draft, name: "A getaway away", startDate: "", endDate: "" };
      openTripDialog();
      const checkbox = byId("trip-destination-options").querySelector(`[value="${CSS.escape(destinationId)}"]`);
      if (checkbox) checkbox.checked = true;
    }
  }
}

function bindEvents() {
  document.body.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    if (action) { handleAction(action); return; }
    const view = event.target.closest("button[data-view], a[data-view-link]");
    if (view) { event.preventDefault(); switchView(view.dataset.view || view.dataset.viewLink); return; }
    const favorite = event.target.closest("[data-favorite]");
    if (favorite) {
      event.stopPropagation();
      toggleFavorite(favorite.dataset.favorite);
      if (byId("destination-dialog").open) openDestination(destinationMap.get(favorite.dataset.favorite));
      return;
    }
    const destinationButton = event.target.closest("[data-destination]");
    if (destinationButton) { const place = destinationMap.get(destinationButton.dataset.destination); if (place) openDestination(place); return; }
  });

  document.querySelectorAll("[data-close-dialog]").forEach((button) => {
    button.addEventListener("click", () => button.closest("dialog")?.close());
  });
  document.querySelectorAll("dialog").forEach((dialog) => dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); }));
  byId("mobile-view-select").addEventListener("change", (event) => switchView(event.target.value));
  byId("profile-chip").addEventListener("click", () => switchView("settings"));
  byId("theme-toggle").addEventListener("click", toggleTheme);
  byId("settings-theme-toggle").addEventListener("click", toggleTheme);
  byId("settings-currency").addEventListener("change", (event) => { state.settings.currency = event.target.value; persist(); renderAll(); });
  byId("settings-distance").addEventListener("change", (event) => { state.settings.distance = event.target.value; persist(); showToast("Distance preference saved.", "success"); });
  byId("hero-search-form").addEventListener("submit", (event) => { event.preventDefault(); byId("destination-search").value = byId("hero-search").value; switchView("explore"); renderExplore(); });
  ["destination-search", "country-filter", "budget-filter", "category-filter", "sort-filter"].forEach((id) => byId(id).addEventListener(id === "destination-search" ? "input" : "change", renderExplore));
  byId("show-favorites").addEventListener("click", () => { onlyFavorites = !onlyFavorites; renderExplore(); });
  byId("clear-destination-filters").addEventListener("click", () => { byId("destination-search").value = ""; byId("country-filter").value = ""; byId("budget-filter").value = ""; byId("category-filter").value = ""; onlyFavorites = false; renderExplore(); });
  document.querySelectorAll("[data-trip-status]").forEach((tab) => tab.addEventListener("click", () => { tripStatusFilter = tab.dataset.tripStatus; renderTrips(); }));
  for (const id of ["itinerary-trip-select", "budget-trip-select", "packing-trip-select", "journal-trip-select"]) byId(id).addEventListener("change", () => ({ "itinerary-trip-select": renderItinerary, "budget-trip-select": renderBudget, "packing-trip-select": renderPacking, "journal-trip-select": renderJournal })[id]());

  byId("trip-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const id = form.elements.id.value;
    const existing = getTrip(id);
    const selected = [...form.querySelectorAll('input[name="destinationIds"]:checked')].map((input) => input.value);
    const result = createTrip({ id, name: form.elements.name.value, startDate: form.elements.startDate.value, endDate: form.elements.endDate.value, travelers: form.elements.travelers.value, budget: form.elements.budget.value, currency: existing?.currency || state.settings.currency, destinationIds: selected }, destinationIds);
    if (!result.ok) { byId("trip-form-error").textContent = Object.values(result.errors)[0]; return; }
    if (existing) Object.assign(existing, result.trip, { createdAt: existing.createdAt, itinerary: existing.itinerary, expenses: existing.expenses, packing: existing.packing, journal: existing.journal });
    else state.trips.push(result.trip);
    state.draft = { name: "", start: "", end: "", startDate: "", endDate: "", travelers: 1, budget: 0 };
    persist(existing ? "Trip updated." : "Trip created.");
    byId("trip-dialog").close();
    renderAll();
    if (!existing) switchView("trips");
  });

  byId("activity-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const trip = getSelectedTrip("itinerary-trip-select");
    if (!trip) return;
    const form = event.currentTarget;
    const result = validateActivityInput({ name: form.elements.name.value, description: form.elements.description.value, location: form.elements.location.value, date: form.elements.date.value, time: form.elements.time.value, cost: form.elements.cost.value, category: form.elements.category.value }, trip);
    if (!result.ok) { byId("activity-form-error").textContent = Object.values(result.errors)[0]; return; }
    const existing = trip.itinerary.find((item) => item.id === form.elements.id.value);
    if (existing) Object.assign(existing, result.value);
    else trip.itinerary.push({ id: createId("activity"), ...result.value });
    persist(existing ? "Activity updated." : "Activity added."); byId("activity-dialog").close(); renderItinerary();
  });

  byId("expense-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const trip = getSelectedTrip("budget-trip-select");
    if (!trip) return;
    const form = event.currentTarget;
    const result = validateExpenseInput({ name: form.elements.name.value, category: form.elements.category.value, date: form.elements.date.value, estimated: form.elements.estimated.value, actual: form.elements.actual.value });
    if (!result.ok) { byId("expense-form-error").textContent = Object.values(result.errors)[0]; return; }
    const existing = trip.expenses.find((item) => item.id === form.elements.id.value);
    if (existing) Object.assign(existing, result.value);
    else trip.expenses.push({ id: createId("expense"), ...result.value });
    persist(existing ? "Expense updated." : "Expense added."); byId("expense-dialog").close(); renderBudget(); renderDashboard();
  });

  byId("packing-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const trip = getSelectedTrip("packing-trip-select");
    if (!trip) return;
    const form = event.currentTarget;
    const result = validatePackingItem({ name: form.elements.name.value, category: form.elements.category.value, customCategory: form.elements.customCategory.value });
    if (!result.ok) { byId("packing-form-error").textContent = Object.values(result.errors)[0]; return; }
    const existing = trip.packing.find((item) => item.id === form.elements.id.value);
    if (existing) Object.assign(existing, result.value);
    else trip.packing.push({ id: createId("packing"), ...result.value });
    persist(existing ? "Packing item updated." : "Packing item added."); byId("packing-dialog").close(); renderPacking();
  });
  byId("packing-form").elements.category.addEventListener("change", (event) => {
    const customField = byId("packing-form").querySelector("[data-custom-packing-field]");
    customField.hidden = event.target.value !== "Custom";
    if (!customField.hidden) customField.querySelector("input").focus();
  });

  byId("packing-content").addEventListener("change", (event) => {
    const checkbox = event.target.closest("[data-pack-toggle]");
    if (!checkbox) return;
    const trip = getSelectedTrip("packing-trip-select");
    const item = trip?.packing.find((entry) => entry.id === checkbox.dataset.packToggle);
    if (item) { item.packed = checkbox.checked; persist(); renderPacking(); }
  });

  byId("journal-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const id = form.elements.id.value;
    const activeTrip = getTrip(byId("journal-trip-select").value) || state.trips[0];
    if (!activeTrip) return;
    const existingTrip = state.trips.find((trip) => trip.journal.some((entry) => entry.id === id)) || activeTrip;
    let photoId = form.elements.photoId.value;
    const file = form.elements.photo.files?.[0];
    const result = validateJournalEntry({ title: form.elements.title.value, date: form.elements.date.value, destinationId: form.elements.destinationId.value, body: form.elements.body.value, photoId });
    if (!result.ok) { byId("journal-form-error").textContent = Object.values(result.errors)[0]; return; }
    if (file) {
      try { photoId = await saveJournalPhoto(file); byId("journal-photo-status").textContent = "Photo saved on this device."; }
      catch (error) { byId("journal-form-error").textContent = error.message; return; }
    }
    result.value.photoId = photoId;
    const existing = existingTrip.journal.find((entry) => entry.id === id);
    if (existing) Object.assign(existing, result.value);
    else existingTrip.journal.push({ id: createId("journal"), ...result.value, createdAt: new Date().toISOString() });
    if (file && existing?.photoId && existing.photoId !== photoId) deleteJournalPhoto(existing.photoId).catch(() => {});
    persist(existing ? "Journal entry updated." : "Journal entry saved."); byId("journal-dialog").close(); renderJournal(); renderDashboard();
  });

  byId("export-data").addEventListener("click", exportJson);
  byId("import-file").addEventListener("change", (event) => importJson(event.target.files?.[0]));
  byId("reset-data").addEventListener("click", () => {
    if (!window.confirm("This clears trips, favourites, expenses, checklists, journal text, and settings from this browser. Continue?")) return;
    const result = resetState();
    if (!result.ok) return showToast(result.error, "error");
    clearJournalPhotos().catch(() => showToast("Text data was cleared, but browser photo storage could not be reached.", "warning"));
    state = loadState(globalThis.localStorage, destinationIds).state;
    persist("Workspace cleared."); renderAll(); switchView("dashboard");
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
    if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && activeView === "explore") { event.preventDefault(); byId("destination-search").focus(); }
  });
}

function toggleTheme() {
  state.settings.theme = state.settings.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = state.settings.theme;
  updateThemeButtons();
  persist("Appearance preference saved.");
}

function initScenicBackdrop() {
  const backdrop = byId("entry-backdrop");
  const caption = byId("scenic-caption");
  const switcher = byId("scenic-switcher");
  if (!backdrop || !switcher) return;

  const scenes = {
    vernazza: {
      label: "⌖ Vernazza, Cinque Terre · Italy",
      image: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=2200&q=85",
      overlay: "linear-gradient(135deg, rgba(11, 93, 105, 0.36) 0%, rgba(21, 130, 128, 0.18) 38%, rgba(235, 126, 78, 0.24) 72%, rgba(244, 196, 107, 0.28) 100%)",
      position: "center 42%",
    },
    kyoto: {
      label: "⌖ Kyoto · Japan",
      image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=2200&q=85",
      overlay: "linear-gradient(135deg, rgba(122, 42, 62, 0.32) 0%, rgba(210, 104, 72, 0.18) 45%, rgba(244, 192, 120, 0.2) 100%)",
      position: "center 38%",
    },
    copenhagen: {
      label: "⌖ Nyhavn, Copenhagen · Denmark",
      image: "https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=2200&q=85",
      overlay: "linear-gradient(135deg, rgba(22, 92, 130, 0.3) 0%, rgba(228, 126, 86, 0.18) 55%, rgba(246, 204, 104, 0.22) 100%)",
      position: "center 48%",
    },
    "cape-town": {
      label: "⌖ Table Mountain, Cape Town · South Africa",
      image: "https://images.unsplash.com/photo-1580060839134-75a5edca2e99?auto=format&fit=crop&w=2200&q=85",
      overlay: "linear-gradient(135deg, rgba(14, 104, 114, 0.34) 0%, rgba(44, 148, 124, 0.18) 50%, rgba(240, 168, 96, 0.24) 100%)",
      position: "center 44%",
    },
  };

  const applyScene = (key) => {
    const safeKey = scenes[key] ? key : "vernazza";
    const scene = scenes[safeKey];
    backdrop.style.backgroundImage = `${scene.overlay}, url("${scene.image}")`;
    backdrop.style.backgroundPosition = scene.position;
    if (caption) caption.textContent = scene.label;
    switcher.querySelectorAll(".scenic-pill").forEach((btn) => {
      const active = btn.dataset.scenic === safeKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };

  let initial = "vernazza";
  try {
    const stored = globalThis.localStorage?.getItem("elsewhere:scenic:v1");
    if (stored && scenes[stored]) initial = stored;
  } catch {
    // ignore storage errors
  }
  applyScene(initial);

  switcher.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-scenic]");
    if (!btn) return;
    const key = btn.dataset.scenic;
    if (!scenes[key]) return;
    applyScene(key);
    try { globalThis.localStorage?.setItem("elsewhere:scenic:v1", key); } catch { /* ignore */ }
  });
}

document.body.dataset.view = activeView;
populateStaticControls();
initScenicBackdrop();
bindEvents();
renderAll();
if (storageWarning) showToast(storageWarning, "warning");
