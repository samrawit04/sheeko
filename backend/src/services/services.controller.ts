import { Controller, Get, Query, BadRequestException } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ServicesService } from './services.service.js';

@Public()
@Controller('api/services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get()
  async getServices(@Query('lat') lat?: string, @Query('lng') lng?: string) {
    if (!lat || !lng) {
      throw new BadRequestException('Missing lat or lng query parameters');
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
      throw new BadRequestException('Invalid lat or lng: must be valid numbers');
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      throw new BadRequestException('Invalid coordinates: lat must be [-90, 90], lng must be [-180, 180]');
    }

    return this.services.getServices(latitude, longitude);
  }
}
