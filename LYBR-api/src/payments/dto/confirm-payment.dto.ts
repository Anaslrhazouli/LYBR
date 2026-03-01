import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class ConfirmPaymentDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsNotEmpty()
  @IsString()
  paymentIntentId: string;
}
