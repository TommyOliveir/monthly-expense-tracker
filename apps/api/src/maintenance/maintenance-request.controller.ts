import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { MaintenanceRequestService } from './maintenance-request.service';
import { CreateMaintenanceRequestDto } from './dto/create-maintenance-request.dto';
import { UpdateMaintenanceRequestDto } from './dto/update-maintenance-request.dto';
import { SetMaintenanceStatusDto } from './dto/set-maintenance-status.dto';
import { BillMaintenanceRequestDto } from './dto/bill-maintenance-request.dto';

@UseGuards(JwtAuthGuard)
@Controller('maintenance-requests')
export class MaintenanceRequestController {
  constructor(private readonly requestService: MaintenanceRequestService) {}

  // GET /maintenance-requests -> newest first
  @Get()
  findAll(@GetUser('id') userId: string) {
    return this.requestService.findAll(userId);
  }

  @Post()
  create(
    @GetUser('id') userId: string,
    @Body() dto: CreateMaintenanceRequestDto,
  ) {
    return this.requestService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMaintenanceRequestDto,
  ) {
    return this.requestService.update(userId, id, dto);
  }

  // PATCH /maintenance-requests/:id/status -> DONE records the day it finished
  @Patch(':id/status')
  setStatus(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: SetMaintenanceStatusDto,
  ) {
    return this.requestService.setStatus(userId, id, dto);
  }

  // POST /maintenance-requests/:id/bill -> a charge on the tenant's lease or stay
  @Post(':id/bill')
  bill(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: BillMaintenanceRequestDto,
  ) {
    return this.requestService.bill(userId, id, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.requestService.remove(userId, id);
  }
}
