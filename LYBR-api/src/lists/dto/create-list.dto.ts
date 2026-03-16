import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateListDto {
  @IsString()
  @MaxLength(50)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  icon?: string;
}
