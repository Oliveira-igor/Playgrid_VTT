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
import { CreateTokenDto } from './dto/create-token.dto';
import { UpdateTokenDto } from './dto/update-token.dto';
import { TokenDocument } from './schemas/token.schema';
import { TokensService } from './tokens.service';
import { Roles } from '../campaigns/roles.decorator';
import { RolesGuard } from '../campaigns/roles.guard';
import { Role } from '../campaigns/role.enum';

interface AuthenticatedRequest {
  user: {
    userId: string;
    username: string;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campaigns/:campaignId/maps/:mapId/tokens')
export class TokensController {
  constructor(private readonly tokensService: TokensService) {}

  @Get()
  findAll(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('mapId', ParseObjectIdPipe) mapId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<TokenDocument[]> {
    return this.tokensService.findAll(campaignId, mapId, req.user.userId);
  }

  @Get(':id')
  findOne(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('mapId', ParseObjectIdPipe) mapId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<TokenDocument> {
    return this.tokensService.findOne(id, campaignId, mapId, req.user.userId);
  }

  @Post()
  @Roles(Role.GM)
  create(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('mapId', ParseObjectIdPipe) mapId: string,
    @Body() data: CreateTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<TokenDocument> {
    return this.tokensService.create(
      campaignId,
      mapId,
      req.user.userId,
      data,
    );
  }

  @Patch(':id')
  @Roles(Role.GM, Role.PLAYER)
  update(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('mapId', ParseObjectIdPipe) mapId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() changes: UpdateTokenDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<TokenDocument> {
    return this.tokensService.update(
      id,
      campaignId,
      mapId,
      req.user.userId,
      changes,
    );
  }

  @Delete(':id')
  @Roles(Role.GM)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('mapId', ParseObjectIdPipe) mapId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.tokensService.remove(
      id,
      campaignId,
      mapId,
      req.user.userId,
    );
  }
}
