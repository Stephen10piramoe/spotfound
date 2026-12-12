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
import { TenantInspectionResponseDto } from './dto/tenant-inspection-response.dto';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import {
  InspectionRequestStatus,
  PropertyImageStatus,
  PropertyStatus,
} from '../generated/prisma/client';

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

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

    return this.prisma.inspectionRequest.create({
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

    const allowedStatuses = [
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

    return this.prisma.inspectionRequest.update({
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
        ![
          InspectionRequestStatus.REQUESTED,
          InspectionRequestStatus.ACCEPTED,
          InspectionRequestStatus.RESCHEDULE_PROPOSED,
        ].includes(request.status)
      ) {
        throw new BadRequestException(
          'This inspection request can no longer be cancelled.',
        );
      }

      return this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          status: InspectionRequestStatus.CANCELLED,
          proposedDateTime: null,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });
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
      return this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          preferredDateTime: request.proposedDateTime,
          proposedDateTime: null,
          status: InspectionRequestStatus.ACCEPTED,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });
    }

    if (dto.action === 'DECLINE_PROPOSAL') {
      return this.prisma.inspectionRequest.update({
        where: { id: requestId },
        data: {
          proposedDateTime: null,
          status: InspectionRequestStatus.REQUESTED,
          landlordResponse: null,
          tenantMessage: dto.tenantMessage?.trim() || request.tenantMessage,
        },
      });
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


