<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

## Playgrid database

The API persists users, campaigns, maps, and characters in MongoDB through
Mongoose. Start MongoDB locally, then run the backend:

```powershell
Copy-Item .env.example .env
npm run start:dev
```

`.env` is ignored by Git. `MONGODB_URI` defaults to
`mongodb://127.0.0.1:27017/playgrid`. Existing PostgreSQL data is not copied
automatically; the MongoDB database starts with new collections.

Tokens are stored per map and their protected CRUD routes are available at
`/campaigns/:campaignId/maps/:mapId/tokens`. Token data includes name, image
URL, map coordinates, size, and rotation.

## Live token events

Socket.IO clients must connect with a JWT, then join an owned map room:

```ts
const socket = io('http://localhost:3000', {
  auth: { token: accessToken },
});
socket.emit('joinMap', { campaignId, mapId });
```

Clients in that room receive `TokenCreated` after token creation, `TokenMoved`
when its `x` or `y` changes, and `TokenDeleted` after deletion. Each event
includes `campaignId` and `mapId`; the first two include `token`, and the last
includes `tokenId`. Use `leaveMap` with the same IDs to leave the room.

## Dice

Authenticated clients can roll dice with `POST /dice/roll`:

```json
{
  "sides": 20,
  "count": 2,
  "modifier": 3
}
```

`count` defaults to `1` and `modifier` to `0`. Rolls are stored per user and
`GET /dice/history` returns the latest 100. The existing Socket.IO `rollDice`
event accepts the same payload and returns the legacy `Resultado: <total>`
response. Include `campaignId` and `mapId` in the Socket.IO payload; the
authenticated map join places clients in the campaign room, where `diceRolled`
is broadcast with the saved roll and shared animation start time.

## Campaign roles and members

The campaign owner is a GM automatically, including campaigns that existed
before member roles were added. A GM can add a registered account by username:

- `GET /campaigns/:campaignId/members` — list campaign players (GM only).
- `POST /campaigns/:campaignId/members` — add a player (GM only), body:

```json
{ "username": "player_name" }
```

Membership grants campaign/map read access and chat/dice participation.
Creating, updating, and deleting campaigns, maps, or tokens requires the GM
role. Players can view maps, roll dice, and chat.

## Image uploads

JWT-authenticated uploads accept PNG, JPG, and WEBP image content. Map uploads
are limited to 15 MB; token uploads to 5 MB. The server verifies both the MIME
type and image signature, writes files under `UPLOADS_DIR`, and serves them
from `/uploads/`.

- `POST /uploads/maps` — multipart field `file`.
- `POST /uploads/tokens` — multipart field `file`.

Both return `{ "url": "...", "filename": "..." }`. `API_PUBLIC_URL` must be
the public backend origin so the returned image URL works on Firebase Hosting.
Bundled frontend assets under `src/assets/maps` and `src/assets/tokens` remain
supported alongside uploaded URLs.

## Campaign chat

- `GET /chat/:campaignId/history` — authenticated campaign history, latest 100
  messages returned in chronological order.
- Socket.IO `joinChat` and `leaveChat` accept `{ campaignId }`.
- `sendMessage` accepts `{ campaignId, message }` after joining the campaign.
- Other room members receive `messageReceived` once. Messages are trimmed and
  limited to 2,000 characters.

The chat frontend also renders each `diceRolled` broadcast as a live chat entry.
It does not create a second persisted chat message for that roll; the roll
itself remains persisted by the Dice module.

## Characters and campaign assignments

Character endpoints require JWT authentication:

- `GET /characters` and `GET /characters/:id` — list or view only the
  authenticated user's characters.
- `POST /characters`, `PATCH /characters/:id`, and `DELETE /characters/:id` —
  create, edit, or delete an owned character.
- `GET /campaigns/:campaignId/characters` — GM receives all assigned sheets;
  a player receives only their own assignment.
- `POST /campaigns/:campaignId/characters` with `{ "characterId": "..." }` —
  a player selects an owned character for that campaign.

The `Character` collection stores owner, sheet attributes, notes, and
`tokenImageUrl`. `CampaignCharacter` links a campaign, character, and player.
There is one active character per player in a campaign; a character can be
selected in multiple campaigns. Assignments are removed when the character or
campaign is deleted. A campaign token can optionally reference its
`characterId`, using that character's default token image.

Chat messages and `diceRolled` events include the selected `characterName`;
when no character is selected, clients continue to display the username.
Players can upload their sheet token through the existing authenticated
`POST /uploads/tokens` endpoint.

## GM and player onboarding

There is a single `User` account type. Registering with `POST /auth/register`
does not assign a global role; GM/PLAYER roles belong to campaign memberships.
After login, `GET /campaigns/dashboard` returns each campaign's role, player
and map counts, selected character name, and whether an invite is active.

- Creating a campaign with `POST /campaigns` creates a GM membership for its
  owner. Existing campaign owners continue to be treated as GMs.
- GMs can inspect invite status with `GET /campaigns/:campaignId/invite`,
  generate or rotate a link with `POST /campaigns/:campaignId/invite`, and
  revoke it with `DELETE /campaigns/:campaignId/invite`.
- `GET /invites/:code` previews an active invitation. An authenticated user
  accepts it with `POST /invites/:code/accept`; this creates a PLAYER
  membership and is safe to retry for a player who already joined.
- Players can select one of their own characters through
  `POST /campaigns/:campaignId/characters`. The backend only allows them to
  move map tokens linked to that assigned character; GMs retain token
  management permissions.

## Production setup

Use the placeholders in [`../.env.production.example`](../.env.production.example)
as a reference only; configure each variable in its hosting service rather than
committing real credentials.

Run the automated configuration checklist before deployment:

```powershell
node ../scripts/validate-production-config.mjs --env ../.env.production
```

In production, startup validates the MongoDB URI, JWT secret, persistent upload
path, public API URL, and HTTPS CORS origins, then reports actionable errors
without printing secrets. The full Atlas/Render/Firebase instructions and
two-browser verification guide are in [`../DEPLOYMENT.md`](../DEPLOYMENT.md).

### MongoDB Atlas

- Create a production database user with only the required database access.
- Set `MONGODB_URI` in Render and restrict Atlas network access to the Render
  service's outbound IPs where available.
- Keep credentials out of source control and logs.

### Render backend

- Deploy `playgrid-backend` as a Web Service with build command
  `npm ci && npm run build` and start command `npm run start:prod`.
- Attach a Persistent Disk and mount it at `/var/data`; set
  `UPLOADS_DIR=/var/data/playgrid/uploads`.
- Set `API_PUBLIC_URL`, `CORS_ORIGINS`, `MONGODB_URI`, and a unique,
  high-entropy `JWT_SECRET`. Production startup fails when these required
  settings are missing.
- Keep WebSocket support enabled for the Web Service.

### Firebase Hosting frontend

- Build `playgrid-frontend` with `VITE_API_URL` and `VITE_SOCKET_URL` pointing
  to the Render service.
- Configure Firebase Hosting to rewrite application routes to `index.html`,
  including `/campaigns/:campaignId` and map routes.
- Add the Firebase Hosting origins to Render's `CORS_ORIGINS`.

For local development, copy `.env.example` to `.env`. The development JWT
fallback exists only for compatibility with the current local setup; production
requires an explicitly configured secret.
