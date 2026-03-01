import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SaveIbanDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(34)
  iban: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  holderName: string;
}
