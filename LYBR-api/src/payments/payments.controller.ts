import {
  Controller,
  Post,
  Get,
  Body,
  Headers,
  Req,
  UseGuards,
  RawBodyRequest,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { UserRole } from '@prisma/client';
import { PaymentsService } from './payments.service';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { CreatePaymentSessionDto } from './dto/create-payment-session.dto';
import { ConfirmPaymentSessionDto } from './dto/confirm-payment-session.dto';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CancelPaymentIntentDto } from './dto/cancel-payment-intent.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../auth/types/request-user.type';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /**
   * Create a payment intent for a booking
   * Only artists can create payment intents
   */
  @Post('create-intent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  createPaymentIntent(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreatePaymentIntentDto,
  ) {
    return this.paymentsService.createPaymentIntent(user.userId, dto);
  }

  /**
   * Create a payment session WITHOUT creating a booking
   * The booking will be created only when payment succeeds
   */
  @Post('create-session')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  createPaymentSession(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreatePaymentSessionDto,
  ) {
    return this.paymentsService.createPaymentSession(user.userId, dto);
  }

  /**
   * Create a Stripe Checkout Session for mobile payments
   * Returns a URL to redirect the user to Stripe's hosted payment page
   */
  @Post('create-checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  createCheckoutSession(
    @CurrentUser() user: RequestUser,
    @Body() dto: CreateCheckoutSessionDto,
  ) {
    return this.paymentsService.createCheckoutSession(user.userId, dto);
  }

  /**
   * Confirm a Checkout Session after successful payment
   * Called when user returns from Stripe Checkout
   */
  @Post('confirm-checkout')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  confirmCheckoutSession(
    @CurrentUser() user: RequestUser,
    @Body('sessionId') sessionId: string,
  ) {
    return this.paymentsService.confirmCheckoutSession(user.userId, sessionId);
  }

  /**
   * Cancel a pending payment intent (cleanup abandoned sessions)
   */
  @Post('cancel-intent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  cancelPaymentIntent(
    @CurrentUser() user: RequestUser,
    @Body() dto: CancelPaymentIntentDto,
  ) {
    return this.paymentsService.cancelPaymentIntent(user.userId, dto);
  }

  /**
   * Confirm payment session and create the booking
   * This creates the booking only after payment succeeds
   */
  @Post('confirm-session')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  confirmPaymentSession(
    @CurrentUser() user: RequestUser,
    @Body() dto: ConfirmPaymentSessionDto,
  ) {
    return this.paymentsService.confirmPaymentSession(user.userId, dto);
  }

  /**
   * Confirm payment after client-side success
   * This is used for local development without webhooks
   */
  @Post('confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  confirmPayment(
    @CurrentUser() user: RequestUser,
    @Body() dto: ConfirmPaymentDto,
  ) {
    return this.paymentsService.confirmPayment(user.userId, dto);
  }

  /**
   * Handle Stripe webhooks
   * This endpoint receives events from Stripe (payment success, failure, refunds)
   */
  @Post('webhook')
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ) {
    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new BadRequestException('Raw body not available');
    }
    return this.paymentsService.handleWebhook(signature, rawBody);
  }

  /**
   * Process refund for a booking
   * Both artists and hosts can request refunds
   */
  @Post('refund')
  @UseGuards(JwtAuthGuard)
  refundPayment(@CurrentUser() user: RequestUser, @Body() dto: RefundPaymentDto) {
    return this.paymentsService.refundBooking(user.userId, dto);
  }

  /**
   * Get payment history for the current user
   */
  @Get('history')
  @UseGuards(JwtAuthGuard)
  getPaymentHistory(@CurrentUser() user: RequestUser) {
    return this.paymentsService.getPaymentHistory(user.userId, user.role);
  }
}
