import {
  IsIn,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateRentalDealStatusDto {
  @IsIn(['CANCELLED', 'DISPUTED'])
  status!: 'CANCELLED' | 'DISPUTED';

  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason!: string;
}