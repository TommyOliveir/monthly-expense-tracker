import { TenantType } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

// GET /tenants?type=GUEST lists only guests; without it, everyone.
export class ListTenantsQueryDto {
  @IsOptional()
  @IsEnum(TenantType)
  type?: TenantType;
}
