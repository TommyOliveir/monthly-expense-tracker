import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateStayDto } from './create-stay.dto';

// A stay can't move to another unit or guest; delete it and book again.
export class UpdateStayDto extends PartialType(
  OmitType(CreateStayDto, ['unitId', 'tenantId'] as const),
) {}
