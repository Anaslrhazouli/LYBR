import { IsNotEmpty, IsUUID } from 'class-validator';

export class ConfirmPaymentDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;

  @IsNotEmpty()
  paymentIntentId: string;
}
