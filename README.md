# Wedding Invitation Builder
Standalone wedding invitation platform with separate Next.js and Express applications.

| Application | Folder | URL |
| --- | --- | --- |
| Frontend | `F:\Projects\wedding-invitation-builder` | http://localhost:3000 |
| Backend | `F:\Projects\wedding-invitation-builder-sever` | http://localhost:5000 |

Requires Node.js 20 or newer and npm. Dependencies are already installed in both folders.

## Configure
The backend reads its existing `.env`: `MONGODB_URI` is required; `PORT` defaults to 5000; `CLIENT_ORIGIN` defaults to http://localhost:3000; `NODE_ENV` defaults to development. Add the three server-only `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` settings in the backend `.env` to enable media uploads. Do not place the Cloudinary secret in a `NEXT_PUBLIC_*` variable.

Media uploads pass through the authenticated backend, which checks file size, MIME type and file signatures before using the Cloudinary Node SDK. Limits are 10 MB for portrait/gallery images, 12 MB for cover images, and 20 MB for MP3/M4A/OGG/WAV background audio.
The frontend reads `NEXT_PUBLIC_API_URL` from its `.env`, defaulting to http://localhost:5000, and `NEXT_PUBLIC_SITE_URL`, defaulting to http://localhost:3000. The site URL is used for canonical links and public invitation sharing metadata. Never put server secrets in a `NEXT_PUBLIC_*` variable.

`NEXT_PUBLIC_SUPPORT_EMAIL` is optional. Set it to a monitored support inbox to enable the contact page's email link. Privacy, Terms, Cookie Information, and Acceptable Use pages are clearly marked drafts and require legal review plus the operator identity, jurisdiction, privacy contact, retention schedule, and final production-provider details before launch. Users may submit or cancel an account deletion request in Profile settings; an administrator reviews and processes it. Processing removes access first, then the account's invitations, RSVP records, view analytics, notification preferences, Better Auth account, and Cloudinary assets. If Cloudinary cleanup fails, the request remains retryable.

The public invitation experience records approximate views using a random session-storage ID that is hashed by the server. Visitors can opt out for their current browser tab at `/cookies#analytics-settings`. No third-party advertising or analytics scripts are currently loaded. Uploaded Cloudinary media uses directly deliverable URLs; draft API data remains owner-protected, but anyone who obtains a media URL may be able to retrieve the file. Tell users to upload only media they are comfortable sharing and review this access model before production.

## Run
Open two PowerShell terminals:
```powershell
Set-Location 'F:\Projects\wedding-invitation-builder-sever'
npm run dev
```
```powershell
Set-Location 'F:\Projects\wedding-invitation-builder'
npm run dev
```
Open http://localhost:3000. The foundation page checks the API health endpoint.

## API
`GET http://localhost:5000/api/health` returns the common `{ success, message, data, meta }` envelope. Errors use `{ success: false, message, errors?, meta }`. The API also provides authenticated Better Auth, template discovery, invitation drafts, publishing and media endpoints. Published invitations are available through `GET /api/invitations/public/:slug`; unpublished drafts are not returned by that endpoint. Public pages use `/invite/:slug`.

Published invitations can optionally enable guest RSVP. Public submissions use `POST /api/invitations/public/:slug/rsvp`; guest names are unique per invitation, and only the invitation owner can read responses, analytics or CSV exports. Public RSVP submissions are limited to five per IP per 15 minutes. View analytics use a random per-session browser ID hashed on the server; IP addresses are not stored. Counts are approximate, session-based and rate-limited. Guest RSVP records are removed when their invitation is deleted.

## Admin and production checks
The restricted administrator UI is available at `/admin`; access is granted only to server-configured IDs in the backend `ADMIN_USER_IDS`. Admins can review platform totals, suspend/restore accounts, and create or moderate templates. Configure the production security and email requirements in the backend README before setting `NODE_ENV=production`.

Run component/unit tests with `npm test`, lint with `npm run lint`, and the desktop/mobile Playwright landing smoke checks with `npm run test:e2e` (start the frontend at http://localhost:3000 first; the suite uses the installed Microsoft Edge channel). The end-to-end suite currently covers responsive landing navigation and keyboard access; production account/invitation flows still require a deployed test environment and seeded published template.

## Production operations

The backend [operations and recovery runbook](../wedding-invitation-builder-sever/OPERATIONS.md) documents environment setup, health probes, monitoring, Atlas backup/restore procedures, incident response, and rollback. Production hosting, Atlas settings, alerts, backup jobs, and a safe restore drill must be verified by the operator; a successful local build does not verify them.
