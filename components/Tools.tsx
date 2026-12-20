"use client";
import { useRef, useState } from "react";
import { CalendarArrowDown, Download, FileUp, RotateCcw } from "lucide-react";
import { exportCalendar, exportTrip } from "@/lib/files";
import { TripSchema } from "@/lib/model";
import { Dialog, usePlanner } from "./shared";
import credits from "@/public/photos/credits.json";
export function Tools() {
  const { trip, importTrip, reset, open, notify } = usePlanner(),
    input = useRef<HTMLInputElement>(null),
    [error, E] = useState("");
  return (
    <Dialog title="Trip tools" onClose={() => open(null)}>
      <div className="form-body">
        <p className="muted">
          Changes are saved in this browser. Export a JSON backup to move your
          planner to another device.
        </p>
        <button className="tool-item" onClick={() => exportTrip(trip)}>
          <Download />
          Export complete trip JSON
        </button>
        <button className="tool-item" onClick={() => input.current?.click()}>
          <FileUp />
          Import trip JSON
        </button>
        <input
          className="sr-only"
          ref={input}
          type="file"
          accept=".json,application/json"
          aria-label="Choose trip JSON"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            e.target.value = "";
            try {
              if (f.size > 10e6) throw Error("Choose a JSON file under 10 MB.");
              const result = TripSchema.safeParse(JSON.parse(await f.text()));
              if (!result.success)
                throw Error(
                  "Invalid trip file: " + result.error.issues[0].message,
                );
              if (importTrip(result.data)) {
                notify("Trip imported");
                open(null);
              }
            } catch (e) {
              E(e instanceof Error ? e.message : "Unable to read trip file.");
            }
          }}
        />
        <button
          className="tool-item"
          onClick={() => exportCalendar(trip.events, trip.name)}
        >
          <CalendarArrowDown />
          Export itinerary calendar (.ics)
        </button>
        <button
          className="tool-item danger"
          onClick={() => {
            if (
              confirm(
                "Reset all itinerary, expense, journal and loyalty data to the preferred original trip?",
              ) &&
              reset()
            ) {
              open(null);
              notify("Original trip restored");
            }
          }}
        >
          <RotateCcw />
          Reset to original trip
        </button>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <details className="credits">
          <summary>Photography & map credits</summary>
          <p>
            Victoria Harbour panorama and two preferred-hotel thumbnails
            supplied for this personal planner. The following locally hosted
            photographs are resized WebP derivatives.
          </p>
          {Object.entries(credits).map(([k, c]) => (
            <p key={k}>
              <a href={c.source} target="_blank" rel="noreferrer">
                {c.file}
              </a>{" "}
              · {c.author} ·{" "}
              <a
                href={c.licenseUrl || c.source}
                target="_blank"
                rel="noreferrer"
              >
                {c.license}
              </a>
            </p>
          ))}
          <p>
            Natural Earth public-domain boundaries. City road and water data ©{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap contributors
            </a>
            , ODbL 1.0.
          </p>
        </details>
      </div>
    </Dialog>
  );
}
