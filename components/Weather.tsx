"use client";
import { useState, type FormEvent } from "react";
import { CloudSun, Plus } from "lucide-react";
import type { Destination } from "@/lib/model";
import {
  monthName,
  monthlyWeather,
  weatherRange,
  weatherStops,
} from "@/lib/weather";
import { Dialog, Field, Outside, usePlanner } from "./shared";

export function WeatherReading({
  city,
  month,
  compact = false,
  showCity = false,
}: {
  city: Destination;
  month: string;
  compact?: boolean;
  showCity?: boolean;
}) {
  const { open } = usePlanner(),
    { value } = monthlyWeather(city, month);
  const details = () => open({ kind: "weather", cityId: city.id, month });
  return (
    <button
      type="button"
      onClick={details}
      className={"weather-reading" + (compact ? " weather-compact" : "")}
      aria-label={city.name + " " + monthName(month) + " weather details"}
      aria-description={
        value
          ? weatherRange(value, "F") +
            (value.wetDays === null
              ? ""
              : ", about " + Math.round(value.wetDays) + " wet days per month")
          : "Add a seasonal estimate"
      }
    >
      {value ? (
        <CloudSun size={compact ? 13 : 15} aria-hidden="true" />
      ) : (
        <Plus size={14} aria-hidden="true" />
      )}
      {showCity && <strong>{city.name}</strong>}
      {compact && <span>{monthName(month)} avg.</span>}
      {value ? (
        <>
          <span className="weather-temp">{weatherRange(value, "F")}</span>
          {!compact && <span>({weatherRange(value, "C")})</span>}
          {value.wetDays !== null && (
            <span className="weather-rain">
              {compact && "· "}~{Math.round(value.wetDays)} wet days/mo
            </span>
          )}
        </>
      ) : (
        <span>Add weather estimate</span>
      )}
    </button>
  );
}
export function DayWeather({ day }: { day: string }) {
  const { trip } = usePlanner(),
    cities = weatherStops(trip, day),
    month = day.slice(5, 7);
  if (!cities.length) return null;
  return (
    <div className="day-weather">
      <span className="weather-kicker">Typical {monthName(month)} weather</span>
      {cities.map((c) => (
        <WeatherReading
          key={c.id}
          city={c}
          month={month}
          showCity={cities.length > 1 || !!trip.presentation?.dayLabels?.[day]}
        />
      ))}
    </div>
  );
}
export function WeatherDetails({
  cityId,
  month,
}: {
  cityId: string;
  month: string;
}) {
  const { trip, update, open, notify } = usePlanner(),
    city = trip.destinations.find((d) => d.id === cityId)!;
  const { value, station } = monthlyWeather(city, month),
    custom = city.weather?.[month];
  const [edit, setEditing] = useState(!value),
    [low, setLow] = useState(String(value?.lowC ?? "")),
    [high, setHigh] = useState(String(value?.highC ?? "")),
    [wet, setWetDays] = useState(String(value?.wetDays ?? "")),
    [error, setError] = useState("");
  const close = () => open(null);
  function persist(reset = false) {
    const success = update((t) => ({
      ...t,
      destinations: t.destinations.map((d) => {
        if (d.id !== cityId) return d;
        const weather = { ...d.weather };
        if (reset) delete weather[month];
        else
          weather[month] = {
            lowC: Number(low),
            highC: Number(high),
            wetDays: wet === "" ? null : Number(wet),
          };
        return { ...d, weather };
      }),
    }));
    if (success) {
      notify(reset ? "Weather estimate removed" : "Weather estimate saved");
      close();
    } else setError("Unable to save this estimate.");
  }
  function save(e: FormEvent) {
    e.preventDefault();
    if (Number(high) < Number(low)) {
      setError("The high must be at or above the low.");
      return;
    }
    persist();
  }
  return (
    <Dialog title={city.name + " weather"} onClose={close}>
      <div className="form-body">
        <h3>{monthName(month)} seasonal estimate</h3>
        {edit ? (
          <form className="weather-form" onSubmit={save}>
            <div className="form-grid">
              <Field label="Average low (°C)">
                <input
                  required
                  type="number"
                  step="any"
                  value={low}
                  onChange={(e) => setLow(e.target.value)}
                />
              </Field>
              <Field label="Average high (°C)">
                <input
                  required
                  type="number"
                  step="any"
                  value={high}
                  onChange={(e) => setHigh(e.target.value)}
                />
              </Field>
            </div>
            <Field label="Typical wet days per month (optional)">
              <input
                type="number"
                min={0}
                max={31}
                step="any"
                value={wet}
                onChange={(e) => setWetDays(e.target.value)}
              />
            </Field>
            <div className="form-actions">
              <button type="submit" className="primary-button">
                Save estimate
              </button>
              <button type="button" className="small-button" onClick={close}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          value && (
            <>
              <p>
                Typical daily low to high{" "}
                <strong>
                  {weatherRange(value, "F")} ({weatherRange(value, "C")})
                </strong>
                .
              </p>
              {value.wetDays !== null && (
                <p>
                  About {Math.round(value.wetDays)} days with precipitation
                  during the month.
                </p>
              )}
              {custom ? (
                <small>Personal estimate saved for this trip.</small>
              ) : (
                station && (
                  <small>
                    Monthly climate averages for {station.period}.{" "}
                    <Outside
                      url={
                        "https://worldweather.wmo.int/en/city.html?cityId=" +
                        station.id
                      }
                    >
                      WMO World Weather Information Service
                    </Outside>
                  </small>
                )
              )}
              <div className="form-actions">
                <button
                  className="small-button"
                  onClick={() => setEditing(true)}
                >
                  Edit estimate
                </button>
                {custom && (
                  <button className="text-btn" onClick={() => persist(true)}>
                    Remove personal estimate
                  </button>
                )}
              </div>
            </>
          )
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
    </Dialog>
  );
}
