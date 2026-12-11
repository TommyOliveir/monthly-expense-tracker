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
import { StayService } from './stay.service';
import { CreateStayDto } from './dto/create-stay.dto';
import { UpdateStayDto } from './dto/update-stay.dto';

@UseGuards(JwtAuthGuard)
@Controller('stays')
export class StayController {
  constructor(private readonly stayService: StayService) {}

  // POST /stays -> 409 when it overlaps another lease or stay on the unit
  @Post()
  create(@GetUser('id') userId: string, @Body() dto: CreateStayDto) {
    return this.stayService.create(userId, dto);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateStayDto,
  ) {
    return this.stayService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.stayService.remove(userId, id);
  }
}
