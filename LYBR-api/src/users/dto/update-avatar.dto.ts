import { IsString, IsUrl, MaxLength } from 'class-validator';

export class UpdateAvatarDto {
  @IsString()
  @IsUrl()
  @MaxLength(2048)
  avatarUrl!: string;
}
