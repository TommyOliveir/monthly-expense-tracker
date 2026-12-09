import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateChargeDto } from './create-charge.dto';

export class UpdateChargeDto extends PartialType(
  OmitType(CreateChargeDto, ['leaseId', 'stayId'] as const),
) {}
