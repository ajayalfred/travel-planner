import { z } from "zod";

export const categories = [
  "opening",
  "closing",
  "transport",
  "hotel",
  "nightlife",
  "experience",
  "sleep",
] as const;
export const buckets = [
  "Flights",
  "Hotels",
  "Rail",
  "Dining & transport",
  "Wellness",
  "Nightlife",
] as const;
export const bookingStates = [
  "Planned",
  "Pending",
  "Booked",
  "Completed",
] as const;
export type Zone = string;
const standardZones = Intl.supportedValuesOf("timeZone");
export const zones = Array.from(
  new Set(["UTC", ...standardZones, "Asia/Ho_Chi_Minh"]),
).sort();
const validZones = new Set(standardZones);
const zoneSchema = z
  .string()
  .min(1)
  .refine((zone) => {
    if (validZones.has(zone)) return true;
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      validZones.add(zone);
      return true;
    } catch {
      return false;
    }
  }, "Unknown time zone");
export type Category = (typeof categories)[number];
export type Bucket = (typeof buckets)[number];
const key = z.uuid(),
  money = z.number().finite().nonnegative().max(1e9);
const iso = z.iso.datetime(),
  day = z.iso.date(),
  txt = z.string().max(20000);
const url = z.union([z.literal(""), z.url({ protocol: /^https?$/ })]);
const image = z
  .string()
  .max(5e6)
  .refine(
    (s) =>
      s === "" ||
      /^\/photos\/[\w-]+\.webp$/.test(s) ||
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s),
    "Use a local photograph.",
  );
const location = {
  lat: z.number().min(-90).max(90).nullable(),
  lon: z.number().min(-180).max(180).nullable(),
};
const WeatherEstimateSchema = z
  .object({
    lowC: z.number().finite(),
    highC: z.number().finite(),
    wetDays: z.number().min(0).max(31).nullable(),
  })
  .refine((w) => w.lowC <= w.highC, "The low must be at or below the high.");
export type WeatherEstimate = z.infer<typeof WeatherEstimateSchema>;
const DestinationSchema = z.object({
  id: key,
  name: txt,
  code: txt,
  region: txt,
  arrival: day.optional(),
  weather: z
    .record(z.string().regex(/^(0[1-9]|1[0-2])$/), WeatherEstimateSchema)
    .optional(),
  zone: zoneSchema,
  photo: image,
  ...location,
});
const baseJourney = { id: key, eventId: key, from: txt, to: txt };
const FlightSchema = z.object({
  ...baseJourney,
  airline: z.string().trim().min(1),
  number: txt,
  cabin: z.string().trim().min(1),
  aircraft: txt,
});
const TrainSchema = z.object({ ...baseJourney, service: txt, cabin: txt });
const HotelSchema = z
  .object({
    id: key,
    cityId: key,
    name: txt,
    brand: txt,
    stars: z.number().int().min(0).max(5),
    arrival: day,
    departure: day,
    rate: money,
    inTime: txt,
    outTime: txt,
    features: txt,
    address: txt,
    url,
    photo: image,
    eligible: z.boolean(),
    status: z.enum(bookingStates),
    actual: money.nullable(),
    prepaid: money,
    ...location,
  })
  .refine((h) => h.departure > h.arrival, "Departure must follow arrival.");
const EventSchema = z
  .object({
    id: key,
    cityId: key,
    title: z.string().trim().min(1).max(500),
    category: z.enum(categories),
    start: iso,
    end: iso,
    startZone: zoneSchema,
    endZone: zoneSchema,
    location: txt,
    description: txt,
    estimate: money.nullable(),
    actual: money.nullable(),
    budget: z.enum(buckets),
    status: z.enum(bookingStates),
    url,
    image,
    notes: txt,
    protected: z.boolean(),
    unscheduled: z.boolean().optional(),
    hotelId: key.optional(),
    hotelAction: z.enum(["Check in", "Check out", "Leave luggage"]).optional(),
  })
  .refine(
    (e) => Date.parse(e.end) > Date.parse(e.start),
    "End must follow start.",
  );
const ExperienceSchema = z.object({
  id: key,
  cityId: key,
  eventId: key.nullable(),
  name: txt,
  kind: z.enum(["Spa", "Nightlife", "Social lounge", "Activity"]),
  venue: txt,
  description: txt,
  priceNote: txt,
  url,
  photo: image,
  optional: z.boolean(),
  ...location,
});
const BudgetSchema = z.object({
  id: key,
  category: z.enum(buckets),
  cityId: key.nullable(),
  estimate: money,
  actual: money.nullable(),
  prepaid: money,
});
const SessionSchema = z.object({
  id: key,
  eventId: key,
  date: day,
  kind: z.enum(["opening", "closing"]),
});
const JournalSchema = z.object({
  id: key,
  date: day,
  cityId: key,
  opening: z.number().finite().nullable(),
  closing: z.number().finite().nullable(),
  notes: txt,
});
const LoyaltySchema = z.object({
  status: z.enum([
    "Unspecified",
    "Member",
    "Discoverist",
    "Explorist",
    "Globalist",
  ]),
  existing: z.number().int().min(0).max(366).nullable(),
});
export const TripSchema = z
  .object({
    schemaVersion: z.literal(1),
    seedRevision: z.union([z.literal(2), z.literal(3)]).optional(),
    id: key,
    name: z.string().trim().min(1),
    startDate: day,
    endDate: day,
    flightPolicy: z
      .object({ airlines: z.array(z.string()).min(1), cabin: z.string() })
      .optional(),
    presentation: z
      .object({
        homeId: key.optional(),
        focusDate: day.optional(),
        cover: image.optional(),
        caption: txt.optional(),
        dayLabels: z.record(day, txt).optional(),
      })
      .optional(),
    destinations: z.array(DestinationSchema).min(1),
    events: z.array(EventSchema).max(10000),
    flights: z.array(FlightSchema),
    train: z.array(TrainSchema),
    hotels: z.array(HotelSchema),
    experiences: z.array(ExperienceSchema),
    budget: z.array(BudgetSchema),
    sessions: z.array(SessionSchema),
    journal: z.array(JournalSchema),
    loyalty: LoyaltySchema,
    tax: z.number().min(0).max(100),
  })
  .superRefine((t, ctx) => {
    const ids = new Set<string>();
    const error = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    for (const group of [
      t.destinations,
      t.events,
      t.flights,
      t.train,
      t.hotels,
      t.experiences,
      t.budget,
      t.sessions,
      t.journal,
    ]) {
      for (const x of group) {
        if (ids.has(x.id)) error("Duplicate ID");
        ids.add(x.id);
      }
    }
    const cities = new Set(t.destinations.map((d) => d.id)),
      events = new Set(t.events.map((e) => e.id)),
      hotels = new Set(t.hotels.map((h) => h.id));
    for (const item of [
      ...t.events,
      ...t.hotels,
      ...t.experiences,
      ...t.budget,
      ...t.journal,
    ])
      if (item.cityId && !cities.has(item.cityId)) error("Unknown destination");
    for (const item of [
      ...t.flights,
      ...t.train,
      ...t.sessions,
      ...t.experiences,
    ])
      if (item.eventId && !events.has(item.eventId))
        error("Unknown itinerary event");
    for (const e of t.events)
      if (e.hotelId && !hotels.has(e.hotelId)) error("Unknown hotel");
    if (t.endDate < t.startDate)
      error("End date must be on or after start date.");
    if (t.presentation?.homeId && !cities.has(t.presentation.homeId))
      error("Unknown home destination");
    if (new Set(t.journal.map((j) => j.date)).size !== t.journal.length)
      error("Duplicate journal date");
    if (t.journal.some((j) => j.date < t.startDate || j.date > t.endDate))
      error("Journal date outside trip");
  });
export type Trip = z.infer<typeof TripSchema>;
export type Destination = z.infer<typeof DestinationSchema>;
export type Flight = z.infer<typeof FlightSchema>;
export type HotelStay = z.infer<typeof HotelSchema>;
export type TrainJourney = z.infer<typeof TrainSchema>;
export type TimelineEvent = z.infer<typeof EventSchema>;
export type Experience = z.infer<typeof ExperienceSchema>;
export type BudgetItem = z.infer<typeof BudgetSchema>;
export type TradingSession = z.infer<typeof SessionSchema>;
export type TradingJournalEntry = z.infer<typeof JournalSchema>;
export type HyattLoyaltyProfile = z.infer<typeof LoyaltySchema>;
export type Mode = "Local" | "Pacific" | "Eastern";
export const labels: Record<Category, string> = {
  opening: "Market open",
  closing: "Market close",
  transport: "Transport",
  hotel: "Hotel",
  nightlife: "Nightlife",
  experience: "Experiences",
  sleep: "Recovery",
};
export const colors: Record<Category, string> = {
  opening: "#43b87c",
  closing: "#558bea",
  transport: "#a18ad6",
  hotel: "#da9a59",
  nightlife: "#cd6b9c",
  experience: "#36a99d",
  sleep: "#8593a6",
};
