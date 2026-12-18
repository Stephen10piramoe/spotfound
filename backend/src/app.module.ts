import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PropertiesModule } from './properties/properties.module';
import { AdministrationModule } from './administration/administration.module';
import { LocationsModule } from './locations/locations.module';
import { NotificationsModule } from './notifications/notifications.module';
import { GeocodingModule } from './geocoding/geocoding.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    PropertiesModule,
    AdministrationModule,
    LocationsModule,
    NotificationsModule,
    GeocodingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
