import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsOptional,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';

export class SlotEntry {
  @Type(() => Date)
  @IsDate()
  start!: Date;

  @Type(() => Date)
  @IsDate()
  end!: Date;
}

export class CreateBulkSlotsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SlotEntry)
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  slots!: SlotEntry[];

  @IsOptional()
  @IsBoolean()
  skipOverlaps?: boolean;
}
