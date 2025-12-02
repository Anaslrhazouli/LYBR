import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../common/guards/roles.guard';

@Module({
    imports: [PrismaModule, AuthModule],
    controllers: [BookingsController],
    providers: [BookingsService, RolesGuard],
})
export class BookingsModule {}
