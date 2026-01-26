import { IsNotEmpty, IsUUID } from 'class-validator';

export class RefundPaymentDto {
  @IsNotEmpty()
  @IsUUID()
  bookingId: string;
}
