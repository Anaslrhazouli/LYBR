import { IsNotEmpty, IsString, IsUUID, IsDateString } from 'class-validator';

export class ConfirmPaymentSessionDto {
  @IsNotEmpty()
  @IsString()
  paymentIntentId: string;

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
