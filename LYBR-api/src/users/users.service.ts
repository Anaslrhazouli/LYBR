import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import {
  assertAvatarUrlForUser,
  isSupabasePublicStorageUrl,
} from '../common/utils/supabase-storage.util';

export type PublicUser = Omit<User, 'passwordHash'>;

export interface CreateUserPayload {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role?: UserRole;
  permissions?: string[];
  avatarUrl?: string | null;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createUser(payload: CreateUserPayload): Promise<PublicUser> {
    const user = await this.prisma.user.create({
      data: {
        name: payload.name,
        email: payload.email.toLowerCase(),
        phone: payload.phone ?? undefined,
        passwordHash: payload.passwordHash,
        role: payload.role ?? UserRole.artist,
        permissions: payload.permissions ?? [],
        avatarUrl: payload.avatarUrl ?? undefined,
      },
    });

    return this.toPublicUser(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  /**
   * Get user profile with stats (reviews count, studios count for hosts, bookings count)
   */
  async getProfile(userId: string): Promise<PublicUser & { stats: Record<string, number> }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            reviews: true,
            studios: true,
            artistBookings: true,
            hostBookings: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { passwordHash, _count, ...publicUser } = user;
    
    // For hosts, show hostBookings (sessions received on their studios)
    // For artists, show artistBookings (sessions they booked)
    const bookingsCount = user.role === 'host' 
      ? _count.hostBookings 
      : _count.artistBookings;

    return {
      ...publicUser,
      stats: {
        reviewsCount: _count.reviews,
        studiosCount: _count.studios,
        bookingsCount,
      },
    };
  }

  /**
   * Get public profile of any user (for viewing other users)
   */
  async getPublicProfile(userId: string): Promise<Partial<PublicUser> & { stats: Record<string, number> }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            reviews: true,
            studios: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Only return public info
    return {
      id: user.id,
      name: user.name,
      role: user.role,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      location: user.location,
      rating: user.rating,
      createdAt: user.createdAt,
      stats: {
        reviewsCount: user._count.reviews,
        studiosCount: user._count.studios,
      },
    };
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<PublicUser> {
    // Check if email is being changed and if it's already taken
    if (dto.email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: dto.email.toLowerCase() },
      });
      if (existingUser && existingUser.id !== userId) {
        throw new ConflictException('Email already in use');
      }
    }

    if (dto.avatarUrl && isSupabasePublicStorageUrl(dto.avatarUrl)) {
      assertAvatarUrlForUser(userId, dto.avatarUrl);
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.email && { email: dto.email.toLowerCase() }),
        ...(dto.phone !== undefined && { phone: dto.phone?.trim() || null }),
        ...(dto.bio !== undefined && { bio: dto.bio }),
        ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
        ...(dto.location && { location: dto.location }),
      },
    });

    return this.toPublicUser(user);
  }

  async updateAvatar(
    requesterUserId: string,
    targetUserId: string,
    avatarUrl: string,
  ): Promise<PublicUser> {
    if (requesterUserId !== targetUserId) {
      throw new ForbiddenException('You can only update your own avatar');
    }

    assertAvatarUrlForUser(requesterUserId, avatarUrl);

    const user = await this.prisma.user.update({
      where: { id: requesterUserId },
      data: { avatarUrl },
    });

    return this.toPublicUser(user);
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isOldPasswordValid = await bcrypt.compare(dto.oldPassword, user.passwordHash);
    if (!isOldPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const newPasswordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    return { message: 'Password changed successfully' };
  }

  toPublicUser(user: User): PublicUser {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...rest } = user;
    return rest;
  }
}
