import test from "node:test";
import assert from "node:assert/strict";
import { seedTrip } from "../lib/seed";
import { TripSchema } from "../lib/model";
import {
  monthlyWeather,
  stayMonths,
  weatherRange,
  weatherStops,
} from "../lib/weather";

test("seasonal estimates follow the travel month and survive portable trip edits", () => {
  const trip = seedTrip();
  for (const city of trip.destinations) {
    for (const month of stayMonths("2027-01-01", "2027-12-31"))
      assert.ok(monthlyWeather(city, month).value, city.name + " " + month);
  }
  const tokyo = trip.destinations.find((d) => d.name === "Tokyo")!;
  const may = monthlyWeather(tokyo, "05").value!;
  assert.equal(weatherRange(may, "C"), "15–24°C");
  assert.equal(weatherRange(may, "F"), "58–74°F");
  assert.deepEqual(stayMonths("2027-12-24", "2028-01-08"), ["12", "01"]);
  tokyo.name = "Kyoto";
  assert.equal(monthlyWeather(tokyo, "05").value, null);
  tokyo.weather = { "05": { lowC: 13, highC: 25, wetDays: null } };
  const restored = TripSchema.parse(
    JSON.parse(JSON.stringify(trip)),
  ).destinations.find((d) => d.id === tokyo.id)!;
  assert.deepEqual(monthlyWeather(restored, "05").value, tokyo.weather["05"]);
  assert.equal(monthlyWeather(restored, "04").value, null);
});

test("weather follows local dates at flight and rail stops across the date line", () => {
  const trip = seedTrip();
  const cities = (day: string) => weatherStops(trip, day).map((d) => d.name);
  assert.deepEqual(cities("2027-05-08"), ["San Francisco"]);
  assert.deepEqual(cities("2027-05-09"), ["Hong Kong", "Ho Chi Minh City"]);
  assert.deepEqual(cities("2027-05-12"), ["Ho Chi Minh City", "Hong Kong"]);
  assert.deepEqual(cities("2027-05-14"), ["Hong Kong"]);
  assert.deepEqual(cities("2027-05-19"), ["Osaka", "Tokyo"]);
  assert.deepEqual(cities("2027-05-23"), ["Tokyo", "San Francisco"]);
});
