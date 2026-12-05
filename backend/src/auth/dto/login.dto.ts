import {
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(191)
  identifier!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password!: string;
}
