# Sunny Innovation Lab Homepage

Static website for Sunny Innovation Lab.

Published URL:

https://sunnyinnolab.com/

## Structure

* `index.html`: homepage content and product order.
* `styles.css`: responsive layout and visual styling.
* `analytics.js`: shared production-only GA4 initialization and homepage events.
* `.eslintrc.json`: ESLint 8 recommended rules for browser JavaScript.
* `.htmlvalidate.json`: recommended HTML validation with self-closing void tags.
* `.stylelintrc.json`: CSS correctness checks, without formatting-only rules.
* `.checks/contracts.test.mjs`: local GA4 and Sounds contract tests.
* `.checks/notices.test.mjs`: notice limits and save API checks for all four games.
* `.cloudflare/control/`: protected notice editor, Worker and isolated preview.
* `.cloudflare/sounds/`: protected library UI, Worker, Drive client and shared ordering.
* `CNAME`: GitHub Pages custom domain (`sunnyinnolab.com`).
* `sitemap.xml`: sitemap containing the canonical homepage URL only.
* `robots.txt`: allows public-page crawling, excludes `/sounds`, and advertises the homepage sitemap.
* `ads.txt`: AdSense authorized seller record at the site root.
* `meowscape/index.html`: standalone team page restored with the original
  1536 × 1024 `meowscape-team.webp` illustration and no interactive name labels.
* `tools/ga4-retention-connector/`: six-property Apps Script draft. It is
  not the deployed 12-property Personal connector. Publishing this repository
  does not update the Apps Script deployment.
* `worldmovietrailer/index.html`: legacy placeholder with centered World Movie Trailer text; not the separately hosted movie web app.
* `assets/apps/`: app and game images.
* `assets/brand/`: official logo, social preview, favicon, and Apple touch icon.
* `assets/contact-email.svg`: image-based contact email.

The homepage is plain HTML/CSS with vanilla JavaScript, without a package
manager or local build command. Open `index.html` in a browser for local layout
preview; homepage publishing is handled by GitHub Pages. The separate protected
Sounds backend below has its own isolated npm dependency and Worker deployment.

## Game notices

Production /control runs on the existing sunny-notice-control-preview Worker
(the name is historical). Deploy from .cloudflare/control with wrangler deploy
--config wrangler.jsonc. Keep PASSWORD_VERIFIER, SESSION_SECRET, the login
rate limiter and the SQLite NoticeBoard binding. GitHub Pages does not deploy
this Worker. preview.jsonc is isolated and has no public routes.

Admin login uses an eight-hour signed, HTTPS-only HttpOnly cookie scoped to
/control. Drafts and publications are isolated by game and build group.
An API 401 opens an in-page sign-in dialog. Reauthentication preserves both
editors in memory and loads the selected game if its initial read failed.
It never resubmits a notice action. Reloading the tab discards unsaved edits.
The left editor targets the exact latest release and the right editor targets
strictly older releases. Both remain side by side at all widths.
A game shares one revision
and release boundary. Only Start applies a changed boundary to both live groups.
Each side keeps its own messages, schedules, publication IDs and history.
Selecting matching content copies the latest editor's translations, fonts,
enabled flags and schedules once. Editing either side switches to independent
mode without undoing the copy. Matching mode hides Save and Delete on the previous
side only. Start and Cancel remain available on each side. Saving the latest
draft does not save the previous draft.
Only these two targets accept edits. Starting a targeted notice replaces
any legacy all-version publication. Drafts remain separate.
An enabled legacy placeholder without draft text loads the published
translations, frequency and dates. New sections default to off. Local edits and saved drafts
take precedence. The previous notice area shows the published frequency
and dates independently of the editor. Opening the page never republishes
a notice or changes its ID.
Save stores drafts,
blank or disabled screens withdraw their notice, Start publishes both enabled
screens with new IDs, and Delete clears the selected build group. Cancel withdraws
both screen publications for that group without saving edits or clearing drafts
or the last published text. Legacy shared posts require a release boundary to
keep the other group's publication and ID. Revision conflicts return 409.
All four game editors accept eight translations,
one {update} token per translation and optional main-to-result copying.
For all four games, both editors count displayed Unicode code points after NFC
normalization and substitution of the localized {update} label.
Subway Master allows 80 characters on Home and 70 on Result for Korean,
Japanese and both Chinese variants, or 150 and 130 for English, French,
Spanish and German. The other three games retain 60/50 and 110/100
respectively. Subway Master's two leaderboard endpoints forward font settings.
Both screens allow two lines in all four games' editors and save APIs.
German is editor-only for the current seven-language Triple Sum 2 app.
Older Triple Sum 2 app versions can reject Home messages over 80 UTF-16
units or two lines. Copying keeps the whole draft. Shorten over-limit
fields before saving or publishing. Existing publications remain unchanged.
For targeted publications enter the reference release as major.minor.patch.
Subway Master main notices use 10–15 in half-unit steps for both version groups.
The editor bounds existing values on display without saving or republishing.
Result notices and other games accept optional font bounds from 1
to 100 in increments of 0.5. The editor defaults to a
maximum of 17 and a minimum of 11 when no values are saved. The active feed exposes
`maxFontSize` and `minFontSize` alongside `notice` when configured.
For Subway Master Home the Worker also supplies missing bounds and clamps
published values to `noticePolicies["subway-master"].mainFont` on read.
Active Subway Master feeds include `maxCharacters`, a map of all eight
language codes to that screen's limits from `subwayLimits`. Keep limits
within 1–1,024 Unicode code points and large enough for the localized link.
To change limits, update the Worker policy and deploy Control. No stored
draft or publication needs rewriting. Compatible apps read both screens
at launch via the leaderboard servers. The Home card accommodates font sizes
up to 40 on one line or 21 on two lines. Long messages can still ellipsize.
Worker version `3dcc8676-9106-4a7e-afbf-9c463d43edc2` deployed this behavior
on December 23, 2026. It derives limits on public reads without writing drafts
or publications. Both Subway Master leaderboard hosts matched the live
eight-language Home publication and the empty Result feed. Populated Result
responses were checked locally. Other games retain their existing feed format.
The optional flags `bold` and `semiBold` are mutually exclusive per screen
and version. Both default to unchecked. Rendering requires app support.
Each notice can specify independent `fontColor` and `boxColor` values in
`#RRGGBB` format. Both offer 16 swatches and omit the field for the app default.
The box palette uses `#A0968B` in place of the font palette's indigo (`#303F9F`).
`boxColor: "none"` requests text without a background or border. It does not
disable the notice. Rendering this option requires support in the app.
Previously saved custom colors remain selectable for their notice.
Latest matches exactly and previous matches strictly older versions.
Both range modes use Korean time, from the selected start minute up to but
not including the end minute. Defaults are today at 01:00 and three days
later at 23:59 KST. Legacy date-only ranges include the entire final day.
Once and rangeOnce are per device and
screen. Missing translations are not displayed.

The game IDs are `subway-master`, `swish`, `sus-in-the-garden` and `triple-sum-2`.
Their editor URLs are `/control/subwaymaster`, `/control/swish`,
`/control/susinthegarden` and `/control/triplesum`, respectively.
Login returns to the requested game. The base `/control` opens Subway Master.
Each uses its own /control/api/{game} board. Earlier untagged drafts remain
read-only for manual copying until deletion. Untagged notices require explicit
publication with translations before they appear in the feed.

Public GET /control/public/{game}?screen=home&appVersion=1.1.18
(or screen=result) exposes only the applicable published translations,
ID, once flag and time until the next scheduled boundary. The secure Subway
leaderboard notice endpoint consumes this feed independently of score handling.

## Password-Protected Sounds Library (deployed 2026-10-23)

`/sounds` is a separate Cloudflare Worker, not a GitHub Pages password screen.
Source and deployment configuration are in `.cloudflare/sounds/` (a dot directory,
excluded by GitHub Pages' default Jekyll processing). The homepage remains static.
There is no plaintext password or audio in this repository, no GA4 in the library,
and no sounds URL in the public sitemap. `robots.txt` disallows `/sounds`; this is
only crawl guidance, not access control.

The interface selects BGM / Sound Effect, then a homepage app/game, then shows
filenames with play/pause and download controls. Only one sound plays at a time.
No demo audio is substituted. Upload/generation UI is not included in this first
category/list implementation. Add/manage files in the configured Drive folders.
While the page is visible, the selected category/app's already loaded file pages
are checked every 30 seconds and reconciled by file ID. New files appear without
reloading the page or interrupting the current sound. Renames/sizes update in
place; deleting the currently playing file stops that playback. Hidden tabs
pause background checks; returning to the tab checks immediately. Polls never
overlap. Changing selections cancels stale polls; partially failed page batches
do not replace the visible list. A failed check preserves the list, shows the
existing connection error, and stops polling until a manual refresh or selection
change succeeds. Session expiry returns to the password form. No automatic
network-error retry is added by the list-polling mechanism.

### Shared drag ordering (deployed 2026-10-29)

- Each sound row has a drag handle for mouse/touch reordering. Focus the handle
  and use Up/Down for keyboard ordering; Escape or pointer cancellation cancels
  an unfinished drag. Play/download controls and ordinary page scrolling remain
  separate from the handle. Dragging near the viewport edge scrolls the page.
- Order is stored by stable Drive file ID for each category/app pair in the
  `SOUND_ORDERS` SQLite-backed Durable Object. Every authenticated visitor shares
  the same order across browsers/devices. File names, audio and Drive permissions
  are not changed. New unranked files appear after ranked files in Drive order;
  deleted files are omitted while hidden/paginated IDs retain their saved rank.
- The existing 30-second visible-page refresh fetches the shared order and
  reconciles existing rows without replacing the playing audio control. Refresh
  pauses during dragging/saving. Manual refresh and selection changes also load
  the saved order; new pages are ranked alongside existing rows.
- `POST /sounds/api/order` requires the existing signed session, same-origin
  request and a registered folder. It validates unique, scope-bound file keys,
  integer versions, at most 1,000 keys and a 96 KiB streamed body/record limit.
  A transactional version check rejects stale edits with HTTP 409. Failed saves
  restore the previous visible order and require manual refresh; no automatic
  overwrite or retry is added. Server/storage errors remain visible failures.
- User-facing save errors are `음원 순서를 저장하지 못했습니다. 새로고침 후 다시 시도해 주세요.`
  and, for conflicts, `다른 기기에서 순서가 변경되었습니다. 새로고침 후 다시 시도해 주세요.`
- Deployment must include the client, CSS, HTML, Worker and `order.js` together,
  plus the `SoundOrder` export, `SOUND_ORDERS` binding and `sound-order-v1`
  SQLite migration in `wrangler.jsonc`. Preserve existing secrets, Drive read-only
  access and `/sounds` route boundaries. Do not remove the class/migration on
  rollback or delete its namespace, as that would discard persisted order.
- Baseline main HEAD: `438d91c2009d7d6e3e55a9776aefce3ba1e21eaa`; existing dirty
  README/index.html/robots.txt and untracked `.cloudflare/` work were preserved.
  Source preparation was followed by the owner's explicit deployment/runtime-QA
  approval. Wrangler 4.152.0 deployed version `9e219a8b-8175-48fe-925e-cf02dba7b27f`
  (73.98 KiB upload / 22.23 KiB gzip, startup 5 ms). Browser mouse dragging,
  refresh persistence and a fresh tab loading the same server order were verified.
  The temporary city-candidate swap was restored, keeping Correct then Wrong.
  Chrome-specific QA ended when Computer Use could not establish its URL safely;
  physical touch devices were not checked. The owner subsequently reported that
  they independently tested reordering successfully. No lint/unit tests or Git
  delivery were performed.
- References: [Durable Object storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/),
  [legacy class migrations](https://developers.cloudflare.com/durable-objects/reference/durable-object-class-migrations-legacy/).

### Last visited sound selection (deployed 2026-10-29)

- The last selected category and app/game are saved as IDs in this browser's
  `localStorage` key `sunny-sounds.last-selection.v1`. Returning to the page,
  reloading it or logging back in restores the saved pair before requesting files.
  For example, Sound Effect / Subway Master opens directly after that selection.
- The selected app tab scrolls into view on initial restoration. A first visit
  without a record keeps the existing BGM / Subway Master default. No audio,
  password, session token or sound order is stored in this preference.
- Last location is per browser profile; the separately deployed audio order stays
  server-shared. Clearing site data removes the saved location. Invalid records
  or unavailable browser storage report an error and leave navigation available
  for an explicit category/app selection, without substituting or overwriting
  an existing invalid selection automatically. Write failures preserve the
  selected screen and report that persistence failed.
- Source changed only `client.js`; the Worker API, shared-order storage and
  existing authentication remain unchanged. After the owner's explicit approval,
  deployed with Wrangler 4.152.0 as version `5a9ac0c0-a5f1-4e95-9b89-1cdbd7424491`
  (75.49 KiB upload / 22.64 KiB gzip, startup 3 ms).
- Verified in the authenticated in-app browser: Sound Effect / Subway Master
  survived reload and closing/reopening a tab; Sound Effect / Sky Peacemaker
  also restored in a new tab after changing the selected game. Final saved
  location is Sound Effect / Subway Master, with 8 files and no visible error.
  See [verification record](artifacts/sounds-last-selection-2026-10-29/verification.json)
  and [screen](artifacts/sounds-last-selection-2026-10-29/confirmation.png).
  This verifies the same browser profile, not cross-profile location sharing.
  Browser-process restart, expired-session relogin and physical mobile devices
  were not exercised. No lint/unit tests, commit or push ran.

### Storage and authentication setup

Published URL: https://sunnyinnolab.com/sounds

Category URLs are `/sounds/bgm` and `/sounds/soundeffect`. Each also accepts
an app segment, such as `/sounds/bgm/subwaymaster` or
`/sounds/soundeffect/meowscape`. Category and app segments are matched without
regard to case, and the address bar uses lowercase after sign-in. The URL takes precedence over
any saved selection for the parts it specifies. The base `/sounds` URL still
uses the saved selection (or the initial default). Changing categories or apps
updates browser history without reloading the page.

Triple Sum 2 appears between Meowscape and Sky Peacemaker in both categories.
Its routes are `/sounds/bgm/triplesum2` and `/sounds/soundeffect/triplesum2`.
`DRIVE_FOLDERS` in `.cloudflare/sounds/wrangler.jsonc` maps
`bgm/triple-sum-2` and `sound-effect/triple-sum-2` to separate Google Drive
folders for background music and sound effects, respectively.

Initially, on 2026-10-23 `/sounds` returned a GitHub 404: creating source and
uploading an audio file did not deploy the Worker. Deployment and routing were
subsequently completed; the current login page returns HTTP 200.
Cloudflare browser login was confirmed; Wrangler OAuth was initially expired. R2 was
not activated (its subscription requires user acceptance); source now uses
Google Drive instead and no R2 binding/subscription is required.

* Initial browser inspection using `contact@sunnyinnolab.com` confirmed the
  `BGM > Subway Master` folder contains `subway_master_bright_slow_bgm_80bpm.wav`.
  The connected Drive tool returned 404 for this folder; browser visibility
  does not establish Worker/API access.
* `DRIVE_FOLDERS` maps `category-id/app-id` to allowed Drive folder IDs.
  `bgm/subway-master` is mapped to the user-supplied folder
  `1ljzHAdOteiB3iPGnSW2MNO08AFyX8Ocw`. `sound-effect/subway-master` maps to
  `1WQZ93DdOXvbE1NC-IGMr2aRz8tgAgS1n`. Other selections have no connected folder
  and return an empty list. Configured but inaccessible folders return errors,
  not empty success. Only direct children are listed; shortcuts are excluded.
  Supported extensions: mp3, wav, ogg, m4a, aac, flac, webm. Browsers may differ
  in codec support; unsupported playback reports an error, not another sound.
* On 2026-10-23, created `Sunny Sounds Reader` in the existing empty service-account
  project `windy-orb-475621-q9`, with no project roles or domain-wide delegation:
  `sunny-sounds-reader@windy-orb-475621-q9.iam.gserviceaccount.com`.
  Enabled Google Drive API and confirmed its Enabled status. After action-time
  user confirmation, shared only the selected Subway Master folder as Viewer.
  A later sharing readback unexpectedly showed general access as
  anyone-with-link / Editor, unlike the earlier Restricted state. Its origin
  is unknown. The user explicitly chose to KEEP anyone-with-link / Editor on
  2026-10-23; do not change it to Restricted without a new instruction.
  Consequently, the website password does NOT make the Drive audio confidential
  or prevent direct Drive access/editing. The service account's explicit role
  is Viewer and the server requests only read-only API scope.
  The user created/downloaded its JSON key; the key was then validated against
  this exact service-account email and registered as a Cloudflare Worker secret.
* Store its JSON credential as Worker **secret** `GOOGLE_SERVICE_ACCOUNT`, not
  in this repository, chat, browser code or command history. The server requests
  `drive.readonly` scope and additionally checks every requested audio file's
  current parent against the configured folder for that category/app. The
  dedicated account must not be shared unrelated files. Token exchange uses
  `jose` for JWT signing and fixed Google endpoints; no automatic request retry.
  Worker fetches use `redirect: 'manual'` and reject non-success responses:
  Workers does not support `redirect: 'error'` (the initial production failure).
  API failures expose only fixed diagnostic codes and upstream HTTP status,
  never tokens, private keys, provider error bodies or raw exception messages.
* Configure `PASSWORD_VERIFIER` as a Worker **secret**, formatted
  `100000:<base64url random salt>:<base64url PBKDF2-SHA256 32-byte hash>`.
  The password is the user's approved value; never write it into source,
  command history, a tracked configuration file, or this README.
* Configure independent random `SESSION_SECRET` (at least 32 characters) as a
  Worker secret. Secret creation/entry is a separate account setup step.
* Ensure the apex DNS record is Cloudflare-proxied before installing the two
  exact `/sounds` and `/sounds/*` Worker routes in `wrangler.jsonc`. Preserve
  existing homepage DNS origin and TLS settings; never route `/*` to this Worker.
* Install this subdirectory's locked npm dependency with `npm ci`, then use
  Wrangler from this subdirectory for authorized deployment. The rate-limit
  binding allows five login attempts per minute per client IP per Cloudflare
  location; it is not a globally exact brute-force counter. Confirm namespace
  `2026102201` is unused by another binding before deploying.

Every library and audio request requires a signed, Secure, HttpOnly, SameSite
cookie (8-hour lifetime). POST requests check same-origin; login bodies are
bounded and password verification uses PBKDF2. Private responses are no-store
and noindex. Audio supports byte ranges for seeking and attachment downloads.
Logout clears the browser cookie; an already copied token remains valid until
expiry. Rotating `SESSION_SECRET` invalidates all sessions when explicitly
authorized. The shared password does not provide individual user accounts.

No build, lint, automated test, deployment or runtime security verification was
performed as part of initial source creation. Before calling the service live,
verify signed-out list/audio rejection, wrong-password/rate-limit handling,
login/logout, range playback, downloads and unchanged homepage behavior.
On 2026-10-23, installed the isolated lockfile with
`npm ci --ignore-scripts --no-audit --no-fund` and ran
`npx --yes wrangler deploy --dry-run` (Wrangler 4.152.0): passed, 59.48 KiB
upload / 18.50 KiB gzip. This was local bundling, not a deployment or runtime test.
Wrangler OAuth subsequently completed successfully with account/user read,
Worker script/route write and zone read scopes (plus required background access).
After action-time user confirmation, enabled Cloudflare proxying on the four
apex A records, preserving all four GitHub IPs (`185.199.108.153` through
`185.199.111.153`). MX/TXT, www, World Book Ranking and World Movie Trailer
records were not changed. Only `/sounds` and `/sounds/*` invoke this Worker.

### Deployment verification (2026-10-23)

* Initial verified Worker version: `18963e5d-f7a7-4418-8041-0b72158e1c5f`, Wrangler 4.152.0;
  upload 60.05 KiB / gzip 18.64 KiB; startup 1 ms.
* Registered secret names: `GOOGLE_SERVICE_ACCOUNT`, `PASSWORD_VERIFIER`,
  `SESSION_SECRET`. Secret values were not printed or committed. Transient
  credential/login payload files were removed; the user's original downloaded
  JSON key remains outside this repository.
* Main homepage and `/sounds`: HTTP 200 over HTTPS. Signed-out file list and
  audio requests: HTTP 401. Successful password login and Drive list: HTTP 200.
* `BGM > Subway Master` shows the actual WAV (8,467,244 bytes). Browser play
  switches to pause with no displayed error; pause and category/app switching
  were exercised. No claim of an independent audible listening assessment.
* Audio HEAD: 200, length 8,467,244. Range `bytes=0-63`: 206, 64 bytes,
  `Content-Range: bytes 0-63/8467244`, RIFF header. Full download: 200,
  attachment disposition, 8,467,244 bytes, MD5 `d0330f07a476117d32b1def18c06fc57`.
* Logout endpoint: 200 and cookie expiration (`Max-Age=0`). No lint or automated
  test suite was run. Wrong-password/rate-limit runtime behavior, session expiry,
  other browsers/codecs and mobile viewports remain unverified.

Automatic-list update deployed later on 2026-10-23 as Worker version
`48b3608e-019d-4b34-b4db-72b0b0093ae4` (63.61 KiB / gzip 19.56 KiB,
startup 2 ms). The served client includes the 30-second timer, visibility
lifecycle and keyed reconciliation. The existing browser tab was reloaded once
to install the new client. No audio was uploaded, renamed or deleted to simulate
a change, and no lint or automated test suite was run for this update.

Sound Effect folder connection deployed on 2026-10-23 as Worker version
`86b44904-2238-4ba4-9da7-a7e3be60e2e6` (63.61 KiB / gzip 19.56 KiB,
startup 2 ms). After explicit user confirmation, granted the existing reader
service account Viewer access to folder `1WQZ93DdOXvbE1NC-IGMr2aRz8tgAgS1n`
and mapped it to `Sound Effect > Subway Master`. Direct service-account listing
succeeded with zero files; the production category opened without a displayed
error. No audio playback/download was possible for this empty folder. Future
supported files added directly to it use the existing 30-second list checks.
General access initially showed Restricted, but the post-share readback showed
anyone-with-link / Editor. No general-access control was changed by this work;
the origin of that change is unknown and the observed setting was left intact.
The user was informed that direct Drive access is not protected by the site
password. No lint or automated test suite was run for this connection update.

References: [Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/),
[rate-limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/),
[Google service-account authentication](https://developers.google.com/identity/protocols/oauth2/service-account),
[Drive downloads](https://developers.google.com/workspace/drive/api/guides/manage-downloads),
[Workers request redirect modes](https://developers.cloudflare.com/workers/runtime-apis/request/).

### Lint

Lint the shipped JavaScript with ESLint 8 and `.eslintrc.json`:

```powershell
npx --yes eslint@8.57.1 analytics.js ".cloudflare/sounds/*.js" --no-ignore --max-warnings 0
```

This is a development-only tool, not a shipped dependency or a build step.
This command may download ESLint into npm's cache if it is not installed.
ESLint 8 is no longer supported. The command pins it for compatibility with
the legacy `.eslintrc.json`, not an ESLint 9+ flat config. This lint scope covers
`analytics.js` and all four Sounds JavaScript modules. The Worker/Drive/order files use a scoped ES-module/service-worker override; the client keeps browser globals. `--no-ignore` includes the authored dot-directory files explicitly. This does not validate HTML, CSS, JSON-LD, accessibility or runtime event receipt.

Check the control scripts separately. The Worker injects `noticePolicies` into the editor.

```powershell
npx --yes eslint@8.57.1 --no-ignore --parser-options '{"sourceType":"module"}' --global noticePolicies --max-warnings 0 ".cloudflare/control/*.js" .checks/notices.test.mjs
npx --yes html-validate@11.16.2 .cloudflare/control/index.html .cloudflare/control/login.html
npx --yes stylelint@17.16.0 .cloudflare/control/styles.css --config .stylelintrc.json
npx --yes prettier@3.6.2 --check ".cloudflare/control/*.{html,css,js}" .checks/notices.test.mjs
```

HTML and CSS validation commands (development-only npm cache tools):

```powershell
npx --yes html-validate@11.16.2 index.html meowscape/index.html worldmovietrailer/index.html .cloudflare/sounds/index.html
npx --yes stylelint@17.16.0 styles.css .cloudflare/sounds/styles.css --config .stylelintrc.json
```

The CSS rules check syntax-related correctness, unknown properties/functions,
duplicate declarations and invalid hex colors; they are not a full design or
accessibility audit. These commands do not build or deploy the website.

### Automated Tests

With Node.js 24, run `node --test .checks/*.test.mjs` from the repository
root. This suite checks GA4's production hostname guard, the default
`analytics_storage: granted` command before `js` and `config`, and the tag loader,
and verifies Sounds order persistence and stale-version rejection. It uses
local fixtures only; it does not contact GA4, Drive, or a deployed Worker.
The notice test checks the editor policy and submits 320 local save requests
across four games, eight translations and two screens. It exercises exact
limits, excess text, NFC, emoji, line breaks and duplicate update tokens.
The checks distinguish Subway Master's expanded limits from the other
three games. Home and Result each allow two lines. In the earlier run,
all 320 cases passed after removing the obsolete
Triple Sum 2 exception.
The SQL binding is a stub. This test does not verify production persistence.

## Current Homepage Notes

* Hero section shows text only; the previous right-side app image stack was removed.
* Hero vertical padding is `clamp(42px, 8vw, 64px)`.
* Hero minimum height is `380px`.
* Hero tagline font size is 1px larger than the base section kicker.
* Hero title is sized to stay on one line on desktop with `max-width: 100%` and `font-size: clamp(2.6rem, 5.2vw, 4.5rem)`, capping the title at 72px by default. Mobile wrapping remains allowed.
* Hero copy is `Made with love in Canada & Korea.`
* Primary hero buttons are ordered as `About the Lab`, then `View Games & Apps`.
* About section references Sunny Innovation Lab as a voluntary group representing K-PADA, with K-PADA linked to the Toronto Korean community Facebook group.
* About title uses `font-size: clamp(26px, 3.3vw, 40px)`.
* About section uses a 2-card layout after removing the previous full-development-process paragraph.
* About cards vertically center their text, keep linked inline text wrapped inside each paragraph, and the About section bottom padding is removed to tighten the gap before the apps section.
* About mission copy starts with `Together, we learn, build, and create apps and games that make a difference.`
* Apps and games are displayed in a 2-column desktop grid and 1-column mobile grid.
* Triple Sum 2 is the first Games & Apps card, with two lossless WebP screenshots and App Store and Google Play links.
* Games & Apps follows the order of shared titles on [Robert Song's homepage](https://ssongyc.github.io/#apps).
* Subway Master is the second card, after Triple Sum 2, with App Store and Google Play links.
* Subway Master, Watermelon Checker, and decibella 2 use lossless 360px/768px WebP variants through responsive `srcset` markup. Their original `subway-master.png`, `watermelon-checker.jpg`, and `decibella-2.png` files remain as compatibility fallbacks, and intrinsic dimensions are declared to stabilize layout.
* LED POP is listed as an LED Banner app with App Store and Google Play links.
* World Book Ranking has App Store, Google Play, and Website buttons. The Website button links to `https://worldbookranking.sunnyinnolab.com/` and uses the same styling as the store buttons.
* World Movie Trailer also has a Website button after App Store and Google Play, linking to `https://worldmovietrailer.sunnyinnolab.com/` with the same styling. The existing `app_link_click` handler records it with destination type `Website`; it is not a store-click key event.
* `assets/apps/led-pop.png` is used as the LED POP app image.
* decibella 2 is listed as a Sound Tool app with App Store and Google Play links, positioned to the left of decibella.
* Apps section bottom padding is reduced to `clamp(21px, 4vw, 36px)` to tighten the gap before Contact.
* Contact actions are ordered as email, Instagram, X (Twitter), then Threads, without the previous visible `Follow Sunny Innovation Lab` heading.
* Contact section top padding is reduced to `clamp(10.5px, 2vw, 18px)`.
* The contact email is rendered as an image and styled as the primary red button: `contact@sunnyinnolab.com`.
* Footer shows `Sunny Innovation Lab` with Terms and Privacy links beside it.

## Analytics

Google Analytics 4 is initialized by shared `analytics.js` from `index.html` and
`worldmovietrailer/index.html` with measurement ID `G-3N6GJT6LFE`. Only the exact
production hostname `sunnyinnolab.com` loads the Google tag. Local files,
localhost, GitHub Pages hostnames and preview hosts do not send analytics.

The production tag sets `analytics_storage` to `granted` by default before
GA4 initialization. This is not an explicit visitor consent choice and does not
change advertising consent defaults.

### Measurement Improvements - 2026-10-14

Compared with the current World Book Ranking and World Movie Trailer web
implementations, the homepage now uses production gating, a bounded custom
event list and measurement failures logged without blocking navigation.
The existing automatic initial `page_view` is retained. Section anchors and
scroll exposure do not emit synthetic page views. GA4 owns session, engagement,
retention and bounce-rate calculations; this code does not fabricate them.

| Event | Meaning / parameters |
| --- | --- |
| `app_link_click` | Existing event retained; `app_name`, `destination_type`, `link_url`, plus `app_category` |
| `navigation_click` | Anchor navigation; `section`, `menu_location` |
| `section_view` | Section exposure; `section` |
| `app_card_view` | Product exposure; `app_name`, `app_category` |
| `social_link_click` | Contact social links; `destination_type`, `link_url` |
| `policy_link_click` | Terms/Privacy; `destination_type`, `link_url` |
| `community_link_click` | About community link; `destination_type`, `link_url` |

Exposure means at least 10% of the element intersects the viewport continuously
for one second while the document is visible. Each element is counted once per
document load, not once per session or unique user. Hidden tabs cancel the timer.
These are element exposure metrics, not proof of reading, installs or purchases.
Existing enhanced-measurement `scroll` (90% depth) and outbound `click` remain
separate; do not sum them with these custom events as a single action total.

Existing `app_name` and `destination_type` custom dimensions remain compatible.
On 2026-10-14, event-scoped dimensions were saved in GA4: `Homepage section`
(`section`), `Navigation location` (`menu_location`) and `App category`
(`app_category`). Compare `app_card_view` with `app_link_click`
by app using the same date range; repeat clicks mean this is not a unique-user
conversion rate. No email/user ID is added to custom parameters. Link URLs are
existing fixed site destinations, not arbitrary inbound query values.

Baseline: clean `main` at `55540a445753454a0d2cfd395c048b5eac2a8d0c`.
The user approved main delivery, publication and GA4 console/report setup.
No local build, lint or test was run; this static repository has no build step.
GitHub Pages publishes from `main` at the repository root. Production collection
and report availability must be verified separately from source publication.

Delivery verification on 2026-10-14: implementation commit `4aba7ec` was pushed
to `origin/main`; GitHub Pages run `38602092154` completed successfully. Public
homepage and `analytics.js` returned HTTP 200 with the new shared script.
The three new custom dimensions remained saved after reload. GA4 Realtime
received `app_card_view`, `section_view` and `navigation_click` during one manual
homepage/Apps navigation check. These are QA events, not organic customer
activity. App/store, social, policy and community click receipt was not newly
verified in this update. No local automated tests or lint were executed.

Saved exploration: [Sunny Homepage - Visits & Interactions](https://analytics.google.com/analytics/web/#/analysis/a396550436p539972581/edit/rqgUmfCKSISdtALez4TwQg).
All five tabs persisted after reload:

* `Daily Visits`: Date rows (up to 50); Active users, New users, Returning users,
  Sessions, Engagement rate and Bounce rate. No event filter restricts visits.
* `Interaction Events`: Event name rows and Event count; includes automatic and
  custom events as separate rows, not deduplicated actions.
* `App Exposure & Clicks`: Catalog app name rows, Event name columns, Event count;
  filter `^(app_card_view|app_link_click)$`.
* `Weekly Retention`: first-touch acquisition cohorts, Any event return criterion,
  weekly granularity, Standard calculation and Active users. Returning users in
  the daily table are not a substitute for cohort retention.
* `Section Engagement`: Homepage section rows, Event name columns, Event count;
  filter `^(section_view|navigation_click)$`.

The new exploration does not replace the existing App Clicks & Social Campaigns
report or modify `app_store_click` key-event configuration. Default range is
Last 28 days excluding today. New events/dimensions may be empty until GA4
processes new traffic; current-day Realtime receipt is separate evidence.
References: [GA4 page views](https://developers.google.com/analytics/devguides/collection/ga4/views)
and [enhanced measurement](https://support.google.com/analytics/answer/9216061).

Homepage product buttons send the custom event `app_link_click` with `app_name`,
`destination_type` (`App Store`, `Google Play`, or `Website`), and `link_url`.
The event does not delay or prevent link navigation. It is separate from GA4's
enhanced-measurement `click` event and measures clicks, not app installs.
The Sunny Homepage GA4 property (`539972581`) has event-scoped custom dimensions
`Catalog app name` (`app_name`) and `Destination type` (`destination_type`).
Use them with the `app_link_click` event in Explore for app/destination breakdowns.
On 2026-10-09, one manual World Book Ranking Website click was received in GA4
Realtime with `app_name` and `destination_type`. This verification click counts
as a click, not an app installation.

### Reports Snapshot - 2026-10-14

[Sunny Homepage Reports snapshot](https://analytics.google.com/analytics/web/#/a396550436p539972581/reports/reportinghub)
was configured using the World Movie Trailer-Web snapshot as a reference.
The User behavior template was selected and customized; saving and reloading
confirmed the configuration. World Movie Trailer-Web was read only.

* Top metrics: Active users, New users, Average engagement time per active user,
  Event count.
* Ten cards: Top pages/screens (including bounce rate), New vs Returning users,
  engagement time, Event count by Event name, Sessions by Session primary channel
  group, Active users by Device category, Realtime, Sessions/Active users/Key
  events, Total users/Views/Event count and User retention.
* Movie-country-specific cards were not copied to the homepage. App and section
  breakdowns remain in the saved exploration above; the snapshot's event-name
  card includes homepage custom events when they are available in its date range.
* The selected report range is Last 28 days excluding today; User retention uses
  its own Last 42 days window shown on that card. The realtime card covers the
  last 30 minutes. Do not interpret these different periods as the same total.

### Consolidated GA4 Dashboard

Overview compares active users, their change against the preceding equal
period, new users, sessions, session length, engagement rate and sessions
per active user. Key events are hidden. Acquisition shows the top five
channels. Trends uses newest-first daily tables with in-cell bars, including
App Total DAU and Web Total DAU. Geography and Engagement have separate tabs.

On 2026-12-14, World Movie Trailer Web and WMT Mobile | v2 switched from
Blended to Device-based reporting. The other ten properties were unchanged.
After refreshing Overview, active users and new users matched the GA4 reports
for both properties over 7, 30 and 90 days ending Dec 13. This comparison
does not establish that earlier counts were duplicates. Trends shows daily
counts; summing those rows can count a returning user on multiple days.

#### Retention

The private Data Studio `Sunny Innovation Lab | GA4 Overview` report uses the
versioned `Sunny Cohort Retention Personal` Apps Script community connector
for its Retention table. As of 2026-12-08, Overview, Acquisition, Trends,
Retention, and Realtime show the same 12 properties. The inactive Swish Swap
property in Trash and WMT Mobile Original are not included in those five tabs.
This is separate from the homepage GA4 Reports snapshot and Weekly Retention
exploration above.

* Google Auth Platform Personal mode limits OAuth authorization to the account
  that created the project. The report remains `Restricted` with one owner
  and one designated editor. Editing the report does not grant connector
  access or access to the separate owner-only Realtime web app. The connector
  requires viewer credentials with GA4 read-only access.
  The External Testing seven-day refresh-token expiry does not apply. The
  report and connector were not published publicly.
* `Sunny Retention Personal Setup`, the unused Desktop OAuth client created
  during onboarding, was deleted on 2026-12-07. The Apps Script OAuth client
  used by the Retention table remained active. No credential values are kept
  in this documentation.
* The cohort table has its own first-session date filter, separate from the
  general report period. On Dec 14 the default report period was Dec 7–13
  and the default cohort period was Nov 22–28. The connector excludes
  cohorts whose full D14 observation day has not ended. Within each property,
  D1, D7, and D14 use the same eligible new-user group and denominator. `—`
  means there is no usable observation, not a reported `0%`.

After the Desktop client deletion, a browser check on 2026-12-07 changed the
filter from Nov 7–Dec 6 to Nov 17–Dec 6. All six rows updated automatically,
and eligible first-session dates narrowed from Nov 7–22 to Nov 17–22. With
Nov 28–Dec 6 selected, none of the cohorts had completed D14 and all six
properties showed `—` for D1, D7, and D14. The default range was restored and
the single-owner `Restricted` sharing setting was confirmed.

On 2026-12-08, the expanded Retention table returned all 12 property rows,
including explicit missing-observation results.

### Private Realtime web app

The owner-only [Realtime web app](https://script.google.com/macros/s/AKfycbysl2ywENwNoolMU1w3sezIEt2xGGcITqzq_S74rPpKRUQvBC0edTaTNWjV6auDK7lf/exec)
keeps two separate tables for the same 12 active GA4 properties, including
Triple Sum 2 and Subway Master:

* **Realtime active users:** One row per property, with 5-minute and 30-minute
  active-user counts and a sum that does not deduplicate across properties.
* **Active users by city:** Recent 30-minute active users by country and city.
  A property can have multiple city rows.

Version 15 queries GA4 only when you select the top-right **새로고침**
(Refresh data) button. Opening the page, returning to the tab, or leaving it
open does not start a query. Each table shows its own last successful query
time in Toronto and property query status. The former 12-minute auto-refresh
deployments are archived.

On 2026-12-11, the initial page showed blank query times. After a manual
refresh, both tables showed **12/12 properties**. The totals table completed
at **10:00:04 EST** and the city table at **10:00:09 EST**. The totals table
included 5-minute and 30-minute counts for Triple Sum 2 and Subway Master.

Historical check for the archived behavior (2026-12-07). Server logs recorded
two requests 12 minutes and 1 second apart without an intervening page load.
The check did not verify an automatic update on screen.

### Consolidated GA4 Realtime report manual refresh

The [Data Studio Realtime page](https://datastudio.google.com/u/1/reporting/08123a90-d608-49b9-8c42-54789d4f914a/page/p_s9dldsxz9d)
uses manual refresh. As an owner or editor, open **More report actions → Refresh data** and check the
`Last Query (EST)` column in both tables. The date on an already displayed row
can predate the current browser session.

On 2026-12-12, one menu refresh advanced both tables from 05:06 to 05:22 EST.
The totals table reported 12/12 properties. Viewer refresh was still disabled
in both the original report and a private sample report, despite the Workspace
restriction being turned off. The sample report's button actions did not offer
`Refresh data`. No refresh button was added to the report canvas. The separate
web app's button refreshes only that app.

* **Active-user totals:** The columns are labeled `AU | 5 m` and `AU | 30 m`.
  Both AU columns were moved left to give `Last Query (EST)` enough width for
  the full timestamp. The table shows all 13 rows (12 properties plus the
  sum), with about one row of space before the pagination controls.
* **City breakdown:** The 30-minute column is labeled `AU | 30 m`. Rows
  include platform. Rows with observations come first, then the table sorts
  by property, country and city. Keep `(other)` in the breakdown; it is not
  necessarily an extra user. The table sits just below the totals and
  shares its left edge so the rightmost column
  fits on the report canvas. `Property` is wide enough to show all 12 names.
  The AU title and values are left-aligned, and the gap between the query-time
  and AU headings is about half its previous size without cutting off the
  timestamps.
* **Map and chart:** The country map covers the last 30 minutes. The
  property chart below it shows both 5-minute and 30-minute counts.
  These are rolling windows, not simultaneous connections. The two tables,
  map and chart share a query result. On 2026-12-14, one manual refresh
  returned 12/12 properties with matching timestamps in both tables and
  all 24 property counts matching between the totals table and chart.

For a Lightbella check, select **새로고침** in the
[Lightbella city dashboard](https://script.google.com/macros/s/AKfycbz1XyeDTPE3eHZKhKFT1hp7TQYK_ZCsQ7RFB6dIJ3yIH2keEjwfn_lEZhOZex3pnsBh/exec)
and reload the [Lightbella GA4 Realtime report](https://analytics.google.com/analytics/web/?authuser=1#/a396550436p567641796/realtime/overview?params=_u..nav%3Dmaui)
at the same time. On 2026-12-11, all three views agreed on one active user in
the last 30 minutes and one in Toronto, Canada. The consolidated total and
city rows were queried at 09:55:53 Toronto time, two seconds after the
Lightbella city dashboard.

### Saved Traffic and Click Report

GA4 Explore report: [Sunny Homepage - App Clicks & Social Campaigns](https://analytics.google.com/analytics/web/#/analysis/a396550436p539972581/edit/ZVRRJAfdSn2l20RSlOervQ).
Open it using the existing account with access to Sunny Homepage.

* `App & Store Clicks`: rows are Catalog app name; columns are Destination type.
* `Social Campaign Clicks`: rows are Session source / medium, Session campaign,
  Session manual ad content, and Catalog app name; columns are Destination type.
  This tab retains other traffic sources for comparison with tagged social traffic.
* Both tabs use Event count and filter Event name exactly to `app_link_click`.
  Enhanced-measurement `click` events are not included or added to this total.
* `Social Traffic & Engagement`: rows are Session source / medium, Session
  campaign, and Session manual ad content; values are Active users, Sessions,
  and Engagement rate. It has no event filter, app-name row, or destination
  column, so ordinary visits are not restricted to users who clicked a button.
* `Social Store Clicks`: retains the social/app rows and destination columns,
  with Event count filtered to `app_link_click` and Destination type matching
  `^(App Store|Google Play)$`. Website clicks are excluded. Compare this tab
  with the traffic summary using the same date range; do not sum these clicks
  with the original click tabs or the derived event below.
* The two additional tabs were saved and verified after reload on 2026-10-09.
* The default date range is Last 28 days, excluding the current partial day.
  Custom dimensions can take 24-48 hours to become available in regular reports.
  `No data available` is not proof that realtime collection has failed.
* Click tabs measure events, including repeat clicks, not unique installations.
  The traffic summary measures website visits and engagement. Report changes
  do not publish or edit social posts.

### Store Click Key Event

On 2026-10-09, GA4 configuration for the Sunny Homepage stream was saved and
read back with these settings:

* Derived event: `app_store_click`.
* Source event: `event_name` equals `app_link_click`.
* Additional condition: `destination_type` matches `^(App Store|Google Play)$`.
* Source parameters are copied, preserving app name, destination, and link URL.
* Marked as a key event, counted once per event, without a default monetary value.

The existing source event remains unchanged; Website clicks are still tracked
by `app_link_click` but do not generate this key event. The derived event is
configured in GA4, not emitted separately by homepage code. No Google Ads
conversion or advertising integration was added. Configuration persistence was
verified; actual receipt of the new derived event is not yet verified. Do not
treat it as an installation, revenue, or retroactive reprocessing of old clicks.

### Social Campaign Links

Use these inbound links in social profiles and promotional posts. Homepage
links pointing out to social accounts or stores remain unchanged. The Profile
links below were saved and verified on 2026-10-09; Post links are templates only.
No existing social post was edited or new post published.

* Instagram `@sunnyinnolab`: the user changed the link in the mobile app;
  the complete saved URL was then verified in the web profile editor.
* Threads `@sunnyinnolab`: the Homepage link was updated and verified after reload.
* X `@Sunnyinnolab`: the HTTPS link was saved and verified after reload.
  With user approval, `utm_content=bio` replaces `profile` to fit X's 100-character
  website limit without removing HTTPS or changing the source/campaign values.
* YouTube `@sunnyinnovationlab` (channel `UCu_fYgi1bE9xHpw7z6AsbBQ`): the existing
  Homepage link was published and verified after reload. The K-PADA link remains
  unchanged.
* LinkedIn Sunny Innovation Lab (company page `103198664`): the Website URL was
  updated and verified after reload. The personal profile remains unchanged.

Other profile/channel information and store marketing, support, and privacy
URLs were not changed by these social-link updates. On 2026-10-09, manual visits
to all five saved UTM addresses appeared in GA4 Realtime `page_view` /
`page_location`, one event per address. These are QA visits, not evidence of
organic social performance or five unique users. The addresses were opened
directly, so this does not verify every social platform's redirect behavior.
Separate channel-attributed sessions remain unverified: visits in the same
session must not be interpreted as five independently attributed sessions.

| Source | Placement | Homepage link |
| --- | --- | --- |
| Instagram | Profile | https://sunnyinnolab.com/?utm_source=instagram&utm_medium=social&utm_campaign=homepage&utm_content=profile |
| Instagram | Post | https://sunnyinnolab.com/?utm_source=instagram&utm_medium=social&utm_campaign=homepage&utm_content=post |
| Threads | Profile | https://sunnyinnolab.com/?utm_source=threads&utm_medium=social&utm_campaign=homepage&utm_content=profile |
| Threads | Post | https://sunnyinnolab.com/?utm_source=threads&utm_medium=social&utm_campaign=homepage&utm_content=post |
| X | Profile | https://sunnyinnolab.com/?utm_source=twitter&utm_medium=social&utm_campaign=homepage&utm_content=bio |
| X | Post | https://sunnyinnolab.com/?utm_source=twitter&utm_medium=social&utm_campaign=homepage&utm_content=post |
| YouTube | Profile | https://sunnyinnolab.com/?utm_source=youtube&utm_medium=social&utm_campaign=homepage&utm_content=profile |
| LinkedIn | Company profile | https://sunnyinnolab.com/?utm_source=linkedin&utm_medium=social&utm_campaign=homepage&utm_content=profile |

Keep UTM values lowercase and consistent. X uses `twitter` as the stable source
label. For individual promotions, use a distinct campaign (for example,
`subway_master_202610`) and content identifier (for example, `post_20261009`).
Do not include email addresses or other personal data in UTM values. Do not add
these campaign tags to internal homepage navigation or canonical/sitemap URLs.
GA4 reads inbound UTM parameters through the existing Google tag; no additional
tracking library is needed. Campaign attribution measures website traffic and
catalog clicks, not store installs.

References: [Google campaign URL guidance](https://support.google.com/analytics/answer/10917952)
and [GA4 custom dimension processing](https://support.google.com/analytics/answer/14240153).

The website has no backend or application API integration. Store, community,
social, Terms, and Privacy destinations are ordinary external links.

## Search Discovery

The homepage canonical URL is `https://sunnyinnolab.com/`. Its sitemap is
`https://sunnyinnolab.com/sitemap.xml`; section anchors are not separate pages.
Google Search Console ownership for `sunnyinnolab.com` was automatically
verified using existing DNS records on 2026-10-09. Keep those verification
records in place. Sitemap submission and indexing requests do not guarantee
that Google has indexed the homepage. World Book Ranking uses its own sitemap.

On 2026-10-12, the scheduled one-time recheck showed `Success` and `Sitemap
processed successfully` for the homepage sitemap, last read 2026-10-09, with one
discovered page. The public response was HTTP 200 with `application/xml` and a
valid `urlset`; robots.txt allowed crawling. No resubmission, DNS, code or console
setting change was made, and the completed one-time automation was deleted.
The earlier `Couldn't fetch` cause was not established. Sitemap success is not
proof of indexing or ranking.

The 2026-10-11 unparsable structured-data alert in the domain property affected
`https://worldbookranking.sunnyinnolab.com/`, not this homepage. Its separate
repository fixed escaped JSON-LD quotes in commit `f895220`, and public home,
About and Bookmarks JSON-LD parsing was verified after deployment. Google
validation was started on 2026-10-11. On 2026-10-14 the authenticated Search
Console report showed `Validation passed` (passed 2026-10-12), affected pages 0,
last report update 2026-10-13. No new validation request was submitted.

Bing Webmaster Tools uses the homepage `msvalidate.01` meta tag for ownership
verification. Keep this tag in place after verification. Submit the canonical
`https://sunnyinnolab.com/sitemap.xml` sitemap; registration is not proof of indexing.
Ownership verification and sitemap submission completed on 2026-10-09. Bing
confirmed successful submission and showed `Processing`; indexing is not yet
confirmed.

The homepage title and description identify the mobile games and apps catalog.
Open Graph metadata uses the same title and description. JSON-LD describes the
Organization, its existing official social links, and the WebSite publisher.
The official logo is included in Organization metadata. Open Graph and X/Twitter
summary cards use a 1024px square white-background logo. Favicons (48px and 96px)
and the Apple touch icon (180px) use the sun symbol extracted from the logo.

Brand assets were provided with permission to adapt them from Google Drive:
`https://drive.google.com/drive/folders/1ndpZKgUlx8Zx9dx43KSO2HmgLXmFTmW6`.
The source is `logo_sil_black_1024.png`; the master remains in Drive. The shipped
transparent PNG uses lossless PNG compression, reduced from 32,766 to 30,052
bytes without resizing. The white-background social preview is 31,196 bytes;
48px/96px/180px icons are 2,237/5,042/10,738 bytes. No app/game icon was changed.

## Mobile Performance and Accessibility Review

On 2026-10-09, the public homepage was inspected at 320, 375, 600, 760,
and 1280 CSS-pixel viewport widths; no document-level horizontal overflow
was observed. Below-the-fold catalog images use lazy loading.

[Mobile PageSpeed report](https://pagespeed.web.dev/analysis/https-sunnyinnolab-com/1b6ejl4wqo?form_factor=mobile):
Performance 97, Accessibility 95, Best Practices 100, SEO 100; FCP 0.8s,
LCP 2.6s, TBT 30ms, CLS 0. This is one simulated slow-4G Lighthouse run,
not real-user performance data or a guarantee of search indexing.
Remaining diagnostics include image delivery/dimensions, cache lifetime,
and Google tag JavaScript. Analytics was retained; no image quality was reduced.

Accessibility changes give navigation/footer links a minimum 44px
width, darken small section labels and the email background, add a visible
keyboard focus outline, and respect reduced-motion preferences. During the
initial local review, these changes were not yet deployed or measured in a
post-change browser run. The browser blocked local file preview; that review
did not run a build, lint, commit, push, or deployment. The existing PageSpeed
scores above describe the public site before these CSS changes.

Subsequent delivery on 2026-10-09 committed those changes in
`f63d23505d6eb2af5462f2a75704f28224e435a1`. The GitHub Pages
[deployment run](https://github.com/ssongyc/sunny-homepage/actions/runs/37926329801)
completed successfully, and the public stylesheet contained the updated rules.
A post-deployment visual/accessibility measurement was not completed; the
existing PageSpeed scores are still the pre-change results.

Store marketing URLs must remain `https://sunnyinnovationlab.blogspot.com`
because of the existing AdMob association. The World Book Ranking English
and Spanish marketing URL changes were reverted and their saved values
verified on 2026-10-09. Support and privacy URLs remain unchanged.
Social profile completion status and saved URLs are recorded in
[Social Campaign Links](#social-campaign-links). Instagram website changes
require its mobile app; the web editor was used only to verify the saved URL.

## Deployment

GitHub Pages deploys from the `main` branch root (`/`). The repository must
remain public and the Pages source must remain set to `main / (root)` for the
site to stay available. The custom domain is declared by `CNAME`, and
Cloudflare DNS points the apex domain and `www` host to GitHub Pages.

* Repository: https://github.com/ssongyc/sunny-homepage
* Website: https://sunnyinnolab.com/
* Legacy World Movie Trailer placeholder: https://sunnyinnolab.com/worldmovietrailer/
* Current World Movie Trailer web app: https://worldmovietrailer.sunnyinnolab.com/
* Email: `contact@sunnyinnolab.com` is routed directly to Google Workspace.

World Book Ranking and the movie web app use separate hosting/projects; this
repository does not contain their application code or deployment configuration.

### AdSense Ownership And Review

Commit `2a1f511` added the site's AdSense verification meta tag to `index.html`.
GitHub Pages served the tag on 2026-12-09, and AdSense verified ownership of
`sunnyinnolab.com`. The site review was requested and last observed as
`Getting ready` that day. The verification tag is not an ad loader; this
repository does not configure ad units or Auto ads.

## Maintenance Review

The formatting pass after the Triple Sum 2 notice changes covered the homepage,
Meowscape page, Control and Sounds sources and both contract suites. Prettier
3.6.2, ESLint, HTML validation, Stylelint and all four Node tests passed.
The five HTML files preserve the uppercase DOCTYPE required by HTML Validate.
Only the declaration is excluded from automatic formatting.

```powershell
npx --yes prettier@3.6.2 --check ".cloudflare/control/*.{js,css,html}" ".cloudflare/sounds/*.{js,css,html}" analytics.js index.html styles.css meowscape/index.html .checks/contracts.test.mjs .checks/notices.test.mjs
```

GitHub Pages serves the static files from `main`. Changes to the two Worker
directories require separate deployments from their respective directories
using `wrangler.jsonc`. The control preview configuration is not used in production.

On 2026-12-14, all 30 tracked non-artifact images had references and all six
Sounds API routes had client call sites. ESLint, HTML validation, Stylelint
and all three local contract tests passed. There is no project Prettier
configuration. The following optional check reported differences from
Prettier defaults in all 12 files; it does not rewrite them:

```powershell
npx --yes prettier@3.6.2 --check analytics.js styles.css index.html meowscape/index.html worldmovietrailer/index.html ".cloudflare/sounds/*.{html,css,js}" .checks/contracts.test.mjs
```

On 2026-12-09, the unused `assets/brand/sunny-logo-white.png` variant was
removed after checking the homepage, metadata, and remaining asset references.
The published social preview still uses `assets/brand/sunny-social-card.png`.
The Sounds API routes and Durable Object binding were retained because they
have active consumers. The maintenance check passed ESLint, HTML Validate,
Stylelint, and all three local contract tests described above.

On 2026-10-09, the tracked HTML, CSS, assets, crawler files, and domain declaration
were reviewed for references. No unused file or application API was confirmed.
Keep the original PNG/JPG images used by `<picture>` compatibility sources,
responsive WebP variants, structured-data/social-preview logos, favicon/touch
icons, Google tag, and the legacy direct-access page. Absence from the navigation
alone does not make a public page unused. This review ran no build, lint, or test.

On 2026-10-14, maintenance started from clean `main` at
`10dbabd0b4726ce4430596e71b5278b6019986b1`. All 27 image assets are referenced
by the HTML/metadata; no unused file or application API was confirmed. The
legacy direct-access page and compatibility images remain intentionally kept.
Removed the redundant 1040px About-grid rule: the base rule already uses two
equal columns, and the existing 760px breakpoint still changes it to one column.
Updated this README with the saved Reports snapshot and lint procedure.
Ran the existing installed ESLint 8.57.1 using
`node C:/dev/WorldBookRanking-Web/mobileToWeb/node_modules/eslint/bin/eslint.js analytics.js --max-warnings 0`:
exit 0, no errors or warnings. No package was installed and no dependency files
in the other repository were changed. No build, tests, commit, push or deployment
was performed for this maintenance update.

### Documentation Delivery - 2026-10-14

Reviewed all outstanding homepage changes: README updates, removal of the
redundant About-grid CSS rule, and the ESLint configuration all belong to this
conversation. Earlier Analytics source and verification records are already
in `4aba7ec` and `10dbabd`. The homepage has only its main worktree/branch.
The separately affected World Book Ranking checkout was also clean with only
its main worktree; no changes were taken from other contributors or merged.
This delivery runs no build, lint or tests; the lint result above is the prior
authorized run. Commit/push triggers the existing Pages publication workflow,
but this delivery does not claim a new completed deployment or runtime check.

Remaining verification: HTML/CSS lint and post-change accessibility/layout
checks, fresh receipt checks for app/store/social/policy/community clicks, and
the final Google structured-data validation result. These limits do not mean
the saved GA4 dimensions, explorations or Reports snapshot are unfinished.

### Additional Verification - 2026-10-14

Started from clean `main` at `923bd20114a0f7500f4b17f403c4b3f489263164`.
The previous remaining-verification list above records the delivery-time state;
the checks requested afterwards are recorded here.

* HTML validation initially reported 10 errors. Corrected uppercase DOCTYPEs,
  encoded text ampersands without changing displayed wording, assigned the
  existing hero action label to a group, and assigned the existing email label
  to an image role. Both HTML files then passed html-validate 11.16.2, exit 0.
* styles.css passed Stylelint 17.16.0 before and after the color correction,
  exit 0. analytics.js passed the existing ESLint 8.57.1, exit 0. No local build
  or production deployment was performed for these corrections.
* Public and corrected local pages were checked at 320, 375, 600, 760 and 1280px
  widths, 900px height: no horizontal overflow and no major navigation/store/
  action/footer target smaller than 44x44 CSS px. Desktop/mobile screenshots
  were visually inspected. All 27 local image asset URLs returned HTTP 200.
* DOM accessibility checks found no missing image alt attributes, unnamed links
  or duplicate IDs; one main landmark, one H1 and English document language.
  A keyboard Tab check showed visible solid focus on the home link. Computed
  text contrast was checked for 99 text/link elements: two small hero text
  styles were below 4.5:1 (3.90 and 4.13). Both were changed to white, with
  corrected local contrast 4.88:1. No new notice or visible wording was added.
* Local loading did not load the Google tag. Operating-site clicks reached
  Subway Master on App Store and Google Play, World Book Ranking Website,
  Instagram, X, Threads, Terms, Privacy and K-PADA. This samples store platforms
  and event types; it does not verify every catalog app listing.
* GA4 Realtime received app_link_click 3, app_store_click 2, policy_link_click 2,
  community_link_click 1 and social_link_click 3 in the verification window.
  Instagram and X were first confirmed in destination_type. Threads was not
  visible after the first rapid navigation sequence; a separate manual click
  after page loading raised social_link_click to 3; the destination_type detail
  then showed Instagram, Threads and X (Twitter), one event each. These are QA
  visits/clicks, not organic acquisition or installs. No automatic retry logic
  was added.
* Google structured-data validation passed as recorded in Search Discovery.

These checks are not WCAG certification, a screen-reader/device audit or a new
Lighthouse performance score. At the end of verification, the HTML and contrast
corrections had not yet been committed or published; the operating site still
used its pre-correction markup and hero text colors.

### Verification Delivery - 2026-10-14

The user authorized documentation, commit and push of the homepage corrections.
Reviewed all six outstanding files: README.md, index.html, styles.css,
worldmovietrailer/index.html, .htmlvalidate.json and .stylelintrc.json. All belong
to this conversation; previous homepage changes are already committed. There
is only one homepage branch/worktree, main. No merge is needed or performed.
The separate WorldBookRanking-Web checkout has newer unrelated/unclear changes;
the user explicitly chose homepage-only delivery and preservation of those
changes. They are not staged, committed or modified by this delivery.
No build, lint or tests are rerun for this delivery. The verification results
above describe the prior authorized checks. GitHub Pages publication is
triggered by pushing main; production completion and post-publication checks
are not newly verified in this commit/push-only task.


### October 29, 2026 maintenance and lint follow-up

Reviewed homepage/Sounds runtime entry points, Worker routes/exports, HTML/CSS
asset references and the existing README. No safely removable unused runtime
file, asset or API was established. Original artwork, the intentional legacy
World Movie Trailer URL and the retained deployment/QA evidence remain intact.
Both current README local file links exist. Historical dated verification notes
are preserved; the current robots description and lint commands were corrected.

The former browser-global `stop()` helper is now named `stopPlayback()` with the
same callers and behavior. Sounds HTML buttons explicitly declare their type.
The intentionally dynamic selected-app heading has a narrowly scoped HTML lint
annotation because navigation assigns its selected-app text dynamically.
No placeholder app label or new user-facing notice was introduced. Worker
modules are parsed as ES modules instead of browser scripts with the actual
Cloudflare `AbortSignal` global declared. The bounded streaming-read loops use
the equivalent `for (;;)` form. The existing security filter for control bytes
has one documented `no-control-regex` annotation; the filter is preserved. Unused-variable
rules remain enabled. These source/markup changes are local and are not part of
Worker version `5a9ac0c0-a5f1-4e95-9b89-1cdbd7424491` until separately deployed.
Final lint results (all exit 0): ESLint 8.57.1 for `analytics.js` plus the four
Sounds JavaScript modules with `--max-warnings 0`; html-validate 11.16.2 for the
three HTML pages; Stylelint 17.16.0 for both stylesheets. Initial failures were
module parsing/browser-global shadowing, implicit button types, the dynamic
heading and Worker-specific globals/intentional constructs; those were resolved
without disabling unused-variable rules or weakening the audio-key filter.
No build, automated test suite, runtime QA, commit, push or deployment ran for
this maintenance. The lint results do not certify runtime/browser behavior.


### October 29, 2026 main delivery scope

This delivery includes all reviewed pending homepage/Sounds work from the
conversation: the Subway Master Drive BGM link, `/sounds` crawl exclusion,
complete isolated Worker source/configuration/dependency lockfile, shared drag
ordering, browser-local last selection and their deployment/QA records, plus
the subsequent local JavaScript/HTML lint corrections and scoped ESLint config.
No unrelated-contributor file or unresolved-origin change was found. Existing
historical verification notes remain intact.

The latest deployed Worker remains `5a9ac0c0-a5f1-4e95-9b89-1cdbd7424491`.
Pushing source does not deploy the later Worker lint/markup corrections; those
still require an authorized Worker deployment. GitHub Pages continues to own
the static homepage. No secret values, `.dev.vars`/`.env` files, dependency
installation directory or Wrangler cache is included. All 17 reviewed changed
files are included; no uncommitted source/resource change is intentionally left
out of this repository. No build, lint, tests or runtime QA is repeated and no
manual deployment is run for this Git delivery. The commit uses `[skip ci]`.


### October 31, 2026 Meowscape BGM connection

The owner requested Meowscape immediately after Subway Master in the Sounds
app selector. The catalog adds `meowscape` in that position and `DRIVE_FOLDERS`
maps `bgm/meowscape` to `1rX8WBxgj5195KEsuIOfLQnPi8fPSeWrI`.
The existing read-only service account listed eight WAV files (01–07 and 09)
from that folder; no Drive sharing or credential change was required.

Deployment is prepared from the downloaded production version
`5a9ac0c0-a5f1-4e95-9b89-1cdbd7424491`, applying the catalog insertion,
Drive binding addition and the folder-membership correction described below. The retained JavaScript/HTML lint corrections in
local source are not part of this isolated deployment. Authentication, drag
ordering, last-selection behavior, existing folders, Worker routes and bindings
remain as in that production version. No Git commit or push was requested.


The first live check found that Drive returned these link-accessible files
without a `parents` field despite successful folder listing, file metadata and
media reads. The previous audio guard returned 404. When `parents` is absent,
`belongsToFolder` now proves membership by querying the configured folder with
the existing server-side Drive listing function, following pagination and
rejecting repeated cursors. Explicit parent arrays retain the direct membership
check. Missing/moved files, unregistered folders, download restrictions and
Drive errors remain rejected; no sharing/access expansion or credential change
was made.

Wrangler 4.152.0 deployed final Worker version
`ab16fb7f-ccb3-45cd-b0ac-14cafed54ad0` on 2026-10-31. Readback confirmed
Subway Master → Meowscape → Sky Peacemaker, eight files (01–07 and 09), and
HTTP 206 with correct RIFF/WAVE headers and Content-Range for all eight 4 KiB
range reads. A download HEAD returned 200 with attachment disposition; unsigned
listing returned 401; using a Subway file ID under the Meowscape scope returned
404. Existing Subway BGM listing still returned eight files. The four deployed
UI assets remained byte-identical and existing secret bindings, folder mappings
and SoundOrder namespace were preserved.

Windows browser automation stopped because it could not determine the current
URL with sufficient confidence. No visual browser or audible playback pass is
claimed. Verification used authenticated HTTP/API readback; no standalone app
build, lint, automated test suite, Git commit or push was run.
See [Meowscape deployment verification](artifacts/sounds-meowscape-2026-10-31/verification.json).
