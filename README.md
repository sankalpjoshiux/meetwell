# Meetwell

Meetwell finds the best time to talk to people in different timezones.

Add anyone's city and it draws their day as a strip of color: gold for daylight, rose for dawn and dusk, indigo for night. Stack a few people and the hours where everyone is awake light up. Drag across the grid to test a time and see it on each person's clock. Meetwell also suggests windows that wake nobody at 3am.

## Features

- Any city: about 100 curated cities plus every IANA zone your browser knows, or type a zone like `Asia/Tokyo`.
- Correct time math through `Intl`, including DST days (23 or 25 hour columns) and half-hour zones such as India and Nepal.
- Drag with a mouse or finger, or use the arrow keys (Shift extends, Esc clears).
- A "now" line, each person's current time, and "next day" hints when a window crosses midnight.
- Ranked recommended windows, plus windows inside your own free hours.
- Copy any window as plain text for a chat.
- Share link: puts people and zone in the URL. Nothing is stored on a server.
- Saves your settings in the browser. Light and dark themes (follows your system at first), 12 or 24 hour clock.

## Develop

```bash
npm install
npm run dev      # local server
npm test         # time and window logic
npm run build    # typecheck and build to dist/
```

## Deploy

`dist/` is a static site. Upload the whole folder to any static host, in one deploy.
The included workflow (`.github/workflows/deploy.yml`) publishes to GitHub Pages on every push to `main`. Set Pages source to "GitHub Actions" in the repo settings.

## Layout

- `src/lib/time.ts`: timezone math. `windows.ts`: comfort scoring. `storage.ts`: saved state and share links. `theme.ts`: color tokens for both themes.
- `src/components/`: grid, window cards, add form, settings.
