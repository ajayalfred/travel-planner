"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  LockKeyhole,
  SlidersHorizontal,
} from "lucide-react";
import { finances, usd } from "@/lib/finance";
import { dateLabel, nights, time, viewZone, wall } from "@/lib/time";
import { Field, Heading, Metric, usePlanner } from "./shared";
import { TradingDayForm } from "./TripEntries";
import { ZoneSelect } from "./Timeline";
import type { BudgetItem } from "@/lib/model";
function Amount({
  label,
  value,
  save,
  min = 0,
}: {
  label: string;
  value: number | null;
  save: (n: number | null) => void;
  min?: number;
}) {
  return (
    <Field label={label}>
      <input
        aria-label={label}
        type="number"
        step=".01"
        min={min}
        placeholder="Unrecorded"
        key={String(value)}
        defaultValue={value ?? ""}
        onBlur={(e) => {
          if (e.target.validity.valid) {
            const n = e.target.value === "" ? null : Number(e.target.value);
            if (n !== value) save(n);
          } else {
            e.target.reportValidity();
            e.target.value = String(value ?? "");
          }
        }}
      />
    </Field>
  );
}
export function Budget() {
  const { trip, update, open } = usePlanner(),
    f = finances(trip);
  const setLine = (
    id: string,
    key: keyof Pick<BudgetItem, "estimate" | "prepaid" | "actual" | "cityId">,
    value: number | string | null,
  ) =>
    update((t) => ({
      ...t,
      budget: t.budget.map((b) => (b.id === id ? { ...b, [key]: value } : b)),
    }));
  return (
    <>
      <Heading
        title="Trip budget"
        detail="USD estimates, payments and recorded expenses."
      />
      <div className="metric-grid card top-metrics">
        <Metric label="Total vacation estimate" value={usd(f.estimate)} />
        <Metric label="Prepaid" value={usd(f.prepaid)} />
        <Metric label="Remaining to pay" value={usd(f.outstanding)} />
        <Metric label="Actual spending" value={usd(f.actual)} />
      </div>
      <section className="card section-card">
        <span className="eyebrow">
          <SlidersHorizontal size={14} />
          Budget calculator
        </span>
        <h2>Expense breakdown</h2>
        <p className="muted">
          Open a category to adjust its allowance or record a payment. Itemized
          activities draw from the category allowance.
        </p>
        {f.byCategory.map((row, i) => {
          const item = trip.budget.find((b) => b.category === row.category);
          return (
            <details className="budget-row" key={row.category}>
              <summary>
                <span
                  className="category-mark"
                  style={{
                    background: [
                      "#ab95d2",
                      "#d7aa70",
                      "#8092b0",
                      "#43a89a",
                      "#69b8a3",
                      "#cd77a1",
                    ][i],
                  }}
                />
                <b>{row.category}</b>
                <span className="budget-bar">
                  <i
                    style={{
                      width:
                        (row.estimate / Math.max(1, f.estimate)) * 100 + "%",
                    }}
                  />
                </span>
                <span>{usd(row.estimate)}</span>
                <ChevronDown size={15} />
              </summary>
              <div className="budget-controls">
                {row.category === "Hotels" ? (
                  <div className="stack">
                    {trip.hotels.map((h) => (
                      <button
                        className="line-link"
                        key={h.id}
                        onClick={() => open({ kind: "hotel", id: h.id })}
                      >
                        {h.name}
                        <span>
                          {usd(h.rate)} / night <ArrowUpRight size={13} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : row.category === "Rail" && trip.train.length ? (
                  <div>
                    {trip.train.map((r) => (
                      <button
                        className="line-link"
                        key={r.id}
                        onClick={() =>
                          open({
                            kind: "event",
                            event: trip.events.find((e) => e.id === r.eventId)!,
                          })
                        }
                      >
                        {r.service} · Edit rail estimate
                        <ArrowUpRight size={14} />
                      </button>
                    ))}
                  </div>
                ) : (
                  item && (
                    <>
                      <Amount
                        label={row.category + " allowance (USD)"}
                        value={item.estimate}
                        save={(n) => setLine(item.id, "estimate", n ?? 0)}
                      />
                      <input
                        aria-label={row.category + " budget slider"}
                        type="range"
                        min="0"
                        max={Math.max(
                          row.category === "Flights" ? 25000 : 5000,
                          item.estimate,
                        )}
                        step="10"
                        value={item.estimate}
                        onChange={(e) =>
                          setLine(item.id, "estimate", +e.target.value)
                        }
                      />
                    </>
                  )
                )}
                {item && (
                  <>
                    <div className="form-grid">
                      <Amount
                        label="Additional actual cost (USD)"
                        value={item.actual}
                        save={(n) => setLine(item.id, "actual", n)}
                      />
                      <Amount
                        label="Additional prepaid (USD)"
                        value={item.prepaid}
                        save={(n) => setLine(item.id, "prepaid", n ?? 0)}
                      />
                    </div>
                    <Field label="Assign category allowance and additional expenses to">
                      <select
                        value={item.cityId ?? ""}
                        onChange={(e) =>
                          setLine(item.id, "cityId", e.target.value || null)
                        }
                      >
                        <option value="">Trip-wide / unassigned</option>
                        {trip.destinations.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </>
                )}
                <small>
                  Recorded actual {usd(row.actual)} · Prepaid {usd(row.prepaid)}
                  . Enter only amounts not already recorded on activities or
                  stays.
                </small>
              </div>
            </details>
          );
        })}
      </section>
      <div className="two-col">
        <section className="card section-card">
          <h2>Expenses by city</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>City</th>
                  <th>Estimate</th>
                  <th>Actual</th>
                </tr>
              </thead>
              <tbody>
                {f.byCity.map((r) => (
                  <tr key={r.name}>
                    <td>{r.name}</td>
                    <td>{usd(r.estimate)}</td>
                    <td>{usd(r.actual)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="card section-card">
          <h2>Break-even estimates</h2>
          <dl className="figures">
            <div>
              <dt>Average per vacation day</dt>
              <dd>{usd(f.perDay)}</dd>
            </div>
            <div>
              <dt>Target per US trading day</dt>
              <dd>{f.target === null ? "—" : usd(f.target)}</dd>
            </div>
            <div>
              <dt>If flights were prepaid</dt>
              <dd>
                {f.exFlights === null ? "—" : usd(f.exFlights) + " / day"}
              </dd>
            </div>
            <div>
              <dt>Actual less estimate</dt>
              <dd>{usd(f.actual - f.estimate)}</dd>
            </div>
            <div>
              <dt>Realized net P&L less trip cost</dt>
              <dd>{usd(f.surplus)}</dd>
            </div>
          </dl>
          <small>
            Targets are hypothetical. Vacation average uses{" "}
            {Math.max(1, nights(trip.startDate, trip.endDate))} vacation days.
          </small>
        </section>
      </div>
    </>
  );
}
export function Trading() {
  const { trip, update, mode, open } = usePlanner(),
    f = finances(trip),
    [tab, T] = useState("Sessions"),
    [selected, S] = useState(trip.journal[0]?.id ?? "");
  const journal = [...trip.journal].sort((a, b) =>
      a.date.localeCompare(b.date),
    ),
    entry = journal.find((j) => j.id === selected) ?? journal[0];
  const edit = (
    key: "opening" | "closing" | "notes",
    value: number | string | null,
  ) =>
    update((t) => ({
      ...t,
      journal: t.journal.map((j) =>
        j.id === entry.id ? { ...j, [key]: value } : j,
      ),
    }));
  let running = 0;
  const points = journal
    .map((j, i) => {
      running += (j.opening ?? 0) + (j.closing ?? 0);
      return {
        day: i + 1,
        v: running,
        exists: j.opening !== null || j.closing !== null,
      };
    })
    .filter((p) => p.exists);
  const low = Math.min(0, ...points.map((p) => p.v)),
    high = Math.max(1, f.forecast, ...points.map((p) => p.v)),
    y = (v: number) => 105 - ((v - low) / (high - low)) * 88,
    x = (n: number) => 12 + (n * 470) / Math.max(1, journal.length);
  return (
    <>
      <Heading
        title="Trading schedule"
        detail={
          journal.length +
          " scheduled US trading " +
          (journal.length === 1 ? "day" : "days")
        }
      >
        <TradingDayForm />
      </Heading>
      {journal.length === 0 ? (
        <p className="empty">
          Add a US trading date to plan its sessions and record results.
        </p>
      ) : (
        <>
          <div className="toolbar">
            <div className="segments">
              {["Sessions", "Trading journal"].map((s) => (
                <button
                  className={tab === s ? "selected" : ""}
                  key={s}
                  onClick={() => T(s)}
                  aria-pressed={tab === s}
                >
                  {s}
                </button>
              ))}
            </div>
            {tab === "Sessions" && <ZoneSelect />}
          </div>
          {tab === "Sessions" ? (
            <section className="card section-card">
              <span className="eyebrow">
                <LockKeyhole size={13} />
                Protected windows
              </span>
              <h2>US market sessions</h2>
              <p className="muted">
                Opening 9:30–11:30 AM Eastern · Closing 3–4 PM Eastern. Rows
                follow the US market date.
              </p>
              <div className="session-list">
                {journal.map((j) => (
                  <div key={j.id}>
                    <div className="session-day">
                      <b>
                        {dateLabel(j.date, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </b>
                      <small>
                        {trip.destinations.find((d) => d.id === j.cityId)?.name}
                      </small>
                    </div>
                    {(["opening", "closing"] as const).map((k) => {
                      const e = trip.events.find(
                        (e) =>
                          e.id ===
                          trip.sessions.find(
                            (s) => s.date === j.date && s.kind === k,
                          )?.eventId,
                      );
                      if (!e) return <small key={k}>Session removed</small>;
                      const z = viewZone(mode, e.startZone),
                        a = wall(e.start, z).slice(0, 10),
                        b = wall(e.end, z).slice(0, 10);
                      return (
                        <button
                          className={"session-entry " + k}
                          key={k}
                          onClick={() => open({ kind: "event", event: e })}
                        >
                          <span>
                            {k === "opening" ? "Opening" : "Closing"}
                            {a !== j.date
                              ? " · " +
                                dateLabel(a, {
                                  weekday: "short",
                                  day: "numeric",
                                  month: "short",
                                })
                              : ""}
                          </span>
                          <b>
                            {time(e.start, z)} – {time(e.end, z)}
                            {b !== a ? " (+1 day)" : ""}
                          </b>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <>
              <div className="metric-grid card top-metrics">
                <Metric
                  label="Realized gross P&L"
                  value={usd(f.gross)}
                  detail={f.done + " completed days"}
                />
                <Metric label="After reserve" value={usd(f.net)} />
                <Metric
                  label="Remaining daily target"
                  value={
                    f.remainingTarget === null
                      ? "No days left"
                      : usd(f.remainingTarget)
                  }
                  detail="Hypothetical"
                />
              </div>
              <section className="card section-card">
                <span className="eyebrow">
                  <BookOpen size={14} />
                  Trading journal
                </span>
                <h2>Cumulative performance</h2>
                <div className="chart-legend">
                  <span>● Recorded P&L</span>
                  <span>┄ Break-even projection</span>
                </div>
                <svg
                  viewBox="0 0 500 130"
                  className="chart"
                  role="img"
                  aria-label={
                    "Cumulative realized gross P&L " +
                    usd(f.gross) +
                    " versus projected trip cost " +
                    usd(f.forecast)
                  }
                >
                  {[low, (low + high) / 2, high].map((v, i) => (
                    <line
                      key={i}
                      x1="12"
                      x2="482"
                      y1={y(v)}
                      y2={y(v)}
                      stroke="var(--border)"
                    />
                  ))}
                  <line
                    x1={x(0)}
                    y1={y(0)}
                    x2={x(journal.length)}
                    y2={y(f.forecast)}
                    stroke="var(--gold)"
                    strokeDasharray="4 4"
                  />
                  <polyline
                    points={[
                      [x(0), y(0)],
                      ...points.map((p) => [x(p.day), y(p.v)]),
                    ]
                      .map((p) => p.join(","))
                      .join(" ")}
                    fill="none"
                    stroke="#4db78a"
                    strokeWidth="2"
                  />
                  {points.map((p) => (
                    <circle
                      key={p.day}
                      cx={x(p.day)}
                      cy={y(p.v)}
                      r="3"
                      fill="#4db78a"
                    >
                      <title>
                        Day {p.day} · {usd(p.v)}
                      </title>
                    </circle>
                  ))}
                  <text x="12" y="123">
                    {dateLabel(journal[0].date, {
                      month: "short",
                      day: "numeric",
                    })}
                  </text>
                  <text x="482" y="123" textAnchor="end">
                    {dateLabel(journal.at(-1)!.date, {
                      month: "short",
                      day: "numeric",
                    })}
                  </text>
                </svg>
                <div className="chart-summary">
                  <span>
                    Net break-even progress{" "}
                    <b>
                      {f.forecast
                        ? ((f.net / f.forecast) * 100).toFixed(1)
                        : "0"}
                      %
                    </b>
                  </span>
                  <span>
                    Trip target <b>{usd(f.forecast)}</b>
                  </span>
                </div>
                <div className="form-grid">
                  <Field label="Tax reserve (%)">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={trip.tax}
                      onChange={(e) =>
                        update((t) => ({
                          ...t,
                          tax: Math.min(100, Math.max(0, +e.target.value)),
                        }))
                      }
                    />
                  </Field>
                  <Metric
                    label="Reserve on positive cumulative profit"
                    value={usd(f.reserve)}
                  />
                </div>
              </section>
              <section className="card section-card">
                <h2>Daily records</h2>
                <div className="journal-days">
                  {journal.map((j, i) => (
                    <button
                      className={j.id === entry.id ? "selected" : ""}
                      aria-label={"Edit US market date " + j.date}
                      key={j.id}
                      onClick={() => S(j.id)}
                    >
                      {Number(j.date.slice(-2))}
                    </button>
                  ))}
                </div>
                <div className="card-top">
                  <h3>{dateLabel(entry.date)}</h3>
                  <span className="badge">
                    {trip.destinations.find((d) => d.id === entry.cityId)?.name}
                  </span>
                </div>
                <div className="form-grid" key={entry.id}>
                  <Amount
                    label="Opening-session P&L (USD)"
                    min={-1e9}
                    value={entry.opening}
                    save={(n) => edit("opening", n)}
                  />
                  <Amount
                    label="Closing-session P&L (USD)"
                    min={-1e9}
                    value={entry.closing}
                    save={(n) => edit("closing", n)}
                  />
                </div>
                <Field label="Journal notes">
                  <textarea
                    rows={2}
                    value={entry.notes}
                    onChange={(e) => edit("notes", e.target.value)}
                  />
                </Field>
                <div className="journey-foot">
                  <b>Realized daily total</b>
                  <strong>
                    {entry.opening === null && entry.closing === null
                      ? "Unrecorded"
                      : usd((entry.opening ?? 0) + (entry.closing ?? 0))}
                  </strong>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
