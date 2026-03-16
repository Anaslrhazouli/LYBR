import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ListsService } from './lists.service';
import { CreateListDto } from './dto/create-list.dto';
import { UpdateListDto } from './dto/update-list.dto';

@Controller('lists')
@UseGuards(JwtAuthGuard)
export class ListsController {
  constructor(private readonly listsService: ListsService) {}

  @Get()
  async getUserLists(@CurrentUser('userId') userId: string) {
    return this.listsService.getUserLists(userId);
  }

  @Post()
  async createList(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateListDto,
  ) {
    return this.listsService.createList(userId, dto);
  }

  @Patch(':id')
  async updateList(
    @CurrentUser('userId') userId: string,
    @Param('id') listId: string,
    @Body() dto: UpdateListDto,
  ) {
    return this.listsService.updateList(userId, listId, dto);
  }

  @Delete(':id')
  async deleteList(
    @CurrentUser('userId') userId: string,
    @Param('id') listId: string,
  ) {
    return this.listsService.deleteList(userId, listId);
  }

  @Get(':id/studios')
  async getListStudios(
    @CurrentUser('userId') userId: string,
    @Param('id') listId: string,
  ) {
    return this.listsService.getListStudios(userId, listId);
  }
}
