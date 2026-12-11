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
import { UnitService } from './unit.service';
import { CreateUnitDto } from './dto/create-unit.dto';
import { UpdateUnitDto } from './dto/update-unit.dto';

@UseGuards(JwtAuthGuard)
@Controller()
export class UnitController {
  constructor(private readonly unitService: UnitService) {}

  // POST /properties/:propertyId/units -> adds a unit to the user's property
  @Post('properties/:propertyId/units')
  create(
    @GetUser('id') userId: string,
    @Param('propertyId') propertyId: string,
    @Body() dto: CreateUnitDto,
  ) {
    return this.unitService.create(userId, propertyId, dto);
  }

  @Patch('units/:id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateUnitDto,
  ) {
    return this.unitService.update(userId, id, dto);
  }

  @Delete('units/:id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.unitService.remove(userId, id);
  }
}
