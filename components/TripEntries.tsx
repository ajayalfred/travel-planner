"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { dayCity, nextDay } from "@/lib/time";
import { draftEvent, addTradingDate } from "@/lib/entries";
import { Dialog, Field, usePlanner } from "./shared";
export function EntryButton({
  kind,
}: {
  kind: "hotel" | "flight" | "experience";
}) {
  const { trip, day, open } = usePlanner();
  function add() {
    const c = dayCity(trip, day);
    if (kind === "hotel") {
      const start = day < trip.endDate ? day : trip.startDate;
      const hotel = {
        id: crypto.randomUUID(),
        cityId: c.id,
        name: "",
        brand: "",
        stars: 0,
        arrival: start,
        departure: nextDay(start),
        rate: 0,
        inTime: "",
        outTime: "",
        features: "",
        address: "",
        url: "",
        photo: "",
        eligible: false,
        status: "Planned" as const,
        actual: null,
        prepaid: 0,
        lat: null,
        lon: null,
      };
      open({ kind: "hotel", id: hotel.id, draft: hotel });
      return;
    }
    const e = draftEvent(c, day);
    if (kind === "flight") {
      open({
        kind: "event",
        event: { ...e, category: "transport", budget: "Flights", location: "" },
        fresh: true,
        flight: {
          id: crypto.randomUUID(),
          eventId: e.id,
          airline: trip.flightPolicy?.airlines[0] ?? "",
          number: "",
          from: "",
          to: "",
          cabin: trip.flightPolicy?.cabin ?? "Economy",
          aircraft: "",
        },
      });
    } else open({ kind: "event", event: e, fresh: true, experience: true });
  }
  return (
    <button className="primary-button" onClick={add}>
      <Plus size={15} />
      Add {kind === "hotel" ? "stay" : kind}
    </button>
  );
}
export function TradingDayForm() {
  const { trip, day, update } = usePlanner(),
    [visible, V] = useState(false),
    [date, D] = useState(day),
    [city, C] = useState(dayCity(trip, day).id),
    [error, E] = useState("");
  return (
    <>
      <button className="small-button" onClick={() => V(true)}>
        <Plus size={14} />
        Add trading date
      </button>
      {visible && (
        <Dialog title="Add trading date" onClose={() => V(false)}>
          <form
            className="form-body"
            onSubmit={(e) => {
              e.preventDefault();
              const destination = trip.destinations.find((d) => d.id === city)!;
              try {
                if (trip.journal.some((j) => j.date === date))
                  throw Error("This date already has a trading record.");
                const weekday = new Date(date + "T12:00:00Z").getUTCDay();
                if (weekday === 0 || weekday === 6)
                  throw Error("Choose a US market weekday.");
                if (update((t) => addTradingDate(t, date, destination)))
                  V(false);
                else E("Unable to save this date.");
              } catch (err) {
                E(err instanceof Error ? err.message : "Invalid date");
              }
            }}
          >
            <Field label="US market date">
              <input
                required
                type="date"
                value={date}
                min={trip.startDate}
                max={trip.endDate}
                onChange={(v) => D(v.target.value)}
              />
            </Field>
            <Field label="Trading destination">
              <select value={city} onChange={(v) => C(v.target.value)}>
                {trip.destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <small>
              Choose a regular US market day. Sessions use 9:30–11:30 AM and 3–4
              PM Eastern.
            </small>
            {error && <p className="error">{error}</p>}
            <button className="primary-button">Save trading date</button>
          </form>
        </Dialog>
      )}
    </>
  );
}
