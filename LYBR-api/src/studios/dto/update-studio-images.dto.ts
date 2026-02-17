import { ArrayMaxSize, IsArray, IsString, IsUrl } from 'class-validator';

export class UpdateStudioImagesDto {
  @IsArray()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @IsUrl({}, { each: true })
  images!: string[];
}
