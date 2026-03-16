import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateListDto } from './dto/create-list.dto';
import { UpdateListDto } from './dto/update-list.dto';

@Injectable()
export class ListsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Toggle a studio in/out of the user's default "Favoris" list.
   * Creates the default list on first use.
   */
  async toggleFavorite(userId: string, studioId: string) {
    // Verify studio exists
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
      select: { id: true },
    });
    if (!studio) throw new NotFoundException('Studio not found');

    // Find or create default list
    let defaultList = await this.prisma.studioList.findFirst({
      where: { userId, isDefault: true },
    });
    if (!defaultList) {
      defaultList = await this.prisma.studioList.create({
        data: { userId, name: 'Favoris', icon: 'Heart', isDefault: true },
      });
    }

    // Check if studio is already in the default list
    const existing = await this.prisma.studioListItem.findUnique({
      where: { listId_studioId: { listId: defaultList.id, studioId } },
    });

    if (existing) {
      await this.prisma.studioListItem.delete({ where: { id: existing.id } });
      return { favorited: false, listId: defaultList.id, listName: defaultList.name };
    } else {
      await this.prisma.studioListItem.create({
        data: { listId: defaultList.id, studioId },
      });
      return { favorited: true, listId: defaultList.id, listName: defaultList.name };
    }
  }

  /**
   * Sync a studio's list memberships: add to selected lists, remove from unselected ones.
   */
  async addStudioToLists(
    userId: string,
    studioId: string,
    listIds: string[],
  ) {
    // Verify studio exists
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
      select: { id: true },
    });
    if (!studio) throw new NotFoundException('Studio not found');

    // Get all user's lists
    const userLists = await this.prisma.studioList.findMany({
      where: { userId },
      select: { id: true },
    });
    const userListIds = userLists.map((l) => l.id);

    // Verify requested lists belong to user
    const invalidIds = listIds.filter((id) => !userListIds.includes(id));
    if (invalidIds.length > 0) {
      throw new ForbiddenException('One or more lists do not belong to you');
    }

    // Remove studio from all user's lists that are NOT in the selected set
    const listsToRemove = userListIds.filter((id) => !listIds.includes(id));
    if (listsToRemove.length > 0) {
      await this.prisma.studioListItem.deleteMany({
        where: { studioId, listId: { in: listsToRemove } },
      });
    }

    // Add to selected lists, skip duplicates
    if (listIds.length > 0) {
      await this.prisma.studioListItem.createMany({
        data: listIds.map((listId) => ({ listId, studioId })),
        skipDuplicates: true,
      });
    }

    return { synced: true };
  }

  /**
   * Remove a studio from a specific list.
   */
  async removeStudioFromList(
    userId: string,
    studioId: string,
    listId: string,
  ) {
    const list = await this.prisma.studioList.findUnique({
      where: { id: listId },
    });
    if (!list) throw new NotFoundException('List not found');
    if (list.userId !== userId)
      throw new ForbiddenException('This list does not belong to you');

    await this.prisma.studioListItem.deleteMany({
      where: { listId, studioId },
    });

    return { removed: true };
  }

  /**
   * Get all lists for a user with item counts and preview images.
   */
  async getUserLists(userId: string) {
    const lists = await this.prisma.studioList.findMany({
      where: { userId },
      include: {
        _count: { select: { items: true } },
        items: {
          take: 4,
          orderBy: { createdAt: 'desc' },
          include: {
            studio: { select: { id: true, images: true, name: true } },
          },
        },
      },
      orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
    });

    return lists.map((list) => ({
      id: list.id,
      name: list.name,
      icon: list.icon,
      isDefault: list.isDefault,
      studioCount: list._count.items,
      previewStudios: list.items.map((item) => ({
        id: item.studio.id,
        name: item.studio.name,
        image: item.studio.images?.[0] ?? null,
      })),
      createdAt: list.createdAt,
      updatedAt: list.updatedAt,
    }));
  }

  /**
   * Create a new list for a user.
   */
  async createList(userId: string, dto: CreateListDto) {
    if (dto.name.toLowerCase() === 'favoris') {
      throw new BadRequestException(
        'The name "Favoris" is reserved for the default list',
      );
    }

    return this.prisma.studioList.create({
      data: {
        userId,
        name: dto.name,
        icon: dto.icon ?? 'Heart',
        isDefault: false,
      },
    });
  }

  /**
   * Update a list's name or icon.
   */
  async updateList(userId: string, listId: string, dto: UpdateListDto) {
    const list = await this.prisma.studioList.findUnique({
      where: { id: listId },
    });
    if (!list) throw new NotFoundException('List not found');
    if (list.userId !== userId)
      throw new ForbiddenException('This list does not belong to you');
    if (list.isDefault && dto.name)
      throw new BadRequestException('Cannot rename the default list');
    if (dto.name?.toLowerCase() === 'favoris')
      throw new BadRequestException('"Favoris" is reserved');

    return this.prisma.studioList.update({
      where: { id: listId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.icon && { icon: dto.icon }),
      },
    });
  }

  /**
   * Delete a list (cannot delete default list).
   */
  async deleteList(userId: string, listId: string) {
    const list = await this.prisma.studioList.findUnique({
      where: { id: listId },
      include: { _count: { select: { items: true } } },
    });
    if (!list) throw new NotFoundException('List not found');
    if (list.userId !== userId)
      throw new ForbiddenException('This list does not belong to you');
    if (list.isDefault)
      throw new BadRequestException('Cannot delete the default list');
    if (list._count.items > 0)
      throw new BadRequestException('Cannot delete a list that contains studios. Remove all studios first.');

    await this.prisma.studioList.delete({ where: { id: listId } });
    return { deleted: true };
  }

  /**
   * Get studios in a specific list with full studio data.
   */
  async getListStudios(userId: string, listId: string) {
    const list = await this.prisma.studioList.findUnique({
      where: { id: listId },
    });
    if (!list) throw new NotFoundException('List not found');
    if (list.userId !== userId)
      throw new ForbiddenException('This list does not belong to you');

    const items = await this.prisma.studioListItem.findMany({
      where: { listId },
      orderBy: { createdAt: 'desc' },
      include: {
        studio: {
          include: {
            host: { select: { id: true, name: true, avatarUrl: true } },
            slots: {
              where: { start: { gte: new Date() }, isBooked: false },
              select: { id: true, isBooked: true },
            },
            equipments: { select: { id: true, name: true, category: true } },
            reviews: { select: { rating: true } },
            _count: { select: { bookings: true, reviews: true } },
          },
        },
      },
    });

    return {
      list: { id: list.id, name: list.name, icon: list.icon, isDefault: list.isDefault },
      studios: items.map((item) => item.studio),
    };
  }

  /**
   * Get which of the user's lists contain a specific studio.
   */
  async getStudioListStatus(userId: string, studioId: string) {
    const lists = await this.prisma.studioList.findMany({
      where: { userId },
      include: {
        items: {
          where: { studioId },
          select: { id: true },
        },
      },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });

    return lists.map((list) => ({
      id: list.id,
      name: list.name,
      icon: list.icon,
      isDefault: list.isDefault,
      hasStudio: list.items.length > 0,
    }));
  }

  /**
   * Batch check which studios are in the user's lists.
   * Returns per studio: inFavorites, first custom list info, and ALL lists the studio belongs to.
   */
  async batchCheckFavorites(
    userId: string,
    studioIds: string[],
  ) {
    if (studioIds.length === 0) return {};

    const userLists = await this.prisma.studioList.findMany({
      where: { userId },
      select: { id: true, isDefault: true, icon: true, name: true },
    });
    if (userLists.length === 0) {
      return Object.fromEntries(
        studioIds.map((id) => [
          id,
          { inFavorites: false, listIcon: null, listName: null, listId: null, lists: [] },
        ]),
      );
    }

    const defaultListId = userLists.find((l) => l.isDefault)?.id;

    const items = await this.prisma.studioListItem.findMany({
      where: {
        listId: { in: userLists.map((l) => l.id) },
        studioId: { in: studioIds },
      },
      select: { studioId: true, listId: true },
    });

    // Build a map: studioId -> list of listIds it belongs to
    const studioListMap = new Map<string, string[]>();
    for (const item of items) {
      const arr = studioListMap.get(item.studioId) || [];
      arr.push(item.listId);
      studioListMap.set(item.studioId, arr);
    }

    const listMap = new Map(userLists.map((l) => [l.id, l]));

    return Object.fromEntries(
      studioIds.map((id) => {
        const memberListIds = studioListMap.get(id) || [];
        const inFavorites = !!defaultListId && memberListIds.includes(defaultListId);
        // First non-default list (for card icon)
        const customListId = memberListIds.find((lid) => lid !== defaultListId);
        const customList = customListId ? listMap.get(customListId) : null;
        // All lists this studio belongs to (for detail page)
        const allLists = memberListIds
          .map((lid) => listMap.get(lid))
          .filter((l): l is NonNullable<typeof l> => !!l)
          .map((l) => ({ id: l.id, name: l.name, icon: l.icon, isDefault: l.isDefault }));
        return [
          id,
          {
            inFavorites,
            listIcon: customList?.icon ?? null,
            listName: customList?.name ?? null,
            listId: customList?.id ?? null,
            lists: allLists,
          },
        ];
      }),
    );
  }
}
