import type { TimelineEvent, Destination, Trip } from "./model";
import { instant, NY } from "./time";
export function draftEvent(city: Destination, day: string): TimelineEvent {
  return {
    id: crypto.randomUUID(),
    title: "",
    category: "experience",
    cityId: city.id,
    start: instant(day, "12:00", city.zone),
    end: instant(day, "13:00", city.zone),
    startZone: city.zone,
    endZone: city.zone,
    location: city.name,
    estimate: null,
    actual: null,
    budget: "Dining & transport",
    status: "Planned",
    description: "",
    notes: "",
    url: "",
    image: "",
    protected: false,
  };
}
export function addTradingDate(t: Trip, date: string, city: Destination): Trip {
  if (t.journal.some((j) => j.date === date))
    throw Error("This date already has a trading record.");
  if (date < t.startDate || date > t.endDate)
    throw Error("Choose a date within this trip.");
  const weekday = new Date(date + "T12:00:00Z").getUTCDay();
  if (weekday === 0 || weekday === 6)
    throw Error("Choose a US market weekday.");
  const journal = {
    id: crypto.randomUUID(),
    date,
    cityId: city.id,
    opening: null,
    closing: null,
    notes: "",
  };
  const events = (["opening", "closing"] as const).map((kind) => ({
    ...draftEvent(city, date),
    category: kind,
    title: kind === "opening" ? "US market open" : "US market close",
    protected: true,
    start: instant(date, kind === "opening" ? "09:30" : "15:00", NY),
    end: instant(date, kind === "opening" ? "11:30" : "16:00", NY),
  }));
  return {
    ...t,
    journal: [...t.journal, journal].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    events: [...t.events, ...events],
    sessions: [
      ...t.sessions,
      ...events.map((e) => ({
        id: crypto.randomUUID(),
        date,
        kind: e.category,
        eventId: e.id,
      })),
    ],
  };
}
