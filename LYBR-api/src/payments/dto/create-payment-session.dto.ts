import { IsNotEmpty, IsUUID, IsDateString } from 'class-validator';

export class CreatePaymentSessionDto {
  @IsNotEmpty()
  @IsUUID()
  studioId: string;

  @IsNotEmpty()
  @IsUUID()
  slotId: string;

  @IsNotEmpty()
  @IsDateString()
  requestedStart: string;

  @IsNotEmpty()
  @IsDateString()
  requestedEnd: string;
}
