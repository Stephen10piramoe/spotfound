import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdministrationController } from './administration.controller';
import { AdministrationService } from './administration.service';

@Module({
  imports: [AuthModule, NotificationsModule],
  controllers: [AdministrationController],
  providers: [AdministrationService],
})
export class AdministrationModule {}