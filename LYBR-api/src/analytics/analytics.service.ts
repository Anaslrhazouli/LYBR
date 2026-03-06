import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getHostAnalytics(hostId: string) {
    const [monthlyRevenue, bookingStats, topStudios, peakHours, peakDays] =
      await Promise.all([
        this.getMonthlyRevenue(hostId),
        this.getBookingStats(hostId),
        this.getTopStudios(hostId),
        this.getPeakHours(hostId),
        this.getPeakDays(hostId),
      ]);

    return { monthlyRevenue, bookingStats, topStudios, peakHours, peakDays };
  }

  private async getMonthlyRevenue(hostId: string) {
    const rows = await this.prisma.$queryRaw<
      { month: Date; revenue: string; booking_count: bigint }[]
    >`
      SELECT
        DATE_TRUNC('month', "slotStart") AS month,
        COALESCE(SUM("hostEarnings"), 0) AS revenue,
        COUNT(*) AS booking_count
      FROM "Booking"
      WHERE "hostId" = ${hostId}
        AND "status" = 'confirmed'
        AND "paymentStatus" = 'succeeded'
        AND "slotStart" >= NOW() - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', "slotStart")
      ORDER BY month ASC
    `;

    return rows.map((r) => ({
      month: r.month.toISOString(),
      revenue: Number(r.revenue),
      bookingCount: Number(r.booking_count),
    }));
  }

  private async getBookingStats(hostId: string) {
    const rows = await this.prisma.booking.groupBy({
      by: ['status'],
      where: { hostId },
      _count: true,
    });

    const stats = { total: 0, confirmed: 0, cancelled: 0, refunded: 0 };
    for (const row of rows) {
      const count = row._count;
      stats[row.status] = count;
      stats.total += count;
    }
    return stats;
  }

  private async getTopStudios(hostId: string) {
    const rows = await this.prisma.$queryRaw<
      {
        studio_id: string;
        studio_name: string;
        revenue: string;
        booking_count: bigint;
      }[]
    >`
      SELECT
        s."id" AS studio_id,
        s."name" AS studio_name,
        COALESCE(SUM(b."hostEarnings"), 0) AS revenue,
        COUNT(b."id") AS booking_count
      FROM "Booking" b
      JOIN "Studio" s ON s."id" = b."studioId"
      WHERE b."hostId" = ${hostId}
        AND b."status" = 'confirmed'
        AND b."paymentStatus" = 'succeeded'
      GROUP BY s."id", s."name"
      ORDER BY revenue DESC
      LIMIT 5
    `;

    return rows.map((r) => ({
      studioId: r.studio_id,
      studioName: r.studio_name,
      revenue: Number(r.revenue),
      bookingCount: Number(r.booking_count),
    }));
  }

  private async getPeakHours(hostId: string) {
    const rows = await this.prisma.$queryRaw<
      { hour: number; count: bigint }[]
    >`
      SELECT
        EXTRACT(HOUR FROM "slotStart")::int AS hour,
        COUNT(*) AS count
      FROM "Booking"
      WHERE "hostId" = ${hostId}
        AND "status" = 'confirmed'
      GROUP BY hour
      ORDER BY hour ASC
    `;

    return rows.map((r) => ({
      hour: r.hour,
      count: Number(r.count),
    }));
  }

  private async getPeakDays(hostId: string) {
    const rows = await this.prisma.$queryRaw<
      { day: number; count: bigint }[]
    >`
      SELECT
        EXTRACT(DOW FROM "slotStart")::int AS day,
        COUNT(*) AS count
      FROM "Booking"
      WHERE "hostId" = ${hostId}
        AND "status" = 'confirmed'
      GROUP BY day
      ORDER BY day ASC
    `;

    return rows.map((r) => ({
      day: r.day,
      count: Number(r.count),
    }));
  }
}
