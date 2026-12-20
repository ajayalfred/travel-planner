"use client";
import { useState, type FormEvent } from "react";
import { AlertTriangle, Download, Trash2 } from "lucide-react";
import {
  bookingStates,
  buckets,
  categories,
  labels,
  zones,
  type Flight,
  type HotelStay,
  type Experience,
  type TimelineEvent,
  type Trip,
  type Zone,
} from "@/lib/model";
import { clashes, instant, nights, wall } from "@/lib/time";
import { exportCalendar, removeEvent } from "@/lib/files";
import { Dialog, Field, usePlanner } from "./shared";
const num = (v: string) => (v === "" ? null : Number(v));
export function EventEditor({
  source,
  fresh = false,
  newFlight,
  newExperience = false,
}: {
  source: TimelineEvent;
  fresh?: boolean;
  newFlight?: Flight;
  newExperience?: boolean;
}) {
  const { trip, update, open, notify } = usePlanner();
  const [e, set] = useState({ ...source }),
    [start, S] = useState(wall(e.start, e.startZone)),
    [end, E] = useState(wall(e.end, e.endZone)),
    [error, err] = useState(""),
    [dirty, D] = useState(false);
  const [experienceKind, setExperienceKind] =
    useState<Experience["kind"]>("Activity");
  const [flight, F] = useState(
      newFlight ?? trip.flights.find((f) => f.eventId === e.id),
    ),
    [rail, R] = useState(trip.train.find((r) => r.eventId === e.id));
  const change = <K extends keyof TimelineEvent>(k: K, v: TimelineEvent[K]) => {
    D(true);
    set((old) => ({ ...old, [k]: v }));
  };
  const close = () => {
    if (!dirty || window.confirm("Discard unsaved changes?")) open(null);
  };
  let candidate: TimelineEvent | null = null;
  try {
    candidate = {
      ...e,
      start: instant(start.slice(0, 10), start.slice(11), e.startZone),
      end: instant(end.slice(0, 10), end.slice(11), e.endZone),
    };
  } catch {}
  const overlaps = candidate ? clashes(trip, candidate) : [];
  function save(ev: FormEvent) {
    ev.preventDefault();
    if (
      !candidate ||
      Date.parse(candidate.end) <= Date.parse(candidate.start)
    ) {
      err(
        "Choose a valid end time after the start, accounting for both time zones.",
      );
      return;
    }
    if (
      start.slice(0, 10) < trip.startDate ||
      start.slice(0, 10) > trip.endDate ||
      end.slice(0, 10) > trip.endDate
    ) {
      err(
        "Choose a date within " + trip.startDate + " to " + trip.endDate + ".",
      );
      return;
    }
    const next = { ...candidate, title: candidate.title.trim() };
    if (newFlight && flight) {
      next.title = next.title || flight.airline + " " + flight.number;
      next.location = next.location || flight.from + " → " + flight.to;
    }
    const previousFlight = trip.flights.find((f) => f.eventId === e.id),
      previousTrain = trip.train.find((r) => r.eventId === e.id);
    if (flight && previousFlight) {
      if (next.title === previousFlight.airline + " " + previousFlight.number)
        next.title = flight.airline + " " + flight.number;
      if (next.location === previousFlight.from + " → " + previousFlight.to)
        next.location = flight.from + " → " + flight.to;
    }
    if (rail && previousTrain) {
      if (next.title === previousTrain.service) next.title = rail.service;
      if (next.location === previousTrain.from + " → " + previousTrain.to)
        next.location = rail.from + " → " + rail.to;
    }
    if (
      clashes(trip, next).length &&
      !window.confirm(
        "This activity overlaps a protected window. Save it anyway?",
      )
    )
      return;
    if (
      update((t) => ({
        ...t,
        events: fresh
          ? [...t.events, next]
          : t.events.map((x) => (x.id === e.id ? next : x)),
        flights:
          newFlight && flight
            ? [...t.flights, flight]
            : t.flights.map((f) => (flight && f.id === flight.id ? flight : f)),
        train: t.train.map((r) => (rail && r.id === rail.id ? rail : r)),
        experiences: newExperience
          ? [
              ...t.experiences,
              {
                id: crypto.randomUUID(),
                cityId: next.cityId,
                eventId: next.id,
                name: next.title,
                kind: experienceKind,
                venue: next.location,
                description: next.description,
                priceNote:
                  next.estimate === null
                    ? ""
                    : "$" + next.estimate + " estimated",
                url: next.url,
                photo: next.image,
                optional: false,
                lat: null,
                lon: null,
              },
            ]
          : t.experiences.map((x) =>
              x.eventId === e.id
                ? {
                    ...x,
                    name: next.title,
                    venue: next.location,
                    description: next.description,
                    url: next.url,
                    cityId: next.cityId,
                    photo: next.image || x.photo,
                  }
                : x,
            ),
      }))
    ) {
      open(null);
      notify(fresh ? "Activity added" : "Activity saved");
    } else {
      err(
        "Unable to save. Check the website, fields and available browser storage.",
      );
    }
  }
  return (
    <Dialog
      title={
        newFlight
          ? "Add flight"
          : newExperience
            ? "Add experience"
            : fresh
              ? "Add activity"
              : "Edit activity"
      }
      onClose={close}
      drawer
    >
      <form className="form-body" onSubmit={save} onChange={() => D(true)}>
        <Field label="Activity title">
          <input
            autoFocus
            required={!newFlight}
            value={e.title}
            onChange={(v) => change("title", v.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label="Category">
            <select
              value={e.category}
              onChange={(v) =>
                change("category", v.target.value as typeof e.category)
              }
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {labels[c]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reservation status">
            <select
              value={e.status}
              onChange={(v) =>
                change("status", v.target.value as typeof e.status)
              }
            >
              {bookingStates.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
        {newExperience && (
          <Field label="Experience type">
            <select
              value={experienceKind}
              onChange={(v) =>
                setExperienceKind(v.target.value as Experience["kind"])
              }
            >
              {["Activity", "Spa", "Nightlife", "Social lounge"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        )}
        {flight && (
          <fieldset>
            <legend>Flight details</legend>
            <div className="form-grid">
              <Field label="Airline">
                {trip.flightPolicy ? (
                  <select
                    value={flight.airline}
                    onChange={(v) => F({ ...flight, airline: v.target.value })}
                  >
                    {trip.flightPolicy.airlines.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    value={flight.airline}
                    onChange={(v) => F({ ...flight, airline: v.target.value })}
                  />
                )}
              </Field>
              <Field label="Flight number">
                <input
                  required
                  value={flight.number}
                  onChange={(v) => F({ ...flight, number: v.target.value })}
                />
              </Field>
              <Field label="Departure airport">
                <input
                  required
                  value={flight.from}
                  onChange={(v) =>
                    F({ ...flight, from: v.target.value.toUpperCase() })
                  }
                />
              </Field>
              <Field label="Arrival airport">
                <input
                  required
                  value={flight.to}
                  onChange={(v) =>
                    F({ ...flight, to: v.target.value.toUpperCase() })
                  }
                />
              </Field>
            </div>
            <Field label="Cabin">
              <input
                required
                readOnly={Boolean(trip.flightPolicy)}
                value={flight.cabin}
                onChange={(v) => F({ ...flight, cabin: v.target.value })}
              />
            </Field>
            <Field label="Aircraft / cabin preference">
              <input
                value={flight.aircraft}
                onChange={(v) => F({ ...flight, aircraft: v.target.value })}
              />
            </Field>
          </fieldset>
        )}
        {rail && (
          <fieldset>
            <legend>Rail journey</legend>
            <div className="form-grid">
              {(["service", "cabin", "from", "to"] as const).map((k) => (
                <Field key={k} label={k}>
                  <input
                    required
                    value={rail[k]}
                    onChange={(v) => R({ ...rail, [k]: v.target.value })}
                  />
                </Field>
              ))}
            </div>
          </fieldset>
        )}
        {e.unscheduled ? (
          <p className="muted">Unscheduled experience</p>
        ) : (
          <>
            <div className="form-grid">
              <Field label="Start">
                <input
                  required
                  type="datetime-local"
                  value={start}
                  onChange={(v) => S(v.target.value)}
                />
              </Field>
              <Field label="Start time zone">
                <select
                  value={e.startZone}
                  onChange={(v) => change("startZone", v.target.value as Zone)}
                >
                  {Array.from(new Set([e.startZone, e.endZone, ...zones])).map(
                    (z) => (
                      <option key={z}>{z}</option>
                    ),
                  )}
                </select>
              </Field>
              <Field label="End">
                <input
                  required
                  type="datetime-local"
                  value={end}
                  onChange={(v) => E(v.target.value)}
                />
              </Field>
              <Field label="End time zone">
                <select
                  value={e.endZone}
                  onChange={(v) => change("endZone", v.target.value as Zone)}
                >
                  {Array.from(new Set([e.startZone, e.endZone, ...zones])).map(
                    (z) => (
                      <option key={z}>{z}</option>
                    ),
                  )}
                </select>
              </Field>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={e.protected}
                onChange={(v) => change("protected", v.target.checked)}
              />
              Protect this time window
            </label>
          </>
        )}
        {overlaps.length > 0 && (
          <div className="notice">
            <AlertTriangle size={17} />
            <span>
              Protected overlap with {overlaps.map((x) => x.title).join(", ")}.
            </span>
          </div>
        )}
        <Field label="Destination">
          <select
            value={e.cityId}
            onChange={(v) => change("cityId", v.target.value)}
          >
            {trip.destinations.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Location">
          <input
            value={e.location}
            onChange={(v) => change("location", v.target.value)}
          />
        </Field>
        <Field label="Description">
          <textarea
            rows={2}
            value={e.description}
            onChange={(v) => change("description", v.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label="Estimated cost (USD)">
            <input
              type="number"
              min="0"
              step=".01"
              value={e.estimate ?? ""}
              placeholder="Unpriced"
              onChange={(v) => change("estimate", num(v.target.value))}
            />
          </Field>
          <Field label="Actual cost (USD)">
            <input
              type="number"
              min="0"
              step=".01"
              value={e.actual ?? ""}
              placeholder="Unrecorded"
              onChange={(v) => change("actual", num(v.target.value))}
            />
          </Field>
        </div>
        <Field label="Expense category">
          <select
            value={e.budget}
            onChange={(v) =>
              change("budget", v.target.value as typeof e.budget)
            }
          >
            {buckets.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field label="Website or reservation link">
          <input
            type="url"
            value={e.url}
            placeholder="https://"
            onChange={(v) => change("url", v.target.value)}
          />
        </Field>
        <Field label="Personal notes">
          <textarea
            rows={3}
            value={e.notes}
            onChange={(v) => change("notes", v.target.value)}
          />
        </Field>
        {e.image && (
          <>
            <img
              className="editor-photo"
              src={e.image}
              alt="Activity photograph"
            />
            <button
              type="button"
              className="text-btn"
              onClick={() => change("image", "")}
            >
              Remove photo
            </button>
          </>
        )}
        <Field label="Activity photo">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (v) => {
              const file = v.target.files?.[0];
              if (!file) return;
              if (file.size > 1800000) {
                err("Choose an image smaller than 1.8 MB for local storage.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => change("image", String(reader.result));
              reader.readAsDataURL(file);
            }}
          />
        </Field>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="submit" className="primary-button">
            Save activity
          </button>
          <button type="button" className="small-button" onClick={close}>
            Cancel
          </button>
        </div>
        {!fresh && (
          <div className="split-actions">
            {!source.unscheduled && (
              <button
                type="button"
                className="text-btn"
                onClick={() => exportCalendar([source])}
              >
                <Download size={14} />
                Export event ICS
              </button>
            )}
            <button
              type="button"
              className="text-btn danger"
              onClick={() => {
                if (
                  window.confirm("Delete this activity from the itinerary?") &&
                  update((t) => removeEvent(t, e.id))
                ) {
                  open(null);
                  notify("Activity deleted");
                }
              }}
            >
              <Trash2 size={14} />
              Delete activity
            </button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
export function HotelEditor({ id, draft }: { id: string; draft?: HotelStay }) {
  const { trip, update, open, notify } = usePlanner(),
    original = draft ?? trip.hotels.find((h) => h.id === id)!;
  const [h, H] = useState(original),
    [error, err] = useState("");
  const close = () => {
    if (h === original || confirm("Discard unsaved hotel changes?")) open(null);
  };
  const field = (
    k:
      | "name"
      | "brand"
      | "address"
      | "url"
      | "features"
      | "arrival"
      | "departure"
      | "inTime"
      | "outTime",
    label: string,
    type = "text",
  ) => (
    <Field label={label}>
      <input
        required={["name", "arrival", "departure"].includes(k)}
        type={type}
        value={h[k]}
        onChange={(v) => H({ ...h, [k]: v.target.value })}
      />
    </Field>
  );
  function save(e: FormEvent) {
    e.preventDefault();
    if (
      h.departure <= h.arrival ||
      h.arrival < trip.startDate ||
      h.departure > trip.endDate
    ) {
      err("Choose a stay within the trip, ending after arrival.");
      return;
    }
    const collides = trip.hotels.some(
      (other) =>
        other.id !== id &&
        other.arrival < h.departure &&
        other.departure > h.arrival,
    );
    if (
      collides &&
      !confirm("These dates overlap another hotel stay. Save anyway?")
    )
      return;
    const replace = (t: Trip): Trip => ({
      ...t,
      hotels: draft
        ? [...t.hotels, h]
        : t.hotels.map((x) => (x.id === id ? h : x)),
      events: t.events.map((v) => {
        let x =
          v.location === original.name &&
          ["sleep", "opening", "closing"].includes(v.category)
            ? { ...v, location: h.name }
            : v;
        if (x.hotelId !== id) return x;
        const oldDay =
            x.hotelAction === "Check out"
              ? original.departure
              : original.arrival,
          newDay = x.hotelAction === "Check out" ? h.departure : h.arrival;
        const delta = nights(oldDay, newDay) * 86400000;
        return {
          ...x,
          start: new Date(Date.parse(x.start) + delta).toISOString(),
          end: new Date(Date.parse(x.end) + delta).toISOString(),
          location: h.name,
          url: h.url,
        };
      }),
    });
    const proposed = replace(trip);
    if (
      proposed.events.some(
        (v) => v.hotelId === id && clashes(proposed, v).length,
      ) &&
      !confirm(
        "The revised hotel times overlap a protected window. Save anyway?",
      )
    )
      return;
    if (update(replace)) {
      open(null);
      notify("Hotel stay saved");
    } else {
      err("Unable to save. Check the fields and available browser storage.");
    }
  }
  return (
    <Dialog
      title={draft ? "Add hotel stay" : "Edit hotel stay"}
      onClose={close}
      drawer
    >
      <form onSubmit={save} className="form-body">
        {field("name", "Property name")}
        {draft && (
          <Field label="Destination">
            <select
              value={h.cityId}
              onChange={(v) => H({ ...h, cityId: v.target.value })}
            >
              {trip.destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        {field("brand", "Hotel brand")}
        {field("address", "Address")}
        {field("url", "Hotel website", "url")}
        {field("features", "Amenities")}
        <div className="form-grid">
          {field("arrival", "Arrival date", "date")}
          {field("departure", "Departure date", "date")}
          {field("inTime", "Hotel check-in policy", "time")}
          {field("outTime", "Hotel checkout policy", "time")}
          <Field label="Star classification">
            <select
              value={h.stars}
              onChange={(v) => H({ ...h, stars: +v.target.value })}
            >
              <option value={0}>Unspecified</option>
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
              <option>4</option>
              <option>5</option>
            </select>
          </Field>
          <Field label="Nightly estimate (USD)">
            <input
              type="number"
              required
              min="0"
              step=".01"
              value={h.rate}
              onChange={(v) => H({ ...h, rate: +v.target.value })}
            />
          </Field>
          <Field label="Actual stay cost (USD)">
            <input
              type="number"
              min="0"
              step=".01"
              placeholder="Unrecorded"
              value={h.actual ?? ""}
              onChange={(v) => H({ ...h, actual: num(v.target.value) })}
            />
          </Field>
          <Field label="Prepaid (USD)">
            <input
              type="number"
              min="0"
              step=".01"
              value={h.prepaid}
              onChange={(v) => H({ ...h, prepaid: +v.target.value })}
            />
          </Field>
          <Field label="Map latitude">
            <input
              type="number"
              step="any"
              min="-90"
              max="90"
              value={h.lat ?? ""}
              onChange={(v) => H({ ...h, lat: num(v.target.value) })}
            />
          </Field>
          <Field label="Map longitude">
            <input
              type="number"
              step="any"
              min="-180"
              max="180"
              value={h.lon ?? ""}
              onChange={(v) => H({ ...h, lon: num(v.target.value) })}
            />
          </Field>
        </div>
        <Field label="Reservation status">
          <select
            value={h.status}
            onChange={(v) =>
              H({ ...h, status: v.target.value as typeof h.status })
            }
          >
            {bookingStates.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input
            type="checkbox"
            checked={h.eligible}
            onChange={(v) => H({ ...h, eligible: v.target.checked })}
          />
          Include in estimated Hyatt-eligible nights and spend
        </label>
        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="primary-button">Save hotel</button>
          <button type="button" className="small-button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Dialog>
  );
}
