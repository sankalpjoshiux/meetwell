# Meetwell

Meetwell finds the best time to talk to people in different timezones.

Add anyone's city and it draws their day as a strip of color: gold for daylight, rose for dawn and dusk, indigo for night. Stack a few people and the hours where everyone is awake light up. Drag across the grid to test a time and see it on each person's clock. Meetwell also suggests windows that wake nobody at 3am.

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
The included workflow (`.github/workflows/deploy.yml`) publishes to GitHub Pages on every push to `main`. Set Pages source to "GitHub Actions" in the repo settings.

## Layout

- `src/lib/time.ts`: timezone math. `windows.ts`: window search. `meeting.ts`: meeting links, invite text, calendar files. `storage.ts`: saved state and group links. `theme.ts`: color tokens for both themes.
- `src/components/`: grid, suggestions, people card, share step, shared meeting page, settings.
