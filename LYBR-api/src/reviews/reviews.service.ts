import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  /**
   * Create a review for a completed booking
   * Rules:
   * - User must be the artist who made the booking
   * - Booking must be confirmed
   * - Booking end time must have passed
   * - No existing review for this booking
   */
  async create(userId: string, dto: CreateReviewDto) {
    // Fetch the booking with existing review
    const booking = await this.prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { review: true, studio: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Check user is the artist of this booking
    if (booking.artistId !== userId) {
      throw new ForbiddenException('You can only review your own bookings');
    }

    // Check booking is confirmed
    if (booking.status !== 'confirmed') {
      throw new BadRequestException(
        'You can only review confirmed bookings',
      );
    }

    // Check booking end time has passed
    if (new Date(booking.slotEnd) > new Date()) {
      throw new BadRequestException(
        'You can only review after the booking has ended',
      );
    }

    // Check no existing review
    if (booking.review) {
      throw new BadRequestException(
        'You have already reviewed this booking',
      );
    }

    // Create the review
    const review = await this.prisma.review.create({
      data: {
        rating: dto.rating,
        comment: dto.comment,
        reviewerId: userId,
        studioId: booking.studioId,
        bookingId: booking.id,
      },
      include: {
        reviewer: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    // Update studio average rating
    await this.updateStudioRating(booking.studioId);

    // Notify the host about the new review
    if (booking.studio.hostId) {
      const reviewer = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true },
      });

      await this.notificationsService.notifyReviewReceived(
        booking.studio.hostId,
        reviewer?.name || 'Un artiste',
        booking.studio.name,
        booking.studioId,
        dto.rating,
        review.id,
      );
    }

    return review;
  }

  /**
   * Get reviews for a studio
   */
  async findByStudio(studioId: string) {
    return this.prisma.review.findMany({
      where: { studioId },
      orderBy: { createdAt: 'desc' },
      include: {
        reviewer: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });
  }

  /**
   * Get a user's reviews
   */
  async findByUser(userId: string) {
    return this.prisma.review.findMany({
      where: { reviewerId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        studio: {
          select: { id: true, name: true, images: true },
        },
      },
    });
  }

  /**
   * Check if a booking is reviewable by a user
   */
  async isReviewable(userId: string, bookingId: string): Promise<boolean> {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { review: true },
    });

    if (!booking) return false;
    if (booking.artistId !== userId) return false;
    if (booking.status !== 'confirmed') return false;
    if (new Date(booking.slotEnd) > new Date()) return false;
    if (booking.review) return false;

    return true;
  }

  /**
   * Update studio's average rating
   */
  private async updateStudioRating(studioId: string) {
    const result = await this.prisma.review.aggregate({
      where: { studioId },
      _avg: { rating: true },
    });

    await this.prisma.studio.update({
      where: { id: studioId },
      data: { rating: result._avg.rating },
    });
  }
}
