import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("desktop overview, preferred hotels and local map", async ({ page }) => {
  const origins = new Set<string>(),
    errors: string[] = [];
  page.on("request", (r) => origins.add(new URL(r.url()).origin));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Asia Trip", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Hong Kong · Hyatt Centric Victoria Harbour",
    }),
  ).toBeVisible();
  await expect(page.getByText("Friday, May 14", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Explore map" }).click();
  await page.getByLabel("Map area").selectOption({ label: "Hong Kong" });
  await page
    .getByRole("dialog", { name: "Destination map" })
    .getByRole("button", { name: /Hyatt Centric Victoria Harbour/ })
    .click();
  await expect(page.getByText(/1 North Point Estate Lane/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "Hotels", exact: true }).click();
  await expect(
    page.getByText("Hôtel des Arts Saigon", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("17,700", { exact: true }).first()).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: "Hotel Toranomon Hills" })
    .click();
  await page.getByRole("button", { name: "Edit stay" }).click();
  await page.getByLabel("Nightly estimate (USD)").fill("500");
  await page.getByRole("button", { name: "Save hotel" }).click();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.getByText("$20,040", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  expect(origins.size).toBe(1);
});
test("create, protect, persist, export, edit and remove an activity", async ({
  page,
}) => {
  await page.goto("/#daily-itinerary");
  await page.getByRole("button", { name: "Add activity" }).click();
  await page.getByLabel("Activity title").fill("Harbour walk");
  await page.getByLabel("Start", { exact: true }).fill("2027-05-14T21:45");
  await page.getByLabel("End", { exact: true }).fill("2027-05-14T22:15");
  await expect(
    page.getByText(/Protected overlap with US market open/),
  ).toBeVisible();
  await page.getByLabel("Personal notes").fill("Bring camera");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Save activity" }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Harbour walk on timeline", exact: true })
    .click();
  await expect(page.getByLabel("Personal notes")).toHaveValue("Bring camera");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export event ICS" }).click();
  expect(await readFile((await (await file).path())!, "utf8")).toContain(
    "SUMMARY:Harbour walk",
  );
  await page.getByLabel("Activity title").fill("Evening walk");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Save activity" }).click();
  await page
    .getByRole("button", { name: "Evening walk on timeline", exact: true })
    .click();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete activity" }).click();
  await expect(
    page.getByRole("button", { name: "Evening walk on timeline", exact: true }),
  ).toHaveCount(0);
});

test("city weather details and personal estimates agree across views and reloads", async ({
  page,
}) => {
  await page.goto("/");
  const route = page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: "Destinations" }) });
  await route
    .getByRole("button", { name: "Hong Kong May weather details" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Hong Kong weather" });
  await expect(
    dialog.getByRole("link", { name: "WMO World Weather Information Service" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Edit estimate" }).click();
  await dialog.getByLabel("Average high (°C)").fill("30");
  await dialog.getByRole("button", { name: "Save estimate" }).click();
  await page
    .getByRole("link", { name: "Daily itinerary", exact: true })
    .click();
  await page.reload();
  const day = page.getByRole("article", { name: "Friday, May 14 itinerary" });
  await expect(
    day
      .locator("header")
      .getByRole("button", { name: "Hong Kong May weather details" }),
  ).toContainText("76–86°F");
  const last = page.getByRole("article", { name: "Sunday, May 23 itinerary" });
  await expect(
    page.getByRole("button", { name: /^(Collapse|Expand) \d{4}-/ }),
  ).toHaveCount(0);
  await expect(
    last
      .locator("header")
      .getByRole("button", { name: "Tokyo May weather details" }),
  ).toBeVisible();
  await expect(
    last
      .locator("header")
      .getByRole("button", { name: "San Francisco May weather details" }),
  ).toBeVisible();
});
test("budget, journal, backup restore and confirmed reset", async ({
  page,
}) => {
  await page.goto("/#budget");
  await page.locator("summary").filter({ hasText: "Flights" }).click();
  await page.getByLabel("Flights allowance (USD)").fill("12000");
  await page.getByLabel("Flights allowance (USD)").press("Tab");
  await expect(
    page.getByText("$20,040", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("link", { name: "Trading schedule" }).click();
  await page
    .getByRole("button", { name: "Trading journal", exact: true })
    .click();
  await page.getByLabel("Opening-session P&L (USD)").fill("-200");
  await page.getByLabel("Closing-session P&L (USD)").fill("500");
  await page.getByLabel("Journal notes").fill("Recorded");
  await page.getByLabel("Tax reserve (%)").fill("20");
  await expect(page.getByText("$240", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trip tools" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export complete trip JSON" }).click();
  const file = (await (await download).path())!;
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Reset to original trip" }).click();
  await expect(page.getByLabel("Opening-session P&L (USD)")).toBeEmpty();
  await page.getByRole("button", { name: "Trip tools" }).click();
  page.once("dialog", (d) => d.accept());
  await page.getByLabel("Choose trip JSON").setInputFiles({
    name: "trip.json",
    mimeType: "application/json",
    buffer: await readFile(file),
  });
  await expect(page.getByLabel("Opening-session P&L (USD)")).toHaveValue(
    "-200",
  );
});
test("mobile navigation, day filters, split return, and unsaved edits across resize", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("link", { name: "Daily itinerary" }).click();
  await expect(
    page.getByRole("button", { name: "Add activity" }),
  ).toBeVisible();
  const waterfront = page.getByRole("button", {
    name: "Tsim Sha Tsui waterfront on timeline",
    exact: true,
  });
  await expect(waterfront).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Plateau Spa on timeline" }),
  ).toHaveCount(0);
  await page.getByLabel("Trading only").check();
  await expect(waterfront).toHaveCount(0);
  await page.getByLabel("Trading only").uncheck();
  await expect(waterfront).toBeVisible();
  await page.getByLabel("Category filter").selectOption("transport");
  await expect(
    page.getByText("San Francisco arrival · Pacific time"),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /4:35 PM Arrive in San Francisco/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add activity" }).click();
  await page.getByLabel("Activity title").fill("Unsaved plan");
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.getByLabel("Activity title")).toHaveValue("Unsaved plan");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Planner navigation" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 360, height: 800 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("flight edits propagate to the timetable and all four offline maps load", async ({
  page,
}) => {
  const failed: string[] = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(new URL(r.url()).pathname);
  });
  await page.goto("/#flights");
  await page.getByRole("button", { name: "Edit journey" }).first().click();
  await page.getByLabel("Flight number").fill("CX875");
  await page.getByRole("button", { name: "Save activity" }).click();
  await expect(page.getByText(/Cathay Pacific · CX875/)).toBeVisible();
  await page.getByRole("link", { name: "Daily itinerary" }).click();
  await expect(
    page
      .getByRole("button", {
        name: "Cathay Pacific CX875 on timeline",
        exact: true,
      })
      .first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Destination map", exact: true })
    .click();
  for (const [name, code] of [
    ["Ho Chi Minh City", "SGN"],
    ["Hong Kong", "HKG"],
    ["Osaka", "KIX"],
    ["Tokyo", "TYO"],
  ]) {
    const received = page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/" + code + ".json",
    );
    await page.getByLabel("Map area").selectOption({ label: name });
    expect((await received).status()).toBe(200);
  }
  expect(failed).toEqual([]);
});
test("public navigation stays usable when a mobile menu crosses the desktop breakpoint", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(page.getByRole("dialog", { name: "Navigation" })).toHaveCount(0);
  await page.getByRole("link", { name: "Experiences", exact: true }).click();
  await page.getByRole("button", { name: "Social lounge" }).click();
  await page.locator("summary").filter({ hasText: "Lounge Yula" }).click();
  await expect(page.getByText(/¥6,600 base/)).toBeVisible();
});

test("create a trip, plan a stay and switch between isolated trips on desktop and mobile", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#hotels");
  await page
    .getByRole("button", { name: "Switch trip, current trip: Asia Trip" })
    .click();
  await page.getByRole("button", { name: "New trip", exact: true }).click();
  await page.getByLabel("Trip name", { exact: true }).fill("Lisbon weekend");
  await page.getByLabel("Start date", { exact: true }).fill("2028-07-06");
  await page.getByLabel("End date", { exact: true }).fill("2028-07-09");
  await page.getByLabel("Destination", { exact: true }).fill("Lisbon");
  await page.getByLabel("Destination time zone").fill("Europe/Lisbon");
  await page.getByRole("button", { name: "Create trip" }).click();
  await expect(
    page.getByRole("heading", { name: "Preferred hotel stays" }),
  ).toBeVisible();
  await expect(page.getByText("No hotel stays planned yet.")).toBeVisible();
  await page.getByRole("button", { name: "Add stay" }).click();
  await page.getByLabel("Property name").fill("Lisbon guesthouse");
  await page.getByLabel("Nightly estimate (USD)").fill("165");
  await page.getByRole("button", { name: "Save hotel" }).click();
  await expect(
    page.getByText("Lisbon guesthouse", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Lisbon weekend" }),
  ).toBeVisible();
  await expect(page.getByText("$165", { exact: true })).toBeVisible();
  await page
    .getByRole("link", { name: "Trading schedule", exact: true })
    .click();
  await page.getByRole("button", { name: "Add trading date" }).click();
  await page.getByRole("button", { name: "Save trading date" }).click();
  await page
    .getByRole("button", { name: "Trading journal", exact: true })
    .click();
  await page.getByLabel("Opening-session P&L (USD)").fill("42");
  await page.getByLabel("Opening-session P&L (USD)").press("Tab");
  await page.getByRole("link", { name: "Hotels", exact: true }).click();
  const lisbonUrl = page.url();
  await page.reload();
  await expect(
    page.getByText("Lisbon guesthouse", { exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("button", { name: "Switch trip, current trip: Lisbon weekend" })
    .click();
  await page
    .getByRole("dialog", { name: "Trips", exact: true })
    .getByRole("button", { name: /Asia Trip/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Preferred hotel stays" }),
  ).toBeVisible();
  await expect(
    page.getByText("Hôtel des Arts Saigon", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Lisbon guesthouse")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(lisbonUrl);
  await expect(
    page.getByText("Lisbon guesthouse", { exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
