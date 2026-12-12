import {
  IsDateString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateInspectionRequestDto {
  @IsDateString()
  preferredDateTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  tenantMessage?: string;
}