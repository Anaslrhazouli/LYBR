import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ListsService } from './lists.service';
import { AddToListsDto } from './dto/add-to-lists.dto';
import { BatchCheckDto } from './dto/batch-check.dto';

@Controller('studios')
@UseGuards(JwtAuthGuard)
export class StudiosListsController {
  constructor(private readonly listsService: ListsService) {}

  @Post(':studioId/favorite')
  async toggleFavorite(
    @CurrentUser('userId') userId: string,
    @Param('studioId') studioId: string,
  ) {
    return this.listsService.toggleFavorite(userId, studioId);
  }

  @Post(':studioId/lists')
  async addStudioToLists(
    @CurrentUser('userId') userId: string,
    @Param('studioId') studioId: string,
    @Body() dto: AddToListsDto,
  ) {
    return this.listsService.addStudioToLists(userId, studioId, dto.listIds);
  }

  @Delete(':studioId/lists/:listId')
  async removeStudioFromList(
    @CurrentUser('userId') userId: string,
    @Param('studioId') studioId: string,
    @Param('listId') listId: string,
  ) {
    return this.listsService.removeStudioFromList(userId, studioId, listId);
  }

  @Get(':studioId/list-status')
  async getStudioListStatus(
    @CurrentUser('userId') userId: string,
    @Param('studioId') studioId: string,
  ) {
    return this.listsService.getStudioListStatus(userId, studioId);
  }

  @Post('favorites/check')
  async batchCheckFavorites(
    @CurrentUser('userId') userId: string,
    @Body() dto: BatchCheckDto,
  ) {
    return this.listsService.batchCheckFavorites(userId, dto.studioIds);
  }
}
