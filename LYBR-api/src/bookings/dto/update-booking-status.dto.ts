import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { BookingStatus } from '@prisma/client';

export class UpdateBookingStatusDto {
    @IsNotEmpty()
    @IsEnum(BookingStatus)
    status: BookingStatus;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    cancelNote?: string;
}
