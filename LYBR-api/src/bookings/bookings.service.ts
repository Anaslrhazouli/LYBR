import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma, Slot, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { NotificationsService } from '../notifications/notifications.service';

// Minimum booking duration in milliseconds (1 hour)
const MIN_BOOKING_DURATION_MS = 60 * 60 * 1000;
// Minimum leftover slot duration (1 hour) - smaller pieces are discarded
const MIN_SLOT_DURATION_MS = 60 * 60 * 1000;

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(artistId: string, dto: CreateBookingDto) {
    const studio = await this.prisma.studio.findUnique({
      where: { id: dto.studioId },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${dto.studioId} not found`);
    }

    const slot = await this.prisma.slot.findUnique({
      where: { id: dto.slotId },
    });

    if (!slot || slot.studioId !== dto.studioId) {
      throw new BadRequestException('Slot does not belong to this studio');
    }

    if (slot.isBooked) {
      throw new BadRequestException('Selected slot is already booked');
    }

    // Parse requested times
    const requestedStart = new Date(dto.requestedStart);
    const requestedEnd = new Date(dto.requestedEnd);

    // Validate requested times are within slot boundaries
    if (requestedStart < slot.start || requestedEnd > slot.end) {
      throw new BadRequestException(
        'Requested time range is outside the slot boundaries',
      );
    }

    // Validate minimum booking duration (1 hour)
    const bookingDuration = requestedEnd.getTime() - requestedStart.getTime();
    if (bookingDuration < MIN_BOOKING_DURATION_MS) {
      throw new BadRequestException('Minimum booking duration is 1 hour');
    }

    // Validate start is before end
    if (requestedStart >= requestedEnd) {
      throw new BadRequestException('Start time must be before end time');
    }

    // Check for conflicting bookings in the same time range
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        studioId: dto.studioId,
        status: BookingStatus.confirmed,
        // Overlapping time ranges
        AND: [
          { slotStart: { lt: requestedEnd } },
          { slotEnd: { gt: requestedStart } },
        ],
      },
    });

    if (conflictingBooking) {
      throw new BadRequestException(
        'There is already an active booking that overlaps with your requested time',
      );
    }

    const booking = await this.prisma.booking.create({
      data: {
        studioId: dto.studioId,
        artistId,
        hostId: studio.hostId,
        slotStart: requestedStart,
        slotEnd: requestedEnd,
        status: BookingStatus.confirmed,
      },
    });

    return booking;
  }

  /**
   * Split the original slot into leftover pieces after a booking is confirmed.
   * Creates up to 2 new slots (before and after the booked time).
   * Pieces smaller than MIN_SLOT_DURATION_MS are discarded.
   */
  private async splitSlotOnConfirm(
    studioId: string,
    originalSlot: Slot,
    bookingStart: Date,
    bookingEnd: Date,
  ) {
    const newSlots: Prisma.SlotCreateManyInput[] = [];

    // Left piece (before booking)
    const leftDuration = bookingStart.getTime() - originalSlot.start.getTime();
    if (leftDuration >= MIN_SLOT_DURATION_MS) {
      newSlots.push({
        studioId,
        start: originalSlot.start,
        end: bookingStart,
        isBooked: false,
      });
    }

    // Right piece (after booking)
    const rightDuration = originalSlot.end.getTime() - bookingEnd.getTime();
    if (rightDuration >= MIN_SLOT_DURATION_MS) {
      newSlots.push({
        studioId,
        start: bookingEnd,
        end: originalSlot.end,
        isBooked: false,
      });
    }

    // Delete original slot and create new pieces in a transaction
    await this.prisma.$transaction([
      this.prisma.slot.delete({ where: { id: originalSlot.id } }),
      ...(newSlots.length > 0
        ? [this.prisma.slot.createMany({ data: newSlots })]
        : []),
    ]);
  }

  /**
   * Confirm a booking after successful payment.
   * This splits the slot and is called by PaymentsService.
   */
  async confirmBookingAfterPayment(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { studio: true },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    // Find the slot that contains this booking's time range
    const originalSlot = await this.prisma.slot.findFirst({
      where: {
        studioId: booking.studioId,
        start: { lte: booking.slotStart },
        end: { gte: booking.slotEnd },
        isBooked: false,
      },
    });

    if (originalSlot) {
      // Split the slot into leftover pieces
      await this.splitSlotOnConfirm(
        booking.studioId,
        originalSlot,
        booking.slotStart,
        booking.slotEnd,
      );
    }

    return booking;
  }

  async cancelByArtist(artistId: string, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { studio: true },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    if (booking.artistId !== artistId) {
      throw new ForbiddenException(
        'You are not authorized to cancel this booking',
      );
    }

    if (booking.status === BookingStatus.cancelled || booking.status === BookingStatus.refunded) {
      throw new BadRequestException(
        'This booking has already been cancelled or refunded.',
      );
    }

    const updatedBooking = await this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.cancelled,
        paymentHistory: {
          events: [
            ...((booking as any).paymentHistory?.events ?? []),
            {
              type: 'cancelled',
              cancelledBy: 'artist',
              timestamp: new Date().toISOString(),
            },
          ],
        },
      },
    });

    // Notify host about cancellation
    if (booking.hostId)
      await this.notificationsService.notifyBookingCancelled(
        booking.hostId,
        booking.studio.name,
        booking.id,
        booking.studioId,
        'artist',
      );

    return updatedBooking;
  }

  async checkOverlap(userId: string, start: string, end: string) {
    const startDate = new Date(start);
    const endDate = new Date(end);

    const overlapping = await this.prisma.booking.findFirst({
      where: {
        artistId: userId,
        status: BookingStatus.confirmed,
        AND: [{ slotStart: { lt: endDate } }, { slotEnd: { gt: startDate } }],
      },
      include: {
        studio: { select: { name: true } },
      },
    });

    return {
      hasOverlap: !!overlapping,
      ...(overlapping && {
        overlappingBooking: {
          studioName: overlapping.studio.name,
          slotStart: overlapping.slotStart,
          slotEnd: overlapping.slotEnd,
        },
      }),
    };
  }

  async findOne(userId: string, role: UserRole, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        studio: {
          select: {
            name: true,
            address: true,
            location: true,
            images: true,
            priceHour: true,
          },
        },
        artist: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
          },
        },
        host: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
          },
        },
        review: {
          select: { id: true, rating: true, comment: true },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found`);
    }

    // Verify user has access to this booking
    if (booking.artistId !== userId && booking.hostId !== userId) {
      throw new ForbiddenException(
        'You are not authorized to view this booking',
      );
    }

    // Compute canReview for artists
    const canReview =
      role === UserRole.artist &&
      booking.status === BookingStatus.confirmed &&
      new Date(booking.slotEnd) < new Date() &&
      !booking.review;

    return { ...booking, canReview };
  }

  async findAll(userId: string, role: UserRole, query: ListBookingsQueryDto) {
    const page = query?.page ?? 1;
    const limit = query?.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.BookingWhereInput =
      role === UserRole.artist ? { artistId: userId } : { hostId: userId };

    if (query?.status) {
      where.status = query.status;
    }

    if (query?.studioId) {
      where.studioId = query.studioId;
    }

    if (query?.from || query?.to) {
      where.slotStart = {
        ...(query?.from ? { gte: query.from } : {}),
        ...(query?.to ? { lte: query.to } : {}),
      };
    }

    const baseInclude: Prisma.BookingInclude =
      role === UserRole.artist
        ? {
            studio: {
              select: {
                name: true,
                address: true,
                location: true,
                images: true,
              },
            },
            review: {
              select: { id: true, rating: true },
            },
          }
        : {
            artist: {
              select: { name: true, avatarUrl: true },
            },
            studio: {
              select: { name: true, address: true, images: true },
            },
            review: {
              select: { id: true, rating: true },
            },
          };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: baseInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    // For artists, compute canReview for each booking
    const enrichedData = data.map((booking) => {
      if (role === UserRole.artist) {
        const canReview =
          booking.status === BookingStatus.confirmed &&
          new Date(booking.slotEnd) < new Date() &&
          !booking.review;
        return { ...booking, canReview };
      }
      return booking;
    });

    return {
      data: enrichedData,
      meta: {
        page,
        limit,
        total,
        hasNextPage: skip + data.length < total,
      },
    };
  }
}
