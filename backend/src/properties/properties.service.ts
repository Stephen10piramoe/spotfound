import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { SearchPropertiesDto } from './dto/search-properties.dto';
import { CreatePropertyImageDto } from './dto/create-property-image.dto';
import { CreateInspectionRequestDto } from './dto/create-inspection-request.dto';
import { RespondInspectionRequestDto } from './dto/respond-inspection-request.dto';
import { TenantInspectionResponseDto } from './dto/tenant-inspection-response.dto';
import { CreateRentalDealDto } from './dto/create-rental-deal.dto';
import { ConfirmRentalDealDto } from './dto/confirm-rental-deal.dto';
import { UpdateRentalDealStatusDto } from './dto/update-rental-deal-status.dto';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  InspectionRequestStatus,
  NotificationType,
  PropertyImageStatus,
  PropertyStatus,
} from '../generated/prisma/client';

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly notificationsService: NotificationsService,
  ) {}

  private async createNotificationSafely(input: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    link?: string;
  }) {
    try {
      await this.notificationsService.createNotification(input);
    } catch (error) {
      console.error('Failed to create in-app notification:', error);
    }
  }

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
        latitude: dto.latitude,
        longitude: dto.longitude,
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
          where: {
            status: PropertyImageStatus.APPROVED,
          },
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

  async searchPublishedProperties(dto: SearchPropertiesDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;
    const skip = (page - 1) * limit;

    if (
      dto.minRent !== undefined &&
      dto.maxRent !== undefined &&
      dto.minRent > dto.maxRent
    ) {
      throw new BadRequestException(
        'Minimum rent cannot exceed maximum rent.',
      );
    }

    let locationIds: string[] | undefined;

    if (dto.locationId) {
      const selectedLocation = await this.prisma.location.findUnique({
        where: {
          id: dto.locationId,
        },
        select: {
          id: true,
        },
      });

      if (!selectedLocation) {
        throw new NotFoundException('Location not found.');
      }

      locationIds = [];
      let currentLevelIds = [selectedLocation.id];

      while (currentLevelIds.length > 0) {
        locationIds.push(...currentLevelIds);

        const children = await this.prisma.location.findMany({
          where: {
            parentId: {
              in: currentLevelIds,
            },
          },
          select: {
            id: true,
          },
        });

        currentLevelIds = children.map((child) => child.id);
      }
    }

    const where = {
      status: 'PUBLISHED' as const,
      ...(dto.keyword
        ? {
            OR: [
              {
                title: {
                  contains: dto.keyword.trim(),
                },
              },
              {
                description: {
                  contains: dto.keyword.trim(),
                },
              },
            ],
          }
        : {}),
      ...(locationIds ? { locationId: { in: locationIds } } : {}),
      ...(dto.propertyType ? { propertyType: dto.propertyType } : {}),
      ...(dto.rentalPeriod ? { rentalPeriod: dto.rentalPeriod } : {}),
      ...(dto.minBedrooms !== undefined
        ? { bedrooms: { gte: dto.minBedrooms } }
        : {}),
      ...(dto.furnished !== undefined
        ? { furnished: dto.furnished === 'true' }
        : {}),
      ...(dto.minRent !== undefined || dto.maxRent !== undefined
        ? {
            rentalAmount: {
              ...(dto.minRent !== undefined ? { gte: dto.minRent } : {}),
              ...(dto.maxRent !== undefined ? { lte: dto.maxRent } : {}),
            },
          }
        : {}),
    };

    const hasLatitude = dto.latitude !== undefined;
    const hasLongitude = dto.longitude !== undefined;

    if (hasLatitude !== hasLongitude) {
      throw new BadRequestException(
        'Latitude and longitude must be provided together.',
      );
    }

    if (hasLatitude && hasLongitude) {
      const centerLatitude = dto.latitude!;
      const centerLongitude = dto.longitude!;
      const radiusKm = dto.radiusKm ?? 10;
      const earthRadiusKm = 6371;

      const latitudeDelta = (radiusKm / earthRadiusKm) * (180 / Math.PI);
      const longitudeDelta =
        latitudeDelta / Math.max(Math.cos(centerLatitude * Math.PI / 180), 0.000001);

      const geographicWhere = {
        ...where,
        latitude: {
          not: null,
          gte: Math.max(-90, centerLatitude - latitudeDelta),
          lte: Math.min(90, centerLatitude + latitudeDelta),
        },
        longitude: {
          not: null,
          gte: Math.max(-180, centerLongitude - longitudeDelta),
          lte: Math.min(180, centerLongitude + longitudeDelta),
        },
      };

      const candidates = await this.prisma.property.findMany({
        where: geographicWhere,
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
            where: {
              status: PropertyImageStatus.APPROVED,
            },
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
        orderBy:
          dto.sortBy === 'OLDEST'
            ? { publishedAt: 'asc' }
            : dto.sortBy === 'PRICE_LOW_TO_HIGH'
              ? { rentalAmount: 'asc' }
              : dto.sortBy === 'PRICE_HIGH_TO_LOW'
                ? { rentalAmount: 'desc' }
                : { publishedAt: 'desc' },
      });

      const nearbyProperties = candidates
        .map((property) => {
          const propertyLatitude = Number(property.latitude);
          const propertyLongitude = Number(property.longitude);

          const toRadians = (degrees: number) => degrees * Math.PI / 180;
          const latitudeDifference = toRadians(
            propertyLatitude - centerLatitude,
          );
          const longitudeDifference = toRadians(
            propertyLongitude - centerLongitude,
          );

          const haversine =
            Math.sin(latitudeDifference / 2) ** 2 +
            Math.cos(toRadians(centerLatitude)) *
              Math.cos(toRadians(propertyLatitude)) *
              Math.sin(longitudeDifference / 2) ** 2;

          const distanceKm =
            2 *
            earthRadiusKm *
            Math.asin(Math.sqrt(Math.min(1, haversine)));

          return {
            ...property,
            distanceKm: Number(distanceKm.toFixed(2)),
          };
        })
        .filter((property) => property.distanceKm <= radiusKm);

      const total = nearbyProperties.length;
      const paginatedProperties = nearbyProperties.slice(skip, skip + limit);

      return {
        data: paginatedProperties,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    }

    const [properties, total] = await this.prisma.$transaction([
      this.prisma.property.findMany({
        where,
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
            where: {
              status: PropertyImageStatus.APPROVED,
            },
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
        orderBy:
          dto.sortBy === 'OLDEST'
            ? { publishedAt: 'asc' }
            : dto.sortBy === 'PRICE_LOW_TO_HIGH'
              ? { rentalAmount: 'asc' }
              : dto.sortBy === 'PRICE_HIGH_TO_LOW'
                ? { rentalAmount: 'desc' }
                : { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.property.count({ where }),
    ]);

    return {
      data: properties,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async recordPropertyView(userId: string, propertyId: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id: propertyId,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found.');
    }

    await this.prisma.propertyView.upsert({
      where: {
        userId_propertyId: {
          userId,
          propertyId,
        },
      },
      create: {
        userId,
        propertyId,
        viewedAt: new Date(),
      },
      update: {
        viewedAt: new Date(),
      },
    });

    return {
      message: 'Property view recorded.',
      propertyId,
    };
  }

  async findRecentlyViewed(userId: string) {
    const views = await this.prisma.propertyView.findMany({
      where: {
        userId,
        property: {
          status: 'PUBLISHED',
        },
      },
      orderBy: {
        viewedAt: 'desc',
      },
      take: 20,
      select: {
        viewedAt: true,
        property: {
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
              where: {
                status: PropertyImageStatus.APPROVED,
              },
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
        },
      },
    });

    return views.map((view) => ({
      ...view.property,
      viewedAt: view.viewedAt,
    }));
  }
  async addFavourite(userId: string, propertyId: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id: propertyId,
        status: 'PUBLISHED',
      },
      select: {
        id: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found.');
    }

    await this.prisma.propertyFavourite.upsert({
      where: {
        userId_propertyId: {
          userId,
          propertyId,
        },
      },
      create: {
        userId,
        propertyId,
      },
      update: {},
    });

    return {
      message: 'Property added to favourites.',
      propertyId,
    };
  }

  async removeFavourite(userId: string, propertyId: string) {
    const result = await this.prisma.propertyFavourite.deleteMany({
      where: {
        userId,
        propertyId,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Favourite property not found.');
    }

    return {
      message: 'Property removed from favourites.',
      propertyId,
    };
  }

  async findMyFavourites(userId: string) {
    const favourites = await this.prisma.propertyFavourite.findMany({
      where: {
        userId,
        property: {
          status: 'PUBLISHED',
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        createdAt: true,
        property: {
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
              where: {
                status: PropertyImageStatus.APPROVED,
              },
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
        },
      },
    });

    return favourites.map((favourite) => ({
      ...favourite.property,
      favouritedAt: favourite.createdAt,
    }));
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
          where: {
            status: PropertyImageStatus.APPROVED,
          },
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
          include: {
            reviews: {
              orderBy: {
                reviewedAt: 'desc',
              },
              take: 1,
            },
          },
        },
        amenities: {
          include: {
            amenity: true,
          },
        },
        reviews: {
          orderBy: {
            reviewedAt: 'desc',
          },
          take: 1,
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
      latitude,
      longitude,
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
        latitude,
        longitude,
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

  private async getPropertyForImageUpload(
    landlordId: string,
    propertyId: string,
  ) {
    const property = await this.prisma.property.findUnique({
      where: {
        id: propertyId,
      },
      select: {
        id: true,
        landlordId: true,
        status: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    if (property.landlordId !== landlordId) {
      throw new ForbiddenException(
        'You cannot manage images for a property that does not belong to you.',
      );
    }

    if (
      property.status !== PropertyStatus.DRAFT &&
      property.status !== PropertyStatus.REJECTED
    ) {
      throw new BadRequestException(
        'Images can only be uploaded to draft or rejected properties. Published properties cannot be changed directly.',
      );
    }

    return property;
  }

  async createPropertyImageUploadSignature(
    landlordId: string,
    propertyId: string,
  ) {
    await this.getPropertyForImageUpload(landlordId, propertyId);

    return this.cloudinaryService.createPropertyImageUploadSignature(
      propertyId,
    );
  }

  async registerPropertyImage(
    landlordId: string,
    propertyId: string,
    dto: CreatePropertyImageDto,
  ) {
    const property = await this.getPropertyForImageUpload(
      landlordId,
      propertyId,
    );

    const imageCount = await this.prisma.propertyImage.count({
      where: {
        propertyId,
      },
    });

    if (imageCount >= 10) {
      throw new BadRequestException(
        'A property cannot have more than 10 images.',
      );
    }

    const verifiedImage =
      await this.cloudinaryService.verifyPropertyImage(
        propertyId,
        dto.publicId,
      );

    return this.prisma.propertyImage.create({
      data: {
        propertyId,
        uploadedById: landlordId,
        imageUrl: verifiedImage.imageUrl,
        storageKey: verifiedImage.publicId,
        altText: dto.altText?.trim(),
        displayOrder: imageCount,
        isPrimary: false,
        status: PropertyImageStatus.PENDING,
      },
    });
  }
  async deletePropertyImage(
    landlordId: string,
    propertyId: string,
    imageId: string,
  ) {
    await this.getPropertyForImageUpload(landlordId, propertyId);

    const image = await this.prisma.propertyImage.findFirst({
      where: {
        id: imageId,
        propertyId,
      },
      include: {
        reviews: {
          select: {
            id: true,
          },
        },
      },
    });

    if (!image) {
      throw new NotFoundException('Property image not found.');
    }

    if (image.status !== PropertyImageStatus.PENDING) {
      throw new BadRequestException(
        'Only pending images without administrator review can be removed.',
      );
    }

    if (image.reviews.length > 0) {
      throw new BadRequestException(
        'An image with administrator review history cannot be removed.',
      );
    }

    if (!image.storageKey) {
      throw new BadRequestException(
        'This image cannot be safely removed because its storage identifier is missing.',
      );
    }

    await this.cloudinaryService.deletePropertyImage(image.storageKey);

    await this.prisma.propertyImage.delete({
      where: {
        id: imageId,
      },
    });

    return {
      message: 'Property image removed successfully.',
      imageId,
    };
  }
  async createInspectionRequest(
    tenantId: string,
    propertyId: string,
    dto: CreateInspectionRequestDto,
  ) {
    const property = await this.prisma.property.findFirst({
      where: {
        id: propertyId,
        status: PropertyStatus.PUBLISHED,
      },
      select: {
        id: true,
        landlordId: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Published property not found.');
    }

    if (property.landlordId === tenantId) {
      throw new ForbiddenException(
        'You cannot request an inspection for your own property.',
      );
    }

    const preferredDateTime = new Date(dto.preferredDateTime);

    if (preferredDateTime <= new Date()) {
      throw new BadRequestException(
        'The preferred inspection date must be in the future.',
      );
    }

    const existingRequest =
      await this.prisma.inspectionRequest.findFirst({
        where: {
          tenantId,
          propertyId,
          status: {
            in: [
              InspectionRequestStatus.REQUESTED,
              InspectionRequestStatus.ACCEPTED,
              InspectionRequestStatus.RESCHEDULE_PROPOSED,
            ],
          },
        },
      });

    if (existingRequest) {
      throw new BadRequestException(
        'You already have an active inspection request for this property.',
      );
    }

    const createdRequest = await this.prisma.inspectionRequest.create({
      data: {
        propertyId,
        tenantId,
        landlordId: property.landlordId,
        preferredDateTime,
        tenantMessage: dto.tenantMessage?.trim() || null,
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            addressLine: true,
          },
        },
        landlord: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    await this.createNotificationSafely({
      userId: property.landlordId,
      type: NotificationType.INSPECTION_REQUEST,
      title: 'New inspection request',
      message: `A tenant has requested to inspect ${createdRequest.property.title}.`,
      link: '/landlord/inspection-requests',
    });

    return createdRequest;
  }

  async findMyInspectionRequests(tenantId: string) {
    return this.prisma.inspectionRequest.findMany({
      where: {
        tenantId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
            rentalAmount: true,
            currency: true,
            rentalPeriod: true,
            addressLine: true,
            location: true,
            images: {
              where: {
                status: PropertyImageStatus.APPROVED,
              },
              orderBy: {
                displayOrder: 'asc',
              },
              take: 1,
            },
          },
        },
        landlord: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  async findLandlordInspectionRequests(landlordId: string) {
    return this.prisma.inspectionRequest.findMany({
      where: {
        landlordId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            propertyType: true,
            addressLine: true,
            location: true,
          },
        },
        tenant: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
  }

  async respondToInspectionRequest(
    landlordId: string,
    requestId: string,
    dto: RespondInspectionRequestDto,
  ) {
    const request =
      await this.prisma.inspectionRequest.findUnique({
        where: {
          id: requestId,
        },
      });

    if (!request) {
      throw new NotFoundException(
        'Inspection request not found.',
      );
    }

    if (request.landlordId !== landlordId) {
      throw new ForbiddenException(
        'You cannot respond to an inspection request for another landlord.',
      );
    }

    if (request.status !== InspectionRequestStatus.REQUESTED) {
      throw new BadRequestException(
        'Only inspection requests awaiting a response can be updated.',
      );
    }

    const allowedStatuses: InspectionRequestStatus[] = [
      InspectionRequestStatus.ACCEPTED,
      InspectionRequestStatus.DECLINED,
      InspectionRequestStatus.RESCHEDULE_PROPOSED,
    ];

    if (!allowedStatuses.includes(dto.status)) {
      throw new BadRequestException(
        'Invalid landlord inspection response.',
      );
    }

    let proposedDateTime: Date | null = null;

    if (dto.status === InspectionRequestStatus.RESCHEDULE_PROPOSED) {
      if (!dto.proposedDateTime) {
        throw new BadRequestException(
          'A proposed date and time are required when rescheduling.',
        );
      }

      proposedDateTime = new Date(dto.proposedDateTime);

      if (proposedDateTime <= new Date()) {
        throw new BadRequestException(
          'The proposed inspection date must be in the future.',
        );
      }
    } else if (dto.proposedDateTime) {
      throw new BadRequestException(
        'A proposed date is only allowed when rescheduling.',
      );
    }

    const updatedRequest = await this.prisma.inspectionRequest.update({
      where: {
        id: requestId,
      },
      data: {
        status: dto.status,
        proposedDateTime,
        landlordResponse: dto.landlordResponse?.trim() || null,
        respondedAt: new Date(),
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
          },
        },
        tenant: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    const isReschedule =
      dto.status === InspectionRequestStatus.RESCHEDULE_PROPOSED;

    await this.createNotificationSafely({
      userId: request.tenantId,
      type: isReschedule
        ? NotificationType.INSPECTION_RESCHEDULE
        : NotificationType.INSPECTION_RESPONSE,
      title: isReschedule
        ? 'New inspection date proposed'
        : 'Inspection request updated',
      message: isReschedule
        ? `The landlord has proposed a new inspection date for ${updatedRequest.property.title}.`
        : `The landlord has ${dto.status.toLowerCase()} your inspection request for ${updatedRequest.property.title}.`,
      link: '/tenant/inspection-requests',
    });

    return updatedRequest;
  }

  async createRentalDeal(actorId: string, inspectionRequestId: string, dto: CreateRentalDealDto) {
    const inspection = await this.prisma.inspectionRequest.findUnique({
      where: { id: inspectionRequestId },
      include: {
        property: {
          select: {
            id: true,
            landlordId: true,
            status: true,
            currency: true,
          },
        },
      },
    });

    if (!inspection) {
      throw new NotFoundException('Inspection request not found.');
    }

    if (inspection.tenantId !== actorId && inspection.landlordId !== actorId) {
      throw new ForbiddenException('You are not a party to this inspection request.');
    }

    if (inspection.status !== InspectionRequestStatus.COMPLETED) {
      throw new BadRequestException('A rental deal can only be created after the inspection is completed.');
    }

    if (inspection.property.status !== PropertyStatus.PUBLISHED) {
      throw new BadRequestException('This property is no longer available for rental.');
    }

    const existingDeal = await this.prisma.rentalDeal.findUnique({
      where: { inspectionRequestId },
    });

    if (existingDeal) {
      throw new BadRequestException('A rental deal already exists for this inspection.');
    }

    const activeDeal = await this.prisma.rentalDeal.findFirst({
      where: {
        propertyId: inspection.propertyId,
        status: {
          in: ['PENDING_CONFIRMATION', 'CONFIRMED'],
        },
      },
    });

    if (activeDeal) {
      throw new BadRequestException('Another active rental deal already exists for this property.');
    }

    const createdDeal = await this.prisma.$transaction(async (tx) => {
      const deal = await tx.rentalDeal.create({
        data: {
          propertyId: inspection.propertyId,
          inspectionRequestId: inspection.id,
          tenantId: inspection.tenantId,
          landlordId: inspection.landlordId,
          agreedRentalAmount: dto.agreedRentalAmount,
          currency: inspection.property.currency,
          rentalPeriod: dto.rentalPeriod,
          status: 'PENDING_CONFIRMATION',
        },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              addressLine: true,
            },
          },
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          landlord: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      await tx.rentalDealHistory.create({
        data: {
          rentalDealId: deal.id,
          actorId,
          previousStatus: null,
          newStatus: 'PENDING_CONFIRMATION',
          action: 'DEAL_CREATED',
          description: 'Rental agreement proposed for confirmation by both parties.',
        },
      });

      return deal;
    });

    const recipientId =
      actorId === createdDeal.tenantId
        ? createdDeal.landlordId
        : createdDeal.tenantId;

    await this.createNotificationSafely({
      userId: recipientId,
      type: NotificationType.RENTAL_DEAL,
      title: 'New rental agreement',
      message: `A rental agreement has been proposed for ${createdDeal.property.title}. Both parties need to confirm it.`,
      link: actorId === createdDeal.tenantId
        ? '/landlord/rental-deals'
        : '/tenant/rental-deals',
    });

    return createdDeal;
  }

  async confirmRentalDeal(
    actorId: string,
    dealId: string,
    dto: ConfirmRentalDealDto,
  ) {
    const existingDeal = await this.prisma.rentalDeal.findUnique({
      where: { id: dealId },
    });

    if (!existingDeal) {
      throw new NotFoundException('Rental deal not found.');
    }

    const isTenant = existingDeal.tenantId === actorId;
    const isLandlord = existingDeal.landlordId === actorId;

    if (!isTenant && !isLandlord) {
      throw new ForbiddenException('You are not a party to this rental deal.');
    }

    if (existingDeal.status !== 'PENDING_CONFIRMATION') {
      throw new BadRequestException('This rental deal is no longer awaiting confirmation.');
    }

    const updatedDeal = await this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const confirmationUpdate = await tx.rentalDeal.updateMany({
        where: {
          id: dealId,
          status: 'PENDING_CONFIRMATION',
          ...(isTenant
            ? { tenantConfirmedAt: null }
            : { landlordConfirmedAt: null }),
        },
        data: isTenant
          ? { tenantConfirmedAt: now }
          : { landlordConfirmedAt: now },
      });

      if (confirmationUpdate.count !== 1) {
        throw new BadRequestException('You have already confirmed this rental deal, or it is no longer awaiting confirmation.');
      }

      const deal = await tx.rentalDeal.findUnique({
        where: { id: dealId },
      });

      if (!deal) {
        throw new NotFoundException('Rental deal not found.');
      }

      const bothConfirmed = Boolean(
        deal.tenantConfirmedAt && deal.landlordConfirmedAt,
      );

      let finalized = false;

      if (bothConfirmed) {
        const finalization = await tx.rentalDeal.updateMany({
          where: {
            id: dealId,
            status: 'PENDING_CONFIRMATION',
            tenantConfirmedAt: { not: null },
            landlordConfirmedAt: { not: null },
          },
          data: {
            status: 'CONFIRMED',
            confirmedAt: now,
          },
        });

        finalized = finalization.count === 1;

        if (finalized) {
          const propertyUpdate = await tx.property.updateMany({
            where: {
              id: deal.propertyId,
              status: 'PUBLISHED',
            },
            data: {
              status: 'RENTED',
            },
          });

          if (propertyUpdate.count !== 1) {
            throw new BadRequestException(
              'The property is no longer available. The rental deal could not be finalized.',
            );
          }

          const settings = await tx.commissionSettings.findUnique({
            where: { id: 'default' },
          });

          if (settings?.isEnabled && Number(settings.commissionRate) > 0) {
            const rentalAmount = Number(deal.agreedRentalAmount);
            const rate = Number(settings.commissionRate);

            let commissionAmount = Math.round(
              rentalAmount * rate / 100 * 100,
            ) / 100;

            commissionAmount = Math.max(
              commissionAmount,
              Number(settings.minimumCommission),
            );

            if (settings.maximumCommission !== null) {
              commissionAmount = Math.min(
                commissionAmount,
                Number(settings.maximumCommission),
              );
            }

            await tx.commissionRecord.create({
              data: {
                rentalDealId: deal.id,
                rentalAmount: deal.agreedRentalAmount,
                commissionRate: settings.commissionRate,
                commissionAmount,
                currency: deal.currency,
                status: 'PENDING',
              },
            });
          }
        }
      }

      await tx.rentalDealHistory.create({
        data: {
          rentalDealId: deal.id,
          actorId,
          previousStatus: 'PENDING_CONFIRMATION',
          newStatus: finalized ? 'CONFIRMED' : 'PENDING_CONFIRMATION',
          action: finalized ? 'DEAL_CONFIRMED' : 'PARTY_CONFIRMED',
          description: finalized
            ? 'Both parties confirmed the rental agreement. The property is now marked as rented.'
            : dto.confirmationMessage?.trim() ||
              (isTenant
                ? 'The tenant confirmed the rental agreement.'
                : 'The landlord confirmed the rental agreement.'),
        },
      });

      return tx.rentalDeal.findUnique({
        where: { id: deal.id },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          landlord: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          commission: true,
        },
      });
    });

    const recipientId = isTenant
      ? existingDeal.landlordId
      : existingDeal.tenantId;

    if (updatedDeal) {
      await this.createNotificationSafely({
        userId: recipientId,
        type: NotificationType.RENTAL_DEAL_STATUS,
        title: updatedDeal.status === 'CONFIRMED'
          ? 'Rental agreement confirmed'
          : 'Rental agreement confirmation received',
        message: updatedDeal.status === 'CONFIRMED'
          ? `Both parties have confirmed the rental agreement for ${updatedDeal.property.title}.`
          : `The other party has confirmed the rental agreement for ${updatedDeal.property.title}. Your confirmation is still required.`,
        link: isTenant
          ? '/landlord/rental-deals'
          : '/tenant/rental-deals',
      });
    }

    return updatedDeal;
  }


  async findTenantRentalDeals(tenantId: string) {
    return this.prisma.rentalDeal.findMany({
      where: {
        tenantId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            addressLine: true,
            status: true,
            rentalAmount: true,
            currency: true,
            rentalPeriod: true,
          },
        },
        landlord: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        inspectionRequest: {
          select: {
            id: true,
            preferredDateTime: true,
            status: true,
          },
        },
        commission: true,
        disputeResolvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        history: {
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            actor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
  }

  async findLandlordRentalDeals(landlordId: string) {
    return this.prisma.rentalDeal.findMany({
      where: {
        landlordId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            addressLine: true,
            status: true,
            rentalAmount: true,
            currency: true,
            rentalPeriod: true,
          },
        },
        tenant: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        inspectionRequest: {
          select: {
            id: true,
            preferredDateTime: true,
            status: true,
          },
        },
        commission: true,
        disputeResolvedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        history: {
          orderBy: {
            createdAt: 'desc',
          },
          include: {
            actor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        },
      },
    });
  }
  async updateRentalDealStatus(
    actorId: string,
    dealId: string,
    dto: UpdateRentalDealStatusDto,
  ) {
    const existingDeal = await this.prisma.rentalDeal.findUnique({
      where: { id: dealId },
    });

    if (!existingDeal) {
      throw new NotFoundException('Rental deal not found.');
    }

    if (
      existingDeal.tenantId !== actorId &&
      existingDeal.landlordId !== actorId
    ) {
      throw new ForbiddenException('You are not a party to this rental deal.');
    }

    const previousStatus = existingDeal.status;

    if (dto.status === 'CANCELLED') {
      if (previousStatus !== 'PENDING_CONFIRMATION') {
        throw new BadRequestException(
          'Only rental deals awaiting confirmation can be cancelled.',
        );
      }
    }

    if (dto.status === 'DISPUTED') {
      if (!['PENDING_CONFIRMATION', 'CONFIRMED'].includes(previousStatus)) {
        throw new BadRequestException(
          'This rental deal cannot be disputed in its current status.',
        );
      }
    }

    const updatedDeal = await this.prisma.$transaction(async (tx) => {
      const update = await tx.rentalDeal.updateMany({
        where: {
          id: dealId,
          status: previousStatus,
        },
        data: dto.status === 'CANCELLED'
          ? {
              status: 'CANCELLED',
              cancellationReason: dto.reason.trim(),
            }
          : {
              status: 'DISPUTED',
              disputeReason: dto.reason.trim(),
            },
      });

      if (update.count !== 1) {
        throw new BadRequestException(
          'The rental deal status has changed. Refresh and try again.',
        );
      }

      await tx.rentalDealHistory.create({
        data: {
          rentalDealId: dealId,
          actorId,
          previousStatus,
          newStatus: dto.status,
          action: dto.status === 'CANCELLED'
            ? 'DEAL_CANCELLED'
            : 'DEAL_DISPUTED',
          description: dto.reason.trim(),
        },
      });

      return tx.rentalDeal.findUnique({
        where: { id: dealId },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
          tenant: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          landlord: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          commission: true,
        },
      });
    });

    const recipientId =
      actorId === existingDeal.tenantId
        ? existingDeal.landlordId
        : existingDeal.tenantId;

    await this.createNotificationSafely({
      userId: recipientId,
      type: dto.status === 'DISPUTED'
        ? NotificationType.RENTAL_DEAL_DISPUTE
        : NotificationType.RENTAL_DEAL_STATUS,
      title: dto.status === 'DISPUTED'
        ? 'Rental agreement disputed'
        : 'Rental agreement cancelled',
      message: dto.status === 'DISPUTED'
        ? 'The other party has raised a dispute concerning the rental agreement.'
        : 'The other party has cancelled the rental agreement.',
      link: actorId === existingDeal.tenantId
        ? '/landlord/rental-deals'
        : '/tenant/rental-deals',
    });

    return updatedDeal;
  }
  async completeInspectionRequest(
    landlordId: string,
    requestId: string,
  ) {
    const request = await this.prisma.inspectionRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException(
        'Inspection request not found.',
      );
    }

    if (request.landlordId !== landlordId) {
      throw new ForbiddenException(
        'You cannot complete an inspection request belonging to another landlord.',
      );
    }

    if (request.status !== InspectionRequestStatus.ACCEPTED) {
      throw new BadRequestException(
        'Only accepted inspection requests can be marked as completed.',
      );
    }

    const completedRequest = await this.prisma.inspectionRequest.update({
      where: { id: requestId },
      data: {
        status: InspectionRequestStatus.COMPLETED,
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
          },
        },
        tenant: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    await this.createNotificationSafely({
      userId: request.tenantId,
      type: NotificationType.INSPECTION_RESPONSE,
      title: 'Inspection marked as completed',
      message: `The landlord has marked the inspection for ${completedRequest.property.title} as completed.`,
      link: '/tenant/inspection-requests',
    });

    return completedRequest;
  }
  async respondToProposedInspection(
    tenantId: string,
    requestId: string,
    dto: TenantInspectionResponseDto,
  ) {
    const request = await this.prisma.inspectionRequest.findUnique({
      where: { id: requestId },
    });

    if (!request) {
      throw new NotFoundException('Inspection request not found.');
    }

    if (request.tenantId !== tenantId) {
      throw new ForbiddenException(
        'You cannot modify another tenant inspection request.',
      );
    }

    if (dto.action === 'CANCEL') {
      if (
        !([InspectionRequestStatus.REQUESTED, InspectionRequestStatus.ACCEPTED, InspectionRequestStatus.RESCHEDULE_PROPOSED] as InspectionRequestStatus[]).includes(request.status)
      ) {
        throw new BadRequestException(
          'This inspection request can no longer be cancelled.',
        );
      }

      const updatedRequest = await this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          status: InspectionRequestStatus.CANCELLED,
          proposedDateTime: null,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });

      await this.createNotificationSafely({
        userId: request.landlordId,
        type: NotificationType.INSPECTION_RESPONSE,
        title: 'Inspection request cancelled',
        message: 'The tenant has cancelled an inspection request.',
        link: '/landlord/inspection-requests',
      });

      return updatedRequest;
    }

    if (
      request.status !== InspectionRequestStatus.RESCHEDULE_PROPOSED
    ) {
      throw new BadRequestException(
        'There is no proposed alternative date awaiting your response.',
      );
    }

    if (!request.proposedDateTime) {
      throw new BadRequestException(
        'The proposed inspection date is missing.',
      );
    }

    if (dto.action === 'ACCEPT_PROPOSAL') {
      const updatedRequest = await this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          preferredDateTime: request.proposedDateTime,
          proposedDateTime: null,
          status: InspectionRequestStatus.ACCEPTED,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });

      await this.createNotificationSafely({
        userId: request.landlordId,
        type: NotificationType.INSPECTION_RESPONSE,
        title: 'Proposed inspection date accepted',
        message: 'The tenant has accepted your proposed inspection date.',
        link: '/landlord/inspection-requests',
      });

      return updatedRequest;
    }

    if (dto.action === 'DECLINE_PROPOSAL') {
      const updatedRequest = await this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          proposedDateTime: null,
          status: InspectionRequestStatus.REQUESTED,
          landlordResponse: null,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });

      await this.createNotificationSafely({
        userId: request.landlordId,
        type: NotificationType.INSPECTION_RESPONSE,
        title: 'Proposed inspection date declined',
        message: 'The tenant has declined your proposed inspection date.',
        link: '/landlord/inspection-requests',
      });

      return updatedRequest;
    }

    throw new BadRequestException('Invalid tenant inspection response.');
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

    const eligibleImageCount = await this.prisma.propertyImage.count({
      where: {
        propertyId,
        status: {
          in: [
            PropertyImageStatus.PENDING,
            PropertyImageStatus.APPROVED,
          ],
        },
      },
    });

    if (eligibleImageCount === 0) {
      throw new BadRequestException(
        'Upload at least one property photo before submitting for review.',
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










