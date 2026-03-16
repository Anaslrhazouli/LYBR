import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateStudioDto } from './dto/create-studio.dto';
import { UpdateStudioDto } from './dto/update-studio.dto';
import { FilterStudiosDto } from './dto/filter-studios.dto';
import { CreateSlotDto } from './dto/create-slot.dto';
import { CreateBulkSlotsDto } from './dto/create-bulk-slots.dto';
import { UpdateSlotDto } from './dto/update-slot.dto';
import {
  assertStudioImageUrl,
  isSupabasePublicStorageUrl,
} from '../common/utils/supabase-storage.util';

@Injectable()
export class StudiosService {
  constructor(private readonly prisma: PrismaService) {}

  async create(hostId: string, dto: CreateStudioDto) {
    const address =
      dto.address !== undefined
        ? ({ ...dto.address } as Prisma.InputJsonValue)
        : undefined;
    const location =
      dto.location !== undefined
        ? (dto.location as Prisma.InputJsonValue)
        : undefined;

    return this.prisma.studio.create({
      data: {
        name: dto.name,
        description: dto.description,
        priceHour: dto.priceHour !== undefined ? dto.priceHour : undefined,
        address,
        location,
        images: dto.images ?? [],
        hostId,
        equipments: dto.equipments?.length
          ? {
              create: dto.equipments.map((e) => ({
                name: e.name,
                category: e.category,
                quantity: e.quantity ?? 1,
              })),
            }
          : undefined,
      },
      include: {
        equipments: true,
      },
    });
  }

  async list(filters?: FilterStudiosDto) {
    const where: Prisma.StudioWhereInput = {};

    // City filter (search in address JSON field)
    if (filters?.city) {
      where.address = {
        path: ['city'],
        string_contains: filters.city,
        // Case-insensitive handled by normalizing both sides
      };
    }

    // Price range filters
    if (filters?.minPrice !== undefined || filters?.maxPrice !== undefined) {
      where.priceHour = {};
      if (filters?.minPrice !== undefined) {
        where.priceHour.gte = filters.minPrice;
      }
      if (filters?.maxPrice !== undefined) {
        where.priceHour.lte = filters.maxPrice;
      }
    }

    // Equipment filter (studios that have ALL of the specified equipment names)
    if (filters?.equipments?.length) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        ...filters.equipments.map((name) => ({
          equipments: { some: { name } },
        })),
      ];
    }

    // Search filter (name, description, or city)
    if (filters?.search) {
      // JSON string_contains is case-sensitive in PostgreSQL,
      // so use raw SQL for case-insensitive city matching
      const cityMatches = await this.prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Studio"
        WHERE LOWER("address"->>'city') LIKE ${`%${filters.search.toLowerCase()}%`}
      `;
      const cityMatchIds = cityMatches.map((r) => r.id);

      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        ...(cityMatchIds.length > 0 ? [{ id: { in: cityMatchIds } }] : []),
      ];
    }

    // Host filter
    if (filters?.hostId) {
      where.hostId = filters.hostId;
    }

    return this.prisma.studio.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      ...(filters?.limit ? { take: filters.limit } : {}),
      include: {
        host: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        slots: {
          where: {
            start: { gte: new Date() },
            isBooked: false,
          },
          select: {
            id: true,
            isBooked: true,
          },
        },
        equipments: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
        reviews: {
          select: {
            rating: true,
          },
        },
        _count: {
          select: {
            bookings: true,
            reviews: true,
          },
        },
      },
    });
  }

  async getFilterOptions() {
    // Get all studios with their addresses and equipment
    const studios = await this.prisma.studio.findMany({
      select: {
        address: true,
        priceHour: true,
        equipments: {
          select: {
            name: true,
            category: true,
          },
        },
      },
    });

    // Extract unique cities from addresses
    const cities = new Set<string>();
    studios.forEach((studio) => {
      const address = studio.address as { city?: string } | null;
      if (address?.city) {
        cities.add(address.city);
      }
    });

    // Extract unique equipment names grouped by category
    const equipmentByCategory: Record<string, Set<string>> = {};
    studios.forEach((studio) => {
      studio.equipments.forEach((eq) => {
        const category = eq.category || 'Other';
        if (!equipmentByCategory[category]) {
          equipmentByCategory[category] = new Set();
        }
        equipmentByCategory[category].add(eq.name);
      });
    });

    // Convert sets to arrays and format
    const equipmentOptions = Object.entries(equipmentByCategory).map(
      ([category, names]) => ({
        category,
        items: Array.from(names).sort(),
      }),
    );

    // Get price range
    const prices = studios
      .map((s) => s.priceHour)
      .filter((p) => p !== null)
      .map((p) => Number(p));
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxPrice = prices.length ? Math.max(...prices) : 500;

    return {
      cities: Array.from(cities).sort(),
      equipmentOptions,
      priceRange: { min: minPrice, max: maxPrice },
    };
  }

  async getById(id: string) {
    const studio = await this.prisma.studio.findUnique({
      where: { id },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            phone: true,
            email: true,
          },
        },
        equipments: true,
        slots: {
          where: {
            start: {
              gte: new Date(),
            },
          },
          orderBy: {
            start: 'asc',
          },
        },
        reviews: {
          include: {
            reviewer: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${id} not found`);
    }

    return studio;
  }

  async delete(hostId: string, id: string) {
    const studio = await this.prisma.studio.findUnique({
      where: { id },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${id} not found`);
    }

    if (studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to delete this studio',
      );
    }

    const activeBooking = await this.prisma.booking.findFirst({
      where: {
        studioId: id,
        status: BookingStatus.confirmed,
        slotEnd: { gt: new Date() },
      },
      select: { id: true },
    });

    if (activeBooking) {
      throw new BadRequestException('STUDIO_HAS_ACTIVE_BOOKINGS');
    }

    return this.prisma.studio.delete({
      where: { id },
    });
  }

  async update(hostId: string, id: string, dto: UpdateStudioDto) {
    const studio = await this.prisma.studio.findUnique({
      where: { id },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${id} not found`);
    }

    if (studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to update this studio',
      );
    }

    if (dto.images?.length) {
      dto.images.forEach((imageUrl) => {
        if (isSupabasePublicStorageUrl(imageUrl)) {
          assertStudioImageUrl(id, imageUrl);
        }
      });
    }

    const address =
      dto.address !== undefined
        ? (dto.address as Prisma.InputJsonValue)
        : undefined;
    const location =
      dto.location !== undefined
        ? (dto.location as Prisma.InputJsonValue)
        : undefined;

    // Use transaction to handle equipment updates atomically
    return this.prisma.$transaction(async (tx) => {
      // If equipments provided, delete existing and create new
      if (dto.equipments !== undefined) {
        await tx.equipment.deleteMany({
          where: { studioId: id },
        });
      }

      return tx.studio.update({
        where: { id },
        data: {
          name: dto.name,
          description: dto.description,
          priceHour: dto.priceHour,
          address,
          location,
          images: dto.images,
          equipments: dto.equipments?.length
            ? {
                create: dto.equipments.map((e) => ({
                  name: e.name,
                  category: e.category,
                  quantity: e.quantity ?? 1,
                })),
              }
            : undefined,
        },
        include: {
          equipments: true,
          host: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
        },
      });
    });
  }

  async updateStudioImages(hostId: string, studioId: string, images: string[]) {
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${studioId} not found`);
    }

    if (studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to update this studio',
      );
    }

    images.forEach((imageUrl) => {
      if (isSupabasePublicStorageUrl(imageUrl)) {
        assertStudioImageUrl(studioId, imageUrl);
      }
    });

    return this.prisma.studio.update({
      where: { id: studioId },
      data: {
        images,
      },
      include: {
        host: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        equipments: true,
      },
    });
  }

  async getTopRated() {
    const rated = await this.prisma.studio.findMany({
      where: { rating: { not: null, gt: 0 } },
      orderBy: { rating: 'desc' },
      take: 8,
      include: {
        host: {
          select: { id: true, name: true, avatarUrl: true },
        },
        slots: {
          where: { start: { gte: new Date() }, isBooked: false },
          select: { id: true },
        },
      },
    });

    // Fallback to newest studios if no rated studios exist yet
    if (rated.length === 0) {
      return this.prisma.studio.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          host: {
            select: { id: true, name: true, avatarUrl: true },
          },
          slots: {
            where: { start: { gte: new Date() }, isBooked: false },
            select: { id: true },
          },
        },
      });
    }

    return rated;
  }

  async getRecentlyBooked() {
    const recentBookings = await this.prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      distinct: ['studioId'],
      take: 8,
      select: { studioId: true },
    });

    const studioIds = recentBookings.map((b) => b.studioId);
    if (!studioIds.length) {
      return this.prisma.studio.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: {
          host: {
            select: { id: true, name: true, avatarUrl: true },
          },
          slots: {
            where: { start: { gte: new Date() }, isBooked: false },
            select: { id: true },
          },
        },
      });
    }

    const studios = await this.prisma.studio.findMany({
      where: { id: { in: studioIds } },
      include: {
        host: {
          select: { id: true, name: true, avatarUrl: true },
        },
        slots: {
          where: { start: { gte: new Date() }, isBooked: false },
          select: { id: true },
        },
      },
    });

    // Preserve the booking order
    return studioIds
      .map((id) => studios.find((s) => s.id === id))
      .filter(Boolean);
  }

  // Slot Management Methods
  async createSlot(hostId: string, studioId: string, dto: CreateSlotDto) {
    // Verify studio exists and belongs to host
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${studioId} not found`);
    }

    if (studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to manage slots for this studio',
      );
    }

    // Validate dates
    if (dto.start >= dto.end) {
      throw new BadRequestException('Start date must be before end date');
    }

    if (dto.start <= new Date()) {
      throw new BadRequestException('SLOT_IN_PAST');
    }

    // Check for overlapping slots
    const overlapping = await this.prisma.slot.findFirst({
      where: {
        studioId,
        OR: [
          {
            AND: [{ start: { lte: dto.start } }, { end: { gt: dto.start } }],
          },
          {
            AND: [{ start: { lt: dto.end } }, { end: { gte: dto.end } }],
          },
          {
            AND: [{ start: { gte: dto.start } }, { end: { lte: dto.end } }],
          },
        ],
      },
    });

    if (overlapping) {
      throw new BadRequestException({
        message: 'SLOT_OVERLAP_EXISTING',
        existingSlot: {
          start: overlapping.start.toISOString(),
          end: overlapping.end.toISOString(),
        },
      });
    }

    return this.prisma.slot.create({
      data: {
        studioId,
        start: dto.start,
        end: dto.end,
        isBooked: false,
      },
    });
  }

  async createBulkSlots(
    hostId: string,
    studioId: string,
    dto: CreateBulkSlotsDto,
  ) {
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${studioId} not found`);
    }

    if (studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to manage slots for this studio',
      );
    }

    const entries = dto.slots;
    const skipOverlaps = dto.skipOverlaps !== false;
    const now = new Date();

    // Fetch all existing slots in the batch's time range (single query)
    const minDate = entries.reduce(
      (min, e) => (e.start < min ? e.start : min),
      entries[0].start,
    );
    const maxDate = entries.reduce(
      (max, e) => (e.end > max ? e.end : max),
      entries[0].end,
    );

    const existingSlots = await this.prisma.slot.findMany({
      where: {
        studioId,
        start: { lt: maxDate },
        end: { gt: minDate },
      },
      orderBy: { start: 'asc' },
    });

    const slotsToCreate: {
      studioId: string;
      start: Date;
      end: Date;
      isBooked: boolean;
    }[] = [];
    const planned: { start: Date; end: Date }[] = [];
    let skipped = 0;
    const skipBreakdown = { overlap: 0, past: 0, invalid: 0 };

    for (const entry of entries) {
      if (entry.start >= entry.end) {
        skipped++;
        skipBreakdown.invalid++;
        continue;
      }
      if (entry.start <= now) {
        skipped++;
        skipBreakdown.past++;
        continue;
      }

      const overlapsExisting = existingSlots.some(
        (ex) => ex.start < entry.end && ex.end > entry.start,
      );
      const overlapsBatch = planned.some(
        (p) => p.start < entry.end && p.end > entry.start,
      );

      if (overlapsExisting || overlapsBatch) {
        if (skipOverlaps) {
          skipped++;
          skipBreakdown.overlap++;
          continue;
        }
        const conflicting = overlapsExisting
          ? existingSlots.find(
              (ex) => ex.start < entry.end && ex.end > entry.start,
            )
          : planned.find(
              (p) => p.start < entry.end && p.end > entry.start,
            );
        throw new BadRequestException({
          message: overlapsExisting
            ? 'SLOT_OVERLAP_EXISTING'
            : 'SLOT_OVERLAP_BATCH',
          newSlot: {
            start: entry.start.toISOString(),
            end: entry.end.toISOString(),
          },
          conflictingSlot: conflicting
            ? {
                start: conflicting.start.toISOString(),
                end: conflicting.end.toISOString(),
              }
            : null,
        });
      }

      slotsToCreate.push({
        studioId,
        start: entry.start,
        end: entry.end,
        isBooked: false,
      });
      planned.push({ start: entry.start, end: entry.end });
    }

    let created = 0;
    if (slotsToCreate.length > 0) {
      const result = await this.prisma.slot.createMany({
        data: slotsToCreate,
      });
      created = result.count;
    }

    return { created, skipped, total: entries.length, skipBreakdown };
  }

  async getSlots(studioId: string) {
    const studio = await this.prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      throw new NotFoundException(`Studio with ID ${studioId} not found`);
    }

    return this.prisma.slot.findMany({
      where: { studioId },
      orderBy: { start: 'asc' },
    });
  }

  async updateSlot(hostId: string, slotId: string, dto: UpdateSlotDto) {
    const slot = await this.prisma.slot.findUnique({
      where: { id: slotId },
      include: { studio: true },
    });

    if (!slot) {
      throw new NotFoundException(`Slot with ID ${slotId} not found`);
    }

    if (slot.studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to update this slot',
      );
    }

    if (slot.isBooked && (dto.start || dto.end)) {
      throw new BadRequestException('Cannot change the timing of a booked slot');
    }

    // Validate dates if both are provided or if one is provided, use existing
    const start = dto.start ?? slot.start;
    const end = dto.end ?? slot.end;

    if (start >= end) {
      throw new BadRequestException('Start date must be before end date');
    }

    // Check for overlapping slots (excluding current slot)
    if (dto.start || dto.end) {
      const overlapping = await this.prisma.slot.findFirst({
        where: {
          studioId: slot.studioId,
          id: { not: slotId },
          OR: [
            {
              AND: [{ start: { lte: start } }, { end: { gt: start } }],
            },
            {
              AND: [{ start: { lt: end } }, { end: { gte: end } }],
            },
            {
              AND: [{ start: { gte: start } }, { end: { lte: end } }],
            },
          ],
        },
      });

      if (overlapping) {
        throw new BadRequestException(
          'This time slot overlaps with an existing slot',
        );
      }
    }

    return this.prisma.slot.update({
      where: { id: slotId },
      data: {
        start: dto.start,
        end: dto.end,
        isBooked: dto.isBooked,
      },
    });
  }

  async deleteSlot(hostId: string, slotId: string) {
    const slot = await this.prisma.slot.findUnique({
      where: { id: slotId },
      include: { studio: true },
    });

    if (!slot) {
      throw new NotFoundException(`Slot with ID ${slotId} not found`);
    }

    if (slot.studio.hostId !== hostId) {
      throw new ForbiddenException(
        'You are not authorized to delete this slot',
      );
    }

    if (slot.isBooked) {
      throw new BadRequestException('Cannot delete a booked slot');
    }

    return this.prisma.slot.delete({
      where: { id: slotId },
    });
  }
}
