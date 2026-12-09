import { AttachmentKind } from '@prisma/client';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  ATTACHMENT_PARENT_TYPES,
  type AttachmentParentType,
} from '@/attachment/attachment-rules';

export class PresignAttachmentDto {
  @IsEnum(AttachmentKind)
  kind: AttachmentKind;

  @IsIn(ATTACHMENT_PARENT_TYPES)
  parentType: AttachmentParentType;

  @IsUUID()
  parentId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  fileName: string;

  @IsString()
  @IsNotEmpty()
  contentType: string;

  @IsInt()
  @IsPositive()
  sizeBytes: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  caption?: string;
}
