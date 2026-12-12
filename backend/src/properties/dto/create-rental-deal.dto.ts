import {
  IsEnum,
  IsNumber,
  Min,
} from 'class-validator';

import { Type } from 'class-transformer';

import { RentalPeriod } from '../../generated/prisma/client';

export class CreateRentalDealDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(1)
  agreedRentalAmount!: number;

  @IsEnum(RentalPeriod)
  rentalPeriod!: RentalPeriod;
}