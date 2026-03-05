import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { StudiosService } from './studios.service';
import { PrismaService } from '../prisma/prisma.service';

/* ────────────────────────────────────────────────────────────────────────── */
/*  Helpers                                                                   */
/* ────────────────────────────────────────────────────────────────────────── */

const HOST_ID = 'host-1';
const STUDIO_ID = 'studio-1';
const OTHER_HOST_ID = 'host-other';

/** Create a future date `daysFromNow` days ahead at the given hour. */
function futureDate(daysFromNow: number, hour: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/** Build a slot entry for day+hour range. */
function slot(daysFromNow: number, startHour: number, endHour: number) {
  return {
    start: futureDate(daysFromNow, startHour),
    end: futureDate(daysFromNow, endHour),
  };
}

/* ────────────────────────────────────────────────────────────────────────── */
/*  Tests                                                                     */
/* ────────────────────────────────────────────────────────────────────────── */

describe('StudiosService.createBulkSlots', () => {
  let service: StudiosService;
  let prisma: {
    studio: { findUnique: jest.Mock };
    slot: { findMany: jest.Mock; createMany: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      studio: { findUnique: jest.fn() },
      slot: { findMany: jest.fn(), createMany: jest.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [StudiosService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<StudiosService>(StudiosService);
  });

  /* ── Happy path ─────────────────────────────────────────────────────── */

  it('should create 5 slots and skip 0', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([]); // no existing slots
    prisma.slot.createMany.mockResolvedValue({ count: 5 });

    const slots = [
      slot(1, 9, 12), // tomorrow 09:00-12:00
      slot(2, 9, 12), // day+2   09:00-12:00
      slot(3, 9, 12), // day+3   09:00-12:00
      slot(4, 9, 12), // day+4   09:00-12:00
      slot(5, 9, 12), // day+5   09:00-12:00
    ];

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots,
    });

    expect(result).toEqual({
      created: 5,
      skipped: 0,
      total: 5,
      skipBreakdown: { overlap: 0, past: 0, invalid: 0 },
    });
    expect(prisma.slot.createMany).toHaveBeenCalledTimes(1);
    expect(prisma.slot.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({
          studioId: STUDIO_ID,
          isBooked: false,
        }),
      ]),
    });
  });

  it('should create 3 and skip 2 when 2 overlap with existing', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });

    // Existing slots on day+1 and day+2 that overlap
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 8), end: futureDate(1, 13) }, // overlaps day+1 9-12
      { start: futureDate(2, 10), end: futureDate(2, 14) }, // overlaps day+2 9-12
    ]);
    prisma.slot.createMany.mockResolvedValue({ count: 3 });

    const slots = [
      slot(1, 9, 12),
      slot(2, 9, 12),
      slot(3, 9, 12),
      slot(4, 9, 12),
      slot(5, 9, 12),
    ];

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots,
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 3,
      skipped: 2,
      total: 5,
      skipBreakdown: { overlap: 2, past: 0, invalid: 0 },
    });
  });

  it('should skip past slots silently', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([]);
    prisma.slot.createMany.mockResolvedValue({ count: 2 });

    const pastSlot = {
      start: new Date('2020-01-01T09:00:00Z'),
      end: new Date('2020-01-01T12:00:00Z'),
    };

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [pastSlot, slot(3, 9, 12), slot(4, 9, 12)],
    });

    expect(result).toEqual({
      created: 2,
      skipped: 1,
      total: 3,
      skipBreakdown: { overlap: 0, past: 1, invalid: 0 },
    });
  });

  it('should skip slots where start >= end', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([]);
    prisma.slot.createMany.mockResolvedValue({ count: 1 });

    const badSlot = slot(2, 14, 10); // start 14:00, end 10:00 — invalid

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [badSlot, slot(3, 9, 12)],
    });

    expect(result).toEqual({
      created: 1,
      skipped: 1,
      total: 2,
      skipBreakdown: { overlap: 0, past: 0, invalid: 1 },
    });
  });

  it('should detect self-overlaps within the batch', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([]);
    prisma.slot.createMany.mockResolvedValue({ count: 1 });

    // Two slots on the same day that overlap each other
    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [
        slot(1, 9, 14), // 09:00-14:00
        slot(1, 12, 17), // 12:00-17:00 — overlaps with above
      ],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 1,
      skipped: 1,
      total: 2,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should not call createMany when all slots are skipped', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 0), end: futureDate(1, 23) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 9, 12)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
    expect(prisma.slot.createMany).not.toHaveBeenCalled();
  });

  /* ── Error: skipOverlaps=false should throw ─────────────────────────── */

  it('should throw BadRequestException on overlap when skipOverlaps=false', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 8), end: futureDate(1, 13) },
    ]);

    await expect(
      service.createBulkSlots(HOST_ID, STUDIO_ID, {
        slots: [slot(1, 9, 12)],
        skipOverlaps: false,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  /* ── Authorization ──────────────────────────────────────────────────── */

  it('should throw NotFoundException for non-existent studio', async () => {
    prisma.studio.findUnique.mockResolvedValue(null);

    await expect(
      service.createBulkSlots(HOST_ID, 'non-existent', {
        slots: [slot(1, 9, 12)],
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('should throw ForbiddenException if host does not own studio', async () => {
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: OTHER_HOST_ID,
    });

    await expect(
      service.createBulkSlots(HOST_ID, STUDIO_ID, {
        slots: [slot(1, 9, 12)],
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  /* ── Copy-day overlap scenarios ─────────────────────────────────────── */

  it('should skip a slot that partially overlaps (fills gap between two existing)', async () => {
    // Existing: 10:00-12:00 and 14:00-17:00
    // New: 12:00-17:00 — overlaps with existing 14:00-17:00
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 10), end: futureDate(1, 12) },
      { start: futureDate(1, 14), end: futureDate(1, 17) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 12, 17)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should create adjacent slots (end equals start — no overlap)', async () => {
    // Existing: 10:00-12:00
    // New: 12:00-14:00 — adjacent, NOT overlapping (ex.end=12 is NOT > entry.start=12)
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 10), end: futureDate(1, 12) },
    ]);
    prisma.slot.createMany.mockResolvedValue({ count: 1 });

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 12, 14)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 1,
      skipped: 0,
      total: 1,
      skipBreakdown: { overlap: 0, past: 0, invalid: 0 },
    });
  });

  it('should skip a slot fully contained within an existing slot', async () => {
    // Existing: 09:00-17:00
    // New: 11:00-14:00 — fully inside
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 9), end: futureDate(1, 17) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 11, 14)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should skip a slot that fully contains an existing slot', async () => {
    // Existing: 11:00-14:00
    // New: 09:00-17:00 — fully wraps existing
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 11), end: futureDate(1, 14) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 9, 17)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should skip a slot that overlaps multiple existing slots', async () => {
    // Existing: 09:00-11:00, 13:00-15:00
    // New: 10:00-14:00 — overlaps both
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 9), end: futureDate(1, 11) },
      { start: futureDate(1, 13), end: futureDate(1, 15) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 10, 14)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should handle mixed overlaps (existing + batch self-overlap + clean)', async () => {
    // Existing: 09:00-12:00 on day+1
    // Batch:
    //   slot(1, 11, 14) — overlaps existing 09-12 => skip (overlap)
    //   slot(1, 14, 16) — no overlap => create
    //   slot(1, 15, 18) — overlaps planned 14-16 => skip (overlap)
    //   slot(2, 9, 12)  — different day, clean => create
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 9), end: futureDate(1, 12) },
    ]);
    prisma.slot.createMany.mockResolvedValue({ count: 2 });

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [
        slot(1, 11, 14), // overlaps existing
        slot(1, 14, 16), // clean
        slot(1, 15, 18), // overlaps planned 14-16
        slot(2, 9, 12), // different day, clean
      ],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 2,
      skipped: 2,
      total: 4,
      skipBreakdown: { overlap: 2, past: 0, invalid: 0 },
    });
  });

  it('should skip exact duplicate of existing slot', async () => {
    // Existing: 09:00-12:00
    // New: 09:00-12:00 — exact same
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(1, 9), end: futureDate(1, 12) },
    ]);

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots: [slot(1, 9, 12)],
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 0,
      skipped: 1,
      total: 1,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });

  it('should simulate copy-day: 3 slots to 2 target days with partial conflict', async () => {
    // Existing: 10:00-12:00 on day+3 (one target day has a conflict)
    // Source pattern: 09-12, 13-15, 16-18
    // Copy to day+2 (all clean) and day+3 (09-12 overlaps existing 10-12)
    prisma.studio.findUnique.mockResolvedValue({
      id: STUDIO_ID,
      hostId: HOST_ID,
    });
    prisma.slot.findMany.mockResolvedValue([
      { start: futureDate(3, 10), end: futureDate(3, 12) },
    ]);
    prisma.slot.createMany.mockResolvedValue({ count: 5 });

    const slots = [
      // Copy to day+2 (no conflicts)
      slot(2, 9, 12),
      slot(2, 13, 15),
      slot(2, 16, 18),
      // Copy to day+3 (09-12 overlaps existing 10-12)
      slot(3, 9, 12),
      slot(3, 13, 15),
      slot(3, 16, 18),
    ];

    const result = await service.createBulkSlots(HOST_ID, STUDIO_ID, {
      slots,
      skipOverlaps: true,
    });

    expect(result).toEqual({
      created: 5,
      skipped: 1,
      total: 6,
      skipBreakdown: { overlap: 1, past: 0, invalid: 0 },
    });
  });
});
