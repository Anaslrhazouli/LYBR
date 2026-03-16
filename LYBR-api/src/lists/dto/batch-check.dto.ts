import { IsArray, IsUUID } from 'class-validator';

export class BatchCheckDto {
  @IsArray()
  @IsUUID('4', { each: true })
  studioIds: string[];
}
