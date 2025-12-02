import { Type } from 'class-transformer';
import { IsDate, IsBoolean, IsOptional } from 'class-validator';

export class UpdateSlotDto {
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  start?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  end?: Date;

  @IsOptional()
  @IsBoolean()
  isBooked?: boolean;
}
