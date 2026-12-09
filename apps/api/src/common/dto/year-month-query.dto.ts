import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

// `?year=2027&month=3` on any monthly view; out-of-range values are a 400.
export class YearMonthQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month: number;
}
