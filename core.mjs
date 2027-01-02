export const CURRENCIES = ["USD", "INR", "EUR"];
export const DISTANCES = ["km", "mi"];
export const EXPENSE_CATEGORIES = ["Flights and transportation", "Accommodation", "Food", "Activities", "Shopping", "Other"];
export const ACTIVITY_CATEGORIES = ["Sightseeing", "Food", "Transport", "Stay", "Free time", "Other"];
export const PACKING_CATEGORIES = ["Clothing", "Electronics", "Documents", "Toiletries", "Essentials", "Custom"];
export const EXCHANGE_RATES = Object.freeze({ USD: 1, INR: 83.5, EUR: 0.92 });

export function createId(prefix = "item") {
  const uuid = globalThis.crypto?.randomUUID?.();
  return `${prefix}_${uuid || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`}`;
}

export function createInitialState() {
  return {
    version: 2,
    settings: { theme: "light", currency: "USD", distance: "km" },
    favorites: [],
    trips: [],
    draft: { name: "", start: "", end: "", startDate: "", endDate: "", travelers: 1, budget: 0 },
    updatedAt: new Date().toISOString(),
  };
}

export function cleanText(value, maxLength = 160) {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, maxLength) : "";
}

export function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function calculateTripDuration(startDate, endDate) {
  if (!validDate(startDate) || !validDate(endDate) || endDate < startDate) return 0;
  return Math.min(366, Math.round((Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000) + 1);
}

export function getTripStatus(trip, today = new Date().toISOString().slice(0, 10)) {
  if (validDate(trip?.endDate) && trip.endDate < today) return "completed";
  return "upcoming";
}

export function validateTripInput(input, destinationIds = null) {
  const name = cleanText(input?.name, 72);
  const startDate = cleanText(input?.startDate, 10);
  const endDate = cleanText(input?.endDate, 10);
  const travelers = Number(input?.travelers);
  const budget = Number(input?.budget ?? 0);
  const allDestinationIds = [...new Set(Array.isArray(input?.destinationIds) ? input.destinationIds.filter((id) => typeof id === "string") : [])];
  const selected = destinationIds ? allDestinationIds.filter((id) => destinationIds.has(id)) : allDestinationIds;
  const errors = {};
  if (name.length < 2) errors.name = "Give the trip a name of at least two characters.";
  if (!validDate(startDate)) errors.startDate = "Choose a valid start date.";
  if (!validDate(endDate)) errors.endDate = "Choose a valid end date.";
  if (validDate(startDate) && validDate(endDate) && endDate < startDate) errors.endDate = "The end date must be on or after the start date.";
  if (validDate(startDate) && validDate(endDate) && calculateTripDuration(startDate, endDate) >= 366) errors.endDate = "Keep a trip to 365 days or fewer.";
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 30) errors.travelers = "Choose between 1 and 30 travellers.";
  if (!Number.isFinite(budget) || budget < 0 || budget > 100000000) errors.budget = "Enter a non-negative budget.";
  if (!selected.length) errors.destinationIds = "Choose at least one destination.";
  return {
    ok: Object.keys(errors).length === 0,
    errors,
    value: { name, destinationIds: selected, startDate, endDate, travelers, budget, currency: CURRENCIES.includes(input?.currency) ? input.currency : "USD" },
  };
}

export function createTrip(input, destinationIds, now = new Date()) {
  const result = validateTripInput(input, destinationIds);
  if (!result.ok) return result;
  return {
    ok: true,
    errors: {},
    trip: {
      id: cleanText(input?.id, 100) || createId("trip"),
      ...result.value,
      itinerary: Array.isArray(input?.itinerary) ? input.itinerary : [],
      expenses: Array.isArray(input?.expenses) ? input.expenses : [],
      packing: Array.isArray(input?.packing) ? input.packing : [],
      journal: Array.isArray(input?.journal) ? input.journal : [],
      createdAt: cleanText(input?.createdAt, 40) || now.toISOString(),
      updatedAt: now.toISOString(),
    },
  };
}

export function duplicateTrip(trip, now = new Date()) {
  const copy = structuredClone(trip);
  copy.id = createId("trip");
  copy.name = cleanText(`${trip.name} copy`, 72);
  copy.createdAt = now.toISOString();
  copy.updatedAt = now.toISOString();
  for (const collection of ["itinerary", "expenses", "packing", "journal"]) {
    copy[collection] = (copy[collection] || []).map((item) => ({ ...item, id: createId(collection.slice(0, -1)) }));
  }
  return copy;
}

export function validateActivityInput(input, trip) {
  const name = cleanText(input?.name, 90);
  const date = cleanText(input?.date, 10);
  const time = cleanText(input?.time, 5);
  const cost = Number(input?.cost ?? 0);
  const errors = {};
  if (name.length < 2) errors.name = "Add an activity name.";
  if (!validDate(date)) errors.date = "Choose a valid activity date.";
  if (validDate(date) && trip && (date < trip.startDate || date > trip.endDate)) errors.date = "Activity date must fall within the trip dates.";
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = "Choose a valid time.";
  if (!Number.isFinite(cost) || cost < 0 || cost > 100000000) errors.cost = "Enter a cost from zero to 100 million.";
  const category = ACTIVITY_CATEGORIES.includes(input?.category) ? input.category : "Other";
  return { ok: Object.keys(errors).length === 0, errors, value: { name, description: cleanText(input?.description, 500), location: cleanText(input?.location, 120), date, time, cost, category } };
}

export function validateExpenseInput(input) {
  const name = cleanText(input?.name, 90);
  const category = EXPENSE_CATEGORIES.includes(input?.category) ? input.category : "Other";
  const estimated = Number(input?.estimated ?? 0);
  const actual = input?.actual === "" || input?.actual == null ? null : Number(input.actual);
  const errors = {};
  if (name.length < 2) errors.name = "Add an expense name.";
  if (!Number.isFinite(estimated) || estimated < 0 || estimated > 100000000) errors.estimated = "Enter an estimate from zero to 100 million.";
  if (actual !== null && (!Number.isFinite(actual) || actual < 0 || actual > 100000000)) errors.actual = "Enter an actual cost from zero to 100 million.";
  if (input?.date && !validDate(input.date)) errors.date = "Choose a valid expense date.";
  return { ok: Object.keys(errors).length === 0, errors, value: { name, category, estimated, actual, date: input?.date || "" } };
}

export function validatePackingItem(input) {
  const name = cleanText(input?.name, 90);
  const customCategory = cleanText(input?.customCategory, 36);
  const category = input?.category === "Custom" ? customCategory : PACKING_CATEGORIES.includes(input?.category) ? input.category : "Custom";
  const errors = name.length < 2 ? { name: "Add an item name." } : {};
  if (input?.category === "Custom" && (customCategory.length < 2 || customCategory === "Custom")) errors.customCategory = "Choose a name for your custom category.";
  return { ok: !Object.keys(errors).length, errors, value: { name, category, packed: Boolean(input?.packed) } };
}

export function validateJournalEntry(input) {
  const title = cleanText(input?.title, 90);
  const body = cleanText(input?.body, 5000);
  const date = cleanText(input?.date, 10);
  const errors = {};
  if (title.length < 2) errors.title = "Add a title.";
  if (!validDate(date)) errors.date = "Choose a valid journal date.";
  if (body.length < 5) errors.body = "Write a little more about this moment.";
  return { ok: !Object.keys(errors).length, errors, value: { title, body, date, destinationId: cleanText(input?.destinationId, 100), photoId: cleanText(input?.photoId, 120) } };
}

export function calculateBudgetSummary(trip) {
  const byCategory = Object.fromEntries(EXPENSE_CATEGORIES.map((category) => [category, { estimated: 0, actual: 0, actualCount: 0 }]));
  for (const expense of trip?.expenses || []) {
    const category = EXPENSE_CATEGORIES.includes(expense.category) ? expense.category : "Other";
    byCategory[category].estimated += Number(expense.estimated) || 0;
    if (expense.actual !== null && expense.actual !== undefined && Number.isFinite(Number(expense.actual))) {
      byCategory[category].actual += Number(expense.actual);
      byCategory[category].actualCount += 1;
    }
  }
  const estimated = Object.values(byCategory).reduce((sum, item) => sum + item.estimated, 0);
  const actual = Object.values(byCategory).reduce((sum, item) => sum + item.actual, 0);
  const hasActual = Object.values(byCategory).some((item) => item.actualCount > 0);
  const budget = Number(trip?.budget) || 0;
  return { budget, estimated, actual, hasActual, estimatedRemaining: budget - estimated, actualRemaining: budget - actual, byCategory, warning: budget > 0 && Math.max(estimated, actual) / budget >= 0.85 };
}

export function convertCurrency(amount, from = "USD", to = "USD") {
  if (!CURRENCIES.includes(from) || !CURRENCIES.includes(to) || !Number.isFinite(Number(amount))) return 0;
  return Number(amount) / EXCHANGE_RATES[from] * EXCHANGE_RATES[to];
}

export function filterAndSortDestinations(destinations, filters = {}) {
  const query = cleanText(filters.query, 100).toLocaleLowerCase();
  const result = destinations.filter((place) => {
    const text = `${place.name} ${place.country} ${place.continent} ${place.category} ${place.attractions.join(" ")}`.toLocaleLowerCase();
    return (!query || text.includes(query))
      && (!filters.country || place.country === filters.country)
      && (!filters.category || place.category === filters.category)
      && (!filters.budget || place.budget === filters.budget);
  });
  if (filters.sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
  else if (filters.sort === "budget") result.sort((a, b) => a.dailyUsd - b.dailyUsd || a.name.localeCompare(b.name));
  else result.sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name));
  return result;
}

export function getDashboardStats(state, today = new Date().toISOString().slice(0, 10)) {
  const trips = state?.trips || [];
  const completed = trips.filter((trip) => getTripStatus(trip, today) === "completed");
  const upcoming = trips.filter((trip) => getTripStatus(trip, today) === "upcoming");
  const totalEstimate = trips.reduce((sum, trip) => sum + calculateBudgetSummary(trip).estimated, 0);
  const recent = trips.flatMap((trip) => (trip.journal || []).map((entry) => ({ ...entry, tripName: trip.name })))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  return { totalTrips: trips.length, upcomingTrips: upcoming.length, completedTrips: completed.length, savedDestinations: state?.favorites?.length || 0, totalEstimate, recent };
}

export function packingProgress(items = []) {
  const packed = items.filter((item) => item.packed).length;
  return { packed, total: items.length, percentage: items.length ? Math.round(packed / items.length * 100) : 0 };
}
