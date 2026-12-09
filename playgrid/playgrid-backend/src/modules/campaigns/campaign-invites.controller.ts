import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '../../common/parse-object-id.pipe';
import { JwtAuthGuard } from '../auth/auth/guards/jwt-auth.guard';
import { Role } from './role.enum';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';
import { CampaignsService } from './campaigns.service';

interface AuthenticatedRequest {
  user: { userId: string };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campaigns/:campaignId/invite')
export class CampaignInvitesController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @Roles(Role.GM)
  getStatus(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.campaignsService.getInviteStatus(campaignId, req.user.userId);
  }

  @Post()
  @Roles(Role.GM)
  create(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.campaignsService.createInvite(campaignId, req.user.userId);
  }

  @Delete()
  @Roles(Role.GM)
  @HttpCode(HttpStatus.NO_CONTENT)
  async revoke(
    @Param('campaignId', ParseObjectIdPipe) campaignId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    await this.campaignsService.revokeInvite(campaignId, req.user.userId);
  }
}

@Controller('invites')
export class InviteAcceptanceController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get(':code')
  preview(@Param('code') code: string) {
    return this.campaignsService.previewInvite(code);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':code/accept')
  accept(
    @Param('code') code: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.campaignsService.acceptInvite(code, req.user.userId);
  }
}
