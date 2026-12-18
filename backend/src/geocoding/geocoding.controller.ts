import {
  BadRequestException,
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { GeocodingService } from './geocoding.service';

class GeocodeQueryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  query!: string;
}

@Controller('geocoding')
export class GeocodingController {
  constructor(
    private readonly geocodingService: GeocodingService,
  ) {}

  @Get()
  async search(@Query() params: GeocodeQueryDto) {
    if (!params.query?.trim()) {
      throw new BadRequestException(
        'A location search query is required.',
      );
    }

    return this.geocodingService.search(params.query);
  }
}
