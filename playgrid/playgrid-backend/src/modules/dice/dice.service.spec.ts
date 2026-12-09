import { BadRequestException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { randomInt } from 'node:crypto';
import { DiceService } from './dice.service';
import { DiceRoll } from './schemas/dice-roll.schema';

jest.mock('node:crypto', () => ({
  ...jest.requireActual('node:crypto'),
  randomInt: jest.fn(() => 4),
}));

class DiceRollModelStub {
  static find = jest.fn();
  static saveDocument = jest.fn();

  constructor(readonly data: Record<string, unknown>) {}

  save() {
    return DiceRollModelStub.saveDocument(this.data);
  }
}

describe('DiceService', () => {
  let service: DiceService;
  const userId = '64b64c2f531e88a4a8f3c004';

  beforeEach(async () => {
    jest.mocked(randomInt).mockClear();
    DiceRollModelStub.find.mockReset();
    DiceRollModelStub.saveDocument.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiceService,
        { provide: getModelToken(DiceRoll.name), useValue: DiceRollModelStub },
      ],
    }).compile();

    service = module.get<DiceService>(DiceService);
  });

  it('rolls, totals, and persists the requested dice for the user', async () => {
    const savedRoll = { id: 'roll-id', total: 11 };
    DiceRollModelStub.saveDocument.mockResolvedValue(savedRoll);

    const result = await service.roll(userId, {
      count: 2,
      sides: 6,
      modifier: 3,
    });

    expect(result).toBe(savedRoll);
    expect(jest.mocked(randomInt)).toHaveBeenCalledTimes(2);
    expect(DiceRollModelStub.saveDocument).toHaveBeenCalledWith(
      expect.objectContaining({
        count: 2,
        sides: 6,
        modifier: 3,
        rolls: [4, 4],
        total: 11,
        notation: '2d6+3',
        user: userId,
      }),
    );
  });

  it('rejects invalid dice values before generating or persisting a roll', async () => {
    await expect(service.roll(userId, { sides: 1 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(jest.mocked(randomInt)).not.toHaveBeenCalled();
    expect(DiceRollModelStub.saveDocument).not.toHaveBeenCalled();
  });

  it('limits history to the latest 100 rolls belonging to the user', async () => {
    const history = [{ id: 'roll-id' }];
    const exec = jest.fn().mockResolvedValue(history);
    const limit = jest.fn().mockReturnValue({ exec });
    const sort = jest.fn().mockReturnValue({ limit });
    DiceRollModelStub.find.mockReturnValue({ sort });

    await expect(service.findHistory(userId)).resolves.toBe(history);

    expect(DiceRollModelStub.find).toHaveBeenCalledWith({ user: userId });
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(limit).toHaveBeenCalledWith(100);
  });
});
