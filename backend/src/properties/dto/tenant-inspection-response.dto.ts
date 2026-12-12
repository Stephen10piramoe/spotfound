import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class TenantInspectionResponseDto {
  @IsIn([
    'ACCEPT_PROPOSAL',
    'DECLINE_PROPOSAL',
    'CANCEL',
  ])
  action!: 'ACCEPT_PROPOSAL' | 'DECLINE_PROPOSAL' | 'CANCEL';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  tenantMessage?: string;
}