# Microsoft Edge Add-ons listing

Dashboard: <https://partner.microsoft.com/en-us/dashboard/microsoftedge/f9aea643-8786-4bcb-af30-52d19232d4f3/packages/dashboard>

Everything Partner Center asks for, ready to paste, plus the steps around the upload. The Edge zip comes from
`npm run package:edge` (`release/mingtab-<version>-edge.zip`). It's the Chrome Web Store build with two
differences: the manifest summary says "for Microsoft Edge", and Settings → Updates says "Microsoft Edge
Add-ons keeps it up to date". Images are in this folder. The listing text is the same as the Chrome Web
Store's ([LISTING.md](LISTING.md)) unless this file says otherwise.

## Status

| Date | What happened |
|---|---|
| 2026-12-09 | Edge build target (`npm run package:edge`), `edge://newtab` handling and a 300×300 store logo added. Not yet submitted. |
| 2026-12-09 | Tested in **Edge 158** (Mac): all 72 browser tests pass (`E2E_BROWSER=…Microsoft Edge`). Probe of the Edge store build: `chrome.identity.getRedirectURL()` = `https://<id>.chromiumapp.org/`; `favicon`, `sidePanel`, `tabGroups` all granted and working; Edge reports its new-tab page as `edge://newtab/` (now skipped when saving). Keith has a Partner Center account. |
| 2026-12-09 | **0.15.2** released on GitHub (touch fix #68 + Edge build). `release/mingtab-0.15.2-edge.zip` ready for the first Partner Center upload. |
| 2026-12-09 | Listing filled in by Claude in Partner Center (Keith's account): package 0.15.2 verified; Availability Public, 241 markets + future; Properties Productivity, website/support https://fourounces.live/mingtab/; Privacy as in this file (single purpose, 8 permission justifications, no remote code, PII + website content, privacy URL, 3 certifications); Store listing description, 300px logo, small + large tiles, 5 screenshots in order, promo video, 7 search terms ("tab organizer" instead of "bookmarks"). All five steps Complete; **In draft, not published**. Product ID `f9aea643-8786-4bcb-af30-52d19232d4f3`, Store ID `0RDCKFGD0JT5`, **CRX ID `jncjhhdongaolhobfjmchjfhcmaekklm`** → redirect URI `https://jncjhhdongaolhobfjmchjfhcmaekklm.chromiumapp.org/`. |
| 2026-12-09 | Redirect URI `https://jncjhhdongaolhobfjmchjfhcmaekklm.chromiumapp.org/` added to the "MingTab extension" OAuth client (Google Cloud project `mingtab`), next to the GitHub and Chrome Web Store ones; verified after reload. Sign-in to test once the store copy is installed. |
| 2026-12-09 | **Submitted** by Keith (Publish): 0.15.2 **In review**; Microsoft says to expect an answer within 7 business days. Tester-info answer "Yes" with the certification notes below. Store URL appears once it is published. |

## Before the first upload

1. **Partner Center account (free).** Go to <https://partner.microsoft.com/dashboard/microsoftedge/overview>,
   sign in with a personal Microsoft account (use keith.ratner@gmail.com or another personal one, not an
   Entremax account), and register for the **Microsoft Edge program**. Account type **Individual**, publisher
   display name **Four Ounces**, contact email **keith@fourounces.live**. There's no fee. Microsoft may
   take a day or two to verify the account.
2. **Privacy policy page:** <https://fourounces.live/mingtab/privacy/> names Chrome and Edge (deployed 2026-12-09).
3. **Upload a released version** (first upload: 0.15.2), built with `npm run package:edge` from its tag.

## Upload and fill in

**Create new extension** → upload `release/mingtab-<version>-edge.zip`. Then fill in each page.

### Availability

- **Visibility: Public.** (The Chrome copy is already public, and Google Drive sync works for anyone.)
  Use **Hidden** only to test the store copy before it shows up in search.
- **Markets:** all.

### Properties

- **Category:** Productivity.
- **Privacy policy:** Yes, it handles personal information (the email address, only when sync is turned
  on) → <https://fourounces.live/mingtab/privacy/>
- **Website URL:** https://fourounces.live/mingtab/ (Microsoft wants a page on your own site, not the store page)
- **Support contact details:** https://fourounces.live/mingtab/
- **Mature content:** No.

### Store listing (English)

- **Description:** the description in [LISTING.md](LISTING.md), word for word (it doesn't name Chrome).
  Paste as plain text with real line breaks. (Partner Center needs at least 250 characters; it's about 2,000.)
- **Short description:** comes from the manifest: "A local-first tab manager for Microsoft Edge: save,
  organize and restore tabs."
- **Extension Store logo** (1:1, 300×300): `edge-logo-300.png` (rebuild with `node scripts/edge-logo.mjs`).
- **Small promotional tile** (440×280): `promo-small-440x280.png`.
- **Large promotional tile** (1400×560, optional): `promo-marquee-1400x560.png`.
- **Screenshots** (1280×800, up to 10): the same five as Chrome, in the same order.
  They show Chrome's window frame; retake them in Edge if a reviewer asks.
- **YouTube video URL:** `https://www.youtube.com/watch?v=Gw_fAAaf64g`
- **Search terms** (up to 7, one per field): tab manager, save tabs, tab groups, sessions, tab organizer, new tab, productivity
- **Donations:** the description already ends with the ko-fi.com/fourounces line.

### Submit

**Notes for certification** (the reviewers read this):

> MingTab works without an account: open a new tab to see the board, or click the toolbar icon. Sync is
> optional (Settings → Sync → Google Drive) and stores data only in a hidden app folder in the user's own
> Google Drive. The invite-only sync server under "Other ways to sync" is not needed to review the extension.
> Permissions are explained in the privacy policy: https://fourounces.live/mingtab/privacy/

Then **Publish**. Microsoft's review usually takes up to 7 business days.

## After the upload: make Google Drive sync work with the Edge ID

Edge Add-ons gives MingTab a third extension ID (Partner Center shows it on the extension's
**Overview** page, and `edge://extensions` shows it once installed from the store). Sign-in fails until
Google knows the ID:

1. Put the ID in `sync.config.json` as `edgeExtensionId` (for the record).
2. Confirm the redirect address (Edge 158 gives `https://<id>.chromiumapp.org/`, same pattern as Chrome): install the store copy, open `edge://extensions` → MingTab →
   **service worker** (Inspect), and run `chrome.identity.getRedirectURL()`. Expect
   `https://<edge-id>.chromiumapp.org/`.
3. Google Cloud console (project **mingtab**, keith.ratner@gmail.com) → APIs & Services → Credentials →
   "MingTab extension" OAuth client → **Authorized redirect URIs** → add that address exactly.
   No new verification is needed; the consent screen and scopes don't change.
4. Only if Keith uses the invite-only sync server in Edge: add `chrome-extension://<edge-id>` to
   `ALLOWED_ORIGINS` in `worker/wrangler.jsonc` and redeploy the Worker. Drive sync doesn't need this.

Then sign in under Settings → Sync in the Edge copy and check it syncs with the Chrome copy.

## Check in Edge

Automated tests and an API probe passed in Edge 158 on 2026-12-09 (see Status). Still worth a hand check
with the store copy, since automated tests can't click the toolbar or the address bar:

| Check | How |
|---|---|
| Board on new tab | Open a new tab. Edge asks once whether to keep the extension's new tab page: keep it. |
| Side panel | Settings → Toolbar button → Side panel, then click the toolbar icon. |
| Saving skips Edge's new-tab page | Save a window that has an empty new tab: no `edge://newtab` card. |
| Site icons (`favicon` permission) | Saved cards show site icons. If they don't, the cards fall back to the icon saved with each tab. |
| Tab groups | Save a tab group, open it again: same name and color. |
| `to/` keyword | Give a card a shortcut, type `to/` in the address bar, Space, the shortcut. |
| Google Drive sign-in | After the redirect URI step above. |

Automated: with Edge installed, `E2E_BROWSER="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" npx playwright test`
runs the browser tests in Edge (see [BROWSERS.md](../../BROWSERS.md)).

## Each new version

`npm run package:edge` and upload the zip in Partner Center → the extension → **Packages** → Replace, then
Publish. Upload to both stores for each release so the two copies stay on the same version.

## Moving to the Edge store copy from an unpacked copy

The store copy starts empty. Sign in to sync, or use **Settings → Backup → Download backup** in the old copy
and **Restore from backup** in the new one. Then remove the unpacked copy in `edge://extensions`, otherwise
the two fight over the new tab page.
