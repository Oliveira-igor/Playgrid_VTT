import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CampaignsService } from './campaigns.service';
import { ROLES_KEY } from './roles.decorator';
import { Role } from './role.enum';

interface AuthenticatedHttpRequest {
  params: Record<string, string | undefined>;
  user?: { userId: string };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly campaignsService: CampaignsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;

    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedHttpRequest>();
    const campaignId = request.params.campaignId ?? request.params.id;
    const userId = request.user?.userId;
    if (!campaignId || !userId) {
      throw new ForbiddenException('Acesso à campanha não autorizado');
    }

    const role = await this.campaignsService.getRole(campaignId, userId);
    if (!roles.includes(role)) {
      throw new ForbiddenException('Permissão insuficiente para esta ação');
    }

    return true;
  }
}
