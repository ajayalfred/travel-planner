"use client";
import { useState, type FormEvent } from "react";
import { Check, ChevronRight, Luggage, Plus, Upload } from "lucide-react";
import {
  buckets,
  zones,
  TripSchema,
  type Trip,
  type Destination,
} from "@/lib/model";
import { dateRange } from "@/lib/time";
import { Dialog, Field } from "./shared";

export function TripNavigator({
  trips,
  active,
  onChoose,
  onCreate,
  onImport,
  onClose,
}: {
  trips: Trip[];
  active: string;
  onChoose: (id: string) => void;
  onCreate: (trip: Trip) => void;
  onImport: (trip: Trip) => void;
  onClose: () => void;
}) {
  const [creating, C] = useState(false),
    [name, N] = useState(""),
    [start, A] = useState(""),
    [end, B] = useState(""),
    [error, E] = useState("");
  const [cities, D] = useState([
    {
      name: "",
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      lat: "",
      lon: "",
    },
  ]);
  function create(e: FormEvent) {
    e.preventDefault();
    E("");
    const destinations: Destination[] = cities.map((c) => ({
      id: crypto.randomUUID(),
      name: c.name.trim(),
      zone: c.zone,
      region: "",
      code: "",
      photo: "",
      lat: c.lat === "" ? null : Number(c.lat),
      lon: c.lon === "" ? null : Number(c.lon),
    }));
    const trip: Trip = {
      schemaVersion: 1,
      id: crypto.randomUUID(),
      name: name.trim(),
      startDate: start,
      endDate: end,
      destinations,
      events: [],
      flights: [],
      hotels: [],
      train: [],
      experiences: [],
      sessions: [],
      journal: [],
      tax: 0,
      loyalty: { status: "Unspecified", existing: null },
      budget: buckets.map((category) => ({
        id: crypto.randomUUID(),
        category,
        estimate: 0,
        actual: null,
        prepaid: 0,
        cityId: null,
      })),
    };
    try {
      onCreate(TripSchema.parse(trip));
    } catch (e) {
      E(e instanceof Error ? e.message : "Unable to create trip.");
    }
  }
  return (
    <Dialog title={creating ? "New trip" : "Trips"} onClose={onClose}>
      {creating ? (
        <form className="form-body" onSubmit={create}>
          <Field label="Trip name">
            <input
              value={name}
              onChange={(e) => N(e.target.value)}
              autoFocus
              required
              maxLength={120}
              pattern=".*\S.*"
              placeholder="e.g. Italian summer"
            />
          </Field>
          <div className="form-grid">
            <Field label="Start date">
              <input
                type="date"
                required
                value={start}
                onChange={(e) => {
                  A(e.target.value);
                  if (end && end < e.target.value) B(e.target.value);
                }}
              />
            </Field>
            <Field label="End date">
              <input
                type="date"
                required
                min={start}
                value={end}
                onChange={(e) => B(e.target.value)}
              />
            </Field>
          </div>
          {cities.map((c, i) => (
            <div key={i}>
              <div className="form-grid">
                <Field
                  label={
                    cities.length > 1 ? "Destination " + (i + 1) : "Destination"
                  }
                >
                  <input
                    required
                    pattern=".*\S.*"
                    value={c.name}
                    onChange={(e) =>
                      D(
                        cities.map((d, k) =>
                          k === i ? { ...d, name: e.target.value } : d,
                        ),
                      )
                    }
                  />
                </Field>
                <Field label="Destination time zone">
                  <input
                    required
                    list="trip-zones"
                    value={c.zone}
                    onChange={(e) =>
                      D(
                        cities.map((d, k) =>
                          k === i ? { ...d, zone: e.target.value } : d,
                        ),
                      )
                    }
                  />
                </Field>
              </div>
              <details className="map-coordinate-fields">
                <summary>Map coordinates (optional)</summary>
                <div className="form-grid">
                  {(["lat", "lon"] as const).map((k) => (
                    <Field
                      key={k}
                      label={k === "lat" ? "Latitude" : "Longitude"}
                    >
                      <input
                        type="number"
                        step="any"
                        min={k === "lat" ? -90 : -180}
                        max={k === "lat" ? 90 : 180}
                        required={Boolean(k === "lat" ? c.lon : c.lat)}
                        value={c[k]}
                        onChange={(e) =>
                          D(
                            cities.map((row, n) =>
                              n === i ? { ...row, [k]: e.target.value } : row,
                            ),
                          )
                        }
                      />
                    </Field>
                  ))}
                </div>
              </details>
            </div>
          ))}
          <datalist id="trip-zones">
            {zones.map((z) => (
              <option key={z} value={z} />
            ))}
          </datalist>
          <button
            type="button"
            className="text-btn"
            onClick={() =>
              D([
                ...cities,
                { name: "", zone: cities.at(-1)!.zone, lat: "", lon: "" },
              ])
            }
          >
            <Plus size={14} />
            Add destination
          </button>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <button className="primary-button" type="submit">
              Create trip
            </button>
            <button
              type="button"
              className="small-button"
              onClick={() => {
                E("");
                C(false);
              }}
            >
              Back
            </button>
          </div>
        </form>
      ) : (
        <div className="form-body">
          <div className="trip-list">
            {trips.map((t) => (
              <button
                key={t.id}
                className={active === t.id ? "current" : ""}
                onClick={() => onChoose(t.id)}
              >
                <Luggage size={19} />
                <span>
                  <b>{t.name}</b>
                  <small>{dateRange(t.startDate, t.endDate)}</small>
                </span>
                {active === t.id ? (
                  <Check size={16} aria-label="Current trip" />
                ) : (
                  <ChevronRight size={15} />
                )}
              </button>
            ))}
          </div>
          <div className="form-actions">
            <button
              className="primary-button"
              onClick={() => {
                C(true);
                E("");
              }}
            >
              <Plus size={15} />
              New trip
            </button>
            <label className="small-button file-choice">
              <Upload size={14} />
              Import trip
              <input
                aria-label="Import trip into library"
                type="file"
                accept=".json,application/json"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  e.target.value = "";
                  try {
                    if (f.size > 10e6)
                      throw Error("Choose a JSON file under 10 MB.");
                    const parsed = TripSchema.safeParse(
                      JSON.parse(await f.text()),
                    );
                    if (!parsed.success)
                      throw Error(parsed.error.issues[0].message);
                    onImport(parsed.data);
                  } catch (e) {
                    E(e instanceof Error ? e.message : "Invalid trip file.");
                  }
                }}
              />
            </label>
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
      )}
    </Dialog>
  );
}
