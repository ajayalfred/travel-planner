import type { Destination, Trip, WeatherEstimate } from "./model";
import { stations } from "./climate-normals";
import { dayCity, wall } from "./time";

const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});
export const monthName = (month: string) =>
  monthFormatter.format(new Date("2000-" + month + "-01T12:00:00Z"));

const normalizedName = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

export function monthlyWeather(city: Destination, month: string) {
  const zone = city.zone === "Asia/Saigon" ? "Asia/Ho_Chi_Minh" : city.zone;
  const name = normalizedName(city.name);
  const station = stations.find(
    (s) =>
      s.zone === zone &&
      s.names.some((alias) => normalizedName(alias) === name),
  );
  const row = station?.months[Number(month) - 1];
  const normal: WeatherEstimate | null = row
    ? { lowC: row[0], highC: row[1], wetDays: row[2] }
    : null;
  return { value: city.weather?.[month] ?? normal, station };
}

export function weatherRange(estimate: WeatherEstimate, unit: "C" | "F") {
  const temperature = (celsius: number) =>
    Math.round(unit === "C" ? celsius : (celsius * 9) / 5 + 32);
  return (
    temperature(estimate.lowC) + "–" + temperature(estimate.highC) + "°" + unit
  );
}

export function stayMonths(start: string, end: string) {
  const cursor = new Date(start.slice(0, 7) + "-01T12:00:00Z");
  const months: string[] = [];
  while (
    cursor.toISOString().slice(0, 7) <= end.slice(0, 7) &&
    months.length < 12
  ) {
    months.push(cursor.toISOString().slice(5, 7));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return months;
}

export function weatherStops(trip: Trip, day: string) {
  const cities = new Map<string, Destination>();
  const add = (city?: Destination) => {
    if (city) cities.set(city.id, city);
  };
  for (const hotel of trip.hotels) {
    if (hotel.arrival < day && hotel.departure >= day)
      add(trip.destinations.find((city) => city.id === hotel.cityId));
  }

  const flightStops: { at: string; city: Destination }[] = [];
  for (const flight of trip.flights) {
    const event = trip.events.find((e) => e.id === flight.eventId);
    if (!event) continue;
    for (const [code, at, zone] of [
      [flight.from, event.start, event.startZone],
      [flight.to, event.end, event.endZone],
    ]) {
      if (wall(at, zone).slice(0, 10) !== day) continue;
      const city = trip.destinations.find(
        (d) => d.code && d.code.toUpperCase() === code.toUpperCase(),
      );
      if (city) flightStops.push({ at, city });
    }
  }
  flightStops
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .forEach((stop) => add(stop.city));
  // An ocean crossing has local weather only at its ground stops.
  if (!trip.presentation?.dayLabels?.[day]) add(dayCity(trip, day));
  return [...cities.values()];
}
