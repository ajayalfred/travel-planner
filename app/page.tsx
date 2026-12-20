import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import PlannerApp from "@/components/PlannerApp";
import { TripSchema } from "@/lib/model";
import { seedTrip } from "@/lib/seed";
export default function Home() {
  const folder = join(process.cwd(), "trips");
  const templates = [
    seedTrip(),
    ...readdirSync(folder)
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) =>
        TripSchema.parse(JSON.parse(readFileSync(join(folder, f), "utf8"))),
      ),
  ];
  if (new Set(templates.map((t) => t.id)).size !== templates.length)
    throw Error("Bundled trips must have unique IDs.");
  return <PlannerApp templates={templates} />;
}
