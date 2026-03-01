import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../auth/types/request-user.type';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class BookingsController {
    constructor(private readonly bookingsService: BookingsService) {}

    @Post()
    @Roles(UserRole.artist)
    create(@CurrentUser() user: RequestUser, @Body() dto: CreateBookingDto) {
        return this.bookingsService.create(user.userId, dto);
    }

    @Patch(':id/status')
    @Roles(UserRole.host)
    updateStatus(
        @CurrentUser() user: RequestUser,
        @Param('id') id: string,
        @Body() dto: UpdateBookingStatusDto,
    ) {
        return this.bookingsService.updateStatus(user.userId, id, dto);
    }

    @Patch(':id/cancel')
    @Roles(UserRole.artist)
    cancelByArtist(
        @CurrentUser() user: RequestUser,
        @Param('id') id: string,
    ) {
        return this.bookingsService.cancelByArtist(user.userId, id);
    }

    @Get()
    findAll(
        @CurrentUser() user: RequestUser,
        @Query() query: ListBookingsQueryDto,
    ) {
        return this.bookingsService.findAll(user.userId, user.role, query);
    }

    @Get('check-overlap')
    checkOverlap(
        @CurrentUser() user: RequestUser,
        @Query('start') start: string,
        @Query('end') end: string,
    ) {
        return this.bookingsService.checkOverlap(user.userId, start, end);
    }

    @Get(':id')
    findOne(@CurrentUser() user: RequestUser, @Param('id') id: string) {
        return this.bookingsService.findOne(user.userId, user.role, id);
    }
}
