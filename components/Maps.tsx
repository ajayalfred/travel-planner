"use client";
import { useEffect, useState, useMemo } from "react";
import { stops } from "@/lib/time";
import { MapPin } from "lucide-react";
import { Dialog, Field, usePlanner } from "./shared";
type Path = [number, number][];
type Line = ["road" | "water" | "land", Path];
export function Maps({ initial }: { initial?: string }) {
  const { trip, open } = usePlanner(),
    [city, C] = useState(initial ?? ""),
    [selected, S] = useState(""),
    [lines, L] = useState<Line[]>([]),
    [error, E] = useState(false);
  const d = trip.destinations.find((d) => d.id === city);
  const entries = city
    ? [
        ...trip.hotels
          .filter((h) => h.cityId === city)
          .map((h) => ({
            id: h.id,
            label: h.name,
            detail: h.address,
            lat: h.lat,
            lon: h.lon,
          })),
        ...trip.experiences
          .filter((x) => x.cityId === city)
          .map((x) => ({
            id: x.id,
            label: x.name,
            detail: x.venue,
            lat: x.lat,
            lon: x.lon,
          })),
      ]
    : stops(trip).map((d) => ({
        id: d.id,
        label: d.name,
        detail: d.region,
        lat: d.lat,
        lon: d.lon,
      }));
  const places = entries.filter(
    (p): p is typeof p & { lat: number; lon: number } =>
      p.lat !== null && p.lon !== null,
  );
  const streetMap = d && ["SGN", "HKG", "TYO", "KIX"].includes(d.code);
  const basemap = streetMap ? "/" + d.code + ".json" : "/world-land.json";
  useEffect(() => {
    const controller = new AbortController();
    L([]);
    E(false);
    fetch(basemap, {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((data) => L(streetMap ? data : data.map((p: Path) => ["land", p])))
      .catch(() => {
        if (!controller.signal.aborted) E(true);
      });
    return () => controller.abort();
  }, [basemap, streetMap]);
  const lons = places.map((p) => p.lon),
    lats = places.map((p) => p.lat);
  if (!places.length) {
    lons.push(-180, 180);
    lats.push(-65, 80);
  }
  const west = Math.min(...lons),
    east = Math.max(...lons),
    north = Math.max(...lats),
    south = Math.min(...lats),
    mid = (north + south) / 2,
    cos = Math.cos((mid * Math.PI) / 180);
  const scale = Math.min(
    520 / (Math.max(streetMap ? 0.012 : 3, east - west) * cos),
    260 / Math.max(streetMap ? 0.01 : 2, north - south),
  );
  const project = (x: number, y: number) => [
    300 + (x - (west + east) / 2) * cos * scale,
    165 - (y - mid) * scale,
  ];
  const convert = (coords: Path) =>
    coords
      .map(
        ([x, y], i) =>
          (i ? "L" : "M") +
          project(x, y)
            .map((n) => n.toFixed(1))
            .join(" "),
      )
      .join("");
  function choose(id: string) {
    if (city) S(id);
    else {
      C(id);
      S("");
    }
  }
  const base = useMemo(
    () =>
      lines.map(([type, points], i) => (
        <path
          key={i}
          d={convert(points) + (type === "land" ? "Z" : "")}
          fill={type === "land" ? "#32443e" : "none"}
          stroke={
            type === "road"
              ? "#45504b"
              : type === "water"
                ? "#49747a"
                : "#637064"
          }
          strokeWidth={type === "water" ? 2 : 0.7}
        />
      )),
    [lines, west, east, north, south, scale],
  );
  const picked = entries.find((p) => p.id === selected);
  return (
    <Dialog title="Destination map" onClose={() => open(null)}>
      <div className="form-body">
        <Field label="Map area">
          <select
            value={city}
            onChange={(e) => {
              C(e.target.value);
              S("");
            }}
          >
            <option value="">Full trip route</option>
            {stops(trip).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <svg
          viewBox="0 0 600 330"
          className={"offline-map " + (city ? "city-map" : "")}
          role="img"
          aria-label={
            d ? d.name + " hotels and experiences" : trip.name + " route"
          }
        >
          <rect width="600" height="330" fill={city ? "#242c2c" : "#142528"} />
          {base}
          {!city && (
            <polyline
              fill="none"
              stroke="#d5bb88"
              strokeWidth="1.8"
              strokeDasharray="6 5"
              points={places
                .map((p) => project(p.lon, p.lat).join(","))
                .join(" ")}
            />
          )}
          {[...places]
            .sort(
              (a, b) => Number(a.id === selected) - Number(b.id === selected),
            )
            .map((p) => {
              const [x, y] = project(p.lon, p.lat);
              return (
                <g
                  key={p.id}
                  onClick={() => choose(p.id)}
                  style={{ cursor: "pointer" }}
                >
                  <title>{p.label}</title>
                  <circle
                    cx={x}
                    cy={y}
                    r={p.id === selected ? 12 : 9}
                    fill={p.id === selected ? "white" : "#d6ba84"}
                    stroke="#182321"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={y + 3.4}
                    textAnchor="middle"
                    fill="#1b2420"
                    fontSize="10"
                  >
                    {places.indexOf(p) + 1}
                  </text>
                </g>
              );
            })}
        </svg>
        <small>
          {city ? "Approximate venue pins · " : ""}
          {streetMap ? (
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              © OpenStreetMap contributors · ODbL
            </a>
          ) : (
            "Boundaries from Natural Earth · public domain"
          )}
          {d?.code === "KIX" && (
            <>
              {" "}
              ·{" "}
              <a
                href="https://openfreemap.org/"
                target="_blank"
                rel="noreferrer"
              >
                OpenFreeMap
              </a>{" "}
              /{" "}
              <a
                href="https://openmaptiles.org/"
                target="_blank"
                rel="noreferrer"
              >
                OpenMapTiles
              </a>
            </>
          )}
        </small>
        {!places.length && (
          <small>No coordinates recorded for this area.</small>
        )}
        {error && <small>Base map unavailable. Location pins are shown.</small>}
        {picked && (
          <div className="notice">
            <MapPin size={15} />
            <span>
              {picked.label} · {picked.detail}
            </span>
          </div>
        )}
        <div className="map-places">
          {entries.map((p, i) => (
            <button
              key={p.id}
              className={p.id === selected ? "selected" : ""}
              onClick={() => choose(p.id)}
            >
              <span>
                {places.some((x) => x.id === p.id)
                  ? places.findIndex((x) => x.id === p.id) + 1
                  : "·"}
              </span>
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </Dialog>
  );
}
