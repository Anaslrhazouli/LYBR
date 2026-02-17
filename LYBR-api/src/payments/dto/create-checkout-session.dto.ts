import { IsNotEmpty, IsUUID, IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateCheckoutSessionDto {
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

  @IsOptional()
  @IsString()
  successUrl?: string;

  @IsOptional()
  @IsString()
  cancelUrl?: string;
}
