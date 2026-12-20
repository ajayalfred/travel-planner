import { z } from "zod";
import { TripSchema, type Trip } from "./model";
import { asiaId, asiaPresentation, asiaFlightPolicy } from "./seed";
import { upgradeSavedTrip } from "./saved-trip";

export const tripPrefix = "travel-desk.trip.";
export const legacyKey = "asia-trading-escape.trip.v1";
export const lastTripKey = "travel-desk.selected";
export type TripRecord = { trip: Trip; original: Trip };
const localRecord = z.object({
  trip: TripSchema,
  original: TripSchema.optional(),
});

export function normalizeTrip(trip: Trip): Trip {
  if (trip.id !== asiaId) return trip;
  const result = upgradeSavedTrip(trip);
  return {
    ...result,
    name: result.name === "Asia Trading Escape" ? "Asia Trip" : result.name,
    flightPolicy: result.flightPolicy ?? asiaFlightPolicy,
    presentation: result.presentation ?? asiaPresentation,
  };
}
export function readRecord(
  storage: Storage,
  id: string,
  templates: Trip[],
): TripRecord {
  const original = templates.find((t) => t.id === id);
  const raw = storage.getItem(tripPrefix + id);
  if (raw) {
    const record = localRecord.parse(JSON.parse(raw)),
      baseline = original ?? record.original;
    if (!baseline || baseline.id !== id || record.trip.id !== id)
      throw Error("Trip ID mismatch.");
    return { trip: normalizeTrip(record.trip), original: baseline };
  }
  if (id === asiaId) {
    const old = storage.getItem(legacyKey);
    if (old && original) {
      const trip = normalizeTrip(TripSchema.parse(JSON.parse(old)));
      if (trip.id !== id) throw Error("Invalid legacy trip.");
      // Read pre-library Asia edits from their original storage key.
      return { trip, original };
    }
  }
  if (!original) throw Error("Trip could not be found.");
  return { trip: original, original };
}
export function libraryIds(storage: Storage, templates: Trip[]) {
  const ids = new Set(templates.map((t) => t.id));
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(tripPrefix)) ids.add(key.slice(tripPrefix.length));
  }
  return [...ids];
}
export function saveRecord(
  storage: Storage,
  record: TripRecord,
  templates: Trip[],
) {
  const trip = TripSchema.parse(record.trip);
  if (record.original.id !== trip.id) throw Error("Trip ID mismatch.");
  if (trip.id === asiaId && !storage.getItem(tripPrefix + trip.id)) {
    storage.setItem(legacyKey, JSON.stringify(trip));
    return;
  }
  const bundled = templates.some((t) => t.id === trip.id);
  storage.setItem(
    tripPrefix + trip.id,
    JSON.stringify(bundled ? { trip } : { trip, original: record.original }),
  );
}
