import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PropertiesService } from './properties.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.LANDLORD)
export class PropertiesController {
  constructor(
    private readonly propertiesService: PropertiesService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.propertiesService.create(request.user.sub, dto);
  }

  @Get('my-properties')
  @HttpCode(HttpStatus.OK)
  async findMyProperties(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findMyProperties(
      request.user.sub,
    );
  }

  @Patch(':id')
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

  @Post(':id/submit')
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
