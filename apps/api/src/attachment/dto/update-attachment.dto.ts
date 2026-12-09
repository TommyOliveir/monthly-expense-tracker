import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAttachmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  caption?: string | null;
}
