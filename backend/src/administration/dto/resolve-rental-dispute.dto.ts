import { IsEnum, IsString, MaxLength, MinLength } from 'class-validator';
import { RentalDealResolution } from '../../generated/prisma/client';

export class ResolveRentalDisputeDto {
  @IsEnum(RentalDealResolution)
  resolution!: RentalDealResolution;

  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason!: string;
}