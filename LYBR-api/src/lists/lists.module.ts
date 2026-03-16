import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ListsController } from './lists.controller';
import { StudiosListsController } from './studios-lists.controller';
import { ListsService } from './lists.service';

@Module({
  imports: [PrismaModule],
  controllers: [ListsController, StudiosListsController],
  providers: [ListsService],
  exports: [ListsService],
})
export class ListsModule {}
