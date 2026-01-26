import { IsNotEmpty } from 'class-validator';

export class CancelPaymentIntentDto {
  @IsNotEmpty()
  paymentIntentId: string;
}
