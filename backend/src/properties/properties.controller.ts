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
