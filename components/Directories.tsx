"use client";
import { useState } from "react";
import {
  ArrowRight,
  BedDouble,
  ChevronDown,
  MapPin,
  Pencil,
  Plane,
  TrainFront,
} from "lucide-react";
import { loyalty, usd } from "@/lib/finance";
import {
  dateLabel,
  dateRange,
  stops,
  nights,
  time,
  wall,
  zoneLabel,
} from "@/lib/time";
import { EntryButton } from "./TripEntries";
import { Field, Heading, Metric, Outside, usePlanner } from "./shared";
export function Flights() {
  const { trip, open } = usePlanner();
  const legs = [
    ...trip.flights.map((f) => ({
      ...f,
      service: f.number,
      detail: f.aircraft,
      carrier: f.airline,
      flight: true,
    })),
    ...trip.train.map((r) => ({
      ...r,
      service: r.service,
      detail: "Target timetable · " + r.cabin,
      carrier: "Rail",
      flight: false,
    })),
  ]
    .map((l) => ({ ...l, event: trip.events.find((e) => e.id === l.eventId)! }))
    .sort((a, b) => a.event.start.localeCompare(b.event.start));
  return (
    <>
      <Heading
        title="Flights & rail"
        detail={dateRange(trip.startDate, trip.endDate)}
      >
        <EntryButton kind="flight" />
      </Heading>
      {!legs.length && <p className="empty">No journeys planned yet.</p>}
      <div className="journey-list">
        {legs.map((l) => (
          <article key={l.id} className="card journey-card">
            <div className="card-top">
              <span className="eyebrow">
                {l.flight ? <Plane size={15} /> : <TrainFront size={15} />}{" "}
                {l.carrier} · {l.service}
              </span>
              <span className="badge">{l.event.status}</span>
            </div>
            <div className="flight-route">
              <div>
                <small>
                  {dateLabel(
                    wall(l.event.start, l.event.startZone).slice(0, 10),
                    { month: "short", day: "numeric" },
                  )}
                </small>
                <h2>{l.from}</h2>
                <b>
                  {time(l.event.start, l.event.startZone)}{" "}
                  {zoneLabel(l.event.startZone, l.event.start)}
                </b>
              </div>
              <div className="flight-rule">
                <span />
                {l.flight ? <Plane size={19} /> : <TrainFront size={19} />}
                <span />
              </div>
              <div>
                <small>
                  {dateLabel(wall(l.event.end, l.event.endZone).slice(0, 10), {
                    month: "short",
                    day: "numeric",
                  })}
                </small>
                <h2>{l.to}</h2>
                <b>
                  {time(l.event.end, l.event.endZone)}{" "}
                  {zoneLabel(l.event.endZone, l.event.end)}
                </b>
              </div>
            </div>
            <p className="muted">{l.detail}</p>
            <div className="journey-foot">
              <small>
                {l.cabin} ·{" "}
                {l.event.estimate === null
                  ? "Fare in trip flight estimate"
                  : usd(l.event.estimate) + " estimated"}
              </small>
              <button
                className="text-btn"
                onClick={() => open({ kind: "event", event: l.event })}
              >
                <Pencil size={13} />
                Edit journey
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
export function Hotels() {
  const { trip, update, open } = usePlanner(),
    l = loyalty(trip);
  return (
    <>
      <Heading
        title="Preferred hotel stays"
        detail={dateRange(trip.startDate, trip.endDate)}
      >
        <EntryButton kind="hotel" />
      </Heading>
      {!trip.hotels.length && (
        <p className="empty">No hotel stays planned yet.</p>
      )}
      <section className="card stay-list">
        {trip.hotels.map((h) => (
          <details className="stay-entry" key={h.id}>
            <summary>
              {h.photo && (
                <img
                  src={h.photo}
                  alt={
                    trip.destinations.find(
                      (d) => d.id === h.cityId && d.photo === h.photo,
                    )?.name ?? h.name
                  }
                />
              )}
              <span>
                <b>{h.name}</b>
                <small>
                  {nights(h.arrival, h.departure)} nights × {usd(h.rate)}
                </small>
              </span>
              <strong>{usd(h.rate * nights(h.arrival, h.departure))}</strong>
              <ChevronDown size={15} />
            </summary>
            <div className="stay-detail">
              <span className="badge">{h.status}</span>
              <p>
                {dateLabel(h.arrival, { month: "short", day: "numeric" })} –{" "}
                {dateLabel(h.departure, { month: "short", day: "numeric" })} ·{" "}
                {h.stars ? h.stars + " stars · " : ""}
                {h.brand}
              </p>
              <p>{h.features}</p>
              <p>{h.address}</p>
              <p>
                Check-in {h.inTime || "unspecified"} · Checkout{" "}
                {h.outTime || "unspecified"}
              </p>
              <div className="split-actions">
                {h.url && <Outside url={h.url}>Hotel website</Outside>}
                <button
                  className="text-btn"
                  onClick={() => open({ kind: "hotel", id: h.id })}
                >
                  <Pencil size={13} />
                  Edit stay
                </button>
              </div>
            </div>
          </details>
        ))}
        <div className="metric-grid stay-totals">
          <Metric
            label="Estimated hotel budget"
            value={usd(
              trip.hotels.reduce(
                (s, h) => s + h.rate * nights(h.arrival, h.departure),
                0,
              ),
            )}
          />
          <Metric
            label="Potential Hyatt qualifying nights"
            value={String(l.count)}
          />
          <Metric
            label="Average nightly rate"
            value={usd(
              trip.hotels.reduce(
                (s, h) => s + h.rate * nights(h.arrival, h.departure),
                0,
              ) /
                Math.max(
                  1,
                  trip.hotels.reduce(
                    (s, h) => s + nights(h.arrival, h.departure),
                    0,
                  ),
                ),
            )}
          />
          <Metric
            label="Potential base Hyatt points"
            value={Math.floor(l.spend * 5).toLocaleString()}
          />
        </div>
      </section>
      <section className="card section-card">
        <span className="eyebrow">
          <BedDouble size={14} />
          World of Hyatt
        </span>
        <h2>Loyalty tracker</h2>
        <p className="muted">
          Estimates assume eligible room spend at 5 base points per USD. Taxes,
          fees and ineligible rates can change earnings.
        </p>
        <div className="metric-grid">
          <Metric label="Potential nights" value={String(l.count)} />
          <Metric label="Eligible spending" value={usd(l.spend)} />
          <Metric label="Estimated points" value={l.points.toLocaleString()} />
        </div>
        <div className="form-grid">
          <Field label="Current status">
            <select
              value={trip.loyalty.status}
              onChange={(e) =>
                update((t) => ({
                  ...t,
                  loyalty: {
                    ...t.loyalty,
                    status: e.target.value as typeof t.loyalty.status,
                  },
                }))
              }
            >
              {[
                "Unspecified",
                "Member",
                "Discoverist",
                "Explorist",
                "Globalist",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="Existing qualifying nights">
            <input
              type="number"
              min="0"
              max="366"
              placeholder="Enter your night count"
              value={trip.loyalty.existing ?? ""}
              onChange={(e) =>
                update((t) => ({
                  ...t,
                  loyalty: {
                    ...t.loyalty,
                    existing: e.target.value === "" ? null : +e.target.value,
                  },
                }))
              }
            />
          </Field>
        </div>
        <p className="muted">
          {l.projected === null
            ? "Enter your existing nights to calculate projected tier progress."
            : l.next
              ? l.projected +
                " projected nights · " +
                (l.next.goal - l.projected) +
                " more to " +
                l.next.name
              : l.projected +
                " projected nights · Globalist night threshold reached"}
        </p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Brand</th>
                <th>Eligible nights</th>
                <th>Spend</th>
                <th>Est. points</th>
              </tr>
            </thead>
            <tbody>
              {trip.hotels.map((h) => {
                const n = h.eligible ? nights(h.arrival, h.departure) : 0;
                return (
                  <tr key={h.id}>
                    <td>{h.brand}</td>
                    <td>{n}</td>
                    <td>{usd(n * h.rate)}</td>
                    <td>
                      {Math.floor(
                        n * h.rate * 5 * (1 + l.bonus),
                      ).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
export function Experiences() {
  const { trip, open } = usePlanner(),
    [kind, K] = useState("All"),
    [city, C] = useState("all");
  return (
    <>
      <Heading
        title="Experiences"
        detail={dateRange(trip.startDate, trip.endDate)}
      >
        <EntryButton kind="experience" />
      </Heading>
      <div className="toolbar">
        <div className="segments">
          {["All", ...new Set(trip.experiences.map((x) => x.kind))].map((s) => (
            <button
              key={s}
              aria-pressed={kind === s}
              className={kind === s ? "selected" : ""}
              onClick={() => K(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <label className="select-wrap">
          <MapPin size={14} />
          <select
            aria-label="Experience city"
            value={city}
            onChange={(v) => C(v.target.value)}
          >
            <option value="all">All cities</option>
            {stops(trip).map((d) => (
              <option value={d.id} key={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="directory-grid">
        {trip.experiences
          .filter(
            (x) =>
              (kind === "All" || x.kind === kind) &&
              (city === "all" || x.cityId === city),
          )
          .map((x) => {
            const e = trip.events.find((e) => e.id === x.eventId),
              d = trip.destinations.find((d) => d.id === x.cityId)!;
            return (
              <details className="card photo-card experience" key={x.id}>
                <summary>
                  <div className="photo-head">
                    {(x.photo || d.photo) && (
                      <img
                        src={x.photo || d.photo}
                        alt={
                          x.photo === d.photo
                            ? d.name + " destination photograph"
                            : x.venue
                        }
                        loading="lazy"
                      />
                    )}
                    <span className="badge">{x.kind}</span>
                  </div>
                  <div className="photo-body">
                    <span className="eyebrow">
                      {d.name}
                      {x.optional ? " · Optional" : ""}
                    </span>
                    <h2>{x.name}</h2>
                    <div className="summary-meta">
                      <small>
                        {e && !e.unscheduled
                          ? dateLabel(wall(e.start, e.startZone).slice(0, 10), {
                              month: "short",
                              day: "numeric",
                            }) +
                            " · " +
                            time(e.start, e.startZone)
                          : "Unscheduled"}
                      </small>
                      <ChevronDown size={16} />
                    </div>
                  </div>
                </summary>
                <div className="experience-more">
                  <p>{x.description}</p>
                  <p>
                    <MapPin size={13} /> {x.venue}
                  </p>
                  <p>{x.priceNote}</p>
                  {e && (
                    <p>
                      {!e.unscheduled && (
                        <>
                          {time(e.start, e.startZone)} –{" "}
                          {time(e.end, e.endZone)} ·{" "}
                        </>
                      )}
                      {e.status}
                    </p>
                  )}
                  <div className="split-actions">
                    {x.url && <Outside url={x.url}>Venue website</Outside>}
                    {e && (
                      <button
                        className="text-btn"
                        onClick={() => open({ kind: "event", event: e })}
                      >
                        Edit visit <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </details>
            );
          })}
      </div>
      {!trip.experiences.some(
        (x) =>
          (kind === "All" || x.kind === kind) &&
          (city === "all" || x.cityId === city),
      ) && (
        <p className="empty">
          {trip.experiences.length
            ? "No experiences match these filters."
            : "No experiences planned yet."}
        </p>
      )}
    </>
  );
}
