import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

const apiUrl = process.env.E2E_API_URL;
if (!apiUrl) {
  throw new Error(
    'E2E_API_URL deve apontar para uma instância de teste do Playgrid.',
  );
}

const parsedApiUrl = new URL(apiUrl);
if (!['http:', 'https:'].includes(parsedApiUrl.protocol)) {
  throw new Error('E2E_API_URL deve usar HTTP ou HTTPS.');
}
if (
  !['localhost', '127.0.0.1', '::1'].includes(parsedApiUrl.hostname) &&
  process.env.E2E_ALLOW_REMOTE !== '1'
) {
  throw new Error(
    'Por segurança, o E2E só executa em localhost. Use E2E_ALLOW_REMOTE=1 para uma instância de staging descartável.',
  );
}

const baseUrl = parsedApiUrl.origin;
const runId = `${Date.now()}_${randomBytes(4).toString('hex')}`;
const password = randomBytes(24).toString('hex');
const gmUsername = `e2e_gm_${runId}`;
const playerUsername = `e2e_player_${runId}`;

const gm = await registerAndLogin(gmUsername);
const campaign = await request('/campaigns', {
  method: 'POST',
  token: gm.token,
  body: {
    name: `E2E onboarding ${runId}`,
    description: 'Campanha descartável criada pelo teste E2E.',
  },
});
const campaignId = campaign.id ?? campaign._id;
assert.ok(campaignId, 'A campanha criada deve retornar seu ID.');

const gmDashboard = await request('/campaigns/dashboard', { token: gm.token });
assert.equal(
  gmDashboard.find((entry) => entry.id === campaignId)?.role,
  'GM',
  'O criador da campanha deve receber o papel GM.',
);
const gmMembers = await request(`/campaigns/${campaignId}/members`, {
  token: gm.token,
});
assert.ok(
  gmMembers.some(
    (member) => member.userId === gm.userId && member.role === 'GM',
  ),
  'A campanha deve persistir a associação GM do criador.',
);

const invite = await request(`/campaigns/${campaignId}/invite`, {
  method: 'POST',
  token: gm.token,
});
assert.match(invite.code, /^[\da-f]{64}$/i, 'O convite deve ser aleatório e válido.');
const preview = await request(`/invites/${invite.code}`);
assert.equal(preview.campaignId, campaignId);

const player = await registerAndLogin(playerUsername);
const membership = await request(`/invites/${invite.code}/accept`, {
  method: 'POST',
  token: player.token,
});
assert.equal(membership.role, 'PLAYER');
assert.equal(membership.campaignId, campaignId);

const playerCampaign = await request(`/campaigns/${campaignId}`, {
  token: player.token,
});
assert.equal(playerCampaign.name, campaign.name);
const playerDashboard = await request('/campaigns/dashboard', {
  token: player.token,
});
assert.equal(
  playerDashboard.find((entry) => entry.id === campaignId)?.role,
  'PLAYER',
);

const tokenImageUrl =
  'assets/tokens/Adventurers/!Core_Adventurers/!Core_Barbarian_A1_Greataxe_01.png';
const character = await request('/characters', {
  method: 'POST',
  token: player.token,
  body: {
    name: `E2E Hero ${runId}`,
    race: 'Human',
    class: 'Barbarian',
    tokenImageUrl,
  },
});
const characterId = character.id ?? character._id;
assert.ok(characterId, 'A ficha criada deve retornar seu ID.');
assert.equal(character.tokenImageUrl, tokenImageUrl);

await request(`/campaigns/${campaignId}/characters`, {
  method: 'POST',
  token: player.token,
  body: { characterId },
});
const playerCharacters = await request(
  `/campaigns/${campaignId}/characters`,
  { token: player.token },
);
assert.ok(
  playerCharacters.some(
    (entry) =>
      entry.playerId === player.userId &&
      (entry.character.id ?? entry.character._id) === characterId &&
      entry.character.tokenImageUrl === tokenImageUrl,
  ),
  'A associação PLAYER/personagem e o token selecionado devem persistir.',
);
const dashboardWithCharacter = await request('/campaigns/dashboard', {
  token: player.token,
});
const playerCampaignSummary = dashboardWithCharacter.find(
  (entry) => entry.id === campaignId,
);
assert.equal(playerCampaignSummary?.characterName, character.name);
assert.equal(playerCampaignSummary?.tokenImageUrl, tokenImageUrl);

const gmCampaignCharacters = await request(
  `/campaigns/${campaignId}/characters`,
  { token: gm.token },
);
assert.ok(
  gmCampaignCharacters.some((entry) => entry.playerId === player.userId),
  'O GM deve poder visualizar as fichas atribuídas à campanha.',
);

console.log('PASS: registro e login de GM e PLAYER.');
console.log('PASS: criação da campanha e associação GM.');
console.log('PASS: convite e associação PLAYER com acesso à campanha.');
console.log('PASS: criação da ficha, token selecionado e associação à campanha.');
console.log('PASS: dashboard e visibilidade da ficha para o GM.');
console.log(
  `Dados de teste persistidos: GM ${gmUsername}, PLAYER ${playerUsername}, campanha ${campaignId}.`,
);

async function registerAndLogin(username) {
  await request('/auth/register', {
    method: 'POST',
    body: { username, password },
  });
  const auth = await request('/auth/login', {
    method: 'POST',
    body: { username, password },
  });
  assert.ok(auth.access_token, `Login de ${username} deve retornar um JWT.`);
  const profile = await request('/auth/profile', { token: auth.access_token });
  assert.equal(profile.username, username);
  return { token: auth.access_token, userId: profile.userId };
}

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const responseText = await response.text();
  let responseBody;
  try {
    responseBody = responseText ? JSON.parse(responseText) : null;
  } catch {
    responseBody = responseText;
  }
  if (!response.ok) {
    const message =
      typeof responseBody === 'object' &&
      responseBody !== null &&
      'message' in responseBody
        ? responseBody.message
        : response.statusText;
    throw new Error(`${method} ${path} retornou ${response.status}: ${message}`);
  }
  return responseBody;
}
