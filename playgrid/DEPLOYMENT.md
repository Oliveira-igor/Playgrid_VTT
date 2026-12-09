# Playgrid production and release guide

## 1. Configure production values

Copy `.env.production.example` to `.env.production`, replace every placeholder,
and keep the real file out of Git. The checker validates the backend database,
JWT, upload mount, public API URL, frontend URL/CORS relationship, and frontend
API/Socket.IO URLs:

```powershell
node scripts/validate-production-config.mjs --env .env.production
```

The command reports missing or invalid values without printing secrets. The
upload mount's permissions are checked again by the backend at startup. When
running the checker on Windows for Render's Linux mount path, it reports that
the mount permission check must be confirmed on Render.

The same checks are available from either application directory:

```powershell
cd playgrid-backend
npm run check:production

cd ..\playgrid-frontend
npm run check:production
```

## 2. MongoDB Atlas

1. Create a production cluster and a database user with only the required
   database permissions.
2. Add the Render service's outbound IP addresses to the Atlas network access
   list. Avoid `0.0.0.0/0` for a production database.
3. Copy the Atlas `mongodb+srv://` URI into Render's `MONGODB_URI`, including
   the `playgrid` database name. Percent-encode special characters in the
   username or password.
4. Do not copy production credentials into `.env.example`, source code, or
   logs.

## 3. Render backend

1. Create a Web Service for this repository and set its root directory to
   `playgrid/playgrid-backend`.
2. Configure build command `npm ci && npm run build` and start command
   `npm run start:prod`.
3. Attach a Persistent Disk mounted at `/var/data`. Set
   `UPLOADS_DIR=/var/data/playgrid/uploads`; the directory or a writable parent
   must be available to the service.
4. Set `NODE_ENV=production`, `MONGODB_URI`, a unique `JWT_SECRET` of at least
   32 characters, `API_PUBLIC_URL=https://<service>.onrender.com`,
   `FRONTEND_URL` to the primary Firebase Hosting origin, and `CORS_ORIGINS` to
   all permitted HTTPS Firebase Hosting origins.
5. Keep WebSocket support enabled. Socket.IO uses the same public HTTPS origin
   as the backend API.
6. Run `npm run check:production` with the production values before release.
   The backend also rejects invalid production configuration at startup with
   an actionable list of missing settings.

## 4. Firebase Hosting frontend

1. Create the Firebase project and enable Hosting.
2. Set the build root to `playgrid/playgrid-frontend`, build with
   `npm ci && npm run build`, and publish the `dist` directory.
3. Set `VITE_API_URL` and `VITE_SOCKET_URL` to the Render HTTPS origin. Set
   `FRONTEND_URL` to the primary Firebase Hosting origin and include it (and
   any alternate `firebaseapp.com` origin) in backend `CORS_ORIGINS`.
4. Deploy the checked-in `playgrid-frontend/firebase.json`, which rewrites
   client routes to `/index.html` so `/invite/:code`,
   `/campaigns/:campaignId`, and map routes resolve on refresh.
5. Run the frontend production configuration check before building, then
   redeploy the backend if the allowed CORS origins changed.

## 5. Automated onboarding E2E

Use a local backend connected to a disposable MongoDB database. The test
creates two users, a campaign, an invite, a character, and a campaign
assignment; these records are intentionally left in the database for
inspection.

```powershell
cd playgrid-backend
$env:E2E_API_URL = 'http://127.0.0.1:3000'
npm run test:e2e:onboarding
```

The test verifies registration and login for both users, the persisted GM
membership, invite preview and acceptance, PLAYER role and campaign access,
character/token selection, the player's dashboard summary, and GM visibility
of the assigned sheet. Remote hosts are blocked unless
`E2E_ALLOW_REMOTE=1` is explicitly set; use only a disposable staging database
if enabling that override.

## 6. Manual two-user realtime verification

Use two separate browser profiles so each has an independent JWT.

| Browser A — GM | Browser B — PLAYER | Expected result |
|---|---|---|
| Register/sign in, create a campaign, and copy its invite | Register/sign in, open the invite, and accept | Dashboard shows GM and PLAYER roles for the same campaign |
| Open the campaign and add a map/token | Choose a character and its token, then open the same map | Player sees their assigned character and token |
| Send a chat message | Observe the message, then reply | Each message appears once for both users |
| Roll a die | Observe the same die and result | One shared `diceRolled` event and no duplicate chat entry |
| Move a token | Observe the position update | GM can move any campaign token |
| — | Move the player's assigned token, then attempt another token | Assigned token moves; other token is rejected by the backend |

Also verify that a player cannot create/delete maps or tokens, that a revoked
invite cannot be accepted, and that both browsers reconnect and rejoin their
campaign after a temporary network interruption.
