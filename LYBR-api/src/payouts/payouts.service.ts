import {
  Injectable,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PayoutStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const MIN_PAYOUT_AMOUNT = 50; // €50 minimum
const PLATFORM_FEE_PERCENT = 15;

@Injectable()
export class PayoutsService {
  private readonly logger = new Logger(PayoutsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Save/update host IBAN
   */
  async saveIban(hostId: string, iban: string, holderName: string) {
    // Basic IBAN validation (France: starts with FR, 27 chars)
    const cleanIban = iban.replace(/\s/g, '').toUpperCase();
    
    if (!cleanIban.startsWith('FR') || cleanIban.length !== 27) {
      throw new BadRequestException('Invalid French IBAN. Must start with FR and be 27 characters.');
    }

    await this.prisma.user.update({
      where: { id: hostId },
      data: {
        iban: cleanIban,
        ibanHolderName: holderName,
      },
    });

    this.logger.log(`IBAN saved for host ${hostId}`);

    return { success: true };
  }

  /**
   * Get host earnings summary
   */
  async getEarnings(hostId: string) {
    // Get host with IBAN info
    const host = await this.prisma.user.findUnique({
      where: { id: hostId },
      select: {
        iban: true,
        ibanHolderName: true,
      },
    });

    // Get all confirmed bookings where payment succeeded
    const completedBookings = await this.prisma.booking.findMany({
      where: {
        hostId,
        status: 'confirmed',
        paymentStatus: 'succeeded',
      },
      select: {
        id: true,
        amount: true,
        hostEarnings: true,
        platformFee: true,
        paidOut: true,
        paidOutAt: true,
        slotStart: true,
        slotEnd: true,
        createdAt: true,
        paymentIntentId: true,
        studio: {
          select: { id: true, name: true },
        },
        artist: {
          select: { id: true, name: true, email: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate totals
    let totalEarnings = 0;
    let pendingPayout = 0;
    let paidOut = 0;

    for (const booking of completedBookings) {
      const earnings = Number(booking.hostEarnings || 0);
      totalEarnings += earnings;
      
      if (booking.paidOut) {
        paidOut += earnings;
      } else {
        pendingPayout += earnings;
      }
    }

    // Get payout history
    const payouts = await this.prisma.payout.findMany({
      where: { hostId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    // Get pending payout requests
    const pendingPayoutRequests = await this.prisma.payout.findMany({
      where: { 
        hostId,
        status: { in: ['pending', 'processing'] },
      },
    });

    const pendingRequestAmount = pendingPayoutRequests.reduce(
      (sum, p) => sum + Number(p.amount), 
      0
    );

    return {
      hasIban: !!host?.iban,
      ibanLast4: host?.iban ? `****${host.iban.slice(-4)}` : null,
      ibanHolderName: host?.ibanHolderName,
      totalEarnings: Math.round(totalEarnings * 100) / 100,
      pendingPayout: Math.round((pendingPayout - pendingRequestAmount) * 100) / 100,
      paidOut: Math.round(paidOut * 100) / 100,
      pendingRequestAmount: Math.round(pendingRequestAmount * 100) / 100,
      canRequestPayout: (pendingPayout - pendingRequestAmount) >= MIN_PAYOUT_AMOUNT,
      minPayoutAmount: MIN_PAYOUT_AMOUNT,
      platformFeePercent: PLATFORM_FEE_PERCENT,
      recentBookings: completedBookings.slice(0, 20).map(b => ({
        id: b.id,
        studioId: b.studio.id,
        studioName: b.studio.name,
        artistId: b.artist.id,
        artistName: b.artist.name,
        artistEmail: b.artist.email,
        artistAvatar: b.artist.avatarUrl,
        totalPaid: Number(b.amount),
        hostEarnings: Number(b.hostEarnings || 0),
        platformFee: Number(b.platformFee || 0),
        slotStart: b.slotStart,
        slotEnd: b.slotEnd,
        bookedAt: b.createdAt,
        paidOut: b.paidOut,
        paidOutAt: b.paidOutAt,
        paymentId: b.paymentIntentId,
      })),
      payoutHistory: payouts.map(p => ({
        id: p.id,
        amount: Number(p.amount),
        status: p.status,
        createdAt: p.createdAt,
        processedAt: p.processedAt,
        adminNote: p.adminNote,
        rejectionReason: p.rejectionReason,
      })),
    };
  }

  /**
   * Request a payout
   */
  async requestPayout(hostId: string, amount: number) {
    // Get host info
    const host = await this.prisma.user.findUnique({
      where: { id: hostId },
      select: {
        iban: true,
        ibanHolderName: true,
      },
    });

    if (!host?.iban) {
      throw new BadRequestException('Please add your IBAN first');
    }

    // Calculate available balance
    const earnings = await this.getEarnings(hostId);
    
    if (amount > earnings.pendingPayout) {
      throw new BadRequestException(`Insufficient balance. Available: €${earnings.pendingPayout}`);
    }

    if (amount < MIN_PAYOUT_AMOUNT) {
      throw new BadRequestException(`Minimum payout amount is €${MIN_PAYOUT_AMOUNT}`);
    }

    // Create payout request
    const payout = await this.prisma.payout.create({
      data: {
        hostId,
        amount,
        status: PayoutStatus.pending,
      },
    });

    this.logger.log(`Payout request created: ${payout.id} for €${amount}`);

    return {
      id: payout.id,
      amount: Number(payout.amount),
      status: payout.status,
      message: 'Payout request submitted. It will be processed within 1-3 business days.',
    };
  }

  /**
   * Admin: Get all pending payout requests
   */
  async getPendingPayouts() {
    const payouts = await this.prisma.payout.findMany({
      where: {
        status: { in: ['pending', 'processing'] },
      },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            iban: true,
            ibanHolderName: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return payouts.map(p => ({
      id: p.id,
      amount: Number(p.amount),
      status: p.status,
      createdAt: p.createdAt,
      host: {
        id: p.host.id,
        name: p.host.name,
        email: p.host.email,
        iban: p.host.iban,
        ibanHolderName: p.host.ibanHolderName,
      },
    }));
  }

  /**
   * Admin: Process a payout (mark as paid)
   */
  async processPayout(payoutId: string, adminNote?: string) {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
    });

    if (!payout) {
      throw new BadRequestException('Payout not found');
    }

    if (payout.status === 'paid') {
      throw new BadRequestException('Payout already processed');
    }

    // Mark payout as paid
    await this.prisma.payout.update({
      where: { id: payoutId },
      data: {
        status: PayoutStatus.paid,
        processedAt: new Date(),
        adminNote,
      },
    });

    // Mark bookings as paid out (up to the payout amount)
    const bookings = await this.prisma.booking.findMany({
      where: {
        hostId: payout.hostId,
        status: 'confirmed',
        paymentStatus: 'succeeded',
        paidOut: false,
      },
      orderBy: { createdAt: 'asc' },
    });

    let remainingAmount = Number(payout.amount);
    const bookingIds: string[] = [];

    for (const booking of bookings) {
      const earnings = Number(booking.hostEarnings || 0);
      if (remainingAmount >= earnings) {
        bookingIds.push(booking.id);
        remainingAmount -= earnings;
      }
      if (remainingAmount <= 0) break;
    }

    // Mark bookings as paid
    if (bookingIds.length > 0) {
      await this.prisma.booking.updateMany({
        where: { id: { in: bookingIds } },
        data: {
          paidOut: true,
          paidOutAt: new Date(),
        },
      });
    }

    this.logger.log(`Payout ${payoutId} processed, ${bookingIds.length} bookings marked as paid`);

    return { success: true };
  }

  /**
   * Admin: Reject a payout
   */
  async rejectPayout(payoutId: string, reason: string) {
    const payout = await this.prisma.payout.findUnique({
      where: { id: payoutId },
    });

    if (!payout) {
      throw new BadRequestException('Payout not found');
    }

    await this.prisma.payout.update({
      where: { id: payoutId },
      data: {
        status: PayoutStatus.rejected,
        processedAt: new Date(),
        rejectionReason: reason,
      },
    });

    this.logger.log(`Payout ${payoutId} rejected: ${reason}`);

    return { success: true };
  }
}
