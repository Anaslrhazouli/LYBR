import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PayoutsService } from './payouts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../auth/types/request-user.type';

@Controller('payouts')
@UseGuards(JwtAuthGuard)
export class PayoutsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  /**
   * Save/update host IBAN
   */
  @Post('iban')
  @UseGuards(RolesGuard)
  @Roles(UserRole.host)
  async saveIban(
    @CurrentUser() user: RequestUser,
    @Body() body: { iban: string; holderName: string },
  ) {
    return this.payoutsService.saveIban(user.userId, body.iban, body.holderName);
  }

  /**
   * Get host earnings summary
   */
  @Get('earnings')
  @UseGuards(RolesGuard)
  @Roles(UserRole.host)
  async getEarnings(@CurrentUser() user: RequestUser) {
    return this.payoutsService.getEarnings(user.userId);
  }

  /**
   * Request a payout
   */
  @Post('request')
  @UseGuards(RolesGuard)
  @Roles(UserRole.host)
  async requestPayout(
    @CurrentUser() user: RequestUser,
    @Body() body: { amount: number },
  ) {
    return this.payoutsService.requestPayout(user.userId, body.amount);
  }

  // ============ ADMIN ENDPOINTS ============

  /**
   * Admin: Get all pending payouts
   */
  @Get('admin/pending')
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  async getPendingPayouts() {
    return this.payoutsService.getPendingPayouts();
  }

  /**
   * Admin: Process a payout (mark as paid)
   */
  @Post('admin/:id/process')
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  async processPayout(
    @Param('id') id: string,
    @Body() body: { adminNote?: string },
  ) {
    return this.payoutsService.processPayout(id, body.adminNote);
  }

  /**
   * Admin: Reject a payout
   */
  @Post('admin/:id/reject')
  @UseGuards(RolesGuard)
  @Roles(UserRole.admin)
  async rejectPayout(
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.payoutsService.rejectPayout(id, body.reason);
  }
}
