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
} from '@nestjs/common';
import { AdministrationService } from './administration.service';
import { RejectPropertyDto } from './dto/reject-property.dto';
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

  @Get('properties/:id/reviews')
  @HttpCode(HttpStatus.OK)
  async findPropertyReviewHistory(
    @Param('id') propertyId: string,
  ) {
    return this.administrationService.findPropertyReviewHistory(
      propertyId,
    );
  }
}