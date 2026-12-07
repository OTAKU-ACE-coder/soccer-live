# Soccer Live

![Soccer Live logo](assets/previews/brand.png)

Soccer Live is a football hub with scores, fixtures, club follows, and a personalized news feed. The existing account pages use Supabase Auth.

## Developer

Developed by **coderX**.

## Football app

[Open Soccer Live](https://otaku-ace-coder.github.io/soccer-live/football.html)

The app has a home dashboard, matches across competitions, news, league tables, club discovery, dedicated search results, saved stories, notifications, and settings.

- Premier League, La Liga, Bundesliga, Serie A, Ligue 1, Champions League, FA Cup, and Carabao Cup feeds. The domestic cups display fixtures and results in place of a league table.
- International coverage includes UEFA Nations League, AFCON Qualifying, Concacaf Nations League, men’s and women’s friendlies, both FIFA World Cups, and the Africa Cup of Nations. Open the International competition group to see scores, fixtures and group tables where supplied, and discover and follow national teams.
- Latest matchday, date picker, yesterday/today/tomorrow, live and followed-team filters.
- **All competitions** shows the selected day’s scores grouped by competition, with live, upcoming, final and followed-team filters. Open a scheduled fixture to download its kickoff as a calendar event.
- Match statistics including possession, shots, shots on target, corners, and fouls when supplied.
- Current league tables and club profiles with related matches and stories.
- A newsroom with original data-driven match reports, football explainers, personalised ranking, and a saved reading list. Articles open inside Soccer Live.
- Club follows, searches, and saved stories persist in browser storage. Existing Touchline follows migrate automatically. A signed-in account can also sync follows and saved stories after the preferences migration is deployed. Searches, alerts, and appearance stay on the device.
- Desktop navigation groups football pages and personal pages. Mobile navigation includes a More menu for tables, saved stories, notifications, settings, and account access.
- The home dashboard plays the complete supplied video in a 16:9 landscape frame. Playback begins muted, and the original portrait picture remains visible with black space at the sides.
- Club badges are bundled locally for every catalog team, with remote fallbacks for newly discovered teams. Search expands capped provider responses and keeps up to 100 football results per category. Player portraits are matched by player ID or full name and loaded from their publisher. Failed portraits can recover through Wikipedia (matching name and date of birth) and TheSportsDB. Failed club badges can recover through matching football-club records. Short searches keep the provider’s relevance order so unknown namesakes do not displace the main result. See [image sources](assets/football-image-sources.md).
- Search opens its own address for clubs and players, with profile details and photo fallbacks. Confirmed retired players display Retired in results and profiles. Dated injury reports include the diagnosis, availability, and original source. The provider’s inactive flag alone does not establish retirement.
- Supabase sign-up, login, recovery, and account pages remain connected to the app.

Soccer Live uses ESPN’s unofficial website feeds. It validates score, fixture, standings, roster, and match detail responses and shows an error if a feed changes format. A Cloudflare Worker can cache supported queries. Set the Worker URL as described below to route feed requests through it. Open live matches refresh every 10 seconds and live lists every 15 seconds while the page is visible. Refresh reloads match reports and standings. Match reports are generated from recorded results and available statistics. No match scores or statistics are invented.

Club and league badge sources are recorded in `football-catalog.json`. The bundled FA Cup crests come from the clubs’ Wikipedia articles and the Stafford Rangers club site. Match and standings data come from ESPN’s public website feeds. The stadium photograph is served from the bundled Unsplash asset.

## Design boards

[Download the editable design boards](https://otaku-ace-coder.github.io/soccer-live/design/soccer-live-boards.svg). Drag the SVG into a Figma Design file to edit the desktop, mobile and component groups. The fixtures on the boards are examples.

## Screenshot previews

[Open the Denmark–Norway lineup](https://otaku-ace-coder.github.io/soccer-live/football.html?competition=uefa.nations&match=401861194#matches). Select a player on the pitch to open their profile.

![Denmark’s starting eleven with player portraits on the mobile match screen](assets/previews/denmark-norway-lineup.png)

The lineup screenshot was captured on 18 November 2026.

### Desktop home

![Soccer Live desktop Matchday screen with the score calendar, top navigation and Messi highlights](assets/previews/overview.jpg)

### Mobile home

![Soccer Live mobile Matchday screen with date controls and bottom navigation](assets/previews/mobile.jpg)

### Newsroom

![Soccer Live newsroom with the lead story and latest updates](assets/previews/newsroom.jpg)

### League standings

![Soccer Live league table with recent form](assets/previews/standings.jpg)

### Appearance

![Soccer Live custom theme settings and accent color presets](assets/previews/appearance.jpg)

## Fixtures, squads, and recent form

- Match centre lists scheduled matches for the next 14 days in the selected competition.
- Club profiles show the current squad and upcoming club fixtures. Match details show reported starters, formations and substitutes when available.
- The league table shows the last five completed matches in the selected competition, oldest to newest. Each mark includes the opponent, score and date.
- Player portraits prioritize the currently published official club, UEFA, Premier League, Saudi Pro League and MLS photographs. Photos load directly from their publisher. A limited set of compact thumbnails covers slow sources, head-and-shoulders crops and selected player fallbacks. Credits are recorded in assets/players/current/sources.json. Old full-body cutouts and enlargement effects have been removed. Identity-checked fallbacks remain available where the official feeds lack a portrait.

## Football headlines

News opens with ESPN and Sky Sports football headlines. Use Coverage to pick a publisher, or choose All football for match reports as well. Each headline has a publisher, date and link to the original coverage. GitHub Actions fetches both publishers on a 15-minute schedule and writes the latest snapshot to the news-feed branch. Open tabs check for updates every three minutes and when you return.

## News alerts

Open the bell to follow competitions or Ballon d’Or and choose which updates appear in your inbox. The app checks the supported competition score feeds every three minutes while the page is visible, and loads the previous two matchdays for international coverage. The International football newsroom filter shows reports from those competitions. Recent completed match reports and dated editorial stories can generate alerts. The inbox and unread counts are saved in the current browser. Ballon d’Or coverage comes from Soccer Live editorial articles added to the site.

## Appearance

Open Settings to choose White, Dark, or Custom. White and Dark use monochrome accents. Custom provides 15 accent presets, a color picker, and a sidebar color picker. Theme and color preferences are saved in the current browser and shared with the account pages.

## Local checks

Run `npm ci` and `npm test`. Tests cover account flows, date and club matching, form, reports, feed validation, proxy caching, and preference conflicts.

## Release and hosting

Run `npm run release` before committing a release. It updates browser asset URLs with a hash derived from the site files. Run `npm run release:check` to verify the committed URLs. GitHub Pages serves the static files from the repository.

The pinned Supabase browser bundle lives in `vendor/supabase.js`. After changing the SDK version, run `npm ci`, `npm run vendor`, and `npm run release`. Commit the lockfile, bundle, and license notices.

### Cached football feeds

Deploy the Worker from an authenticated Cloudflare account with `npx wrangler deploy --config worker/wrangler.toml`. Set `SOCCER_LIVE_CONFIG.footballProxy` in `config.js` to the HTTPS URL, then run the release command. The Worker validates and caches supported public requests for 45 seconds at the edge. An empty URL uses the existing direct feed. Confirm the provider’s terms for your use before operating a public proxy.

### Account preference sync

Apply `supabase/migrations/20261116000000_soccer_preferences.sql` to the configured Supabase project. The migration enables RLS and installs owner-only policies before granting authenticated access. Keep server credentials in Supabase. The browser uses the existing publishable key and each signed-in user’s session.

If an account has no sync data yet, it starts with the follows and saved stories on this device. Existing account data loads across devices. Changes made during a network error are queued in a per-account browser cache and retried when the app is online. Settings shows the sync status.

## Account previews

- [Preview directory](https://otaku-ace-coder.github.io/soccer-live/preview.html)
- [Sign up](https://otaku-ace-coder.github.io/soccer-live/index.html)
- [Log in](https://otaku-ace-coder.github.io/soccer-live/index.html?view=login)
- [Reset password](https://otaku-ace-coder.github.io/soccer-live/index.html?view=reset)

The previews use the live forms. Sign-up and password reset can send emails. The account page opens after sign-in.

## Run locally

Serve the project folder over HTTP and open `http://localhost:8000/preview.html`. From the project folder, run `python -m http.server 8000`. For the local confirmation and reset links, allow `http://localhost:8000/index.html` in Supabase.

## Supabase setup

1. Create a Supabase project. In its API settings, copy the project URL and **publishable** key (`sb_publishable_…`) into `config.js`. A legacy **anon** key also works. These values are public. Never paste a secret key (`sb_secret_…`), `service_role` key, database password, or SMTP credentials into this repository or frontend. Runtime key checks cannot make an already published secret safe; rotate any exposed secret immediately.
2. Enable the Email provider in Authentication settings. Enable email confirmation for registration, and set the server password minimum to at least 8 characters (the client uses 8). Stronger server rules are enforced by Supabase and displayed in the form.
3. Under Authentication → URL Configuration, set Site URL to your deployed site and allow the exact callback URL `https://your-domain/path/index.html`. For local development also allow `http://localhost:8000/index.html`. Use the same host consistently; localhost and 127.0.0.1 have separate storage. Keep confirmation/reset email templates using Supabase's standard `ConfirmationURL` link.
4. Configure custom SMTP for production confirmation and recovery emails. The default sender is restricted and is suitable only for testing with allowed recipients. SMTP credentials belong in Supabase settings only.
5. Serve this directory over HTTP locally, for example `python -m http.server 8000`, then open `http://localhost:8000/index.html`. Do not open HTML as `file://`. Deploy over HTTPS. The SDK is served from the pinned local vendor bundle. Account requests still require a connection to Supabase.

## Flow and storage

- `auth-client.js` creates the shared Supabase client. `script.js` handles email/password login, registration, confirmation callbacks, reset emails and password updates. Passwords go directly to Supabase over HTTPS; application code does not store or log them.
- Registration either establishes a session (when confirmation is disabled) or asks the user to check email. Reset requests give a generic success message to avoid exposing account existence. Supabase validation, rate-limit and connection errors appear in the live status message. Fields also use native required/email/password validation and confirmation matching.
- This static browser app explicitly uses the implicit email callback flow. The SDK consumes callback tokens from the URL and emits `PASSWORD_RECOVERY` to show the new-password form; application code then clears the fragment. Do not add third-party analytics that might capture callback URLs. Password-reset links are single use and expire according to project settings.
- The SDK stores access/refresh tokens in browser localStorage, restores sessions and refreshes tokens automatically. Sessions persist across browser restarts until sign-out or expiry/revocation. The old nonfunctional Remember me checkbox has been removed to avoid suggesting a storage choice that does not exist. Never use a shared browser without signing out. Browser tokens are accessible to JavaScript: avoid untrusted scripts and HTML injection. User values/messages are rendered via `textContent`.
- `protected.js` checks `getUser()` with Supabase before revealing the account view, redirects unauthenticated visitors, listens for sign-out (including across tabs), and signs out through Supabase. If configuration or SDK loading fails, content remains hidden and an error is shown.

## Access control boundary

Password recovery survives a reload in the same tab using a sessionStorage marker containing only the user ID, never a password or token. The marker only selects the form; Supabase still authorizes the password update. It is cleared on successful update or sign-out. Stored sessions are verified before automatic navigation, so revoked sessions do not cause redirect loops. Network failures keep account content hidden and display an error.

`protected.html` is a client-side session gate, not a private server resource. Its static HTML/JS can always be downloaded. It contains no confidential data. Any future private data must be protected by Supabase Row Level Security (RLS) with policies tied to `auth.uid()`, or by a backend that validates tokens. Never rely on hidden HTML or browser redirects as data authorization. No database tables or RLS policies are needed for the current account-only page.

## Verification checklist (requires a configured project)

Run `node --test auth.test.cjs` for the local mocked flow tests. These verify application behavior, not live Supabase delivery, browser layout, or server configuration.

- Register with matching passwords; follow confirmation email; verify login and reload persistence.
- Test wrong password, malformed email, mismatched/short passwords and stronger server password rules.
- Request recovery while logged out and while logged in; open the link, change password, sign out, then verify only the new password works. Check expired/used reset links show an error.
- Open `protected.html` without a session: it must redirect without showing account details. With a valid session, it must display the signed-in email.
- Sign out and check the protected page in another tab also redirects. Test token expiry/revocation, offline behavior, and SDK/configuration failures.
- Check desktop/mobile layouts and keyboard focus. Do not use real credentials in screenshots, logs or committed fixtures.

References: [Password-based Auth](https://supabase.com/docs/guides/auth/passwords), [resetPasswordForEmail](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail), [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), [API keys](https://supabase.com/docs/guides/api/api-keys).
