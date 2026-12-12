import {
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class ConfirmRentalDealDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  confirmationMessage?: string;
}