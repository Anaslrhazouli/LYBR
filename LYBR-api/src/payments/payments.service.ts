import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BookingStatus, PaymentStatus } from '@prisma/client';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { BookingsService } from '../bookings/bookings.service';
import { CreatePaymentIntentDto } from './dto/create-payment-intent.dto';
import { CreatePaymentSessionDto } from './dto/create-payment-session.dto';
import { ConfirmPaymentSessionDto } from './dto/confirm-payment-session.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { ConfirmPaymentDto } from './dto/confirm-payment.dto';
import { CancelPaymentIntentDto } from './dto/cancel-payment-intent.dto';

@Injectable()
export class PaymentsService {
  private stripe: Stripe;
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly bookingsService: BookingsService,
  ) {
    const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!secretKey) {
      throw new InternalServerErrorException('STRIPE_SECRET_KEY is not configured');
    }
    // Use account default API version to avoid type literal mismatch
    this.stripe = new Stripe(secretKey);
  }

  /**
   * Create a payment intent for a booking
   */
  async createPaymentIntent(artistId: string, dto: CreatePaymentIntentDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: {
        studio: true,
        artist: { select: { id: true, email: true, name: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.artistId !== artistId) {
      throw new BadRequestException('You can only pay for your own bookings');
    }

    if (booking.status !== BookingStatus.pending) {
      throw new BadRequestException('Booking is not in pending status');
    }

    if (booking.paymentStatus === PaymentStatus.succeeded) {
      throw new BadRequestException('Booking is already paid');
    }

    // Calculate amount based on booking duration and studio hourly rate
    const durationHours =
      (booking.slotEnd.getTime() - booking.slotStart.getTime()) /
      (1000 * 60 * 60);
    const pricePerHour = Number(booking.studio.priceHour) || 0;
    const totalAmount = Math.round(pricePerHour * durationHours * 100); // Convert to cents

    if (totalAmount <= 0) {
      throw new BadRequestException('Invalid booking amount');
    }

    // Create Stripe payment intent
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount: totalAmount,
      currency: 'eur',
      metadata: {
        bookingId: booking.id,
        studioId: booking.studioId,
        artistId: booking.artistId,
        hostId: booking.hostId || '',
      },
      description: `Booking for ${booking.studio.name}`,
      receipt_email: booking.artist.email,
    });

    // Update booking with payment intent info
    await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        paymentIntentId: paymentIntent.id,
        paymentStatus: PaymentStatus.requires_payment,
        amount: totalAmount / 100, // Store in euros
      },
    });

    this.logger.log(
      `Payment intent created: ${paymentIntent.id} for booking ${booking.id}`,
    );

    return {
      clientSecret: paymentIntent.client_secret,
      amount: totalAmount,
      currency: 'eur',
    };
  }

  /**
   * Create a payment session WITHOUT creating a booking first
   * Booking will be created only when payment succeeds
   */
  async createPaymentSession(artistId: string, dto: CreatePaymentSessionDto) {
    // Get studio details
    const studio = await this.prisma.studio.findUnique({
      where: { id: dto.studioId },
    });

    if (!studio) {
      throw new NotFoundException('Studio not found');
    }

    // Verify the slot exists and is available
    const slot = await this.prisma.slot.findUnique({
      where: { id: dto.slotId },
    });

    if (!slot) {
      throw new NotFoundException('Slot not found');
    }

    // Calculate amount based on duration and studio hourly rate
    const startTime = new Date(dto.requestedStart);
    const endTime = new Date(dto.requestedEnd);
    const durationHours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    if (durationHours < 1) {
      throw new BadRequestException('Minimum booking duration is 1 hour');
    }

    const pricePerHour = Number(studio.priceHour) || 0;
    const totalAmount = Math.round(pricePerHour * durationHours * 100); // Convert to cents

    if (totalAmount <= 0) {
      throw new BadRequestException('Invalid booking amount');
    }

    // Calculate platform fee (15%) and host earnings (85%)
    const platformFeePercent = 15;
    const platformFee = Math.round(totalAmount * (platformFeePercent / 100));
    const hostEarnings = totalAmount - platformFee;

    // Get artist email
    const artist = await this.prisma.user.findUnique({
      where: { id: artistId },
      select: { email: true },
    });

    // Build payment intent options
    const paymentIntentOptions: any = {
      amount: totalAmount,
      currency: 'eur',
      metadata: {
        studioId: dto.studioId,
        slotId: dto.slotId,
        artistId: artistId,
        hostId: studio.hostId || '',
        requestedStart: dto.requestedStart,
        requestedEnd: dto.requestedEnd,
        platformFee: platformFee.toString(),
        hostEarnings: hostEarnings.toString(),
      },
      description: `Booking for ${studio.name}`,
      receipt_email: artist?.email,
    };

    // Create Stripe payment intent (all funds go to platform, host paid via IBAN/SEPA)
    const paymentIntent = await this.stripe.paymentIntents.create(paymentIntentOptions);

    this.logger.log(
      `Payment session created: ${paymentIntent.id} for studio ${studio.id} - €${(platformFee / 100).toFixed(2)} platform fee, €${(hostEarnings / 100).toFixed(2)} host earnings tracked`,
    );

    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: totalAmount,
      platformFee,
      hostEarnings,
      currency: 'eur',
    };
  }

  /**
   * Create a Stripe Checkout Session for mobile payments
   * This redirects to Stripe's hosted payment page
   */
  async createCheckoutSession(
    artistId: string,
    dto: {
      studioId: string;
      slotId: string;
      requestedStart: string;
      requestedEnd: string;
      successUrl?: string;
      cancelUrl?: string;
    },
  ) {
    // Get studio details
    const studio = await this.prisma.studio.findUnique({
      where: { id: dto.studioId },
    });

    if (!studio) {
      throw new NotFoundException('Studio not found');
    }

    // Verify the slot exists and is available
    const slot = await this.prisma.slot.findUnique({
      where: { id: dto.slotId },
    });

    if (!slot) {
      throw new NotFoundException('Slot not found');
    }

    if (slot.isBooked) {
      throw new BadRequestException('Slot is no longer available');
    }

    // Calculate amount based on duration and studio hourly rate
    const startTime = new Date(dto.requestedStart);
    const endTime = new Date(dto.requestedEnd);
    const durationHours = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

    if (durationHours < 1) {
      throw new BadRequestException('Minimum booking duration is 1 hour');
    }

    const pricePerHour = Number(studio.priceHour) || 0;
    const totalAmount = Math.round(pricePerHour * durationHours * 100); // Convert to cents

    if (totalAmount <= 0) {
      throw new BadRequestException('Invalid booking amount');
    }

    // Calculate platform fee (15%) and host earnings (85%)
    const platformFeePercent = 15;
    const platformFee = Math.round(totalAmount * (platformFeePercent / 100));
    const hostEarnings = totalAmount - platformFee;

    // Get artist email
    const artist = await this.prisma.user.findUnique({
      where: { id: artistId },
      select: { email: true },
    });

    // Default URLs for mobile deep linking
    const successUrl = dto.successUrl || 'lybr://payment-success';
    const cancelUrl = dto.cancelUrl || 'lybr://payment-cancel';

    // Create Stripe Checkout Session
    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      customer_email: artist?.email,
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `Réservation - ${studio.name}`,
              description: `Session de ${durationHours}h le ${startTime.toLocaleDateString('fr-FR')}`,
            },
            unit_amount: totalAmount,
          },
          quantity: 1,
        },
      ],
      metadata: {
        studioId: dto.studioId,
        slotId: dto.slotId,
        artistId: artistId,
        hostId: studio.hostId || '',
        requestedStart: dto.requestedStart,
        requestedEnd: dto.requestedEnd,
        platformFee: platformFee.toString(),
        hostEarnings: hostEarnings.toString(),
      },
      success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl,
    });

    this.logger.log(
      `Checkout session created: ${session.id} for studio ${studio.id}`,
    );

    return {
      sessionId: session.id,
      checkoutUrl: session.url,
      amount: totalAmount,
      platformFee,
      hostEarnings,
      currency: 'eur',
    };
  }

  /**
   * Confirm a Checkout Session and create the booking
   * Called after successful payment via Stripe Checkout
   */
  async confirmCheckoutSession(artistId: string, sessionId: string) {
    // Retrieve the checkout session from Stripe
    const session = await this.stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });

    if (session.payment_status !== 'paid') {
      throw new BadRequestException(`Payment not completed. Status: ${session.payment_status}`);
    }

    const metadata = session.metadata;
    if (!metadata) {
      throw new BadRequestException('Session metadata missing');
    }

    // Verify the artist matches
    if (metadata.artistId !== artistId) {
      throw new BadRequestException('Session does not belong to this user');
    }

    // Get payment intent ID
    const paymentIntent = session.payment_intent as Stripe.PaymentIntent;
    const paymentIntentId = typeof paymentIntent === 'string' ? paymentIntent : paymentIntent.id;

    // Check if booking already exists for this session
    const existingBooking = await this.prisma.booking.findFirst({
      where: { paymentIntentId },
      select: { id: true, status: true },
    });

    if (existingBooking) {
      this.logger.warn(
        `Checkout session ${sessionId} already linked to booking ${existingBooking.id}`,
      );
      return {
        success: true,
        bookingId: existingBooking.id,
        status: existingBooking.status,
      };
    }

    // Create the booking using the stored metadata
    const dto = {
      paymentIntentId,
      studioId: metadata.studioId,
      slotId: metadata.slotId,
      requestedStart: metadata.requestedStart,
      requestedEnd: metadata.requestedEnd,
    };

    return this.confirmPaymentSession(artistId, dto);
  }

  async cancelPaymentIntent(artistId: string, dto: CancelPaymentIntentDto) {
    const pi = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);

    if (pi.metadata?.artistId && pi.metadata.artistId !== artistId) {
      throw new BadRequestException('Not allowed to cancel this payment intent');
    }

    if (pi.status === 'succeeded' || pi.status === 'canceled') {
      return { status: pi.status };
    }

    const cancelled = await this.stripe.paymentIntents.cancel(dto.paymentIntentId);
    this.logger.log(`Cancelled abandoned PaymentIntent ${dto.paymentIntentId}`);
    return { status: cancelled.status };
  }

  /**
   * Confirm payment session and create the booking
   * This creates the booking only after payment succeeds
   */
  async confirmPaymentSession(artistId: string, dto: ConfirmPaymentSessionDto) {
    // Verify with Stripe that the payment actually succeeded
    const paymentIntent = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      throw new BadRequestException(`Payment not successful. Status: ${paymentIntent.status}`);
    }

    // Idempotency: if a booking already exists for this paymentIntent, return it
    const existingBooking = await this.prisma.booking.findFirst({
      where: { paymentIntentId: dto.paymentIntentId },
      select: { id: true, status: true },
    });
    if (existingBooking) {
      this.logger.warn(
        `PaymentIntent ${dto.paymentIntentId} already linked to booking ${existingBooking.id}`,
      );
      return {
        success: true,
        bookingId: existingBooking.id,
        status: existingBooking.status,
      };
    }

    // Verify the slot still exists, is free, and the requested range fits
    const slot = await this.prisma.slot.findUnique({
      where: { id: dto.slotId },
    });

    if (!slot || slot.isBooked) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Slot is no longer available. Payment has been refunded.');
    }

    // Get studio details
    const studio = await this.prisma.studio.findUnique({
      where: { id: dto.studioId },
    });

    if (!studio) {
      throw new NotFoundException('Studio not found');
    }

    const startTime = new Date(dto.requestedStart);
    const endTime = new Date(dto.requestedEnd);

    // Basic validations on requested window
    if (startTime >= endTime) {
      throw new BadRequestException('Start time must be before end time');
    }
    if (startTime < slot.start || endTime > slot.end) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Requested time is outside the slot. Payment has been refunded.');
    }

    const durationHours =
      (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
    if (durationHours < 1) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Minimum booking duration is 1 hour. Payment has been refunded.');
    }

    // Ensure no overlapping booking was created in the meantime
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        studioId: dto.studioId,
        status: { in: [BookingStatus.pending, BookingStatus.confirmed] },
        AND: [{ slotStart: { lt: endTime } }, { slotEnd: { gt: startTime } }],
      },
      select: { id: true },
    });

    if (conflictingBooking) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Time range already booked. Payment has been refunded.');
    }

    // Recompute expected amount and compare to PaymentIntent amount
    const pricePerHour = Number(studio.priceHour) || 0;
    const expectedAmountCents = Math.round(pricePerHour * durationHours * 100);
    if (expectedAmountCents <= 0) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Invalid booking amount. Payment has been refunded.');
    }

    if (expectedAmountCents !== paymentIntent.amount) {
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        amount: paymentIntent.amount,
        reason: 'requested_by_customer',
      });
      throw new BadRequestException('Payment amount mismatch. Payment has been refunded.');
    }

    const amount = paymentIntent.amount / 100; // Convert from cents to euros

    // Calculate platform fee (15%) and host earnings (85%)
    const platformFeePercent = 15;
    const platformFeeCents = Math.round(paymentIntent.amount * (platformFeePercent / 100));
    const hostEarningsCents = paymentIntent.amount - platformFeeCents;
    const platformFee = platformFeeCents / 100;
    const hostEarnings = hostEarningsCents / 100;

    try {
      const booking = await this.prisma.$transaction(async (tx) => {
        // Lock slot by updating a flag to avoid concurrent claims
        const slotForUpdate = await tx.slot.findUnique({ where: { id: dto.slotId } });
        if (!slotForUpdate || slotForUpdate.isBooked) {
          throw new BadRequestException('Slot is no longer available.');
        }

        await tx.slot.update({ where: { id: dto.slotId }, data: { isBooked: true } });

        const createdBooking = await tx.booking.create({
          data: {
            studioId: dto.studioId,
            artistId: artistId,
            hostId: studio.hostId,
            slotStart: startTime,
            slotEnd: endTime,
            status: BookingStatus.confirmed,
            paymentStatus: PaymentStatus.succeeded,
            paymentIntentId: dto.paymentIntentId,
            amount: amount,
            platformFee: platformFee,
            hostEarnings: hostEarnings,
            paymentHistory: {
              events: [
                {
                  type: 'payment_succeeded',
                  timestamp: new Date().toISOString(),
                  amount: paymentIntent.amount,
                  platformFee: platformFeeCents,
                  hostEarnings: hostEarningsCents,
                  confirmedVia: 'client',
                },
              ],
            },
          },
        });

        // Split slot inside the same transaction
        const originalSlot = await tx.slot.findFirst({
          where: {
            studioId: dto.studioId,
            start: { lte: startTime },
            end: { gte: endTime },
            id: dto.slotId,
          },
        });

        if (originalSlot) {
          const newSlots = [] as { studioId: string; start: Date; end: Date; isBooked: boolean }[];

          const leftDuration = startTime.getTime() - originalSlot.start.getTime();
          if (leftDuration >= 60 * 60 * 1000) {
            newSlots.push({
              studioId: dto.studioId,
              start: originalSlot.start,
              end: startTime,
              isBooked: false,
            });
          }

          const rightDuration = originalSlot.end.getTime() - endTime.getTime();
          if (rightDuration >= 60 * 60 * 1000) {
            newSlots.push({
              studioId: dto.studioId,
              start: endTime,
              end: originalSlot.end,
              isBooked: false,
            });
          }

          await tx.slot.delete({ where: { id: originalSlot.id } });
          if (newSlots.length > 0) {
            await tx.slot.createMany({ data: newSlots });
          }
        }

        return createdBooking;
      });

      // Notify artist about confirmation
      await this.notificationsService.notifyBookingConfirmed(
        artistId,
        studio.name,
        booking.id,
        studio.id,
        startTime.toISOString().split('T')[0],
      );

      // Notify host about new confirmed booking
      if (studio.hostId) {
        const artist = await this.prisma.user.findUnique({
          where: { id: artistId },
          select: { name: true },
        });
        await this.notificationsService.notifyBookingRequest(
          studio.hostId,
          artist?.name || 'Artist',
          studio.name,
          booking.id,
          studio.id,
        );
      }

      this.logger.log(`Booking ${booking.id} created and confirmed via payment session`);

      return {
        success: true,
        bookingId: booking.id,
        status: 'confirmed',
      };
    } catch (err) {
      // Best-effort refund and cleanup on failure
      await this.stripe.refunds.create({
        payment_intent: dto.paymentIntentId,
        reason: 'requested_by_customer',
      });
      this.logger.error(`Failed to confirm booking for PaymentIntent ${dto.paymentIntentId}: ${err}`);
      throw new BadRequestException('Failed to confirm booking. Payment has been refunded.');
    }
  }

  /**
   * Confirm payment after client-side success (for local dev without webhooks)
   * This verifies with Stripe that the payment actually succeeded
   */
  async confirmPayment(artistId: string, dto: ConfirmPaymentDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: {
        studio: true,
        artist: { select: { name: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (booking.artistId !== artistId) {
      throw new BadRequestException('You can only confirm your own bookings');
    }

    if (booking.paymentIntentId !== dto.paymentIntentId) {
      throw new BadRequestException('Payment intent mismatch');
    }

    // Verify with Stripe that the payment actually succeeded
    const paymentIntent = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      throw new BadRequestException(`Payment not successful. Status: ${paymentIntent.status}`);
    }

    // Split the slot using BookingsService
    await this.bookingsService.confirmBookingAfterPayment(dto.bookingId);

    // Update booking status
    await this.prisma.booking.update({
      where: { id: dto.bookingId },
      data: {
        paymentStatus: PaymentStatus.succeeded,
        status: BookingStatus.confirmed,
        paymentHistory: {
          events: [
            {
              type: 'payment_succeeded',
              timestamp: new Date().toISOString(),
              amount: paymentIntent.amount,
              confirmedVia: 'client',
            },
          ],
        },
      },
    });

    // Notify artist about confirmation
    await this.notificationsService.notifyBookingConfirmed(
      booking.artistId,
      booking.studio.name,
      booking.id,
      booking.studioId,
      booking.slotStart.toISOString().split('T')[0],
    );

    // Notify host about new confirmed booking
    if (booking.hostId) {
      await this.notificationsService.notifyBookingRequest(
        booking.hostId,
        booking.artist.name,
        booking.studio.name,
        booking.id,
        booking.studioId,
      );
    }

    this.logger.log(`Booking ${dto.bookingId} confirmed via client-side confirmation`);

    return {
      success: true,
      bookingId: dto.bookingId,
      status: 'confirmed',
    };
  }

  /**
   * Handle Stripe webhook events
   */
  async handleWebhook(signature: string, payload: Buffer) {
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    let event: Stripe.Event;

    try {
      if (webhookSecret) {
        event = this.stripe.webhooks.constructEvent(
          payload,
          signature,
          webhookSecret,
        );
      } else {
        throw new BadRequestException(
          'STRIPE_WEBHOOK_SECRET is not configured — cannot verify webhook signature',
        );
      }
    } catch (err) {
      this.logger.error(`Webhook signature verification failed: ${err}`);
      throw new BadRequestException('Webhook signature verification failed');
    }

    this.logger.log(`Processing webhook event: ${event.type}`);

    switch (event.type) {
      case 'payment_intent.succeeded':
        await this.handlePaymentSuccess(event.data.object as Stripe.PaymentIntent);
        break;
      case 'payment_intent.payment_failed':
        await this.handlePaymentFailure(event.data.object as Stripe.PaymentIntent);
        break;
      case 'charge.refunded':
        await this.handleRefund(event.data.object as Stripe.Charge);
        break;
      default:
        this.logger.log(`Unhandled event type: ${event.type}`);
    }

    return { received: true };
  }

  /**
   * Handle successful payment - auto-confirm booking
   */
  private async handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent) {
    const bookingId = paymentIntent.metadata.bookingId;

    if (!bookingId) {
      this.logger.warn('Payment success without bookingId in metadata');
      return;
    }

    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        studio: true,
        artist: { select: { name: true } },
        host: { select: { id: true } },
      },
    });

    if (!booking) {
      this.logger.warn(`Booking not found for payment: ${bookingId}`);
      return;
    }

    if (booking.paymentStatus === PaymentStatus.refunded) {
      this.logger.warn(`PaymentIntent ${paymentIntent.id} received for already refunded booking ${bookingId}`);
      return;
    }

    if (
      booking.paymentStatus === PaymentStatus.succeeded &&
      booking.status === BookingStatus.confirmed
    ) {
      this.logger.log(
        `PaymentIntent ${paymentIntent.id} already applied to booking ${bookingId}; skipping duplicate webhook`,
      );
      return;
    }

    if (booking.paymentIntentId && booking.paymentIntentId !== paymentIntent.id) {
      this.logger.error(
        `PaymentIntent mismatch for booking ${bookingId}: stored ${booking.paymentIntentId}, received ${paymentIntent.id}`,
      );
      return;
    }

    const existingEvents = this.extractPaymentEvents(booking.paymentHistory);

    const expectedAmountCents = Math.round(Number(booking.amount || 0) * 100);
    if (!expectedAmountCents || expectedAmountCents !== paymentIntent.amount) {
      this.logger.error(
        `Payment amount mismatch for booking ${bookingId}: expected ${expectedAmountCents}, got ${paymentIntent.amount}`,
      );
      try {
        await this.stripe.refunds.create({
          payment_intent: paymentIntent.id,
          amount: paymentIntent.amount,
          reason: 'requested_by_customer',
          metadata: { bookingId },
        });
      } catch (refundErr) {
        this.logger.error(
          `Failed to auto-refund mismatched payment for booking ${bookingId}: ${refundErr}`,
        );
      }

      await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          paymentStatus: PaymentStatus.failed,
          paymentHistory: {
            events: [
              ...existingEvents,
              {
                type: 'payment_mismatch',
                timestamp: new Date().toISOString(),
                amount: paymentIntent.amount,
                expectedAmount: expectedAmountCents,
              },
            ],
          },
        },
      });
      return;
    }

    // Split the slot using BookingsService
    try {
      await this.bookingsService.confirmBookingAfterPayment(bookingId);
    } catch (err) {
      this.logger.error(
        `Failed to confirm booking ${bookingId} after payment success; attempting refund. Reason: ${err}`,
      );
      try {
        await this.stripe.refunds.create({
          payment_intent: paymentIntent.id,
          amount: paymentIntent.amount,
          reason: 'requested_by_customer',
          metadata: { bookingId },
        });
      } catch (refundErr) {
        this.logger.error(
          `Failed to auto-refund after confirmation error for booking ${bookingId}: ${refundErr}`,
        );
      }

      await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.refunded,
          paymentStatus: PaymentStatus.refunded,
          paymentHistory: {
            events: [
              ...existingEvents,
              {
                type: 'payment_refunded',
                timestamp: new Date().toISOString(),
                amount: paymentIntent.amount,
                reason: 'confirm_failed',
              },
            ],
          },
        },
      });
      return;
    }

    // Update booking status
    await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentStatus: PaymentStatus.succeeded,
        status: BookingStatus.confirmed, // Auto-confirm on payment
        paymentIntentId: booking.paymentIntentId || paymentIntent.id,
        paymentHistory: {
          events: [
            ...existingEvents,
            {
              type: 'payment_succeeded',
              timestamp: new Date().toISOString(),
              amount: paymentIntent.amount,
              confirmedVia: 'webhook',
            },
          ],
        },
      },
    });

    // Notify artist about confirmation
    if (booking.artistId) {
      await this.notificationsService.notifyBookingConfirmed(
        booking.artistId,
        booking.studio.name,
        booking.id,
        booking.studioId,
        booking.slotStart.toISOString().split('T')[0], // booking date
      );
    }

    // Notify host about new confirmed booking
    if (booking.hostId) {
      await this.notificationsService.notifyBookingRequest(
        booking.hostId,
        booking.artist.name,
        booking.studio.name,
        booking.id,
        booking.studioId,
      );
    }

    this.logger.log(`Booking ${bookingId} confirmed after payment success`);
  }

  /**
   * Handle payment failure
   */
  private async handlePaymentFailure(paymentIntent: Stripe.PaymentIntent) {
    const bookingId = paymentIntent.metadata.bookingId;

    if (!bookingId) return;

    await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        paymentStatus: PaymentStatus.failed,
      },
    });

    this.logger.log(`Payment failed for booking ${bookingId}`);
  }

  /**
   * Handle refund
   */
  private async handleRefund(charge: Stripe.Charge) {
    const paymentIntentId = charge.payment_intent as string;

    if (!paymentIntentId) return;

    const booking = await this.prisma.booking.findFirst({
      where: { paymentIntentId },
    });

    if (!booking) return;

    if (booking.paymentStatus === PaymentStatus.refunded) {
      this.logger.log(`Booking ${booking.id} already marked refunded; skipping refund webhook`);
      return;
    }

    const existingEvents = this.extractPaymentEvents(booking.paymentHistory);

    await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        paymentStatus: PaymentStatus.refunded,
        status: BookingStatus.refunded,
        paymentHistory: {
          events: [
            ...existingEvents,
            {
              type: 'refund_webhook',
              timestamp: new Date().toISOString(),
              amount: charge.amount_refunded || charge.amount,
              chargeId: charge.id,
            },
          ],
        },
      },
    });

    this.logger.log(`Booking ${booking.id} refunded`);
  }

  /**
   * Process refund for a booking
   */
  async refundBooking(userId: string, dto: RefundPaymentDto) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: {
        studio: true,
        artist: { select: { id: true, name: true } },
        host: { select: { id: true, name: true } },
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check authorization
    const isArtist = booking.artistId === userId;
    const isHost = booking.hostId === userId;

    if (!isArtist && !isHost) {
      throw new BadRequestException(
        'You are not authorized to refund this booking',
      );
    }

    if (!booking.paymentIntentId) {
      throw new BadRequestException('No payment found for this booking');
    }

    if (booking.paymentStatus === PaymentStatus.refunded || booking.status === BookingStatus.refunded) {
      throw new BadRequestException('Payment already refunded');
    }

    if (booking.paymentStatus !== PaymentStatus.succeeded) {
      throw new BadRequestException('Payment has not been completed');
    }

    // Calculate refund amount based on who is cancelling
    let refundPercentage: number;
    let refundReason: string;

    if (isHost) {
      // Host cancellation = full refund
      refundPercentage = 100;
      refundReason = 'Host cancelled the booking';
    } else {
      // Artist cancellation = partial refund based on time until booking
      const hoursUntilBooking =
        (booking.slotStart.getTime() - Date.now()) / (1000 * 60 * 60);

      if (hoursUntilBooking > 48) {
        refundPercentage = 90; // More than 48h = 90% refund
      } else if (hoursUntilBooking > 24) {
        refundPercentage = 50; // 24-48h = 50% refund
      } else if (hoursUntilBooking > 0) {
        refundPercentage = 30; // Less than 24h = 30% refund
      } else {
        throw new BadRequestException(
          'Cannot cancel a booking that has already started',
        );
      }
      refundReason = `Artist cancelled ${hoursUntilBooking.toFixed(0)}h before booking`;
    }

    const refundAmount = Math.round(
      Number(booking.amount) * 100 * (refundPercentage / 100),
    );

    if (refundAmount <= 0) {
      throw new BadRequestException('Invalid refund amount');
    }

    // Process refund via Stripe
    const refund = await this.stripe.refunds.create({
      payment_intent: booking.paymentIntentId,
      amount: refundAmount,
      reason: 'requested_by_customer',
      metadata: {
        bookingId: booking.id,
        cancelledBy: isHost ? 'host' : 'artist',
        refundPercentage: refundPercentage.toString(),
      },
    });

    const existingEvents = this.extractPaymentEvents(booking.paymentHistory);

    // Update booking
    await this.prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.refunded,
        paymentStatus: PaymentStatus.refunded,
        paymentHistory: {
          events: [
            ...existingEvents,
            {
              type: 'refund',
              timestamp: new Date().toISOString(),
              amount: refundAmount / 100, // Store in euros (consistent with booking.amount)
              percentage: refundPercentage,
              cancelledBy: isHost ? 'host' : 'artist',
              reason: refundReason,
              ...(dto.reason && { cancelNote: dto.reason }),
            },
          ],
        },
      },
    });

    // Notify the other party
    if (isHost && booking.artistId) {
      await this.notificationsService.notifyBookingCancelled(
        booking.artistId,
        booking.studio.name,
        booking.id,
        booking.studioId,
        'host',
      );
    } else if (isArtist && booking.hostId) {
      await this.notificationsService.notifyBookingCancelled(
        booking.hostId,
        booking.studio.name,
        booking.id,
        booking.studioId,
        'artist',
      );
    }

    this.logger.log(
      `Refund processed for booking ${booking.id}: ${refundPercentage}%`,
    );

    return {
      refundId: refund.id,
      refundAmount: refundAmount / 100,
      refundPercentage,
      reason: refundReason,
      status: refund.status,
    };
  }

  /**
   * Get payment history for a user
   */
  async getPaymentHistory(userId: string, role: string) {
    const whereClause =
      role === 'host' ? { hostId: userId } : { artistId: userId };

    const bookings = await this.prisma.booking.findMany({
      where: {
        ...whereClause,
        paymentStatus: {
          in: [PaymentStatus.succeeded, PaymentStatus.refunded],
        },
      },
      include: {
        studio: { select: { name: true } },
        artist: { select: { name: true } },
        host: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return bookings.map((booking) => ({
      id: booking.id,
      studioName: booking.studio.name,
      artistName: booking.artist.name,
      hostName: booking.host?.name,
      amount: booking.amount,
      paymentStatus: booking.paymentStatus,
      bookingStatus: booking.status,
      slotStart: booking.slotStart,
      slotEnd: booking.slotEnd,
      createdAt: booking.createdAt,
      paymentHistory: booking.paymentHistory,
    }));
  }

  private extractPaymentEvents(paymentHistory: unknown): object[] {
    if (
      paymentHistory &&
      typeof paymentHistory === 'object' &&
      'events' in (paymentHistory as Record<string, unknown>) &&
      Array.isArray((paymentHistory as Record<string, unknown>).events)
    ) {
      return (paymentHistory as { events: object[] }).events;
    }

    return [];
  }
}
