const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(
  /\/$/,
  '',
);

export interface AuthResponse {
  access_token: string;
}

export interface Profile {
  userId: string;
  username: string;
}

export interface Campaign {
  id: string;
  _id?: string;
  owner?: string;
  name: string;
  description: string | null;
}

export interface CampaignDashboard extends Campaign {
  role: 'GM' | 'PLAYER';
  playerCount: number;
  mapCount: number;
  characterName: string | null;
  tokenImageUrl: string | null;
  hasActiveInvite: boolean;
}

export interface InvitePreview {
  campaignId: string;
  campaignName: string;
}

export interface CreateCampaignInput {
  name: string;
  description: string | null;
}

export interface MapDetails {
  id?: string;
  _id?: string;
  name: string;
  description: string | null;
  width: number;
  height: number;
  gridSize: number;
  imageUrl: string;
}

export interface MapToken {
  id?: string;
  _id?: string;
  name: string;
  imageUrl: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  characterId?: string;
}

export interface CampaignMember {
  id: string;
  userId: string;
  username: string;
  role: 'GM' | 'PLAYER';
}

export interface Character {
  id?: string;
  _id?: string;
  ownerId: string;
  name: string;
  race: string;
  class: string;
  level: number;
  hp: number;
  maxHp: number;
  ac: number;
  strength: number;
  dexterity: number;
  constitution: number;
  intelligence: number;
  wisdom: number;
  charisma: number;
  notes: string;
  tokenImageUrl: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CharacterInput = Omit<
  Character,
  'id' | '_id' | 'ownerId' | 'createdAt' | 'updatedAt'
>;

export interface CampaignCharacter {
  playerId: string;
  playerUsername?: string;
  character: Character;
}

export interface ChatMessage {
  id?: string;
  _id?: string;
  campaignId: string;
  userId: string;
  username: string;
  characterName?: string;
  message: string;
  createdAt: string;
}

export interface UploadedImage {
  url: string;
  filename: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (
    !(typeof FormData !== 'undefined' && options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
        ? body.message
        : 'Ocorreu um erro ao conversar com o servidor.';
    throw new ApiError(message, response.status);
  }

  return body as T;
}

export function login(
  username: string,
  password: string,
): Promise<AuthResponse> {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function register(
  username: string,
  password: string,
): Promise<{ message: string; username: string }> {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export function getProfile(token: string): Promise<Profile> {
  return request('/auth/profile', {}, token);
}

export function getCampaigns(token: string): Promise<CampaignDashboard[]> {
  return request('/campaigns/dashboard', {}, token);
}

export function getCampaign(
  token: string,
  campaignId: string,
): Promise<Campaign> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}`,
    {},
    token,
  );
}

export function createCampaign(
  token: string,
  data: CreateCampaignInput,
): Promise<Campaign> {
  return request(
    '/campaigns',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    token,
  );
}

export function getMap(
  token: string,
  campaignId: string,
  mapId: string,
): Promise<MapDetails> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}`,
    {},
    token,
  );
}

export function getMapTokens(
  token: string,
  campaignId: string,
  mapId: string,
): Promise<MapToken[]> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}/tokens`,
    {},
    token,
  );
}

export function getCampaignMaps(
  token: string,
  campaignId: string,
): Promise<MapDetails[]> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps`,
    {},
    token,
  );
}

export function createMap(
  token: string,
  campaignId: string,
  data: Omit<MapDetails, 'id' | '_id'>,
): Promise<MapDetails> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps`,
    { method: 'POST', body: JSON.stringify(data) },
    token,
  );
}

export function deleteMap(
  token: string,
  campaignId: string,
  mapId: string,
): Promise<void> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}`,
    { method: 'DELETE' },
    token,
  );
}

export function uploadMapImage(
  token: string,
  file: File,
): Promise<UploadedImage> {
  const form = new FormData();
  form.append('file', file);
  return request('/uploads/maps', { method: 'POST', body: form }, token);
}

export function uploadTokenImage(
  token: string,
  file: File,
): Promise<UploadedImage> {
  const form = new FormData();
  form.append('file', file);
  return request('/uploads/tokens', { method: 'POST', body: form }, token);
}

export function getCampaignMembers(
  token: string,
  campaignId: string,
): Promise<CampaignMember[]> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/members`,
    {},
    token,
  );
}

export function createCampaignInvite(
  token: string,
  campaignId: string,
): Promise<{ code: string }> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/invite`,
    { method: 'POST' },
    token,
  );
}

export function revokeCampaignInvite(
  token: string,
  campaignId: string,
): Promise<void> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/invite`,
    { method: 'DELETE' },
    token,
  );
}

export function getInvitePreview(code: string): Promise<InvitePreview> {
  return request(`/invites/${encodeURIComponent(code)}`);
}

export function acceptInvite(
  token: string,
  code: string,
): Promise<{ campaignId: string; campaignName: string; role: 'PLAYER' }> {
  return request(
    `/invites/${encodeURIComponent(code)}/accept`,
    { method: 'POST' },
    token,
  );
}

export function getCharacters(token: string): Promise<Character[]> {
  return request('/characters', {}, token);
}

export function getCharacter(
  token: string,
  characterId: string,
): Promise<Character> {
  return request(
    `/characters/${encodeURIComponent(characterId)}`,
    {},
    token,
  );
}

export function createCharacter(
  token: string,
  data: CharacterInput,
): Promise<Character> {
  return request(
    '/characters',
    { method: 'POST', body: JSON.stringify(data) },
    token,
  );
}

export function updateCharacter(
  token: string,
  characterId: string,
  data: Partial<CharacterInput>,
): Promise<Character> {
  return request(
    `/characters/${encodeURIComponent(characterId)}`,
    { method: 'PATCH', body: JSON.stringify(data) },
    token,
  );
}

export function deleteCharacter(
  token: string,
  characterId: string,
): Promise<void> {
  return request(
    `/characters/${encodeURIComponent(characterId)}`,
    { method: 'DELETE' },
    token,
  );
}

export function getCampaignCharacters(
  token: string,
  campaignId: string,
): Promise<CampaignCharacter[]> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/characters`,
    {},
    token,
  );
}

export function assignCharacterToCampaign(
  token: string,
  campaignId: string,
  characterId: string,
): Promise<CampaignCharacter> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/characters`,
    { method: 'POST', body: JSON.stringify({ characterId }) },
    token,
  );
}

export function addCampaignMember(
  token: string,
  campaignId: string,
  username: string,
): Promise<CampaignMember> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/members`,
    { method: 'POST', body: JSON.stringify({ username }) },
    token,
  );
}

export function createToken(
  token: string,
  campaignId: string,
  mapId: string,
  data: {
    name?: string;
    imageUrl?: string;
    x: number;
    y: number;
    size?: number;
    rotation?: number;
    characterId?: string;
  },
): Promise<MapToken> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}/tokens`,
    { method: 'POST', body: JSON.stringify(data) },
    token,
  );
}

export function updateToken(
  token: string,
  campaignId: string,
  mapId: string,
  tokenId: string,
  data: Pick<MapToken, 'x' | 'y'>,
): Promise<MapToken> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}/tokens/${encodeURIComponent(tokenId)}`,
    { method: 'PATCH', body: JSON.stringify(data) },
    token,
  );
}

export function deleteToken(
  token: string,
  campaignId: string,
  mapId: string,
  tokenId: string,
): Promise<void> {
  return request(
    `/campaigns/${encodeURIComponent(campaignId)}/maps/${encodeURIComponent(mapId)}/tokens/${encodeURIComponent(tokenId)}`,
    { method: 'DELETE' },
    token,
  );
}

export function getChatHistory(
  token: string,
  campaignId: string,
): Promise<ChatMessage[]> {
  return request(
    `/chat/${encodeURIComponent(campaignId)}/history`,
    {},
    token,
  );
}
