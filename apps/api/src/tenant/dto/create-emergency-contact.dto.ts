import { IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { PHONE_PATTERN } from '@/common/validators/phone';

export class CreateEmergencyContactDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  relationship: string;

  @Matches(PHONE_PATTERN, { message: 'phone must be a phone number' })
  phone: string;
}
