import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './database/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PropertiesModule } from './properties/properties.module';

@Module({
  imports: [PrismaModule, AuthModule, PropertiesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
