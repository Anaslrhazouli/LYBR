import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../common/guards/roles.guard';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
    imports: [PrismaModule, AuthModule, NotificationsModule],
    controllers: [BookingsController],
    providers: [BookingsService, RolesGuard],
    exports: [BookingsService],
})
export class BookingsModule {}
