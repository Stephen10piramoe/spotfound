import {
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePropertyImageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(512)
  publicId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  altText?: string;
}
