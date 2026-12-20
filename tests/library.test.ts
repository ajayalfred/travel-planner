import test from "node:test";
import assert from "node:assert/strict";
import { seedTrip } from "../lib/seed";
import {
  legacyKey,
  libraryIds,
  readRecord,
  saveRecord,
} from "../lib/trip-library";
import { dateRange } from "../lib/time";
test("legacy Asia edits, a second trip, and reset baselines stay independent", () => {
  const data = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return data.size;
    },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
    clear: () => data.clear(),
  };
  const asia = seedTrip(),
    legacy = {
      ...seedTrip(),
      name: "Asia Trading Escape",
      presentation: undefined,
    };
  legacy.journal[0].opening = 122;
  storage.setItem(legacyKey, JSON.stringify(legacy));
  const restored = readRecord(storage, asia.id, [asia]);
  assert.equal(restored.trip.name, "Asia Trip");
  assert.equal(restored.trip.journal[0].opening, 122);
  assert.equal(restored.trip.presentation?.focusDate, "2027-05-14");
  const another = { ...asia, id: crypto.randomUUID(), name: "Another trip" };
  saveRecord(storage, { original: another, trip: { ...another, tax: 20 } }, [
    asia,
  ]);
  assert.deepEqual(libraryIds(storage, [asia]), [asia.id, another.id]);
  assert.equal(readRecord(storage, another.id, [asia]).original.tax, 0);
  assert.equal(readRecord(storage, another.id, [asia]).trip.tax, 20);
  assert.equal(
    readRecord(storage, asia.id, [asia]).trip.journal[0].opening,
    122,
  );
  assert.equal(dateRange("2027-05-07", "2027-05-23"), "May 7–23, 2027");
});
