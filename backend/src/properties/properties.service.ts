import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(landlordId: string, dto: CreatePropertyDto) {
    const location = await this.prisma.location.findUnique({
      where: {
        id: dto.locationId,
      },
    });

    if (!location) {
      throw new NotFoundException(
        'The selected property location does not exist.',
      );
    }

    return this.prisma.property.create({
      data: {
        landlordId,
        locationId: dto.locationId,
        title: dto.title.trim(),
        description: dto.description.trim(),
        propertyType: dto.propertyType,
        rentalAmount: dto.rentalAmount,
        rentalPeriod: dto.rentalPeriod,
        bedrooms: dto.bedrooms,
        bathrooms: dto.bathrooms,
        toilets: dto.toilets,
        furnished: dto.furnished,
        areaSqm: dto.areaSqm,
        addressLine: dto.addressLine?.trim(),
        availableFrom: dto.availableFrom
          ? new Date(dto.availableFrom)
          : undefined,
        status: 'DRAFT',
      },
      include: {
        location: true,
      },
    });
  }


  async findPublishedProperties() {
    return this.prisma.property.findMany({
      where: {
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        title: true,
        description: true,
        propertyType: true,
        rentalAmount: true,
        currency: true,
        rentalPeriod: true,
        bedrooms: true,
        bathrooms: true,
        toilets: true,
        furnished: true,
        areaSqm: true,
        addressLine: true,
        latitude: true,
        longitude: true,
        availableFrom: true,
        publishedAt: true,
        createdAt: true,
        location: {
          select: {
            id: true,
            name: true,
            type: true,
            parentId: true,
          },
        },
        images: {
          select: {
            id: true,
            imageUrl: true,
            altText: true,
            displayOrder: true,
            isPrimary: true,
          },
          orderBy: {
            displayOrder: 'asc',
          },
        },
        amenities: {
          select: {
            amenity: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
      orderBy: {
        publishedAt: 'desc',
      },
      take: 20,
    });
  }

  async findPublishedProperty(propertyId: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id: propertyId,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
        title: true,
        description: true,
        propertyType: true,
        rentalAmount: true,
        currency: true,
        rentalPeriod: true,
        bedrooms: true,
        bathrooms: true,
        toilets: true,
        furnished: true,
        areaSqm: true,
        addressLine: true,
        latitude: true,
        longitude: true,
        availableFrom: true,
        publishedAt: true,
        createdAt: true,
        location: {
          select: {
            id: true,
            name: true,
            type: true,
            parentId: true,
          },
        },
        images: {
          select: {
            id: true,
            imageUrl: true,
            altText: true,
            displayOrder: true,
            isPrimary: true,
          },
          orderBy: {
            displayOrder: 'asc',
          },
        },
        amenities: {
          select: {
            amenity: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
          },
        },
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found.');
    }

    return property;
  }
  async findMyProperties(landlordId: string) {
    return this.prisma.property.findMany({
      where: {
        landlordId,
      },
      include: {
        location: true,
        images: {
          orderBy: {
            displayOrder: 'asc',
          },
        },
        amenities: {
          include: {
            amenity: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async update(
    landlordId: string,
    propertyId: string,
    dto: UpdatePropertyDto,
  ) {
    const property = await this.prisma.property.findUnique({
      where: {
        id: propertyId,
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    if (property.landlordId !== landlordId) {
      throw new ForbiddenException(
        'You cannot update a property that does not belong to you.',
      );
    }

    if (!['DRAFT', 'REJECTED'].includes(property.status)) {
      throw new BadRequestException(
        'Only draft or rejected properties can be edited.',
      );
    }

    if (dto.locationId) {
      const location = await this.prisma.location.findUnique({
        where: {
          id: dto.locationId,
        },
      });

      if (!location) {
        throw new NotFoundException(
          'The selected property location does not exist.',
        );
      }
    }

    const {
      title,
      description,
      propertyType,
      locationId,
      rentalAmount,
      rentalPeriod,
      bedrooms,
      bathrooms,
      toilets,
      furnished,
      areaSqm,
      addressLine,
      availableFrom,
    } = dto;

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'Provide at least one property field to update.',
      );
    }

    return this.prisma.property.update({
      where: {
        id: propertyId,
      },
      data: {
        title: title?.trim(),
        description: description?.trim(),
        propertyType,
        locationId,
        rentalAmount,
        rentalPeriod,
        bedrooms,
        bathrooms,
        toilets,
        furnished,
        areaSqm,
        addressLine: addressLine?.trim(),
        availableFrom:
          availableFrom === undefined
            ? undefined
            : availableFrom
              ? new Date(availableFrom)
              : null,
      },
      include: {
        location: true,
      },
    });
  }

  async submitForReview(landlordId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: {
        id: propertyId,
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    if (property.landlordId !== landlordId) {
      throw new ForbiddenException(
        'You cannot submit a property that does not belong to you.',
      );
    }

    if (!['DRAFT', 'REJECTED'].includes(property.status)) {
      throw new BadRequestException(
        'Only draft or rejected properties can be submitted for review.',
      );
    }

    if (
      !property.title.trim() ||
      !property.description.trim() ||
      Number(property.rentalAmount) <= 0 ||
      !property.locationId
    ) {
      throw new BadRequestException(
        'Complete the required property information before submission.',
      );
    }

    return this.prisma.property.update({
      where: {
        id: propertyId,
      },
      data: {
        status: 'PENDING_REVIEW',
      },
      include: {
        location: true,
      },
    });
  }
}