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
import { MaintenancePersonService } from './maintenance-person.service';
import { CreateMaintenancePersonDto } from './dto/create-maintenance-person.dto';
import { UpdateMaintenancePersonDto } from './dto/update-maintenance-person.dto';

@UseGuards(JwtAuthGuard)
@Controller('maintenance-people')
export class MaintenancePersonController {
  constructor(private readonly personService: MaintenancePersonService) {}

  @Get()
  findAll(@GetUser('id') userId: string) {
    return this.personService.findAll(userId);
  }

  @Post()
  create(
    @GetUser('id') userId: string,
    @Body() dto: CreateMaintenancePersonDto,
  ) {
    return this.personService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateMaintenancePersonDto,
  ) {
    return this.personService.update(userId, id, dto);
  }

  // DELETE /maintenance-people/:id -> 409 once they have repair history
  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.personService.remove(userId, id);
  }
}
