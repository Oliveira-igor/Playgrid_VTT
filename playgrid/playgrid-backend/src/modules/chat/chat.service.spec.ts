import { BadRequestException } from '@nestjs/common';
import { ChatService } from './chat.service';

class ChatMessageModelStub {
  static find = jest.fn();
  static savedData: Record<string, unknown> | null = null;

  constructor(readonly data: Record<string, unknown>) {}

  save() {
    ChatMessageModelStub.savedData = this.data;
    return Promise.resolve(this.data);
  }
}

describe('ChatService', () => {
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const userId = '64b64c2f531e88a4a8f3c002';
  let campaignsService: { findOne: jest.Mock };
  let service: ChatService;

  beforeEach(() => {
    ChatMessageModelStub.find.mockReset();
    ChatMessageModelStub.savedData = null;
    campaignsService = { findOne: jest.fn().mockResolvedValue({}) };
    service = new ChatService(
      ChatMessageModelStub as never,
      campaignsService as never,
    );
  });

  it('returns only the latest 100 messages in chronological order', async () => {
    const messages = Array.from({ length: 100 }, (_, index) => ({
      message: `message-${99 - index}`,
    }));
    const exec = jest.fn().mockResolvedValue(messages);
    const limit = jest.fn().mockReturnValue({ exec });
    const sort = jest.fn().mockReturnValue({ limit });
    ChatMessageModelStub.find.mockReturnValue({ sort });

    await expect(service.findHistory(campaignId, userId)).resolves.toEqual(
      messages.slice().reverse(),
    );
    expect(ChatMessageModelStub.find).toHaveBeenCalledWith({ campaignId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(limit).toHaveBeenCalledWith(100);
    expect(campaignsService.findOne).toHaveBeenCalledWith(campaignId, userId);
  });

  it('trims and persists a message with the authenticated identity', async () => {
    await service.createMessage(campaignId, userId, 'Player', '  Olá mesa  ');

    expect(ChatMessageModelStub.savedData).toEqual({
      campaignId,
      userId,
      username: 'Player',
      message: 'Olá mesa',
    });
  });

  it('stores the selected character name for campaign chat messages', async () => {
    await service.createMessage(
      campaignId,
      userId,
      'Player',
      'Turno iniciado',
      'Lyra',
    );

    expect(ChatMessageModelStub.savedData).toEqual({
      campaignId,
      userId,
      username: 'Player',
      characterName: 'Lyra',
      message: 'Turno iniciado',
    });
  });

  it('rejects empty or oversized messages', async () => {
    await expect(
      service.createMessage(campaignId, userId, 'Player', '   '),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.createMessage(campaignId, userId, 'Player', 'x'.repeat(2001)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
