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
import { Campaign } from './campaign.entity';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { ParseObjectIdPipe } from '../../common/parse-object-id.pipe';
import { AddCampaignMemberDto } from './dto/add-campaign-member.dto';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { Role } from './role.enum';

interface AuthenticatedRequest {
  user: {
    userId: string;
    username: string;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  findAll(@Request() req: AuthenticatedRequest): Promise<Campaign[]> {
    return this.campaignsService.findAll(req.user.userId);
  }

  @Get('dashboard')
  getDashboard(@Request() req: AuthenticatedRequest) {
    return this.campaignsService.getDashboard(req.user.userId);
  }

  @Get(':id')
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<Campaign> {
    return this.campaignsService.findOne(id, req.user.userId);
  }

  @Get(':id/members')
  @Roles(Role.GM)
  listMembers(
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.campaignsService.listMembers(id, req.user.userId);
  }

  @Post(':id/members')
  @Roles(Role.GM)
  addMember(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() data: AddCampaignMemberDto,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.campaignsService.addMember(
      id,
      req.user.userId,
      data.username,
    );
  }

  @Post()
  create(
    @Body() campaign: CreateCampaignDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Campaign> {
    return this.campaignsService.create(campaign, req.user.userId);
  }

  @Patch(':id')
  @Roles(Role.GM)
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() campaign: UpdateCampaignDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<Campaign> {
    return this.campaignsService.update(id, campaign, req.user.userId);
  }

  @Delete(':id')
  @Roles(Role.GM)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseObjectIdPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.campaignsService.remove(id, req.user.userId);
  }
}
