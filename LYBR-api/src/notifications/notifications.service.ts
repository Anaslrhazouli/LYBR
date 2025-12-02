import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a notification for a user
   */
  async create(dto: CreateNotificationDto) {
    return this.prisma.notification.create({
      data: {
        userId: dto.userId,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        data: dto.data,
      },
    });
  }

  /**
   * Get all notifications for a user (newest first)
   */
  async findAllForUser(userId: string, limit = 50) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get unread count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    return this.prisma.notification.count({
      where: { userId, read: false },
    });
  }

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId: string, userId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { read: true },
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
  }

  /**
   * Delete a notification
   */
  async delete(notificationId: string, userId: string) {
    return this.prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
  }

  // ============================================
  // Helper methods to create specific notifications
  // ============================================

  /**
   * Notify host when an artist requests a booking
   */
  async notifyBookingRequest(
    hostId: string,
    artistName: string,
    studioName: string,
    bookingId: string,
    studioId: string,
  ) {
    return this.create({
      userId: hostId,
      type: NotificationType.booking_request,
      title: 'notifications.types.booking_request.title',
      message: 'notifications.types.booking_request.message',
      data: { bookingId, artistName, studioName, studioId },
    });
  }

  /**
   * Notify artist when host confirms booking
   */
  async notifyBookingConfirmed(
    artistId: string,
    studioName: string,
    bookingId: string,
    studioId: string,
    bookingDate: string, // ISO date string (YYYY-MM-DD)
  ) {
    return this.create({
      userId: artistId,
      type: NotificationType.booking_confirmed,
      title: 'notifications.types.booking_confirmed.title',
      message: 'notifications.types.booking_confirmed.message',
      data: { bookingId, studioName, studioId, bookingDate },
    });
  }

  /**
   * Notify when a booking is cancelled
   */
  async notifyBookingCancelled(
    userId: string,
    studioName: string,
    bookingId: string,
    studioId: string,
    cancelledBy: 'artist' | 'host',
  ) {
    return this.create({
      userId,
      type: NotificationType.booking_cancelled,
      title: 'notifications.types.booking_cancelled.title',
      message: 'notifications.types.booking_cancelled.message',
      data: { bookingId, studioName, studioId, cancelledBy },
    });
  }

  /**
   * Notify host when they receive a review
   */
  async notifyReviewReceived(
    hostId: string,
    artistName: string,
    studioName: string,
    studioId: string,
    rating: number,
    reviewId: string,
  ) {
    return this.create({
      userId: hostId,
      type: NotificationType.review_received,
      title: 'notifications.types.review_received.title',
      message: 'notifications.types.review_received.message',
      data: { reviewId, rating, artistName, studioName, studioId },
    });
  }
}
