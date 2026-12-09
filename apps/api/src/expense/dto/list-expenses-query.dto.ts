import { PartialType } from '@nestjs/swagger';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';

// Both optional: without them every expense is listed.
export class ListExpensesQueryDto extends PartialType(YearMonthQueryDto) {}
