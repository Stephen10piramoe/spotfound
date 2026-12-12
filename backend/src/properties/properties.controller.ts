import {
  Body,
  Delete,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { PropertiesService } from './properties.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { SearchPropertiesDto } from './dto/search-properties.dto';
import { TenantInspectionResponseDto } from './dto/tenant-inspection-response.dto';
import { CreateInspectionRequestDto } from './dto/create-inspection-request.dto';
import { RespondInspectionRequestDto } from './dto/respond-inspection-request.dto';
import { CreateRentalDealDto } from './dto/create-rental-deal.dto';
import { ConfirmRentalDealDto } from './dto/confirm-rental-deal.dto';
import { UpdateRentalDealStatusDto } from './dto/update-rental-deal-status.dto';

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

@Controller('properties')
export class PropertiesController {
  constructor(
    private readonly propertiesService: PropertiesService,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async findPublishedProperties(
    @Query() query: SearchPropertiesDto,
  ) {
    return this.propertiesService.searchPublishedProperties(query);
  }

  @Get('my-properties')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async findMyProperties(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findMyProperties(
      request.user.sub,
    );
  }

  @Get('recently-viewed')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async findRecentlyViewed(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findRecentlyViewed(
      request.user.sub,
    );
  }

  @Post(':id/view')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async recordPropertyView(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.recordPropertyView(
      request.user.sub,
      propertyId,
    );
  }
  @Get('my-favourites')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async findMyFavourites(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findMyFavourites(
      request.user.sub,
    );
  }

  @Post(':id/favourite')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async addFavourite(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.addFavourite(
      request.user.sub,
      propertyId,
    );
  }

  @Delete(':id/favourite')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async removeFavourite(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.removeFavourite(
      request.user.sub,
      propertyId,
    );
  }

  @Post('inspection-requests/:requestId/rental-deal')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT, Role.LANDLORD)
  @HttpCode(HttpStatus.CREATED)
  async createRentalDeal(
    @Req() request: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body() dto: CreateRentalDealDto,
  ) {
    return this.propertiesService.createRentalDeal(
      request.user.sub,
      requestId,
      dto,
    );
  }

  @Get('rental-deals/tenant')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async findTenantRentalDeals(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findTenantRentalDeals(
      request.user.sub,
    );
  }

  @Get('rental-deals/landlord')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async findLandlordRentalDeals(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findLandlordRentalDeals(
      request.user.sub,
    );
  }

  @Patch('rental-deals/:dealId/confirm')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT, Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async confirmRentalDeal(
    @Req() request: AuthenticatedRequest,
    @Param('dealId') dealId: string,
    @Body() dto: ConfirmRentalDealDto,
  ) {
    return this.propertiesService.confirmRentalDeal(
      request.user.sub,
      dealId,
      dto,
    );
  }

  @Patch('rental-deals/:dealId/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT, Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async updateRentalDealStatus(
    @Req() request: AuthenticatedRequest,
    @Param('dealId') dealId: string,
    @Body() dto: UpdateRentalDealStatusDto,
  ) {
    return this.propertiesService.updateRentalDealStatus(
      request.user.sub,
      dealId,
      dto,
    );
  }
  @Post(':id/inspection-requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.CREATED)
  async createInspectionRequest(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
    @Body() dto: CreateInspectionRequestDto,
  ) {
    return this.propertiesService.createInspectionRequest(
      request.user.sub,
      propertyId,
      dto,
    );
  }

  @Get('inspection-requests/tenant')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async findMyInspectionRequests(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findMyInspectionRequests(
      request.user.sub,
    );
  }

  @Get('inspection-requests/landlord')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async findLandlordInspectionRequests(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findLandlordInspectionRequests(
      request.user.sub,
    );
  }

  @Patch('inspection-requests/:requestId/landlord-response')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async respondToInspectionRequest(
    @Req() request: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body() dto: RespondInspectionRequestDto,
  ) {
    return this.propertiesService.respondToInspectionRequest(
      request.user.sub,
      requestId,
      dto,
    );
  }
  @Patch('inspection-requests/:requestId/complete')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async completeInspectionRequest(
    @Req() request: AuthenticatedRequest,
    @Param('requestId') requestId: string,
  ) {
    return this.propertiesService.completeInspectionRequest(
      request.user.sub,
      requestId,
    );
  }
  @Patch('inspection-requests/:requestId/respond')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.TENANT)
  @HttpCode(HttpStatus.OK)
  async respondToProposedInspection(
    @Req() request: AuthenticatedRequest,
    @Param('requestId') requestId: string,
    @Body() dto: TenantInspectionResponseDto,
  ) {
    return this.propertiesService.respondToProposedInspection(
      request.user.sub,
      requestId,
      dto,
    );
  }
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findPublishedProperty(
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.findPublishedProperty(
      propertyId,
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.propertiesService.create(request.user.sub, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async update(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.propertiesService.update(
      request.user.sub,
      propertyId,
      dto,
    );
  }

  @Post(':id/images/signature')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async createPropertyImageUploadSignature(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.createPropertyImageUploadSignature(
      request.user.sub,
      propertyId,
    );
  }

  @Post(':id/images')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.CREATED)
  async registerPropertyImage(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
    @Body() dto: CreatePropertyImageDto,
  ) {
    return this.propertiesService.registerPropertyImage(
      request.user.sub,
      propertyId,
      dto,
    );
  }

  @Delete(':id/images/:imageId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async deletePropertyImage(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
    @Param('imageId') imageId: string,
  ) {
    return this.propertiesService.deletePropertyImage(
      request.user.sub,
      propertyId,
      imageId,
    );
  }
  @Post(':id/submit')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.LANDLORD)
  @HttpCode(HttpStatus.OK)
  async submitForReview(
    @Req() request: AuthenticatedRequest,
    @Param('id') propertyId: string,
  ) {
    return this.propertiesService.submitForReview(
      request.user.sub,
      propertyId,
    );
  }
}
