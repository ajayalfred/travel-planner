"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { X, ArrowUpRight } from "lucide-react";
import type { Mode, TimelineEvent, Trip, HotelStay, Flight } from "@/lib/model";
export type Page =
  | "Overview"
  | "Daily itinerary"
  | "Flights"
  | "Hotels"
  | "Trading schedule"
  | "Experiences"
  | "Budget";
export type Overlay =
  | {
      kind: "event";
      event: TimelineEvent;
      fresh?: boolean;
      flight?: Flight;
      experience?: boolean;
    }
  | { kind: "hotel"; id: string; draft?: HotelStay }
  | { kind: "tools" }
  | { kind: "weather"; cityId: string; month: string }
  | { kind: "map"; cityId?: string }
  | null;
export type Planner = {
  trip: Trip;
  update: (fn: (t: Trip) => Trip) => boolean;
  importTrip: (t: Trip) => boolean;
  reset: () => boolean;
  mode: Mode;
  setMode: (m: Mode) => void;
  open: (m: Overlay) => void;
  notify: (s: string) => void;
  go: (p: Page) => void;
  day: string;
  selectDay: (s: string) => void;
};
export const PlannerContext = createContext<Planner | null>(null);
export function usePlanner() {
  const p = useContext(PlannerContext);
  if (!p) throw new Error("Planner context required");
  return p;
}
export function Dialog({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={drawer ? "dialog drawer" : "dialog"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current!.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            onClose();
        }
      }}
      aria-label={title}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button
          className="icon-btn"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Outside({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  return (
    <a className="link" href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <ArrowUpRight size={14} />
    </a>
  );
}
export function Metric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}
export function Heading({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      {children}
    </div>
  );
}
