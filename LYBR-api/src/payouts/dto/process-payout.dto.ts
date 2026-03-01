import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ProcessPayoutDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;
}
