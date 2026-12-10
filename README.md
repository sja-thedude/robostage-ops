# RoboStage Ops

**Live demo: [robostage-ops.pages.dev](https://robostage-ops.pages.dev)** · [Русская версия: ?lang=ru](https://robostage-ops.pages.dev/?lang=ru)

[Русская версия](README.ru.md)

A bilingual (English and Russian) web app for a company that runs robot shows and rents robots out for live events. It has two sides:

- **Public site** for customers: show packages, rental rates, the robot lineup, FAQ, and a booking form with a live price estimate.
- **Operator console** for the crew on the floor: a live venue map with robots moving in real time, bookings with double-booking detection, rentals with overdue alerts, invoices and payments, reports, and a written API contract for the robot platform team.

It is a concept demo built for a Product Developer role (software around robots). The robots, navigation, voice and behaviours belong to a separate platform team. This app is the layer operators and customers use. All data is sample data.

![Home page](docs/screenshots/home.png)

## Demo video

A 2:50 walkthrough is on the home page (Watch the demo). Direct link: [robostage-ops.pages.dev/#video](https://robostage-ops.pages.dev/#video). The first half is in Russian, with Russian and English subtitles, on the Russian interface in dark mode. The second half is in English, narrated by the author, on the English interface in light mode. It covers live pricing, the real-time console, emergency stop, double-booking detection and the robot API contract. The Russian narration is AI generated.

## The problem it solves

Robot entertainment companies usually run on spreadsheets, chat threads and a remote control per robot. That breaks down at a live event: nobody sees all robots at once, double bookings are found on the day, and overdue rentals are chased by memory. RoboStage Ops puts booking, live operation and money in one place, and defines the contract the product needs from the robots so the platform team can build against it.

## Features

### Public site
- Hero, use cases, show packages, rental options (hourly, daily, weekly), how booking works, robot lineup with specs, FAQ, contact footer.
- Booking request form: event type, date, time, venue, guests, package or rental, duration, robot, contact details.
- Inline validation with plain language errors, a live estimate that updates as options change (weekend surcharge, robot rate, crowd staff, VAT, deposit), and a confirmation screen with a booking reference. Submitted requests appear in the console.

### Operator console
1. **Live show:** SVG floor map with routes, waypoints and docks; robots move every second. Robot cards show status, battery, signal, position and current command. Start, pause, resume and stop the show, a fleet-wide emergency stop, a command panel (go to waypoint, play routine, return to dock, stop, clear fault), and a live event log with timestamps and an alerts filter.
2. **Bookings:** search, filters by period, status and type, create and edit in a modal, confirm or cancel. Conflicts are flagged when the same robot is booked twice, and the editor warns before you save one.
3. **Rentals:** which robot is out, with whom, where, the return date, and overdue alerts with call and mark-returned actions.
4. **Payments:** invoices with paid, pending, overdue and refunded states, deposits, refunds and totals. Mark as paid is simulated.
5. **Reports:** revenue by month (chart and table view), bookings by type, robot utilization, average rating, CSV export of all bookings.
6. **Robot API:** principles, routes and waypoints, commands, telemetry, error codes, example JSON for every request and response, and a live mock event stream.

### Languages
- EN | RU toggle in every header. Every string comes from a typed dictionary per locale (`src/i18n/en.ts`, `src/i18n/ru.ts`), and a test fails if Russian misses a key.
- Dates, numbers and currency (AED and USD) use `Intl`. Russian plurals use `Intl.PluralRules` (1 робот, 2 робота, 5 роботов).
- The choice is saved in localStorage (wrapped in try/catch) and `?lang=ru` opens the Russian version directly, for example `/console/live?lang=ru`.

### Design
- Light and dark mode, following the system setting with a visible toggle. Dark mode uses its own palette, not an inversion.
- All illustrations are original SVGs drawn for this project.
- Phone first: tested at 390px wide, tap targets of at least 44px, tables turn into cards on small screens.
- Keyboard navigable with visible focus, native `<dialog>` modals, skip links, `prefers-reduced-motion` respected.
- Loading skeletons, styled empty states and plain language errors. Add `?robots=offline` to the console URL to see the robot gateway error state.

## Architecture

```
src/
  models/            Typed domain models: Robot, Booking, Rental, Invoice, TelemetryEvent
  services/
    RobotService.ts      Interface the UI depends on
    MockRobotService.ts  Simulated fleet: movement, battery, signal, faults, command acks
    index.ts             Factory: the one place to swap in a real gateway client
  state/             React context: store (bookings, rentals, invoices), fleet, theme, toasts
  lib/               Pure logic: pricing, conflicts, dates, CSV
  i18n/              Dictionaries, plural rules, Intl formatters, provider
  data/seed.ts       Sample data, venue map, robots (generated relative to today)
  components/        UI kit, layout, SVG illustrations
  pages/             Landing, booking form, about, 404, console tabs
```

Key decisions:

- **The robot layer is behind an interface.** `RobotService` defines connect, snapshot and event subscriptions, commands, show state and emergency stop. The console never touches the mock directly, so a WebSocket or SSE gateway client can replace it in `services/index.ts` without UI changes.
- **Events are language neutral.** The service emits codes and ids (`waypoint_reached`, `E204`, `battery`), and the UI renders them in the current language. The same rule is written into the API contract.
- **Emergency stop has no confirmation dialog and no simulated latency.** In a live show a second click costs time. Reset is the deliberate step.
- **Pricing and conflict checks are pure functions**, shared by the booking form, the console editor, the seed data and the tests.
- **Sample data is generated relative to today**, so upcoming shows and overdue rentals always look current.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Vitest. Fonts: Unbounded, Onest and JetBrains Mono (self-hosted, all with Cyrillic). Hosted on Cloudflare Pages.

## Run it

Requires Node 20 or newer.

```bash
git clone https://github.com/sja-thedude/robostage-ops.git
cd robostage-ops
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: pricing, conflicts, plurals, dictionary checks
npm run build      # type check and production build into dist/
```

### Environment variables

None are required. `.env.example` lists `VITE_ROBOT_SERVICE`, reserved for choosing a real robot gateway client later.

### Deploy to Cloudflare Pages

```bash
npm run build
npx wrangler pages deploy dist --project-name robostage-ops
```

`public/_redirects` sends every route to `index.html` so deep links like `/console/bookings` work.

## Screenshots

| Live show (Russian, dark) | Reports (dark) |
| --- | --- |
| ![Live show](docs/screenshots/live-ru-dark.png) | ![Reports](docs/screenshots/reports-dark.png) |

| Bookings | Phone (Russian) |
| --- | --- |
| ![Bookings](docs/screenshots/bookings.png) | ![Phone](docs/screenshots/phone-ru.png) |

## About

Built by Syeda Juveria Afreen (SJA), Full-Stack Developer and Product Lead.
[LinkedIn](https://www.linkedin.com/in/sja-thedude) · [sja.sjapathway.com](https://sja.sjapathway.com) · [GitHub](https://github.com/sja-thedude)

MIT licence.
