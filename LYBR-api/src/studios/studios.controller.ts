import {
  Body,
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import type { RequestUser } from '../auth/types/request-user.type';
import { CreateStudioDto } from './dto/create-studio.dto';
import { UpdateStudioDto } from './dto/update-studio.dto';
import { FilterStudiosDto } from './dto/filter-studios.dto';
import { CreateSlotDto } from './dto/create-slot.dto';
import { CreateBulkSlotsDto } from './dto/create-bulk-slots.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import { UpdateStudioImagesDto } from './dto/update-studio-images.dto';
import { StudiosService } from './studios.service';

@Controller('studios')
export class StudiosController {
  constructor(private readonly studiosService: StudiosService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateStudioDto) {
    return this.studiosService.create(user.userId, dto);
  }

  @Get()
  list(@Query() filters: FilterStudiosDto) {
    return this.studiosService.list(filters);
  }

  @Get('filters/options')
  getFilterOptions() {
    return this.studiosService.getFilterOptions();
  }

  @Get('landing/top-rated')
  getTopRated() {
    return this.studiosService.getTopRated();
  }

  @Get('landing/recently-booked')
  getRecentlyBooked() {
    return this.studiosService.getRecentlyBooked();
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.studiosService.getById(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  delete(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.studiosService.delete(user.userId, id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateStudioDto,
  ) {
    return this.studiosService.update(user.userId, id, dto);
  }

  @Patch(':id/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  updateImages(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateStudioImagesDto,
  ) {
    return this.studiosService.updateStudioImages(user.userId, id, dto.images);
  }

  // Slot Management Endpoints
  @Post(':id/slots')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  createSlot(
    @CurrentUser() user: RequestUser,
    @Param('id') studioId: string,
    @Body() dto: CreateSlotDto,
  ) {
    return this.studiosService.createSlot(user.userId, studioId, dto);
  }

  @Post(':id/slots/bulk')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  createBulkSlots(
    @CurrentUser() user: RequestUser,
    @Param('id') studioId: string,
    @Body() dto: CreateBulkSlotsDto,
  ) {
    return this.studiosService.createBulkSlots(user.userId, studioId, dto);
  }

  @Get(':id/slots')
  getSlots(@Param('id') studioId: string) {
    return this.studiosService.getSlots(studioId);
  }

  @Put('slots/:slotId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  updateSlot(
    @CurrentUser() user: RequestUser,
    @Param('slotId') slotId: string,
    @Body() dto: UpdateSlotDto,
  ) {
    return this.studiosService.updateSlot(user.userId, slotId, dto);
  }

  @Delete('slots/:slotId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.host)
  deleteSlot(
    @CurrentUser() user: RequestUser,
    @Param('slotId') slotId: string,
  ) {
    return this.studiosService.deleteSlot(user.userId, slotId);
  }
}
