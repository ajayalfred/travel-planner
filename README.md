# Travel Desk

A home for every trip. Open Asia Trip to see how warm Hong Kong gets in May, check tomorrow’s flight, or find out when the US market opens in Tokyo. When the next journey comes along, give it a trip of its own.

![Travel Desk home page with the trip switcher, Hong Kong skyline, daily timeline and destination list](docs/homepage.webp)

Choose **Trips → New trip** to start with a name, dates, destinations and time zones. Switch trips from any page. If you’re comparing hotels, you’ll land on the next trip’s hotels. Each trip keeps its own itinerary, bookings, budget and trading journal.

## Run it

Use Node.js 22.13+ and npm.

```sh
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [localhost:3000](http://localhost:3000). Use **Trip tools** for JSON backups and calendar exports. Edits are saved in the current browser. To ship another itinerary with the same app, commit its exported JSON under [trips/](trips/).

## Deploy

Import this repo into Vercel as a Next.js project. Set the server-side variables `PLANNER_USER` and `PLANNER_PASSWORD` for Preview and Production before deploying. The hosted planner requires sign-in. Trip files and screenshots in Git share the repository’s visibility.

Run `npm test` and `npm run build` for local verification. Photography and map attribution are available in **Trip tools → Photography & map credits** and the [photo credits](public/photos/credits.json).
