import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import { RollDiceDto } from './dto/roll-dice.dto';
import { DiceRollDocument } from './schemas/dice-roll.schema';
import { DiceService } from './dice.service';

interface AuthenticatedRequest {
  user: {
    userId: string;
    username: string;
  };
}

@UseGuards(JwtAuthGuard)
@Controller('dice')
export class DiceController {
  constructor(private readonly diceService: DiceService) {}

  @Post('roll')
  roll(
    @Body() input: RollDiceDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<DiceRollDocument> {
    return this.diceService.roll(req.user.userId, input);
  }

  @Get('history')
  findHistory(
    @Request() req: AuthenticatedRequest,
  ): Promise<DiceRollDocument[]> {
    return this.diceService.findHistory(req.user.userId);
  }
}
