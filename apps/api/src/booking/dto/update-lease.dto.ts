import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateLeaseDto } from './create-lease.dto';

// A lease can't move to another unit or tenant; end it and start a new one.
export class UpdateLeaseDto extends PartialType(
  OmitType(CreateLeaseDto, ['unitId', 'tenantId'] as const),
) {}
