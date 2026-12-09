import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CampaignsService } from './campaigns.service';
import { Role } from './role.enum';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const campaignId = '64b64c2f531e88a4a8f3c001';
  const userId = '64b64c2f531e88a4a8f3c002';
  let campaignsService: { getRole: jest.Mock };
  let guard: RolesGuard;

  beforeEach(() => {
    campaignsService = { getRole: jest.fn() };
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.GM]),
    };
    guard = new RolesGuard(
      reflector as unknown as Reflector,
      campaignsService as unknown as CampaignsService,
    );
  });

  function createContext(): ExecutionContext {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          params: { campaignId },
          user: { userId },
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('allows the campaign owner role on GM-only actions', async () => {
    campaignsService.getRole.mockResolvedValue(Role.GM);

    await expect(guard.canActivate(createContext())).resolves.toBe(true);
    expect(campaignsService.getRole).toHaveBeenCalledWith(campaignId, userId);
  });

  it('denies players access to GM-only actions', async () => {
    campaignsService.getRole.mockResolvedValue(Role.PLAYER);

    await expect(
      guard.canActivate(createContext()),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
