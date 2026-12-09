import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '../../common/parse-object-id.pipe';
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import { AssignCharacterDto } from './dto/assign-character.dto';
import { CreateCharacterDto } from './dto/create-character.dto';
import { UpdateCharacterDto } from './dto/update-character.dto';
import { CharactersService } from './characters.service';

interface AuthenticatedRequest {
  user: { userId: string };
}

@UseGuards(JwtAuthGuard)
@Controller()
export class CharactersController {
  constructor(private readonly charactersService: CharactersService) {}

  @Get('characters')
  findAll(@Request() req: AuthenticatedRequest) {
    return this.charactersService.findAll(req.user.userId);
  }

  @Get('characters/:id')
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.charactersService.findOne(id, req.user.userId);
  }

  @Post('characters')
  create(
    @Body() data: CreateCharacterDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.charactersService.create(req.user.userId, data);
  }

  @Patch('characters/:id')
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() data: UpdateCharacterDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.charactersService.update(id, req.user.userId, data);
  }

  @Delete('characters/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.charactersService.remove(id, req.user.userId);
  }

  @Get('campaigns/:campaignId/characters')
  listCampaignCharacters(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.charactersService.listCampaignCharacters(
      campaignId,
      req.user.userId,
    );
  }

  @Post('campaigns/:campaignId/characters')
  assignToCampaign(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Body() data: AssignCharacterDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.charactersService.assignToCampaign(
      campaignId,
      req.user.userId,
      data.characterId,
    );
  }
}
