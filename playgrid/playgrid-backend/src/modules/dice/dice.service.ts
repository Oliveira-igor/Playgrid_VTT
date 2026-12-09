import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt } from 'node:crypto';
import { Model } from 'mongoose';
import { RollDiceDto } from './dto/roll-dice.dto';
import { DiceRoll, DiceRollDocument } from './schemas/dice-roll.schema';

const MAX_DICE_COUNT = 100;
const MAX_DICE_SIDES = 1000;
const MAX_MODIFIER = 100_000;
const HISTORY_LIMIT = 100;

@Injectable()
export class DiceService {
  constructor(
    @InjectModel(DiceRoll.name)
    private readonly diceRollModel: Model<DiceRoll>,
  ) {}

  async roll(userId: string, input: RollDiceDto): Promise<DiceRollDocument> {
    const { count, sides, modifier } = validateRoll(input);
    const rolls = Array.from({ length: count }, () => randomInt(1, sides + 1));
    const notation = formatNotation(count, sides, modifier);

    return new this.diceRollModel({
      count,
      sides,
      modifier,
      rolls,
      total: rolls.reduce((sum, result) => sum + result, modifier),
      notation,
      user: userId,
    }).save();
  }

  findHistory(userId: string): Promise<DiceRollDocument[]> {
    return this.diceRollModel
      .find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(HISTORY_LIMIT)
      .exec();
  }
}

function validateRoll(input: RollDiceDto): {
  count: number;
  sides: number;
  modifier: number;
} {
  if (typeof input !== 'object' || input === null) {
    throw new BadRequestException('Os parâmetros da rolagem são obrigatórios');
  }

  const count = input.count === undefined ? 1 : input.count;
  const modifier = input.modifier === undefined ? 0 : input.modifier;
  if (
    !Number.isSafeInteger(input.sides) ||
    input.sides < 2 ||
    input.sides > MAX_DICE_SIDES
  ) {
    throw new BadRequestException(
      `sides deve ser um inteiro entre 2 e ${MAX_DICE_SIDES}`,
    );
  }
  if (!Number.isSafeInteger(count) || count < 1 || count > MAX_DICE_COUNT) {
    throw new BadRequestException(
      `count deve ser um inteiro entre 1 e ${MAX_DICE_COUNT}`,
    );
  }
  if (!Number.isSafeInteger(modifier) || Math.abs(modifier) > MAX_MODIFIER) {
    throw new BadRequestException(
      `modifier deve ser um inteiro entre -${MAX_MODIFIER} e ${MAX_MODIFIER}`,
    );
  }

  return { count, sides: input.sides, modifier };
}

function formatNotation(
  count: number,
  sides: number,
  modifier: number,
): string {
  const modifierText =
    modifier > 0 ? `+${modifier}` : modifier < 0 ? `${modifier}` : '';
  return `${count}d${sides}${modifierText}`;
}
