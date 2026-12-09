import { WsException } from '@nestjs/websockets';
import { ChatGateway } from './chat.gateway';

describe('ChatGateway', () => {
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const user = { sub: '64b64c2f531e88a4a8f3c002', username: 'player' };
  let gateway: ChatGateway;
  let chatService: {
    assertCampaignAccess: jest.Mock;
    createMessage: jest.Mock;
  };
  let charactersService: { getSelectedCharacterName: jest.Mock };
  let emit: jest.Mock;

  beforeEach(() => {
    chatService = {
      assertCampaignAccess: jest.fn().mockResolvedValue(undefined),
      createMessage: jest.fn().mockResolvedValue({
        toJSON: () => ({ campaignId, message: 'Hello' }),
      }),
    };
    charactersService = {
      getSelectedCharacterName: jest.fn().mockResolvedValue('Lyra'),
    };
    gateway = new ChatGateway(
      {} as never,
      chatService as never,
      charactersService as never,
    );
    emit = jest.fn();
    (
      gateway as unknown as {
        server: { to: jest.Mock };
      }
    ).server = { to: jest.fn().mockReturnValue({ emit }) };
  });

  it('persists and broadcasts a message exactly once to the campaign room', async () => {
    const client = {
      data: { user },
      rooms: new Set(['chat:64b64c2f531e88a4a8f3c001']),
    };

    await gateway.sendMessage(client as never, { campaignId, message: 'Hello' });

    expect(chatService.createMessage).toHaveBeenCalledTimes(1);
    expect(chatService.createMessage).toHaveBeenCalledWith(
      campaignId,
      user.sub,
      user.username,
      'Hello',
      'Lyra',
    );
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith('messageReceived', {
      campaignId,
      message: 'Hello',
    });
  });

  it('rejects message sends from sockets that have not joined the room', async () => {
    const client = { data: { user }, rooms: new Set<string>() };

    await expect(
      gateway.sendMessage(client as never, { campaignId, message: 'Hello' }),
    ).rejects.toBeInstanceOf(WsException);

    expect(chatService.createMessage).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
  });
});
