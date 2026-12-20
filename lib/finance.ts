import { buckets, type Bucket, type Trip } from "./model";
import { nights } from "./time";
export const usd = (v: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(v);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const totalNights = (t: Trip) =>
  sum(t.hotels.map((h) => nights(h.arrival, h.departure)));
type CostRow = {
  cityId: string | null;
  category: Bucket;
  estimate: number;
  actual: number;
  prepaid: number;
};
export function finances(t: Trip) {
  const rows: CostRow[] = [];
  for (const category of buckets) {
    const items = t.budget.filter((b) => b.category === category);
    const events = t.events.filter((e) => e.budget === category);
    for (const e of events)
      rows.push({
        cityId: e.cityId,
        category,
        estimate: e.estimate ?? 0,
        actual: e.actual ?? 0,
        prepaid: 0,
      });
    if (category === "Hotels")
      for (const h of t.hotels)
        rows.push({
          cityId: h.cityId,
          category,
          estimate: h.rate * nights(h.arrival, h.departure),
          actual: h.actual ?? 0,
          prepaid: h.prepaid,
        });
    let allocated = sum(events.map((e) => e.estimate ?? 0));
    for (const b of items) {
      const assigned = Math.min(allocated, b.estimate);
      rows.push({
        cityId: b.cityId,
        category,
        estimate: b.estimate - assigned,
        actual: b.actual ?? 0,
        prepaid: b.prepaid,
      });
      allocated -= assigned;
    }
  }
  const aggregate = (rows: CostRow[]) => ({
    estimate: sum(rows.map((r) => r.estimate)),
    actual: sum(rows.map((r) => r.actual)),
    prepaid: sum(rows.map((r) => r.prepaid)),
  });
  const byCategory = buckets.map((category) => ({
    category,
    ...aggregate(rows.filter((r) => r.category === category)),
  }));
  const byCity = [
    ...t.destinations.map((d) => ({ id: d.id, name: d.name })),
    { id: null, name: "Trip-wide / unassigned" },
  ].map((d) => ({ ...d, ...aggregate(rows.filter((r) => r.cityId === d.id)) }));
  const { estimate, actual, prepaid } = aggregate(rows);
  const recorded = t.journal.filter(
    (j) => j.opening !== null || j.closing !== null,
  );
  const gross = sum(recorded.map((j) => (j.opening ?? 0) + (j.closing ?? 0)));
  const reserve = (Math.max(0, gross) * t.tax) / 100,
    net = gross - reserve;
  const done = t.journal.filter(
    (j) => j.opening !== null && j.closing !== null,
  ).length;
  const days = t.journal.length,
    remaining = days - done,
    forecast = sum(
      byCategory.map((b) => Math.max(b.estimate, b.actual, b.prepaid)),
    );
  return {
    rows,
    byCategory,
    byCity,
    estimate,
    actual,
    prepaid,
    gross,
    reserve,
    net,
    done,
    remaining,
    forecast,
    outstanding: Math.max(0, forecast - prepaid),
    perDay: estimate / Math.max(1, nights(t.startDate, t.endDate)),
    target: days ? estimate / days : null,
    exFlights: days ? (estimate - byCategory[0].estimate) / days : null,
    surplus: net - forecast,
    remainingTarget: remaining ? Math.max(0, forecast - net) / remaining : null,
  };
}
export function loyalty(t: Trip) {
  const stays = t.hotels.filter((h) => h.eligible),
    count = sum(stays.map((h) => nights(h.arrival, h.departure))),
    spend = sum(stays.map((h) => h.rate * nights(h.arrival, h.departure)));
  const bonus = {
    Unspecified: 0,
    Member: 0,
    Discoverist: 0.1,
    Explorist: 0.2,
    Globalist: 0.3,
  }[t.loyalty.status];
  const projected =
    t.loyalty.existing === null ? null : t.loyalty.existing + count;
  const next =
    projected === null
      ? null
      : [
          { name: "Discoverist", goal: 10 },
          { name: "Explorist", goal: 30 },
          { name: "Globalist", goal: 60 },
        ].find((v) => v.goal > projected);
  return {
    count,
    spend,
    points: Math.floor(spend * 5 * (1 + bonus)),
    bonus,
    projected,
    next,
  };
}
