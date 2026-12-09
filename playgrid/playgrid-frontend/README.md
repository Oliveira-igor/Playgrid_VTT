# Playgrid frontend

React, TypeScript, Vite, and Sass frontend for Playgrid.

## Development

```bash
npm install
npm run dev
```

Vite prints the local URL after the development server starts.

Set `VITE_API_URL` to the backend origin when it is not `http://localhost:3000`.
Set `VITE_SOCKET_URL` to the same origin when Socket.IO should use a different
address. See `.env.example` for local defaults.

The landing page's GM/PLAYER choices only preserve onboarding intent; both
choices register and authenticate the same `User` account.

## Campaigns, maps, and uploads

Open a campaign at `/campaigns/:campaignId` to view its maps. A GM can add a
map by selecting an image, previewing it, and saving its dimensions and grid
size. The map is saved with the upload URL returned by the backend. The first
campaign wizard has separate name, description, and review/create steps, then
generates an invite and opens the campaign panel.

On the map page (`/campaigns/:campaignId/maps/:mapId`), GMs can upload and
create tokens, drag tokens to move them, and delete the selected token. Players
can view the map, use the dice roller, and participate in the chat. The map and
token renderers continue to resolve bundled assets as well as absolute upload
URLs.

Upload limits are enforced by both the UI and backend: maps up to 15 MB and
tokens up to 5 MB, PNG/JPG/WEBP only.

## Character sheets

Open `/characters` to create, edit, or delete your own sheets. A character
includes core attributes, HP, AC, notes, and a token image uploaded through the
existing token-upload endpoint or selected from the bundled token library.
In a campaign, players choose one of their
characters; GMs can view assigned sheets without editing them. The selected
character name is shown in chat and on dice-roll chat entries. A GM can create
a map token from an assigned character's default token image.

## GM and player onboarding

Create one account with `/register` and sign in at `/`. A user's role is
specific to each campaign, not the account:

- To GM, create a campaign from the dashboard. The creator is automatically
  added as that campaign's GM and can generate, copy, and revoke its invite.
- To play, open `/invite/:code` or paste an invite code on the dashboard. After
  signing in and accepting, the account joins as a PLAYER. Select an existing
  character in the campaign or create a sheet and choose a bundled or uploaded
  token image. Creating a sheet from the campaign automatically assigns it and
  returns to the campaign.
- GMs can view player sheets. A player can move only the token attached to
  their character selected in that campaign.

## Chat and dice

The map-side chat loads the latest 100 persisted campaign messages and
reconnects through the existing authenticated Socket.IO connection. New
messages use `sendMessage` and arrive as `messageReceived`. Live `diceRolled`
events appear as chat entries without creating duplicate chat records.

## Battle assets

Bundled visual assets live in `src/assets`:

- `maps/`: map backgrounds.
- `grids/`: the reusable `square-grid.svg` overlay. Adjust its SVG stroke to
  change the line style; cell size and opacity are controlled in the map view.
- `tokens/`: PNG token artwork. A token `imageUrl` can be a path containing
  `assets/tokens/<relative-file-path>` or a unique bundled filename.
- `dice/color1/`: die artwork used by the floating roller. Add a new die image
  here and register its import in `src/components/dice/diceAssets.ts`.

The bundled dice set has compatible d4, d6, d8, d10, d12, and d20 artwork.
There is no d100 control until dedicated d100 artwork is available.

## Build

```bash
npm run build
npm run preview
```

For Firebase Hosting, set `VITE_API_URL` and `VITE_SOCKET_URL` at build time,
then configure a single-page-app rewrite to `index.html`. See the backend
README for the Render Persistent Disk and MongoDB Atlas deployment checklist.
The production checklist and full multi-user deployment guide are in
[`../DEPLOYMENT.md`](../DEPLOYMENT.md); `firebase.json` already configures the
SPA rewrite for nested routes.
