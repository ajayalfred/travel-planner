"use client";
import { DayWeather } from "./Weather";
import { draftEvent } from "@/lib/entries";
import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  MapPin,
  Plus,
  SlidersHorizontal,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";
import {
  categories,
  colors,
  labels,
  type Category,
  type TimelineEvent,
  type Zone,
} from "@/lib/model";
import {
  dateLabel,
  dateRange,
  tripDates,
  returnLeg,
  dayCity,
  instant,
  segments,
  time,
  viewZone,
  wall,
  zoneLabel,
} from "@/lib/time";
import { usePlanner, Heading } from "./shared";

export function AddActivity({ compact = false }: { compact?: boolean }) {
  const { open, day, trip } = usePlanner();
  return (
    <button
      className={compact ? "small-button" : "primary-button"}
      onClick={() => {
        const c = dayCity(trip, day);
        const e = draftEvent(c, day);
        open({ kind: "event", event: e, fresh: true });
      }}
    >
      <Plus size={15} />
      Add activity
    </button>
  );
}
function Lane({
  day,
  zone,
  arrival = false,
  filter,
  trading,
  showAgenda,
  laneLabel,
}: {
  day: string;
  zone: Zone;
  arrival?: boolean;
  filter: Category | "all";
  trading: boolean;
  showAgenda: boolean;
  laneLabel?: string;
}) {
  const { trip, open, mode } = usePlanner();
  const parts = segments(trip, day, zone, arrival, mode === "Local").filter(
    ({ event: e }) =>
      (filter === "all" || e.category === filter) &&
      (!trading || e.category === "opening" || e.category === "closing"),
  );
  const ends: number[] = [];
  const blocks = parts.map((p) => {
    let row = ends.findIndex((v) => v <= p.start);
    if (row < 0) row = ends.length;
    ends[row] = p.end;
    return { ...p, row };
  });
  const edit = (event: TimelineEvent) => open({ kind: "event", event });
  return (
    <div className="lane">
      {laneLabel && (
        <div className="lane-label">
          <MapPin size={13} />
          {laneLabel}
        </div>
      )}
      <div
        className="timeline-track"
        style={{ height: Math.max(1, ends.length) * 17 + 2 }}
        aria-label={"24-hour timeline in " + zone}
      >
        {blocks.map((p) => (
          <button
            key={p.event.id}
            title={
              (p.arrival ? "Arrive · " : "") +
              p.event.title +
              " · " +
              time(new Date(p.start).toISOString(), zone)
            }
            aria-label={
              (p.arrival ? "Arrive · " : "") + p.event.title + " on timeline"
            }
            onClick={() => edit(p.event)}
            style={{
              background: colors[p.event.category],
              left: p.left + "%",
              width: p.width + "%",
              top: 1 + p.row * 17,
              height: 16,
              minWidth: p.arrival ? 4 : 2,
            }}
          />
        ))}
      </div>
      <div className="ticks">
        {["12 AM", "6 AM", "12 PM", "6 PM", "12 AM"].map((s, i) => (
          <span key={i}>{s}</span>
        ))}
      </div>
      {showAgenda && (
        <div className="agenda">
          {parts.length === 0 ? (
            <p className="empty">No matching activities on this day.</p>
          ) : (
            parts.map((p) => {
              const e = p.event,
                flight = trip.flights.find((f) => f.eventId === e.id);
              return (
                <button
                  className="agenda-row"
                  key={e.id}
                  onClick={() => edit(e)}
                >
                  <span
                    className="agenda-dot"
                    style={{ background: colors[e.category] }}
                  />
                  <span className="agenda-time">
                    {time(new Date(p.start).toISOString(), zone)}
                    {!p.arrival && (
                      <small>{time(new Date(p.end).toISOString(), zone)}</small>
                    )}
                  </span>
                  <span className="agenda-name">
                    <b>
                      {p.arrival
                        ? "Arrive in " +
                          (trip.destinations.find(
                            (d) => d.id === trip.presentation?.homeId,
                          )?.name ?? flight?.to)
                        : e.title}
                    </b>
                    <small>
                      {p.arrival
                        ? flight?.number + " · " + flight?.to
                        : e.location}
                      {flight && !p.arrival
                        ? " · " +
                          time(e.end, e.endZone) +
                          " arrival (" +
                          zoneLabel(e.endZone, e.end) +
                          ")"
                        : ""}
                    </small>
                  </span>
                  {e.protected && (
                    <ShieldCheck
                      className="protected-icon"
                      size={15}
                      aria-label="Protected"
                    />
                  )}
                  <ChevronRight size={15} className="row-arrow" />
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
export function DayCard({
  day,
  overview = false,
  filter = "all",
  trading = false,
}: {
  day: string;
  overview?: boolean;
  filter?: Category | "all";
  trading?: boolean;
}) {
  const { trip, mode, go, selectDay } = usePlanner();
  const [collapsed, setCollapsed] = useState(false);
  const city = dayCity(trip, day),
    zone = viewZone(mode, city.zone),
    h = trip.hotels.find((h) => h.arrival <= day && h.departure > day);
  const idx = trip.journal.findIndex((j) => j.date === day);
  const dates = overview ? tripDates(trip) : [];
  const returnEvent = trip.events.find(
    (e) => e.id === returnLeg(trip)?.eventId,
  );
  const home = trip.destinations.find(
    (d) => d.id === trip.presentation?.homeId,
  );
  const clockName = (zone: Zone) =>
    zone === "America/Los_Angeles"
      ? "Pacific time"
      : zone === "Asia/Tokyo"
        ? "Japan time"
        : zone.replaceAll("_", " ");
  const hasArrival =
    returnEvent &&
    mode === "Local" &&
    wall(returnEvent.end, returnEvent.endZone).slice(0, 10) === day;
  return (
    <article
      className="card day-card"
      id={"day-" + day}
      aria-label={dateLabel(day) + " itinerary"}
    >
      {overview && (
        <div className="card-top">
          <span className="eyebrow">
            <i />
            Daily itinerary
          </span>
          <div className="pager">
            <button
              aria-label="Previous day"
              disabled={day === dates[0]}
              onClick={() => selectDay(dates[dates.indexOf(day) - 1])}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              aria-label="Next day"
              disabled={day === dates.at(-1)}
              onClick={() => selectDay(dates[dates.indexOf(day) + 1])}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
      <div className="day-title">
        <h2>
          {trip.presentation?.dayLabels?.[day] ?? city.name}
          {h && (
            <>
              {" "}
              <span className="sep">·</span> {h.name}
            </>
          )}
        </h2>
        {!overview && (
          <button
            className="icon-btn push"
            aria-label={(collapsed ? "Expand " : "Collapse ") + day}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            <ChevronDown
              size={17}
              style={{ transform: collapsed ? "rotate(-90deg)" : "" }}
            />
          </button>
        )}
      </div>
      <div className="location-line">
        <CalendarDays size={14} aria-hidden="true" />
        <time dateTime={day}>{dateLabel(day)}</time>
        {idx >= 0 && (
          <span className="trade-badge">
            <TrendingUp size={12} />
            Trading day {idx + 1}
          </span>
        )}
        <span className="zone-tag">
          {zoneLabel(zone, instant(day, "12:00", zone))}
        </span>
      </div>
      <DayWeather day={day} />
      {!collapsed && (
        <>
          <Lane
            day={day}
            zone={zone}
            laneLabel={
              hasArrival && returnEvent
                ? city.name + " departure · " + clockName(returnEvent.startZone)
                : undefined
            }
            filter={filter}
            trading={trading}
            showAgenda
          />
          {hasArrival && (
            <Lane
              day={day}
              zone={returnEvent.endZone}
              laneLabel={
                home?.name + " arrival · " + clockName(returnEvent.endZone)
              }
              filter={filter}
              trading={trading}
              arrival
              showAgenda
            />
          )}
        </>
      )}
      {overview && (
        <button className="card-foot" onClick={() => go("Daily itinerary")}>
          View full itinerary <ArrowRight size={15} />
        </button>
      )}
    </article>
  );
}
export function ZoneSelect() {
  const { mode, setMode } = usePlanner();
  return (
    <label className="select-wrap">
      <Globe2 size={14} />
      <select
        aria-label="Time display"
        value={mode}
        onChange={(e) => setMode(e.target.value as typeof mode)}
      >
        <option value="Local">Destination time</option>
        <option value="Pacific">Pacific time</option>
        <option value="Eastern">Eastern time</option>
      </select>
    </label>
  );
}
export function Itinerary() {
  const { day, selectDay, trip } = usePlanner();
  const dates = tripDates(trip);
  const [filter, setFilter] = useState<Category | "all">("all"),
    [trading, setTrading] = useState(false);
  return (
    <>
      <Heading
        title="Daily itinerary"
        detail={dateRange(trip.startDate, trip.endDate)}
      >
        <AddActivity />
      </Heading>
      <div className="toolbar">
        <ZoneSelect />
        <label className="select-wrap">
          <SlidersHorizontal size={14} />
          <select
            aria-label="Category filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {labels[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={trading}
            onChange={(e) => setTrading(e.target.checked)}
          />{" "}
          Trading only
        </label>
        <label className="select-wrap">
          <Clock3 size={14} />
          <select
            aria-label="Jump to day"
            value={day}
            onChange={(e) => {
              selectDay(e.target.value);
              document
                .getElementById("day-" + e.target.value)
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            {dates.map((d) => (
              <option key={d} value={d}>
                {dateLabel(d, { month: "short", day: "numeric" })}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="legend">
        {categories.map((c) => (
          <span key={c}>
            <i style={{ background: colors[c] }} />
            {labels[c]}
          </span>
        ))}
        <span>
          <i style={{ background: "#b6b9bb" }} />
          Unallocated
        </span>
      </div>
      <div className="stack">
        {dates.map((d) => (
          <DayCard key={d} day={d} filter={filter} trading={trading} />
        ))}
      </div>
    </>
  );
}
