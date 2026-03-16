import { IsArray, IsUUID } from 'class-validator';

export class AddToListsDto {
  @IsArray()
  @IsUUID('4', { each: true })
  listIds: string[];
}
