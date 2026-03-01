import {
  Controller,
  Get,
  Patch,
  Delete,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  /**
   * GET /notifications
   * Get all notifications for current user
   */
  @Get()
  async findAll(
    @CurrentUser('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    const notifications = await this.notificationsService.findAllForUser(
      userId,
      (() => {
        if (!limit) return 50;
        const parsed = parseInt(limit, 10);
        return !isNaN(parsed) && parsed > 0 ? Math.min(parsed, 100) : 50;
      })(),
    );
    const unreadCount = await this.notificationsService.getUnreadCount(userId);

    return {
      notifications,
      unreadCount,
    };
  }

  /**
   * GET /notifications/unread-count
   * Get just the unread count (for badge)
   */
  @Get('unread-count')
  async getUnreadCount(@CurrentUser('userId') userId: string) {
    const count = await this.notificationsService.getUnreadCount(userId);
    return { unreadCount: count };
  }

  /**
   * PATCH /notifications/:id/read
   * Mark a single notification as read
   */
  @Patch(':id/read')
  async markAsRead(
    @Param('id') notificationId: string,
    @CurrentUser('userId') userId: string,
  ) {
    await this.notificationsService.markAsRead(notificationId, userId);
    return { success: true };
  }

  /**
   * PATCH /notifications/read-all
   * Mark all notifications as read
   */
  @Patch('read-all')
  async markAllAsRead(@CurrentUser('userId') userId: string) {
    await this.notificationsService.markAllAsRead(userId);
    return { success: true };
  }

  /**
   * DELETE /notifications/:id
   * Delete a notification
   */
  @Delete(':id')
  async delete(
    @Param('id') notificationId: string,
    @CurrentUser('userId') userId: string,
  ) {
    await this.notificationsService.delete(notificationId, userId);
    return { success: true };
  }
}
