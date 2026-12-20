"use client";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  CircleDollarSign,
  Globe2,
  MapPin,
  Route,
} from "lucide-react";
import { finances, loyalty, usd } from "@/lib/finance";
import { dateRange, nights, stops } from "@/lib/time";
import { WeatherReading } from "./Weather";
import { stayMonths } from "@/lib/weather";
import { DayCard } from "./Timeline";
import { usePlanner } from "./shared";
export function Overview() {
  const { trip, go, open, day } = usePlanner(),
    f = finances(trip),
    hotels = [...trip.hotels].sort((a, b) =>
      a.arrival.localeCompare(b.arrival),
    );
  const route = stops(trip);
  const metrics = [
    {
      icon: CircleDollarSign,
      label: "Trip budget",
      value: usd(f.estimate),
      target: "Budget",
    },
    {
      icon: BedDouble,
      label: "Hyatt nights",
      value: loyalty(trip).count,
      target: "Hotels",
    },
    {
      icon: ChartNoAxesColumnIncreasing,
      label: "Trading days",
      value: trip.journal.length,
      target: "Trading schedule",
    },
    {
      icon: Globe2,
      label: "Cities",
      value: route.length,
      target: "map",
    },
  ] as const;
  return (
    <>
      <section className="hero" aria-labelledby="trip-title">
        {trip.presentation?.cover && (
          <img
            src={trip.presentation.cover}
            alt={trip.presentation.caption ?? ""}
          />
        )}
        <div className="hero-scrim" />
        <div className="hero-copy">
          <span className="eyebrow">
            <i />
            Personal travel planner
          </span>
          <h1 id="trip-title">{trip.name}</h1>
          <div className="hero-date">
            <CalendarDays size={16} />
            {dateRange(trip.startDate, trip.endDate)}
          </div>
        </div>
        {trip.presentation?.caption && (
          <div className="hero-location">
            <MapPin size={13} />
            {trip.presentation.caption}
          </div>
        )}
      </section>
      <div className="stat-strip">
        {metrics.map(({ icon: Icon, label, value, target }) => (
          <button
            key={label}
            onClick={() =>
              target === "map" ? open({ kind: "map" }) : go(target)
            }
          >
            <span className="stat-icon">
              <Icon size={20} strokeWidth={1.6} />
            </span>
            <span>
              <small>{label}</small>
              <strong>{value}</strong>
            </span>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <DayCard day={day} overview />
        <aside className="route-aside">
          <section className="card route-card">
            <div className="card-top">
              <span className="eyebrow">
                <i />
                Trip route
              </span>
              <Route size={17} />
            </div>
            <h2>Destinations</h2>
            <div className="route-list">
              {route.map((d) => {
                const h = hotels.find((h) => h.cityId === d.id),
                  active = h && day >= h.arrival && day < h.departure;
                return (
                  <div key={d.id} className="route-item">
                    <button
                      className={"route-stop " + (active ? "active" : "")}
                      onClick={() => open({ kind: "map", cityId: d.id })}
                    >
                      <span className="route-node" />
                      {d.photo && <img src={d.photo} alt="" />}
                      <span className="route-text">
                        <b>{d.name}</b>
                        <small>
                          {h
                            ? dateRange(h.arrival, h.departure) +
                              " · " +
                              nights(h.arrival, h.departure) +
                              " nights"
                            : d.region || d.zone.replaceAll("_", " ")}
                        </small>
                      </span>
                      <ChevronRight size={13} />
                    </button>
                    <div className="route-weather">
                      {stayMonths(
                        h?.arrival ?? d.arrival ?? trip.startDate,
                        h?.departure ?? d.arrival ?? trip.endDate,
                      ).map((month) => (
                        <WeatherReading
                          key={month}
                          city={d}
                          month={month}
                          compact
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <button className="card-foot" onClick={() => open({ kind: "map" })}>
              <MapPin size={14} />
              Explore map
              <ArrowUpRight size={14} />
            </button>
          </section>
          <button
            className="journal-shortcut"
            onClick={() => go("Trading schedule")}
          >
            <span className="stat-icon">
              <ChartNoAxesColumnIncreasing size={18} />
            </span>
            <span>
              <b>Trading journal</b>
              <small>
                {f.done} of {trip.journal.length} days recorded
              </small>
            </span>
            <ArrowRight size={16} />
          </button>
        </aside>
      </div>
    </>
  );
}
