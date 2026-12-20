import type { TimelineEvent, Trip } from "./model";
const escape = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
const stamp = (s: string) =>
  new Date(s)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
function fold(line: string) {
  const lines: string[] = [];
  let current = "",
    length = 0;
  const encoder = new TextEncoder();
  for (const char of line) {
    const n = encoder.encode(char).length;
    if (length + n > 75) {
      lines.push(current);
      current = " ";
      length = 1;
    }
    current += char;
    length += n;
  }
  return [...lines, current].join("\r\n");
}
export function calendar(events: TimelineEvent[], now = new Date()) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Travel Desk//Travel Planner//EN",
    "CALSCALE:GREGORIAN",
    ...events
      .filter((e) => !e.unscheduled)
      .flatMap((e) => [
        "BEGIN:VEVENT",
        "UID:" + e.id + "@asia-trading-escape.local",
        "DTSTAMP:" + stamp(now.toISOString()),
        "DTSTART:" + stamp(e.start),
        "DTEND:" + stamp(e.end),
        "SUMMARY:" + escape(e.title),
        "LOCATION:" + escape(e.location),
        "DESCRIPTION:" +
          escape([e.description, e.notes, e.status].filter(Boolean).join("\n")),
        ...(e.url ? ["URL:" + e.url] : []),
        "END:VEVENT",
      ]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export function download(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const filename = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "trip";
export const exportCalendar = (events: TimelineEvent[], tripName?: string) =>
  download(
    tripName
      ? filename(tripName) + ".ics"
      : filename(events[0]?.title ?? "trip") + ".ics",
    calendar(events),
    "text/calendar;charset=utf-8",
  );
export const exportTrip = (t: Trip) =>
  download(
    filename(t.name) + ".json",
    JSON.stringify(t, null, 2),
    "application/json",
  );
export function removeEvent(t: Trip, id: string): Trip {
  return {
    ...t,
    events: t.events.filter((x) => x.id !== id),
    sessions: t.sessions.filter((x) => x.eventId !== id),
    flights: t.flights.filter((x) => x.eventId !== id),
    train: t.train.filter((x) => x.eventId !== id),
    experiences: t.experiences.map((x) =>
      x.eventId === id ? { ...x, eventId: null } : x,
    ),
  };
}
