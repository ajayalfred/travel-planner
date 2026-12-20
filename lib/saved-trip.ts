import type { Trip } from "./model";
import { seedTrip } from "./seed";

// Upgrade the original unbooked Saigon preference without replacing a user's itinerary.
export function upgradeSavedTrip(saved: Trip): Trip {
  if (saved.seedRevision === 2) return saved;
  const updated: Trip = { ...saved, seedRevision: 2 };
  const current = seedTrip();
  const replacement = current.hotels[0];
  const previous = saved.hotels.find((h) => h.id === replacement.id);
  if (
    !previous ||
    previous.name !== "Park Hyatt Saigon" ||
    previous.status !== "Planned" ||
    previous.actual !== null ||
    previous.prepaid !== 0
  ) {
    return updated;
  }

  const newEvents = new Map(current.events.map((e) => [e.id, e]));
  const legacySpaDescription = "Post-flight spa visit at Park Hyatt Saigon.";
  const spa = current.experiences.find((x) => x.name === "Xuan Spa")!;
  return {
    ...updated,
    hotels: saved.hotels.map((h) =>
      h.id === previous.id
        ? {
            ...replacement,
            arrival: h.arrival,
            departure: h.departure,
            rate: h.rate,
          }
        : h,
    ),
    events: saved.events.map((e) => {
      const next = newEvents.get(e.id);
      if (
        e.hotelId === previous.id ||
        (e.cityId === previous.cityId &&
          ["opening", "closing", "sleep"].includes(e.category))
      ) {
        return {
          ...e,
          location:
            e.location === previous.name ? replacement.name : e.location,
          url:
            e.hotelId === previous.id && e.url === previous.url
              ? replacement.url
              : e.url,
        };
      }
      if (
        next?.title === "Cafés & pool time" &&
        e.location === "District 1 and Park Hyatt Saigon"
      ) {
        return { ...e, location: next.location };
      }
      if (
        next &&
        ((e.id === spa.eventId && e.description === legacySpaDescription) ||
          (next.title === "Dinner at Square One" &&
            !e.description &&
            e.location === previous.name))
      ) {
        return { ...e, description: next.description };
      }
      return e;
    }),
    experiences: saved.experiences.map((x) =>
      x.id === spa.id && x.description === legacySpaDescription
        ? { ...x, description: spa.description }
        : x,
    ),
  };
}
