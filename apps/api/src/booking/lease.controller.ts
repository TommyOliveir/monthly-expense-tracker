import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { LeaseService } from './lease.service';
import { CreateLeaseDto } from './dto/create-lease.dto';
import { UpdateLeaseDto } from './dto/update-lease.dto';
import { EndLeaseDto } from './dto/end-lease.dto';

@UseGuards(JwtAuthGuard)
@Controller('leases')
export class LeaseController {
  constructor(private readonly leaseService: LeaseService) {}

  // POST /leases -> 409 when it overlaps another lease or stay on the unit
  @Post()
  create(@GetUser('id') userId: string, @Body() dto: CreateLeaseDto) {
    return this.leaseService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateLeaseDto,
  ) {
    return this.leaseService.update(userId, id, dto);
  }

  // POST /leases/:id/end -> closes the lease on the tenant's last day
  @Post(':id/end')
  end(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: EndLeaseDto,
  ) {
    return this.leaseService.end(userId, id, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.leaseService.remove(userId, id);
  }
}
