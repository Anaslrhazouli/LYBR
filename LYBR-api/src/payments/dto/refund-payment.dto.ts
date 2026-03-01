import { IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class RefundPaymentDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  cancelNote?: string;
}
