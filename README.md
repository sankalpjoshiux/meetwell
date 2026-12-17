# Meetwell

Meetwell finds the best time to talk to people in different timezones. Live at [getmeetwell.vercel.app](https://getmeetwell.vercel.app/).

Add anyone's city and see their day as a bar: green when they are awake, grey when they sleep. Stack a few people and the hours where everyone is awake line up. Drag across the timeline, or type a start time and length, to try any time and see it on each person's clock. Meetwell also suggests times that wake nobody at 3am.

## How it works

**1. See everyone's day.** Pick a day, add people by city, and read the timeline. Each row shows that person's local time and date at the selected slot. Suggested times sit below it, ranked by comfort.

![The planner on desktop: a timeline of five people, a selected time panel and suggested times](docs/planner-desktop.png)

**2. Choose any time.** You do not have to use a suggestion. Drag on the timeline in 15 minute steps, or set a start time and a length. If someone would be outside their awake hours, Meetwell warns you and still lets you share it.

![A custom 45 minute time at 8:30 PM, with a warning that five people are outside their awake hours](docs/custom-time.png)

**3. Share it.** "Share link" makes a link that holds the whole meeting: the time, the names and the cities. No account and no server. Each person opens it and sees the time in their own timezone, with Google Calendar and `.ics` buttons.

![The shared meeting page as seen from Tokyo, with a night-time heads-up and calendar buttons](docs/shared-meeting.png)

**4. Use it anywhere.** It works on phones as a two-step flow, and has a dark theme.

<p>
  <img src="docs/planner-mobile.png" alt="The planner on a phone" width="260">
  <img src="docs/dark.png" alt="The planner in dark mode" width="520">
</p>

## Features

- Pick a day, see everyone's awake hours as green bars, and the best overlap as a blue band. Each row shows that person's own date and local time at the selected slot, so a day change is easy to see.
- Desktop: timeline on the left, a sticky "Selected time" panel on the right with local times and share buttons. Phones get a two-step flow.
- Suggested times: ranked slots where everyone is awake, daytime first. If none exist, "Closest times" ranks slots by how few people are outside their awake hours. Any time can be shared; the invite warns who may not be available. Switch between waking hours, work hours or a custom range.
- Share the meeting: pick a slot, then share a link. Each person opens a page showing the time in their own timezone, with Google Calendar and `.ics` buttons. You can also copy the message or open your email app with the invite ready.
- Share the page: the header Share button copies (or opens the share sheet for) a link that reopens the same planner: people, cities, timezone, awake hours, day and group name. Posted in chat or social apps, it shows a preview card.
- Meeting links hold everything in the URL (time, names, cities). No server, no account.
- Any city: about 100 curated cities plus every IANA zone your browser knows, or type a zone like `Asia/Tokyo`.
- Correct time math through `Intl`, including DST days (23 or 25 hour columns) and half-hour zones such as India and Nepal.
- Drag with a mouse or finger, or use the arrow keys (Shift extends, Esc clears).
- Light and dark themes, 12 or 24 hour clock, settings saved in the browser.

## Develop

```bash
npm install
npm run dev      # local server
npm test         # time and window logic
npm run build    # typecheck and build to dist/
```

## Deploy

Set `SITE_URL` when you build, so link previews (Open Graph and Twitter cards, with `public/og.png`) point at your real address:

```bash
SITE_URL=https://your-site.example npm run build
```

`dist/` is a static site. Upload the whole folder to any static host, in one deploy.
On Vercel, import the repo, add `SITE_URL` as an environment variable, and deploy. Vercel builds every push to `main`.

## Layout

- `src/lib/time.ts`: timezone math. `windows.ts`: window search. `meeting.ts`: meeting links, invite text, calendar files. `storage.ts`: saved state and group links. `theme.ts`: color tokens for both themes.
- `src/components/`: grid, suggestions, people card, share step, shared meeting page, settings.
