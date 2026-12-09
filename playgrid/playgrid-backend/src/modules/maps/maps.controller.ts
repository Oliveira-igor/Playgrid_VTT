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
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import { CreateMapDto } from './dto/create-map.dto';
import { UpdateMapDto } from './dto/update-map.dto';
import { Map } from './entities/map.entity';
import { MapsService } from './maps.service';
import { ParseObjectIdPipe } from '../../common/parse-object-id.pipe';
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
@Controller('campaigns/:campaignId/maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Get()
  findAll(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Map[]> {
    return this.mapsService.findAll(campaignId, req.user.userId);
  }

  @Get(':id')
  findOne(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Map> {
    return this.mapsService.findOne(id, campaignId, req.user.userId);
  }

  @Post()
  @Roles(Role.GM)
  create(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Body() data: CreateMapDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Map> {
    return this.mapsService.create(campaignId, req.user.userId, data);
  }

  @Patch(':id')
  @Roles(Role.GM)
  update(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() changes: UpdateMapDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Map> {
    return this.mapsService.update(id, campaignId, req.user.userId, changes);
  }

  @Delete(':id')
  @Roles(Role.GM)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.mapsService.remove(id, campaignId, req.user.userId);
  }
}
