import {
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class MarkCommissionPaidDto {
  @IsString()
  @MinLength(3)
  @MaxLength(191)
  paymentReference!: string;
}