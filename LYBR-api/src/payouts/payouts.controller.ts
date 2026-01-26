import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PayoutsService } from './payouts.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('payouts')
@UseGuards(JwtAuthGuard)
export class PayoutsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  /**
   * Save/update host IBAN
   */
  @Post('iban')
  @UseGuards(RolesGuard)
  @Roles('host')
  async saveIban(
    @Request() req,
    @Body() body: { iban: string; holderName: string },
  ) {
    return this.payoutsService.saveIban(req.user.userId, body.iban, body.holderName);
  }

  /**
   * Get host earnings summary
   */
  @Get('earnings')
  @UseGuards(RolesGuard)
  @Roles('host')
  async getEarnings(@Request() req) {
    return this.payoutsService.getEarnings(req.user.userId);
  }

  /**
   * Request a payout
   */
  @Post('request')
  @UseGuards(RolesGuard)
  @Roles('host')
  async requestPayout(
    @Request() req,
    @Body() body: { amount: number },
  ) {
    return this.payoutsService.requestPayout(req.user.userId, body.amount);
  }

  // ============ ADMIN ENDPOINTS ============

  /**
   * Admin: Get all pending payouts
   */
  @Get('admin/pending')
  @UseGuards(RolesGuard)
  @Roles('admin')
  async getPendingPayouts() {
    return this.payoutsService.getPendingPayouts();
  }

  /**
   * Admin: Process a payout (mark as paid)
   */
  @Post('admin/:id/process')
  @UseGuards(RolesGuard)
  @Roles('admin')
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
  @Roles('admin')
  async rejectPayout(
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.payoutsService.rejectPayout(id, body.reason);
  }
}
