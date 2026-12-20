"use client";
import { useState, useEffect, useRef } from "react";
import {
  BedDouble,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  Compass,
  LayoutDashboard,
  LockKeyhole,
  MapPinned,
  Menu,
  ChevronsUpDown,
  Luggage,
  Moon,
  Plane,
  PlaneTakeoff,
  Settings2,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { TripNavigator } from "./TripNavigator";
import {
  lastTripKey,
  legacyKey,
  libraryIds,
  normalizeTrip,
  readRecord,
  saveRecord,
  tripPrefix,
} from "@/lib/trip-library";
import { TripSchema, type Trip, type Mode } from "@/lib/model";

import { PlannerContext, type Overlay, type Page } from "./shared";
import { Overview } from "./Overview";
import { Itinerary } from "./Timeline";
import { Flights, Hotels, Experiences } from "./Directories";
import { Budget, Trading } from "./Money";
import { EventEditor, HotelEditor } from "./Editors";
import { WeatherDetails } from "./Weather";
import { Maps } from "./Maps";
import { Tools } from "./Tools";
const nav = [
  { page: "Overview", icon: LayoutDashboard },
  { page: "Daily itinerary", icon: CalendarDays },
  { page: "Flights", icon: Plane },
  { page: "Hotels", icon: BedDouble },
  { page: "Trading schedule", icon: ChartNoAxesCombined },
  { page: "Experiences", icon: Compass },
  { page: "Budget", icon: Wallet },
] as const;
const slug = (s: string) => s.toLowerCase().replaceAll(" ", "-");
function initialDay(trip: Trip) {
  const focus = trip.presentation?.focusDate;
  return focus && focus >= trip.startDate && focus <= trip.endDate
    ? focus
    : trip.startDate;
}
const href = (page: Page, id: string) =>
  "#" + slug(page) + "?trip=" + encodeURIComponent(id);
export default function PlannerApp({ templates }: { templates: Trip[] }) {
  const [trip, T] = useState(templates[0]),
    [trips, library] = useState(templates),
    [navigator, showNavigator] = useState(false),
    [mode, M] = useState<Mode>("Local"),
    [day, D] = useState(initialDay(templates[0])),
    [page, P] = useState<Page>("Overview"),
    [overlay, O] = useState<Overlay>(null),
    [theme, H] = useState("dark"),
    [mobile, B] = useState(false),
    [message, N] = useState(""),
    [fault, F] = useState(""),
    [ready, R] = useState(false);
  const mobileRef = useRef<HTMLDialogElement>(null);
  const activeId = useRef(trip.id);
  function show(t: Trip) {
    if (activeId.current !== t.id) {
      O(null);
      D(initialDay(t));
      window.scrollTo(0, 0);
    } else
      D((day) => (day < t.startDate || day > t.endDate ? initialDay(t) : day));
    activeId.current = t.id;
    T(t);
  }
  useEffect(() => {
    function route() {
      const [path, query] = location.hash.slice(1).split("?");
      const nextPage =
        nav.find((n) => slug(n.page) === path)?.page ?? "Overview";
      try {
        const all = libraryIds(localStorage, templates).map(
          (id) => readRecord(localStorage, id, templates).trip,
        );
        const requested =
          new URLSearchParams(query).get("trip") ??
          localStorage.getItem(lastTripKey);
        const selected = all.find((t) => t.id === requested) ?? all[0];
        library(all);
        show(selected);
        F("");
        history.replaceState(null, "", href(nextPage, selected.id));
        localStorage.setItem(lastTripKey, selected.id);
      } catch {
        F("Unable to read the trip library in this browser.");
      }
      P(nextPage);
      B(false);
      showNavigator(false);
    }
    function sync(e: StorageEvent) {
      if (e.key === lastTripKey) return;
      if (
        e.key === null ||
        e.key === legacyKey ||
        e.key?.startsWith(tripPrefix)
      ) {
        try {
          const all = libraryIds(localStorage, templates).map(
            (id) => readRecord(localStorage, id, templates).trip,
          );
          library(all);
          show(all.find((t) => t.id === activeId.current) ?? all[0]);
          F("");
        } catch {
          F("Unable to read the trip library in this browser.");
        }
      }
    }
    route();
    try {
      H(localStorage.getItem("ate.theme") === "light" ? "light" : "dark");
      const m = localStorage.getItem("ate.zone");
      if (m === "Pacific" || m === "Eastern") M(m);
    } catch {}
    R(true);
    window.addEventListener("hashchange", route);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("hashchange", route);
      window.removeEventListener("storage", sync);
    };
  }, [templates]);
  useEffect(() => {
    document.title = trip.name + " · Travel Desk";
  }, [trip.name]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => N(""), 3500);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (mobile) {
      mobileRef.current?.showModal();
      document.body.style.overflow = "hidden";
    } else mobileRef.current?.close();
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobile]);
  function storeTrip(value: Trip, original: Trip) {
    const next = normalizeTrip(TripSchema.parse(value));
    saveRecord(localStorage, { trip: next, original }, templates);
    library((all) =>
      all.some((t) => t.id === next.id)
        ? all.map((t) => (t.id === next.id ? next : t))
        : [...all, next],
    );
    return next;
  }
  function choose(id: string) {
    const next = readRecord(localStorage, id, templates).trip;
    localStorage.setItem(lastTripKey, id);
    if (location.hash !== href(page, id))
      history.pushState(null, "", href(page, id));
    show(next);
    B(false);
    showNavigator(false);
    O(null);
  }
  function addTrip(t: Trip) {
    if (libraryIds(localStorage, templates).includes(t.id))
      throw Error("A trip with this ID is already in the library.");
    storeTrip(t, t);
    choose(t.id);
  }
  function importTrip(t: Trip) {
    const exists = libraryIds(localStorage, templates).includes(t.id);
    if (
      exists &&
      !confirm(
        "Restore the backup for " +
          t.name +
          "? This replaces that trip’s saved edits.",
      )
    )
      return false;
    let baseline = templates.find((item) => item.id === t.id);
    if (!baseline && exists) {
      try {
        baseline = readRecord(localStorage, t.id, templates).original;
      } catch {
        /* A valid backup can restore a damaged local record. */
      }
    }
    storeTrip(t, baseline ?? t);
    F("");
    choose(t.id);
    N("Trip imported");
    return true;
  }
  function update(fn: (t: Trip) => Trip) {
    if (!ready || fault) return false;
    try {
      const record = readRecord(localStorage, trip.id, templates);
      show(storeTrip(fn(record.trip), record.original));
      F("");
      return true;
    } catch {
      N("Unable to save. Check the fields and available browser storage.");
      return false;
    }
  }
  function reset() {
    try {
      const original =
        templates.find((t) => t.id === trip.id) ??
        readRecord(localStorage, trip.id, templates).original;
      show(storeTrip(original, original));
      F("");
      return true;
    } catch {
      N("Unable to reset this trip. Restore its JSON backup.");
      return false;
    }
  }
  function go(p: Page) {
    P(p);
    location.hash = href(p, trip.id);
    B(false);
    window.scrollTo(0, 0);
  }
  function themeToggle() {
    const next = theme === "light" ? "dark" : "light";
    H(next);
    try {
      localStorage.setItem("ate.theme", next);
    } catch {
      N("Theme applied for this session.");
    }
  }
  useEffect(() => {
    const query = matchMedia("(min-width:721px)");
    const closeOnDesktop = () => {
      if (query.matches) B(false);
    };
    query.addEventListener("change", closeOnDesktop);
    return () => query.removeEventListener("change", closeOnDesktop);
  }, []);
  const sidebar = (
    <>
      <div className="brand">
        <span className="brand-symbol">
          <PlaneTakeoff size={23} strokeWidth={1.7} />
        </span>
        <span>
          Travel <em>Desk</em>
        </span>
      </div>
      <button
        className="trip-switcher"
        aria-label={"Switch trip, current trip: " + trip.name}
        aria-haspopup="dialog"
        onClick={() => {
          B(false);
          showNavigator(true);
        }}
      >
        <Luggage size={18} />
        <span>
          <small>Trips</small>
          <b>{trip.name}</b>
        </span>
        <ChevronsUpDown size={14} />
      </button>
      <nav aria-label="Planner navigation">
        {nav.map(({ page: p, icon: Icon }) => (
          <a
            key={p}
            href={href(p, trip.id)}
            aria-current={p === page ? "page" : undefined}
            className={p === page ? "active" : ""}
            onClick={(e) => {
              e.preventDefault();
              go(p);
            }}
          >
            <Icon size={17} strokeWidth={1.65} />
            {p}
            {p === page && <i />}
          </a>
        ))}
      </nav>
      <div className="sidebar-foot">
        <button
          onClick={() => {
            B(false);
            O({ kind: "map" });
          }}
        >
          <MapPinned size={17} />
          Destination map
        </button>
        <span>
          <i />
          Local workspace
          <LockKeyhole size={12} />
        </span>
      </div>
    </>
  );
  return (
    <PlannerContext.Provider
      value={{
        trip,
        mode,
        setMode: (m) => {
          M(m);
          try {
            localStorage.setItem("ate.zone", m);
          } catch {}
        },
        day,
        selectDay: D,
        open: O,
        go,
        update,
        importTrip,
        reset,
        notify: N,
      }}
    >
      <div className="app-shell">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <aside className="sidebar">{sidebar}</aside>
        <dialog
          className="mobile-nav"
          ref={mobileRef}
          onCancel={() => B(false)}
          aria-label="Navigation"
        >
          <button
            className="mobile-close icon-btn"
            aria-label="Close navigation"
            onClick={() => B(false)}
          >
            <X size={18} />
          </button>
          {sidebar}
        </dialog>
        <main id="main" className="main">
          <header className="topbar">
            <button
              className="mobile-menu icon-btn"
              onClick={() => B(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              <Compass size={14} />
              <button
                className="breadcrumb-trip"
                aria-label="Choose trip"
                onClick={() => showNavigator(true)}
              >
                {trip.name}
              </button>
              <ChevronRight size={13} />
              <b>{page}</b>
            </div>
            <div className="header-actions">
              <button
                onClick={themeToggle}
                className="icon-btn theme"
                aria-label={
                  "Switch to " + (theme === "dark" ? "light" : "dark") + " mode"
                }
              >
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <button
                onClick={() => O({ kind: "tools" })}
                className="small-button"
              >
                <Settings2 size={14} />
                Trip tools
              </button>
            </div>
          </header>
          <div className="content" key={trip.id}>
            {fault && (
              <p className="error" role="alert">
                {fault}
              </p>
            )}
            {page === "Overview" ? (
              <Overview />
            ) : page === "Daily itinerary" ? (
              <Itinerary />
            ) : page === "Flights" ? (
              <Flights />
            ) : page === "Hotels" ? (
              <Hotels />
            ) : page === "Trading schedule" ? (
              <Trading />
            ) : page === "Experiences" ? (
              <Experiences />
            ) : (
              <Budget />
            )}
          </div>
        </main>
      </div>
      {navigator && (
        <TripNavigator
          trips={trips}
          active={trip.id}
          onClose={() => showNavigator(false)}
          onChoose={choose}
          onCreate={addTrip}
          onImport={importTrip}
        />
      )}
      {overlay?.kind === "event" && (
        <EventEditor
          key={overlay.event.id}
          source={overlay.event}
          fresh={overlay.fresh}
          newFlight={overlay.flight}
          newExperience={overlay.experience}
        />
      )}
      {overlay?.kind === "hotel" && (
        <HotelEditor id={overlay.id} draft={overlay.draft} />
      )}
      {overlay?.kind === "map" && <Maps initial={overlay.cityId} />}
      {overlay?.kind === "weather" && (
        <WeatherDetails cityId={overlay.cityId} month={overlay.month} />
      )}
      {overlay?.kind === "tools" && <Tools />}
      <div aria-live="polite" className={message ? "toast" : "sr-only"}>
        {message && (
          <>
            <Check size={14} />
            {message}
          </>
        )}
      </div>
    </PlannerContext.Provider>
  );
}
