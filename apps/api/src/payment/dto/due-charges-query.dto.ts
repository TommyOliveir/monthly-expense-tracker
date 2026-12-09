import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class DueChargesQueryDto {
  // How many days ahead counts as "due soon"; overdue charges always show.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(60)
  days?: number;
}
