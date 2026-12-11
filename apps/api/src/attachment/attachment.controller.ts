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
import { AttachmentService } from './attachment.service';
import { PresignAttachmentDto } from './dto/presign-attachment.dto';
import { ListAttachmentsQueryDto } from './dto/list-attachments-query.dto';
import { UpdateAttachmentDto } from './dto/update-attachment.dto';

@UseGuards(JwtAuthGuard)
@Controller('attachments')
export class AttachmentController {
  constructor(private readonly attachmentService: AttachmentService) {}

  // POST /attachments/presign -> checks the file and returns an upload URL
  @Post('presign')
  presign(@GetUser('id') userId: string, @Body() dto: PresignAttachmentDto) {
    return this.attachmentService.presign(userId, dto);
  }

  // POST /attachments/:id/complete -> marks the upload as finished
  @Post(':id/complete')
  complete(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.attachmentService.complete(userId, id);
  }

  // GET /attachments?kind&parentType&parentId -> finished files, with signed URLs
  @Get()
  findAll(
    @GetUser('id') userId: string,
    @Query() query: ListAttachmentsQueryDto,
  ) {
    return this.attachmentService.findAll(userId, query);
  }

  @Patch(':id')
  update(
    @GetUser('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateAttachmentDto,
  ) {
    return this.attachmentService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@GetUser('id') userId: string, @Param('id') id: string) {
    return this.attachmentService.remove(userId, id);
  }
}
