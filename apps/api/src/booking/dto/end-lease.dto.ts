import { IsCalendarDate } from '@/common/validators/is-calendar-date';

export class EndLeaseDto {
  // The tenant's last day in the unit.
  @IsCalendarDate()
  endedOn: string;
}
