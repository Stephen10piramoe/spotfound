import {
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RejectPropertyImageDto {
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  comments!: string;
}