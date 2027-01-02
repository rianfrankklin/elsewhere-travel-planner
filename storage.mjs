import { CURRENCIES, DISTANCES, cleanText, createInitialState, validDate } from "./core.mjs";

export const STORAGE_KEY = "elsewhere:travel-workspace:v2";
const LEGACY_KEYS = ["elsewhere:saved:v1", "elsewhere:trip:v1"];
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function normalizeChild(item, collection) {
  if (!isRecord(item) || typeof item.id !== "string") return null;
  const copy = { ...item, id: cleanText(item.id, 120) };
  if (collection === "itinerary") {
    copy.name = cleanText(item.name, 90);
    copy.description = cleanText(item.description, 500);
    copy.location = cleanText(item.location, 120);
    copy.date = validDate(item.date) ? item.date : "";
    copy.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(item.time || "") ? item.time : "";
    copy.cost = Math.min(100000000, Math.max(0, Number(item.cost) || 0));
  } else if (collection === "expenses") {
    copy.name = cleanText(item.name, 90);
    copy.estimated = Math.min(100000000, Math.max(0, Number(item.estimated) || 0));
    copy.actual = item.actual == null ? null : Math.min(100000000, Math.max(0, Number(item.actual) || 0));
    copy.date = validDate(item.date) ? item.date : "";
  } else if (collection === "packing") {
    copy.name = cleanText(item.name, 90);
    copy.packed = Boolean(item.packed);
  } else if (collection === "journal") {
    copy.title = cleanText(item.title, 90);
    copy.body = cleanText(item.body, 5000);
    copy.date = validDate(item.date) ? item.date : "";
    copy.photoId = cleanText(item.photoId, 120);
  }
  return copy;
}

function normalizeTrip(trip, knownDestinationIds) {
  if (!isRecord(trip) || typeof trip.id !== "string") return null;
  const destinationIds = Array.isArray(trip.destinationIds)
    ? [...new Set(trip.destinationIds.filter((id) => knownDestinationIds.has(id)))]
    : [];
  if (!destinationIds.length) return null;
  const startDate = validDate(trip.startDate) ? trip.startDate : "";
  let endDate = validDate(trip.endDate) && (!startDate || trip.endDate >= startDate) ? trip.endDate : startDate;
  if (startDate && endDate && (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000 > 364) endDate = new Date(Date.parse(`${startDate}T00:00:00Z`) + 364 * 86400000).toISOString().slice(0, 10);
  const normalizeCollection = (items, kind) => {
    const values = Array.isArray(items) ? items.map((item) => normalizeChild(item, kind)).filter(Boolean) : [];
    return [...new Map(values.map((item) => [item.id, item])).values()];
  };
  const itinerary = normalizeCollection(trip.itinerary, "itinerary").filter((item) =>
    startDate && endDate && item.date && item.date >= startDate && item.date <= endDate,
  );
  return {
    id: cleanText(trip.id, 120),
    name: cleanText(trip.name, 72) || "Untitled trip",
    destinationIds,
    startDate,
    endDate,
    travelers: Math.min(30, Math.max(1, Math.round(Number(trip.travelers) || 1))),
    budget: Math.max(0, Number(trip.budget) || 0),
    currency: CURRENCIES.includes(trip.currency) ? trip.currency : "USD",
    itinerary,
    expenses: normalizeCollection(trip.expenses, "expenses"),
    packing: normalizeCollection(trip.packing, "packing"),
    journal: normalizeCollection(trip.journal, "journal"),
    createdAt: cleanText(trip.createdAt, 40) || new Date().toISOString(),
    updatedAt: cleanText(trip.updatedAt, 40) || new Date().toISOString(),
  };
}

export function normalizeState(raw, destinationIds = new Set()) {
  if (!isRecord(raw)) throw new Error("Backup data must be a JSON object.");
  const base = createInitialState();
  const trips = Array.isArray(raw.trips)
    ? raw.trips.map((trip) => normalizeTrip(trip, destinationIds)).filter(Boolean)
    : [];
  const uniqueTrips = [...new Map(trips.map((trip) => [trip.id, trip])).values()];
  const settings = isRecord(raw.settings) ? raw.settings : {};
  const draft = isRecord(raw.draft) ? raw.draft : {};
  return {
    version: 2,
    settings: {
      theme: settings.theme === "dark" ? "dark" : "light",
      currency: CURRENCIES.includes(settings.currency) ? settings.currency : "USD",
      distance: DISTANCES.includes(settings.distance) ? settings.distance : "km",
    },
    favorites: Array.isArray(raw.favorites)
      ? [...new Set(raw.favorites.filter((id) => destinationIds.has(id)))]
      : [],
    trips: uniqueTrips,
    draft: {
      name: cleanText(draft.name, 72),
      start: cleanText(draft.start, 100),
      end: cleanText(draft.end, 100),
      startDate: validDate(draft.startDate) ? draft.startDate : "",
      endDate: validDate(draft.endDate) ? draft.endDate : "",
      travelers: Math.min(30, Math.max(1, Math.round(Number(draft.travelers) || 1))),
      budget: Math.max(0, Number(draft.budget) || 0),
    },
    updatedAt: cleanText(raw.updatedAt, 40) || base.updatedAt,
  };
}

function migrateLegacy(storage, destinationIds) {
  const state = createInitialState();
  try {
    const saved = JSON.parse(storage.getItem(LEGACY_KEYS[0]) || "[]");
    if (Array.isArray(saved)) state.favorites = [...new Set(saved.filter((id) => destinationIds.has(id)))];
    const trip = JSON.parse(storage.getItem(LEGACY_KEYS[1]) || "null");
    if (isRecord(trip)) {
      state.draft = {
        name: cleanText(trip.title, 72), start: cleanText(trip.start, 100), end: cleanText(trip.end, 100),
        startDate: validDate(trip.departure) ? trip.departure : "",
        endDate: validDate(trip.returnDate) ? trip.returnDate : "",
        travelers: 1, budget: 0,
      };
    }
  } catch {
    return { state, warning: "Older saved data could not be read. A fresh workspace is ready." };
  }
  return { state, warning: "Your saved destinations and trip draft were brought into the new workspace." };
}

export function loadState(storage = globalThis.localStorage, destinationIds = new Set()) {
  if (!storage) return { state: createInitialState(), warning: "Browser storage is unavailable. Changes will last only for this visit." };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        return { state: normalizeState(JSON.parse(raw), destinationIds), warning: "" };
      } catch {
        return { state: createInitialState(), warning: "Saved data was damaged, so a fresh workspace was opened. Import a backup to restore it." };
      }
    }
    const migrated = migrateLegacy(storage, destinationIds);
    if (storage.getItem(LEGACY_KEYS[0]) || storage.getItem(LEGACY_KEYS[1])) {
      const saved = saveState(migrated.state, storage);
      if (!saved.ok) migrated.warning = "Older data was loaded, but browser storage is full. Export a backup after clearing space.";
    }
    return migrated;
  } catch {
    return { state: createInitialState(), warning: "Browser storage is unavailable. Changes will last only for this visit." };
  }
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) return { ok: false, error: "Browser storage is unavailable." };
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true, error: "" };
  } catch (error) {
    const quota = error?.name === "QuotaExceededError" || error?.name === "NS_ERROR_DOM_QUOTA_REACHED";
    return { ok: false, error: quota ? "Browser storage is full. Remove a large journal photo or export a backup before continuing." : "Could not save in this browser." };
  }
}

export function exportBackup(state) {
  return JSON.stringify({ app: "Elsewhere", format: "elsewhere-workspace", version: 2, exportedAt: new Date().toISOString(), data: state }, null, 2);
}

export function parseBackup(text, destinationIds = new Set()) {
  if (typeof text !== "string" || new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) throw new Error("Backup file is too large (maximum 5 MB). ");
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error("That file is not valid JSON."); }
  if (!isRecord(parsed) || parsed.format !== "elsewhere-workspace" || !isRecord(parsed.data)) throw new Error("This is not an Elsewhere backup file.");
  return normalizeState(parsed.data, destinationIds);
}

export function resetState(storage = globalThis.localStorage) {
  if (!storage) return { ok: false, error: "Browser storage is unavailable." };
  try {
    storage.removeItem(STORAGE_KEY);
    LEGACY_KEYS.forEach((key) => storage.removeItem(key));
    return { ok: true, error: "" };
  } catch {
    return { ok: false, error: "Could not clear browser storage." };
  }
}
