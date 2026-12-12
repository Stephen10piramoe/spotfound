import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { NotificationsService } from './notifications.service';
import { SearchNotificationsDto } from './dto/search-notifications.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest {
  user: {
    sub: string;
    email: string | null;
    roles: string[];
  };
}

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async findMyNotifications(
    @Req() request: AuthenticatedRequest,
    @Query() query: SearchNotificationsDto,
  ) {
    return this.notificationsService.findMyNotifications(
      request.user.sub,
      query,
    );
  }

  @Get('unread-count')
  @HttpCode(HttpStatus.OK)
  async getUnreadCount(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.notificationsService.getUnreadCount(
      request.user.sub,
    );
  }

  @Patch(':id/unread')
  @HttpCode(HttpStatus.OK)
  async markAsUnread(
    @Req() request: AuthenticatedRequest,
    @Param('id') notificationId: string,
  ) {
    return this.notificationsService.markAsUnread(
      request.user.sub,
      notificationId,
    );
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.OK)
  async markAllAsRead(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.notificationsService.markAllAsRead(
      request.user.sub,
    );
  }

  @Patch(':id/read')
  @HttpCode(HttpStatus.OK)
  async markAsRead(
    @Req() request: AuthenticatedRequest,
    @Param('id') notificationId: string,
  ) {
    return this.notificationsService.markAsRead(
      request.user.sub,
      notificationId,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteNotification(
    @Req() request: AuthenticatedRequest,
    @Param('id') notificationId: string,
  ) {
    return this.notificationsService.deleteNotification(
      request.user.sub,
      notificationId,
    );
  }
}
