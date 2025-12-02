import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RolesGuard } from '../common/guards/roles.guard';
import { StudiosController } from './studios.controller';
import { StudiosService } from './studios.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [StudiosController],
  providers: [StudiosService, RolesGuard],
})
export class StudiosModule {}
