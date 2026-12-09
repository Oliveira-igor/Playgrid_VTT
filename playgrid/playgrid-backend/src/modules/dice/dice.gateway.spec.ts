import { NotFoundException } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { DiceGateway } from './dice.gateway';

describe('DiceGateway', () => {
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const mapId = '64b64c2f531e88a4a8f3c002';
  const user = { sub: '64b64c2f531e88a4a8f3c003', username: 'player' };
  let gateway: DiceGateway;
  let mapsService: { findOne: jest.Mock };
  let diceService: { roll: jest.Mock };
  let eventsGateway: { emitDiceRolled: jest.Mock };
  let charactersService: { getSelectedCharacterName: jest.Mock };

  beforeEach(() => {
    mapsService = { findOne: jest.fn().mockResolvedValue({}) };
    diceService = { roll: jest.fn().mockResolvedValue({ total: 14 }) };
    eventsGateway = { emitDiceRolled: jest.fn() };
    charactersService = {
      getSelectedCharacterName: jest.fn().mockResolvedValue('Lyra'),
    };
    gateway = new DiceGateway(
      {} as never,
      diceService as never,
      mapsService as never,
      eventsGateway as never,
      charactersService as never,
    );
  });

  it('validates map access and broadcasts a persisted roll to that map room', async () => {
    const client = { data: { user } };
    const input = { campaignId, mapId, sides: 20 };

    await expect(gateway.rollDice(client as never, input)).resolves.toEqual({
      event: 'rollDice',
      data: 'Resultado: 14',
    });

    expect(mapsService.findOne).toHaveBeenCalledWith(
      mapId,
      campaignId,
      user.sub,
    );
    expect(diceService.roll).toHaveBeenCalledWith(user.sub, input);
    expect(diceService.roll).toHaveBeenCalledTimes(1);
    expect(eventsGateway.emitDiceRolled).toHaveBeenCalledWith(
      campaignId,
      mapId,
      { total: 14 },
      expect.any(Number),
      user.username,
      'Lyra',
    );
    expect(eventsGateway.emitDiceRolled).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid map ids before rolling dice', async () => {
    const client = { data: { user } };

    await expect(
      gateway.rollDice(client as never, {
        campaignId,
        mapId: 'invalid',
        sides: 20,
      }),
    ).rejects.toBeInstanceOf(WsException);

    expect(diceService.roll).not.toHaveBeenCalled();
  });

  it('does not broadcast a roll when the user cannot access the map', async () => {
    mapsService.findOne.mockRejectedValue(new NotFoundException());
    const client = { data: { user } };

    await expect(
      gateway.rollDice(client as never, { campaignId, mapId, sides: 20 }),
    ).rejects.toBeInstanceOf(WsException);

    expect(diceService.roll).not.toHaveBeenCalled();
    expect(eventsGateway.emitDiceRolled).not.toHaveBeenCalled();
  });
});
