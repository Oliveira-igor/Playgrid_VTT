export function mapRoom(mapId: string): string {
  return `map:${mapId}`;
}

export function campaignRoom(campaignId: string): string {
  return `campaign:${campaignId}`;
}

export function chatRoom(campaignId: string): string {
  return `chat:${campaignId}`;
}
