import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
  Query,
} from '@nestjs/common';
import { AdministrationService } from './administration.service';
import { SearchUsersDto } from './dto/search-users.dto';
import { UpdateAccountStatusDto } from './dto/update-account-status.dto';
import { RejectPropertyDto } from './dto/reject-property.dto';
import { RejectPropertyImageDto } from './dto/reject-property-image.dto';
import { UpdateCommissionSettingsDto } from './dto/update-commission-settings.dto';
import { SearchCommissionsDto } from './dto/search-commissions.dto';
import { MarkCommissionPaidDto } from './dto/mark-commission-paid.dto';
import { WaiveCommissionDto } from './dto/waive-commission.dto';
import { SearchRentalDealsDto } from './dto/search-rental-deals.dto';
import { ResolveRentalDisputeDto } from './dto/resolve-rental-dispute.dto';
import { SearchInspectionRequestsDto } from './dto/search-inspection-requests.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles/role.enum';

interface AuthenticatedRequest {
  user: {
    sub: string;
    email: string | null;
    roles: string[];
  };
}

@Controller('administration')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMINISTRATOR)
export class AdministrationController {
  constructor(
    private readonly administrationService: AdministrationService,
  ) {}

  @Get('commission-settings')
  @HttpCode(HttpStatus.OK)
  async getCommissionSettings() {
    return this.administrationService.getCommissionSettings();
  }

  @Patch('commission-settings')
  @HttpCode(HttpStatus.OK)
  async updateCommissionSettings(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateCommissionSettingsDto,
  ) {
    return this.administrationService.updateCommissionSettings(
      request.user.sub,
      dto,
    );
  }
  @Get('commissions')
  @HttpCode(HttpStatus.OK)
  async findCommissionRecords(
    @Query() dto: SearchCommissionsDto,
  ) {
    return this.administrationService.findCommissionRecords(dto);
  }

  @Patch('commissions/:id/paid')
  @HttpCode(HttpStatus.OK)
  async markCommissionPaid(
    @Req() request: AuthenticatedRequest,
    @Param('id') commissionId: string,
    @Body() dto: MarkCommissionPaidDto,
  ) {
    return this.administrationService.markCommissionPaid(
      request.user.sub,
      commissionId,
      dto,
    );
  }

  @Patch('commissions/:id/waive')
  @HttpCode(HttpStatus.OK)
  async waiveCommission(
    @Req() request: AuthenticatedRequest,
    @Param('id') commissionId: string,
    @Body() dto: WaiveCommissionDto,
  ) {
    return this.administrationService.waiveCommission(
      request.user.sub,
      commissionId,
      dto,
    );
  }
  @Get('dashboard')
  @HttpCode(HttpStatus.OK)
  async getDashboardStats() {
    return this.administrationService.getDashboardStats();
  }
  @Get('users')
  @HttpCode(HttpStatus.OK)
  async findUsers(@Query() dto: SearchUsersDto) {
    return this.administrationService.findUsers(dto);
  }
  @Get('users/:id/status-history')
  @HttpCode(HttpStatus.OK)
  async findAccountStatusHistory(
    @Param('id') userId: string,
  ) {
    return this.administrationService.findAccountStatusHistory(userId);
  }
  @Patch('users/:id/status')
  @HttpCode(HttpStatus.OK)
  async updateAccountStatus(
    @Req() request: AuthenticatedRequest,
    @Param('id') userId: string,
    @Body() dto: UpdateAccountStatusDto,
  ) {
    return this.administrationService.updateAccountStatus(
      request.user.sub,
      userId,
      dto.status,
      dto.reason,
    );
  }
  @Get('properties/pending')
  @HttpCode(HttpStatus.OK)
  async findPendingProperties() {
    return this.administrationService.findPendingProperties();
  }

  @Patch('properties/:id/approve')
  @HttpCode(HttpStatus.OK)
  async approveProperty(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.administrationService.approveProperty(
      request.user.sub,
      propertyId,
    );
  }

  @Patch('properties/:id/reject')
  @HttpCode(HttpStatus.OK)
  async rejectProperty(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
    @Body() dto: RejectPropertyDto,
  ) {
    return this.administrationService.rejectProperty(
      request.user.sub,
      propertyId,
      dto.comments,
    );
  }

  @Get('images/pending')
  @HttpCode(HttpStatus.OK)
  async findPendingImages() {
    return this.administrationService.findPendingImages();
  }

  @Patch('images/:id/approve')
  @HttpCode(HttpStatus.OK)
  async approvePropertyImage(
    @Req() request: AuthenticatedRequest,
    @Param('id') imageId: string,
  ) {
    return this.administrationService.approvePropertyImage(
      request.user.sub,
      imageId,
    );
  }

  @Patch('images/:id/reject')
  @HttpCode(HttpStatus.OK)
  async rejectPropertyImage(
    @Req() request: AuthenticatedRequest,
    @Param('id') imageId: string,
    @Body() dto: RejectPropertyImageDto,
  ) {
    return this.administrationService.rejectPropertyImage(
      request.user.sub,
      imageId,
      dto.comments,
    );
  }

  @Get('properties/:id/reviews')
  @HttpCode(HttpStatus.OK)
  async findPropertyReviewHistory(
    @Param('id') propertyId: string,
  ) {
    return this.administrationService.findPropertyReviewHistory(
      propertyId,
    );
  }

  @Get('inspection-requests')
  @HttpCode(HttpStatus.OK)
  async findInspectionRequests(
    @Query() dto: SearchInspectionRequestsDto,
  ) {
    return this.administrationService.findInspectionRequests(dto);
  }
  @Get('rental-deals')
  @HttpCode(HttpStatus.OK)
  async findRentalDeals(
    @Query() dto: SearchRentalDealsDto,
  ) {
    return this.administrationService.findRentalDeals(dto);
  }

  @Patch('rental-deals/:id/resolve-dispute')
  @HttpCode(HttpStatus.OK)
  async resolveRentalDispute(
    @Req() request: AuthenticatedRequest,
    @Param('id') dealId: string,
    @Body() dto: ResolveRentalDisputeDto,
  ) {
    return this.administrationService.resolveRentalDispute(
      request.user.sub,
      dealId,
      dto,
    );
  }}




