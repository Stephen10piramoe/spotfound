import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';

import { InspectionRequestStatus } from '../../generated/prisma/client';

export class RespondInspectionRequestDto {
  @IsEnum(InspectionRequestStatus)
  status!: InspectionRequestStatus;

  @IsOptional()
  @IsDateString()
  proposedDateTime?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  landlordResponse?: string;
}