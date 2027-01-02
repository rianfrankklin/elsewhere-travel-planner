import test from "node:test";
import assert from "node:assert/strict";
import { DESTINATIONS } from "../data.mjs";
import {
  calculateBudgetSummary, calculateTripDuration, convertCurrency, createTrip,
  duplicateTrip, filterAndSortDestinations, getDashboardStats, getTripStatus,
  packingProgress, validateActivityInput, validateExpenseInput,
  validateJournalEntry, validatePackingItem,
} from "../core.mjs";
import {
  MAX_BACKUP_BYTES, STORAGE_KEY, exportBackup, loadState, normalizeState,
  parseBackup, resetState, saveState,
} from "../storage.mjs";

const destinationIds = new Set(DESTINATIONS.map((place) => place.id));
const sampleInput = {
  name: "A week in Kyoto", startDate: "2030-04-02", endDate: "2030-04-08",
  travelers: "2", budget: "2400", currency: "USD", destinationIds: ["kyoto"],
};

function memoryStorage(seed = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key) => data.has(key) ? data.get(key) : null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

test("destination collection contains more than thirty complete, unique records", () => {
  assert.ok(DESTINATIONS.length >= 30);
  assert.equal(new Set(DESTINATIONS.map((place) => place.id)).size, DESTINATIONS.length);
  for (const place of DESTINATIONS) {
    assert.ok(place.name && place.country && place.description && place.image);
    assert.ok(place.dailyUsd > 0 && place.attractions.length >= 2);
  }
});

test("trip duration counts both dates and rejects invalid ranges", () => {
  assert.equal(calculateTripDuration("2030-04-02", "2030-04-08"), 7);
  assert.equal(calculateTripDuration("2030-04-09", "2030-04-08"), 0);
  assert.equal(calculateTripDuration("2030-02-30", "2030-03-02"), 0);
});

test("trip validation normalizes selections and checks date, traveller, budget and destination fields", () => {
  const created = createTrip(sampleInput, destinationIds, new Date("2029-01-01T00:00:00Z"));
  assert.equal(created.ok, true);
  assert.equal(created.trip.destinationIds.length, 1);
  assert.equal(created.trip.travelers, 2);
  assert.equal(created.trip.itinerary.length, 0);
  const invalid = createTrip({ ...sampleInput, endDate: "2030-04-01", travelers: "0", budget: "-2", destinationIds: ["unknown"] }, destinationIds);
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.endDate && invalid.errors.travelers && invalid.errors.budget && invalid.errors.destinationIds);
});

test("activity dates stay inside the trip window and activity input is cleaned", () => {
  const trip = createTrip(sampleInput, destinationIds).trip;
  const valid = validateActivityInput({ name: "  Temple walk  ", date: "2030-04-03", time: "09:30", cost: "20", category: "Sightseeing", description: "A morning visit" }, trip);
  assert.equal(valid.ok, true);
  assert.equal(valid.value.name, "Temple walk");
  const outside = validateActivityInput({ name: "Far away", date: "2030-04-09", cost: 0 }, trip);
  assert.equal(outside.ok, false);
  assert.match(outside.errors.date, /within the trip/);
});

test("budget summary separates estimates and actuals, categories, remaining balance and warning", () => {
  const trip = { budget: 1000, expenses: [
    { category: "Food", estimated: 300, actual: 250 },
    { category: "Accommodation", estimated: 600, actual: null },
  ] };
  const summary = calculateBudgetSummary(trip);
  assert.equal(summary.estimated, 900);
  assert.equal(summary.actual, 250);
  assert.equal(summary.estimatedRemaining, 100);
  assert.equal(summary.actualRemaining, 750);
  assert.equal(summary.byCategory.Food.actual, 250);
  assert.equal(summary.warning, true);
  const zeroActual = calculateBudgetSummary({ budget: 100, expenses: [{ category: "Food", estimated: 40, actual: 0 }] });
  assert.equal(zeroActual.hasActual, true);
  assert.equal(zeroActual.actual, 0);
  assert.equal(zeroActual.byCategory.Food.actualCount, 1);
  assert.equal(validateExpenseInput({ name: "Rail ticket", category: "Flights and transportation", estimated: "25", actual: "" }).value.actual, null);
});

test("fixed currency examples convert in both directions", () => {
  assert.equal(convertCurrency(100, "USD", "INR"), 8350);
  assert.equal(convertCurrency(92, "EUR", "USD"), 100);
  assert.equal(convertCurrency(10, "unknown", "USD"), 0);
});

test("destination search filters by query, country, category and budget and sorts", () => {
  assert.ok(filterAndSortDestinations(DESTINATIONS, { query: "kyoto" }).some((place) => place.id === "kyoto"));
  const japan = filterAndSortDestinations(DESTINATIONS, { country: "Japan" });
  assert.ok(japan.length >= 2 && japan.every((place) => place.country === "Japan"));
  const budget = filterAndSortDestinations(DESTINATIONS, { budget: "Budget", sort: "budget" });
  assert.ok(budget.length > 0 && budget.every((place) => place.budget === "Budget"));
  assert.deepEqual([...budget], [...budget].sort((a, b) => a.dailyUsd - b.dailyUsd || a.name.localeCompare(b.name)));
  const named = filterAndSortDestinations(DESTINATIONS, { sort: "name" });
  assert.deepEqual([...named], [...named].sort((a, b) => a.name.localeCompare(b.name)));
});

test("packing and journal validation clean text and report completion", () => {
  const item = validatePackingItem({ name: "Passport", category: "Documents" });
  assert.equal(item.ok, true);
  assert.deepEqual(packingProgress([{ packed: true }, { packed: false }]), { packed: 1, total: 2, percentage: 50 });
  const custom = validatePackingItem({ name: "Sun hat", category: "Custom", customCategory: "Beach kit" });
  assert.equal(custom.value.category, "Beach kit");
  assert.equal(validatePackingItem({ name: "Hat", category: "Custom", customCategory: "x" }).ok, false);
  assert.equal(validatePackingItem({ name: "Hat", category: "Custom", customCategory: "Custom" }).ok, false);
  assert.equal(validateJournalEntry({ title: "First light", date: "2030-04-02", destinationId: "kyoto", body: "Quiet streets before breakfast." }).ok, true);
  assert.equal(validateJournalEntry({ title: "x", date: "bad", body: "no" }).ok, false);
});

test("trip duplication gives trip and child records fresh IDs", () => {
  const trip = createTrip(sampleInput, destinationIds).trip;
  trip.itinerary.push({ id: "a1", name: "Walk" });
  const copy = duplicateTrip(trip, new Date("2029-01-02T00:00:00Z"));
  assert.notEqual(copy.id, trip.id);
  assert.notEqual(copy.itinerary[0].id, trip.itinerary[0].id);
  assert.match(copy.name, /copy$/);
});

test("trip status and dashboard include upcoming, completed, saved and estimated spend", () => {
  const first = createTrip(sampleInput, destinationIds).trip;
  first.expenses.push({ category: "Food", estimated: 125, actual: null });
  const past = { ...first, id: "past", name: "Past trip", startDate: "2020-01-01", endDate: "2020-01-02", expenses: [] };
  assert.equal(getTripStatus(past, "2029-01-01"), "completed");
  const stats = getDashboardStats({ trips: [first, past], favorites: ["kyoto"] }, "2029-01-01");
  assert.equal(stats.totalTrips, 2);
  assert.equal(stats.upcomingTrips, 1);
  assert.equal(stats.completedTrips, 1);
  assert.equal(stats.savedDestinations, 1);
  assert.equal(stats.totalEstimate, 125);
});

test("storage persists, migrates old keys, recovers corrupted data and resets", () => {
  const storage = memoryStorage();
  const state = createTrip(sampleInput, destinationIds).trip;
  const workspace = { version: 2, settings: { theme: "dark", currency: "INR", distance: "mi" }, favorites: ["kyoto"], trips: [state], draft: {} };
  assert.equal(saveState(workspace, storage).ok, true);
  const loaded = loadState(storage, destinationIds);
  assert.equal(loaded.state.trips.length, 1);
  assert.equal(loaded.state.settings.theme, "dark");
  assert.equal(loaded.state.settings.currency, "INR");

  const legacy = memoryStorage({ "elsewhere:saved:v1": JSON.stringify(["kyoto", "kyoto", "missing"]), "elsewhere:trip:v1": JSON.stringify({ title: "Old plan", departure: "2030-01-01", returnDate: "2030-01-05" }) });
  const migrated = loadState(legacy, destinationIds);
  assert.deepEqual(migrated.state.favorites, ["kyoto"]);
  assert.equal(migrated.state.draft.name, "Old plan");
  assert.ok(legacy.getItem(STORAGE_KEY));

  const damaged = memoryStorage({ [STORAGE_KEY]: "{broken" });
  assert.match(loadState(damaged, destinationIds).warning, /damaged/);
  assert.equal(resetState(storage).ok, true);
  assert.equal(storage.getItem(STORAGE_KEY), null);
});

test("backup export/import validates format, drops unknown destinations and removes duplicate records", () => {
  const source = { version: 2, settings: { theme: "dark", currency: "EUR", distance: "km" }, favorites: ["kyoto", "kyoto", "bad"], trips: [createTrip(sampleInput, destinationIds).trip], draft: {} };
  const imported = parseBackup(exportBackup(source), destinationIds);
  assert.equal(imported.trips.length, 1);
  assert.deepEqual(imported.favorites, ["kyoto"]);
  assert.equal(imported.settings.currency, "EUR");
  const duplicate = structuredClone(source);
  duplicate.trips[0].itinerary = [{ id: "same", name: "First", date: "2030-04-03" }, { id: "same", name: "Duplicate", date: "2030-04-04" }, { id: "outside", name: "Outside", date: "2030-04-09" }];
  const normalized = normalizeState(duplicate, destinationIds).trips[0].itinerary;
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].name, "Duplicate");
  assert.throws(() => parseBackup("{}", destinationIds), /not an Elsewhere/);
  assert.throws(() => parseBackup("{"), /valid JSON/);
  assert.throws(() => parseBackup("x".repeat(MAX_BACKUP_BYTES + 1), destinationIds), /5 MB/);
});
