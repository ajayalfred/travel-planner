import { Temporal } from "@js-temporal/polyfill";
import type { Destination, Mode, Trip, Zone } from "./model";
export const SF: Zone = "America/Los_Angeles",
  NY: Zone = "America/New_York",
  VN: Zone = "Asia/Ho_Chi_Minh",
  HK: Zone = "Asia/Hong_Kong",
  JP: Zone = "Asia/Tokyo";
export const dateOf = (d: number) => "2027-05-" + String(d).padStart(2, "0");
export const instant = (date: string, time: string, zone: Zone) =>
  Temporal.PlainDateTime.from(date + "T" + time)
    .toZonedDateTime(zone, { disambiguation: "reject" })
    .toInstant()
    .toString({ smallestUnit: "millisecond" });
export const nextDay = (date: string) =>
  Temporal.PlainDate.from(date).add({ days: 1 }).toString();
export const nights = (start: string, end: string) =>
  Temporal.PlainDate.from(start).until(Temporal.PlainDate.from(end)).days;
export const wall = (iso: string, zone: Zone) =>
  Temporal.Instant.from(iso)
    .toZonedDateTimeISO(zone)
    .toPlainDateTime()
    .toString({ smallestUnit: "minute" });
export const time = (iso: string, zone: Zone) =>
  new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
export const dateLabel = (
  date: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    month: "long",
    day: "numeric",
  },
) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
    new Date(date + "T12:00:00Z"),
  );
export const zoneLabel = (zone: Zone, iso: string) =>
  new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" })
    .formatToParts(new Date(iso))
    .find((p) => p.type === "timeZoneName")?.value || zone;
export function dayCity(t: Trip, day: string): Destination {
  const stay = t.hotels
    .filter((h) => h.arrival <= day && h.departure >= day)
    .sort((a, b) => b.arrival.localeCompare(a.arrival))[0];
  const stop = t.destinations
    .filter((d) => d.arrival && d.arrival <= day)
    .sort((a, b) => b.arrival!.localeCompare(a.arrival!))[0];
  return (
    t.destinations.find((d) => d.id === stay?.cityId) ??
    stop ??
    t.destinations[0]
  );
}
export const viewZone = (mode: Mode, local: Zone) =>
  mode === "Eastern" ? NY : mode === "Pacific" ? SF : local;
export function segments(
  t: Trip,
  day: string,
  zone: Zone,
  arrivalOnly = false,
  local = true,
) {
  const start = Date.parse(instant(day, "00:00", zone)),
    end = Date.parse(instant(nextDay(day), "00:00", zone));
  const returnFlight = returnLeg(t);
  const result = t.events.flatMap((e) => {
    if (e.unscheduled) return [];
    const a = Date.parse(e.start),
      b = Date.parse(e.end),
      isReturn = e.id === returnFlight?.eventId;
    if (arrivalOnly)
      return isReturn && b >= start && b < end
        ? [{ event: e, start: b, end: b, arrival: true }]
        : [];
    if (local && isReturn && day > wall(e.start, e.startZone).slice(0, 10))
      return [];
    if (a >= end || b <= start) return [];
    return [
      {
        event: e,
        start: Math.max(a, start),
        end: Math.min(b, end),
        arrival: false,
      },
    ];
  });
  return result
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .map((s) => ({
      ...s,
      left: ((s.start - start) / (end - start)) * 100,
      width: ((s.end - s.start) / (end - start)) * 100,
    }));
}
export function clashes(t: Trip, event: Trip["events"][number]) {
  if (event.unscheduled) return [];
  return t.events.filter(
    (e) =>
      !e.unscheduled &&
      e.id !== event.id &&
      (e.protected || event.protected) &&
      Date.parse(e.start) < Date.parse(event.end) &&
      Date.parse(e.end) > Date.parse(event.start),
  );
}

export function returnLeg(t: Trip) {
  const home = t.destinations.find((d) => d.id === t.presentation?.homeId);
  return (
    home &&
    t.flights
      .filter((f) => f.to === home.code)
      .sort((a, b) => {
        const end = (id: string) =>
          t.events.find((e) => e.id === id)?.end ?? "";
        return end(b.eventId).localeCompare(end(a.eventId));
      })[0]
  );
}
export const stops = (t: Trip) =>
  t.destinations.filter((d) => d.id !== t.presentation?.homeId);
export function tripDates(t: Trip) {
  const days = nights(t.startDate, t.endDate) + 1;
  return Array.from({ length: days }, (_, i) =>
    new Date(Date.parse(t.startDate + "T12:00:00Z") + i * 86400000)
      .toISOString()
      .slice(0, 10),
  );
}
export function dateRange(start: string, end: string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  })
    .formatRange(new Date(start + "T12:00:00Z"), new Date(end + "T12:00:00Z"))
    .replace(/\s*–\s*/g, "–");
}
