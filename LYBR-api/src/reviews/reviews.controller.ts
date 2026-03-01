import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  /**
   * POST /reviews
   * Create a review for a completed booking (artist only)
   */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.artist)
  async create(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(userId, dto);
  }

  /**
   * GET /reviews/studio/:studioId
   * Get all reviews for a studio (public)
   */
  @Get('studio/:studioId')
  async findByStudio(@Param('studioId') studioId: string) {
    return this.reviewsService.findByStudio(studioId);
  }

  /**
   * GET /reviews/my
   * Get current user's reviews
   */
  @Get('my')
  @UseGuards(JwtAuthGuard)
  async findMyReviews(@CurrentUser('userId') userId: string) {
    return this.reviewsService.findByUser(userId);
  }

  /**
   * GET /reviews/check/:bookingId
   * Check if a booking is reviewable
   */
  @Get('check/:bookingId')
  @UseGuards(JwtAuthGuard)
  async checkReviewable(
    @CurrentUser('userId') userId: string,
    @Param('bookingId') bookingId: string,
  ) {
    const canReview = await this.reviewsService.isReviewable(userId, bookingId);
    return { canReview };
  }
}
