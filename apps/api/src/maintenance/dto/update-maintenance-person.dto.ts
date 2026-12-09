import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateMaintenancePersonDto } from './create-maintenance-person.dto';

export class UpdateMaintenancePersonDto extends PartialType(
  CreateMaintenancePersonDto,
) {
  // Inactive people stay on old requests but can't be assigned new ones.
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
