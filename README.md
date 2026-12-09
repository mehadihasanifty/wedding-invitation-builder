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
