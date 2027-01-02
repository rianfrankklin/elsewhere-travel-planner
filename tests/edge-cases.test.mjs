import test from "node:test";
import assert from "node:assert/strict";
import { DESTINATIONS } from "../data.mjs";
import {
  createTrip, filterAndSortDestinations, validDate, validateTripInput,
  validateActivityInput, validateExpenseInput, validatePackingItem,
  validateJournalEntry,
} from "../core.mjs";
import { normalizeState } from "../storage.mjs";
import { cases } from "./edge-cases.mjs";

const destinationIds = new Set(DESTINATIONS.map((place) => place.id));
const baseTripInput = {
  name: "A week in Kyoto", startDate: "2030-04-02", endDate: "2030-04-08",
  travelers: 2, budget: 2400, currency: "USD", destinationIds: ["kyoto"],
};
const baseTrip = createTrip(baseTripInput, destinationIds).trip;
const baseActivity = { name: "Temple walk", date: "2030-04-03", time: "09:30", cost: 20, category: "Sightseeing" };
const baseExpense = { name: "Rail ticket", category: "Flights and transportation", date: "2030-04-03", estimated: 45, actual: "" };
const baseJournal = { title: "First light", date: "2030-04-03", destinationId: "kyoto", body: "Quiet streets before breakfast." };

function valueAt(object, path) {
  return path.split(".").reduce((value, key) => value == null ? undefined : value[key], object);
}

for (const scenario of cases) {
  test(scenario.name, () => {
    if (scenario.kind === "date") {
      assert.equal(validDate(scenario.input), scenario.expected);
      return;
    }
    if (scenario.kind === "trip") {
      const result = validateTripInput({ ...baseTripInput, ...scenario.input }, destinationIds);
      assert.equal(result.ok, scenario.ok);
      if (scenario.error) assert.ok(result.errors[scenario.error]);
      if (scenario.destinationCount != null) assert.equal(result.value.destinationIds.length, scenario.destinationCount);
      if (scenario.normalizedName != null) assert.equal(result.value.name, scenario.normalizedName);
      if (scenario.currency != null) assert.equal(result.value.currency, scenario.currency);
      return;
    }
    if (scenario.kind === "activity") {
      const result = validateActivityInput({ ...baseActivity, ...scenario.input }, baseTrip);
      assert.equal(result.ok, scenario.ok);
      if (scenario.error) assert.ok(result.errors[scenario.error]);
      if (scenario.normalizedName != null) assert.equal(result.value.name, scenario.normalizedName);
      if (scenario.category != null) assert.equal(result.value.category, scenario.category);
      return;
    }
    if (scenario.kind === "expense") {
      const result = validateExpenseInput({ ...baseExpense, ...scenario.input });
      assert.equal(result.ok, scenario.ok);
      if (scenario.error) assert.ok(result.errors[scenario.error]);
      if (scenario.actual != null) assert.equal(result.value.actual, scenario.actual);
      if (scenario.normalizedName != null) assert.equal(result.value.name, scenario.normalizedName);
      if (scenario.category != null) assert.equal(result.value.category, scenario.category);
      return;
    }
    if (scenario.kind === "packing") {
      const result = validatePackingItem({ name: "Passport", category: "Documents", ...scenario.input });
      assert.equal(result.ok, scenario.ok);
      if (scenario.error) assert.ok(result.errors[scenario.error]);
      if (scenario.category != null) assert.equal(result.value.category, scenario.category);
      return;
    }
    if (scenario.kind === "journal") {
      const result = validateJournalEntry({ ...baseJournal, ...scenario.input });
      assert.equal(result.ok, scenario.ok);
      if (scenario.error) assert.ok(result.errors[scenario.error]);
      if (scenario.normalizedTitle != null) assert.equal(result.value.title, scenario.normalizedTitle);
      if (scenario.normalizedDestination != null) assert.equal(result.value.destinationId, scenario.normalizedDestination);
      return;
    }
    if (scenario.kind === "destination") {
      const places = filterAndSortDestinations(DESTINATIONS, scenario.filters);
      const ids = places.map((place) => place.id);
      if (scenario.contains) assert.ok(ids.includes(scenario.contains));
      if (scenario.empty) assert.equal(ids.length, 0);
      if (scenario.country) assert.ok(places.length > 0 && places.every((place) => place.country === scenario.country));
      if (scenario.category) assert.ok(places.length > 0 && places.every((place) => place.category === scenario.category));
      if (scenario.budget) assert.ok(places.length > 0 && places.every((place) => place.budget === scenario.budget));
      if (scenario.sort === "name") {
        const names = places.map((place) => place.name);
        assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
      }
      if (scenario.sort === "popularity") assert.ok(places.every((place, index) => index === 0 || places[index - 1].popularity >= place.popularity));
      return;
    }
    if (scenario.kind === "normalize") {
      const normalized = normalizeState(scenario.input, destinationIds);
      assert.deepEqual(valueAt(normalized, scenario.path), scenario.expected);
      return;
    }
    assert.fail(`Unknown edge scenario kind: ${scenario.kind}`);
  });
}
