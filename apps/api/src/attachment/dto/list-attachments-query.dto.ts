import { AttachmentKind } from '@prisma/client';
import { IsEnum, IsIn, IsUUID } from 'class-validator';
import {
  ATTACHMENT_PARENT_TYPES,
  type AttachmentParentType,
} from '@/attachment/attachment-rules';

export class ListAttachmentsQueryDto {
  @IsEnum(AttachmentKind)
  kind: AttachmentKind;

  @IsIn(ATTACHMENT_PARENT_TYPES)
  parentType: AttachmentParentType;

  @IsUUID()
  parentId: string;
}
