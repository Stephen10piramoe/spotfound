import {
  Controller,
  Get,
  Param,
  Query,
  ParseEnumPipe,
  ParseIntPipe,
} from '@nestjs/common';
import { LocationType } from '../generated/prisma/client';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(
    private readonly locationsService: LocationsService,
  ) {}

  @Get()
  async findAll(
    @Query('type', new ParseEnumPipe(LocationType, { optional: true }))
    type?: LocationType,
    @Query('parentId') parentId?: string,
    @Query('search') search?: string,
  ) {
    return this.locationsService.findAll(type, parentId, search);
  }

  @Get(':id/hierarchy')
  async findHierarchy(@Param('id') id: string) {
    return this.locationsService.findHierarchy(id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.locationsService.findOne(id);
  }
}

