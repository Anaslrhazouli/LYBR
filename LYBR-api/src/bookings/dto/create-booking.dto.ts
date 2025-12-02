import { IsDateString, IsNotEmpty, IsUUID } from 'class-validator';

export class CreateBookingDto {
    @IsNotEmpty()
    @IsUUID()
    studioId!: string;

    @IsNotEmpty()
    @IsUUID()
    slotId!: string;

    @IsNotEmpty()
    @IsDateString()
    requestedStart!: string;

    @IsNotEmpty()
    @IsDateString()
    requestedEnd!: string;
}
