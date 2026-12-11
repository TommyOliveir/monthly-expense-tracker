import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { GetUser } from '@/auth/decorators/get-user.decorator';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { TenantService } from './tenant.service';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { ListTenantsQueryDto } from './dto/list-tenants-query.dto';
import { CreateEmergencyContactDto } from './dto/create-emergency-contact.dto';
import { UpdateEmergencyContactDto } from './dto/update-emergency-contact.dto';

@UseGuards(JwtAuthGuard)
@Controller()
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Post('tenants')
  create(@GetUser('id') userId: string, @Body() dto: CreateTenantDto) {
    return this.tenantService.create(userId, dto);
  }

  // GET /tenants?type -> tenants or guests (everyone without a type), with
  // where they stay now or next
  @Get('tenants')
  findAll(@GetUser('id') userId: string, @Query() query: ListTenantsQueryDto) {
    return this.tenantService.findAllForUser(userId, query.type);
  }

  // GET /tenants/:id -> profile, emergency contacts, leases and stays
  @Get('tenants/:id')
  findOne(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.tenantService.findOne(userId, id);
  }

  @Patch('tenants/:id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.tenantService.update(userId, id, dto);
  }

  @Delete('tenants/:id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.tenantService.remove(userId, id);
  }

  @Post('tenants/:tenantId/emergency-contacts')
  addEmergencyContact(
    @GetUser('id') userId: string,
    @Param('tenantId') tenantId: string,
    @Body() dto: CreateEmergencyContactDto,
  ) {
    return this.tenantService.addEmergencyContact(userId, tenantId, dto);
  }

  @Patch('emergency-contacts/:id')
  updateEmergencyContact(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEmergencyContactDto,
  ) {
    return this.tenantService.updateEmergencyContact(userId, id, dto);
  }

  @Delete('emergency-contacts/:id')
  removeEmergencyContact(
    @GetUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.tenantService.removeEmergencyContact(userId, id);
  }
}
