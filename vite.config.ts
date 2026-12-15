import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

// Link previews need absolute URLs. Set SITE_URL when building for a real host:
//   SITE_URL=https://example.com/meetwell npm run build
function siteMeta(): Plugin {
  const site = (process.env.SITE_URL ?? "").replace(/\/+$/, "");
  return {
    name: "site-meta",
    transformIndexHtml(html) {
      const tags = site
        ? [
            `<link rel="canonical" href="${site}/" />`,
            `<meta property="og:url" content="${site}/" />`,
            `<meta property="og:image" content="${site}/og.png" />`,
            `<meta property="og:image:width" content="1200" />`,
            `<meta property="og:image:height" content="630" />`,
            `<meta property="og:image:alt" content="Meetwell: a timeline of everyone's awake hours with the best overlap highlighted" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:image" content="${site}/og.png" />`,
          ].join("\n    ")
        : `<meta name="twitter:card" content="summary" />`;
      return html.replace("<!--SITE_META-->", tags);
    },
  };
}

// base "./" lets the build work from any static host path (GitHub Pages, Netlify, a folder).
export default defineConfig({
  base: "./",
  plugins: [react(), siteMeta()],
  test: { environment: "node", env: { TZ: "UTC" } },
});
