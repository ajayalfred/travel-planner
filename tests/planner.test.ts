import test from "node:test";
import assert from "node:assert/strict";
import { seedTrip } from "../lib/seed";
import { upgradeSavedTrip } from "../lib/saved-trip";
import { TripSchema } from "../lib/model";
import { finances, loyalty, totalNights } from "../lib/finance";
import {
  clashes,
  dayCity,
  dateOf,
  HK,
  instant,
  JP,
  NY,
  segments,
  SF,
  VN,
  wall,
} from "../lib/time";
import { calendar, removeEvent } from "../lib/files";
test("portable seed with stable IDs and the preferred 14-night lineup", () => {
  const t = seedTrip();
  assert.deepEqual(TripSchema.parse(t), t);
  assert.deepEqual(seedTrip(), t);
  assert.equal(totalNights(t), 14);
  assert.deepEqual(
    t.hotels.map((h) => [h.name, h.rate]),
    [
      ["Hôtel des Arts Saigon", 350],
      ["Hyatt Centric Victoria Harbour", 300],
      ["Caption by Hyatt Namba Osaka", 180],
      ["Hotel Toranomon Hills", 450],
    ],
  );
  assert.equal(t.flights.length, 5);
  assert.equal(t.train.length, 1);
  assert.equal(t.experiences.length, 13);
  assert.ok(t.events.every((e) => e.status === "Planned"));
  assert.equal(t.loyalty.existing, null);
});
test("unpaid initial estimate and distinct hypothetical targets", () => {
  const t = seedTrip(),
    f = finances(t);
  assert.equal(f.estimate, 19840);
  assert.equal(f.prepaid, 0);
  assert.equal(f.outstanding, 19840);
  assert.equal(f.actual, 0);
  assert.equal(f.target, 1984);
  assert.equal(f.exFlights, 804);
  assert.equal(f.perDay, 1240);
  assert.equal(f.net, 0);
  assert.equal(f.surplus, -19840);
  assert.equal(loyalty(t).count, 11);
  assert.equal(loyalty(t).spend, 3540);
  assert.equal(loyalty(t).points, 17700);
  assert.equal(loyalty(t).projected, null);
  assert.equal(
    f.byCity.reduce((s, r) => s + r.estimate, 0),
    19840,
  );
});
test("hotel and itemized edits flow into city totals, actuals and targets", () => {
  const t = seedTrip();
  t.hotels[1].rate = 325;
  t.hotels[1].prepaid = 200;
  t.hotels[1].actual = 1350;
  t.budget[0].prepaid = 11800;
  const spa = t.events.find((e) => e.title === "Plateau Spa")!;
  spa.estimate = 100;
  spa.actual = 110;
  const f = finances(t);
  assert.equal(f.estimate, 19940);
  assert.equal(f.prepaid, 12000);
  assert.equal(f.actual, 1460);
  assert.equal(f.byCity.find((c) => c.name === "Hong Kong")?.estimate, 1400);
  assert.equal(
    f.byCity.reduce((s, r) => s + r.actual, 0),
    f.actual,
  );
  assert.equal(
    f.byCity.reduce((s, r) => s + r.estimate, 0),
    f.estimate,
  );
  t.loyalty.existing = 19;
  t.loyalty.status = "Explorist";
  assert.equal(loyalty(t).projected, 30);
  assert.equal(loyalty(t).points, 21840);
});
test("losses, zero P&L, partially recorded dates and tax reserve", () => {
  const t = seedTrip();
  t.tax = 25;
  t.journal[0].opening = -600;
  t.journal[0].closing = 0;
  t.journal[1].opening = 1000;
  let f = finances(t);
  assert.equal(f.gross, 400);
  assert.equal(f.reserve, 100);
  assert.equal(f.net, 300);
  assert.equal(f.done, 1);
  assert.equal(f.remainingTarget, (19840 - 300) / 9);
  t.journal[1].opening = -500;
  f = finances(t);
  assert.equal(f.reserve, 0);
  assert.equal(f.net, -1100);
  t.journal.forEach((j) => {
    j.opening = 0;
    j.closing = 0;
  });
  assert.equal(finances(t).remainingTarget, null);
});
test("twenty protected windows follow US weekdays and regular-session hours", () => {
  const t = seedTrip();
  assert.equal(t.sessions.length, 20);
  for (const s of t.sessions) {
    const e = t.events.find((e) => e.id === s.eventId)!;
    assert.equal(e.protected, true);
    const a = s.kind === "opening";
    assert.equal(wall(e.start, NY), s.date + "T" + (a ? "09:30" : "15:00"));
    assert.equal(wall(e.end, NY), s.date + "T" + (a ? "11:30" : "16:00"));
    assert.equal(wall(e.start, SF).slice(11), a ? "06:30" : "12:00");
    assert.equal(wall(e.start, VN).slice(11), a ? "20:30" : "02:00");
    assert.equal(wall(e.start, HK).slice(11), a ? "21:30" : "03:00");
    assert.equal(wall(e.start, JP).slice(11), a ? "22:30" : "04:00");
  }
  assert.equal(
    segments(t, dateOf(15), HK).find((p) => p.event.category === "closing")
      ?.event.start,
    instant(dateOf(15), "03:00", HK),
  );
  assert.ok(
    !segments(t, dateOf(16), JP).some((p) => p.event.category === "opening"),
  );
  assert.ok(
    !segments(t, dateOf(23), JP).some((p) => p.event.category === "opening"),
  );
  assert.equal(wall(instant("2027-01-18", "09:30", NY), JP).slice(11), "23:30");
});
test("Japanese opening session is clipped into proportional adjacent-day blocks", () => {
  const t = seedTrip(),
    event = t.events.find((e) => e.start === instant(dateOf(17), "22:30", JP))!;
  const a = segments(t, dateOf(17), JP).find((p) => p.event.id === event.id)!,
    b = segments(t, dateOf(18), JP).find((p) => p.event.id === event.id)!;
  assert.equal(a.width, 6.25);
  assert.equal(b.left, 0);
  assert.equal(b.end - b.start, 30 * 60 * 1000);
  assert.equal(a.end, b.start);
  assert.ok(
    segments(t, dateOf(22), JP).some((p) => p.event.category === "closing"),
  );
});
test("date line crossings preserve real elapsed time, with separate return arrival", () => {
  const t = seedTrip();
  const leg = (n: string) =>
    t.events.find(
      (e) => e.id === t.flights.find((f) => f.number === n)!.eventId,
    )!;
  const a = leg("CX873"),
    b = leg("NH108");
  assert.equal(wall(a.end, HK), "2027-05-09T06:15");
  assert.equal((Date.parse(a.end) - Date.parse(a.start)) / 60000, 895);
  assert.equal(wall(b.end, SF), "2027-05-23T16:35");
  assert.equal((Date.parse(b.end) - Date.parse(b.start)) / 60000, 580);
  const arrival = segments(t, dateOf(23), SF, true);
  assert.equal(arrival.length, 1);
  assert.equal(arrival[0].arrival, true);
  assert.equal(arrival[0].start, Date.parse(b.end));
  assert.ok(
    arrival[0].start >
      segments(t, dateOf(23), JP).find((p) => p.event.id === b.id)!.start,
  );
});
test("protected overlap respects boundaries and deletion removes linked references", () => {
  const t = seedTrip(),
    e = t.events.find((e) => e.category === "opening")!,
    d = { ...e, id: crypto.randomUUID(), protected: false };
  assert.equal(clashes(t, d).length, 1);
  d.start = e.end;
  d.end = new Date(Date.parse(d.start) + 60000).toISOString();
  assert.equal(clashes(t, d).length, 0);
  const deleted = removeEvent(t, e.id);
  assert.equal(deleted.sessions.length, 19);
  TripSchema.parse(deleted);
  const spa = t.experiences[0];
  assert.equal(removeEvent(t, spa.eventId!).experiences[0].eventId, null);
});
test("import rejects malformed IDs, dangling references and unsafe links", () => {
  const t = seedTrip();
  t.events[0].url = "javascript:alert(1)";
  assert.equal(TripSchema.safeParse(t).success, false);
  t.events[0].url = "";
  t.hotels[0].id = t.events[0].id;
  assert.equal(TripSchema.safeParse(t).success, false);
});
test("calendar is UTC, escaped, folded on UTF-8 boundaries and round-trip stable", () => {
  const t = seedTrip();
  t.events[0].notes = "Line 1, café;\n" + "東京".repeat(40);
  const text = calendar(t.events);
  assert.match(text, /BEGIN:VCALENDAR\r\n/);
  assert.equal(
    text.split("BEGIN:VEVENT").length - 1,
    t.events.filter((e) => !e.unscheduled).length,
  );
  assert.ok(text.includes("DTSTART:20270523T135500Z"));
  assert.ok(text.split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
  assert.ok(text.replace(/\r\n /g, "").includes("Line 1\\, café\\;\\n"));
  assert.deepEqual(TripSchema.parse(JSON.parse(JSON.stringify(t))), t);
});

test("daily agendas and calendar exports omit only the withdrawn visits", () => {
  const trip = seedTrip();
  const excluded = [
    "Xuan Spa",
    "Plateau Spa",
    "SPA Cenvaree",
    "Thermae-Yu Shinjuku",
    "Lounge Yula",
    "Roppongi Club Chick",
    "ORIGIN International Hostess Bar",
  ];
  const kept = [
    "Chill Skybar",
    "OZONE",
    "Lan Kwai Fong",
    "Dotonbori",
    "Golden Gai",
    "ANA business class lounge",
    "Business check-in & lounge",
    "Brunch & shopping",
  ];
  const itinerary = calendar(trip.events);
  const visible = new Set(
    Array.from({ length: 17 }, (_, index) => {
      const day = dateOf(7 + index);
      return segments(trip, day, dayCity(trip, day).zone).map(
        (s) => s.event.title,
      );
    }).flat(),
  );
  assert.deepEqual(
    trip.events
      .filter((e) => e.unscheduled)
      .map((e) => e.title)
      .sort(),
    excluded.sort(),
  );
  for (const name of excluded) {
    assert.ok(!visible.has(name), name);
    assert.ok(!itinerary.includes("SUMMARY:" + name), name);
  }
  for (const name of kept) {
    assert.ok(visible.has(name), name);
    assert.ok(itinerary.includes("SUMMARY:" + name), name);
  }
});

test("existing visits keep bookings and notes while coming off the schedule", () => {
  const old = seedTrip();
  old.seedRevision = 2;
  old.events.forEach((e) => {
    delete e.unscheduled;
  });
  const spa = old.events.find((e) => e.title === "Plateau Spa")!;
  const session = old.events.find((e) => e.protected)!;
  Object.assign(spa, {
    status: "Booked",
    notes: "Paid deposit",
    actual: 60,
    start: session.start,
    end: session.end,
  });
  const brunch = old.events.find((e) => e.title === "Brunch & shopping")!;
  brunch.title = "Brunch, spa & shopping";
  const current = upgradeSavedTrip(TripSchema.parse(old));
  const retained = current.events.find((e) => e.id === spa.id)!;
  assert.deepEqual(retained, { ...spa, unscheduled: true });
  assert.equal(clashes(current, retained).length, 0);
  assert.ok(!clashes(current, session).some((e) => e.id === spa.id));
  assert.equal(
    current.events.find((e) => e.id === brunch.id)?.title,
    "Brunch & shopping",
  );
  assert.equal(upgradeSavedTrip(current), current);
});

test("upgrades the original saved Saigon stay while preserving trip edits and off-site visits", () => {
  const trip = seedTrip();
  delete trip.seedRevision;
  const hotel = trip.hotels[0];
  hotel.name = "Park Hyatt Saigon";
  hotel.url = "https://www.hyatt.com/park-hyatt/en-US/saiph-park-hyatt-saigon";
  hotel.eligible = true;
  hotel.rate = 375;
  const checkIn = trip.events.find(
    (e) => e.hotelId === hotel.id && e.hotelAction === "Check in",
  )!;
  checkIn.location = hotel.name;
  checkIn.url = hotel.url;
  checkIn.notes = "Ask for a quiet room";
  trip.journal[0].opening = 99;
  const upgraded = upgradeSavedTrip(trip);
  assert.equal(upgraded.hotels[0].name, "Hôtel des Arts Saigon");
  assert.equal(upgraded.hotels[0].rate, 375);
  assert.equal(upgraded.journal[0].opening, 99);
  const event = upgraded.events.find((e) => e.id === checkIn.id)!;
  assert.equal(event.location, upgraded.hotels[0].name);
  assert.equal(event.url, upgraded.hotels[0].url);
  assert.equal(event.notes, checkIn.notes);
  assert.equal(
    upgraded.events.find((e) => e.title === "Dinner at Square One")?.location,
    hotel.name,
  );
  assert.equal(
    upgraded.experiences.find((x) => x.name === "Xuan Spa")?.url,
    hotel.url,
  );
  assert.equal(loyalty(upgraded).count, 11);
  assert.equal(upgradeSavedTrip(upgraded), upgraded);
  hotel.status = "Booked";
  assert.equal(upgradeSavedTrip(trip).hotels[0], hotel);
});
