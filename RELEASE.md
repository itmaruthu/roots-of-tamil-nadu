# Phase 5F release and judging checklist

Use Node 22 or later. Install with `npm ci`, run `npm run release`, then `npm run serve`. The release gate validates data, runs unit tests, builds the site and checks local links, offline assets, security headers and common secret patterns. Publish only the contents of `dist/`. Keep the previous deployment available for rollback.

## Rehearsal

Open [the presentation](http://127.0.0.1:8080/?pitch=1) and follow [the five-minute script](DEMO.md). Open the standalone replay in a second tab. Use the arrow keys to advance. The replay is a capture and the guided request sequence is simulated. Use synthetic details for demonstrations.

With the server running, use a second terminal on macOS or Linux.

```sh
npx playwright install chromium webkit
npm audit --audit-level=moderate
for suite in browser webkit accessibility phase3 memory companion journey demo; do
  npm run "test:$suite" || exit 1
done
```

The last test rebuilds and plays back `.preview/Roots-offline.html` with network access disabled. The guide can reload offline after a successful first visit. Live requests, new map tiles and host acceptance need connectivity.

## Deployment

- The default build targets https://yaadhum-oore.netlify.app at the domain root. Set SITE_URL before rebuilding for another origin. Netlify should process the join form and apply `_headers`. Check form detection on the target site.
- GitHub Pages sets BASE_PATH and disables Netlify forms. Pages does not apply `_headers`. Use a host supporting response headers for full protection. Vercel uses its own header configuration and disables Netlify forms. Review its Supabase allowlist if the project changes.
- Keep service credentials and database passwords out of the web build. Confirm Supabase auth origins, row policies and Realtime subscriptions on the target project. Use an isolated test project for new two-device acceptance races. Verify one successful acceptance, traveller notification and aggregate updates, then clear test fixtures.
- On HTTPS verify CSP, HSTS, frame restrictions, HTML revalidation and guide-worker.js revalidation. The loopback HTTP server omits the HTTPS upgrade directive for local WebKit. Test a deep link, a refresh after a new deployment and permission denial for voice and location.
- Before public launch, check Tamil pronunciation and focus order with VoiceOver and TalkBack on physical devices. Confirm text zoom, landscape, keyboard input and poor connectivity. Automated axe scans cover selected states and cannot certify accessibility. Dependency, static and row-policy checks cannot establish complete security.
