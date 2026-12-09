import { applyDecorators } from '@nestjs/common';
import { IsISO8601, Matches } from 'class-validator';

// "YYYY-MM-DD" and a real day (no 2027-02-30).
export function IsCalendarDate() {
  return applyDecorators(
    Matches(/^\d{4}-\d{2}-\d{2}$/, { message: '$property must be YYYY-MM-DD' }),
    IsISO8601({ strict: true }),
  );
}
