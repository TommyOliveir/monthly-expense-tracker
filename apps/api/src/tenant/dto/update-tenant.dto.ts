import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateTenantDto } from './create-tenant.dto';

// The type never changes: bookings and charges depend on it.
export class UpdateTenantDto extends PartialType(
  OmitType(CreateTenantDto, ['type'] as const),
) {}
