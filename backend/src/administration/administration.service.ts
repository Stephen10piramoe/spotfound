import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PropertyImageStatus,
  PropertyReviewDecision,
  PropertyStatus,
} from '../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class AdministrationService {
  constructor(private readonly prisma: PrismaService) {}

  async findPendingProperties() {
    return this.prisma.property.findMany({
      where: {
        status: PropertyStatus.PENDING_REVIEW,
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
        createdAt: 'asc',
      },
    });
  }

  async approveProperty(
    administratorId: string,
    propertyId: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const property = await transaction.property.findUnique({
        where: {
          id: propertyId,
        },
      });

      if (!property) {
        throw new NotFoundException('Property not found.');
      }

      if (property.status !== PropertyStatus.PENDING_REVIEW) {
        throw new BadRequestException(
          'Only properties awaiting review can be approved.',
        );
      }

      const updatedProperty = await transaction.property.update({
        where: {
          id: propertyId,
        },
        data: {
          status: PropertyStatus.PUBLISHED,
          publishedAt: new Date(),
        },
        include: {
          location: true,
        },
      });

      await transaction.propertyReview.create({
        data: {
          propertyId,
          reviewerId: administratorId,
          decision: PropertyReviewDecision.APPROVED,
        },
      });

      return updatedProperty;
    });
  }

  async rejectProperty(
    administratorId: string,
    propertyId: string,
    comments: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const property = await transaction.property.findUnique({
        where: {
          id: propertyId,
        },
      });

      if (!property) {
        throw new NotFoundException('Property not found.');
      }

      if (property.status !== PropertyStatus.PENDING_REVIEW) {
        throw new BadRequestException(
          'Only properties awaiting review can be rejected.',
        );
      }

      const updatedProperty = await transaction.property.update({
        where: {
          id: propertyId,
        },
        data: {
          status: PropertyStatus.REJECTED,
        },
        include: {
          location: true,
        },
      });

      await transaction.propertyReview.create({
        data: {
          propertyId,
          reviewerId: administratorId,
          decision: PropertyReviewDecision.REJECTED,
          comments: comments.trim(),
        },
      });

      return updatedProperty;
    });
  }

  async findPendingImages() {
    return this.prisma.propertyImage.findMany({
      where: {
        status: PropertyImageStatus.PENDING,
      },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            status: true,
            landlordId: true,
          },
        },
        uploadedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async approvePropertyImage(
    administratorId: string,
    imageId: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const image = await transaction.propertyImage.findUnique({
        where: {
          id: imageId,
        },
      });

      if (!image) {
        throw new NotFoundException('Property image not found.');
      }

      if (image.status !== PropertyImageStatus.PENDING) {
        throw new BadRequestException(
          'Only pending images can be approved.',
        );
      }

      const existingPrimaryImage =
        await transaction.propertyImage.findFirst({
          where: {
            propertyId: image.propertyId,
            status: PropertyImageStatus.APPROVED,
            isPrimary: true,
          },
        });

      const updatedImage = await transaction.propertyImage.update({
        where: {
          id: imageId,
        },
        data: {
          status: PropertyImageStatus.APPROVED,
          isPrimary: !existingPrimaryImage,
        },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
      });

      await transaction.propertyImageReview.create({
        data: {
          propertyImageId: imageId,
          reviewerId: administratorId,
          decision: PropertyReviewDecision.APPROVED,
        },
      });

      return updatedImage;
    });
  }

  async rejectPropertyImage(
    administratorId: string,
    imageId: string,
    comments: string,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      const image = await transaction.propertyImage.findUnique({
        where: {
          id: imageId,
        },
      });

      if (!image) {
        throw new NotFoundException('Property image not found.');
      }

      if (image.status !== PropertyImageStatus.PENDING) {
        throw new BadRequestException(
          'Only pending images can be rejected.',
        );
      }

      const updatedImage = await transaction.propertyImage.update({
        where: {
          id: imageId,
        },
        data: {
          status: PropertyImageStatus.REJECTED,
        },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
        },
      });

      await transaction.propertyImageReview.create({
        data: {
          propertyImageId: imageId,
          reviewerId: administratorId,
          decision: PropertyReviewDecision.REJECTED,
          comments: comments.trim(),
        },
      });

      return updatedImage;
    });
  }

  async findPropertyReviewHistory(propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: {
        id: propertyId,
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Property not found.');
    }

    const reviews = await this.prisma.propertyReview.findMany({
      where: {
        propertyId,
      },
      include: {
        reviewer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: {
        reviewedAt: 'desc',
      },
    });

    return {
      property,
      reviews,
    };
  }

  async getDashboardStats() {
    const [
      totalUsers,
      landlords,
      tenants,
      totalProperties,
      draftProperties,
      pendingProperties,
      publishedProperties,
      rejectedProperties,
      rentedProperties,
      archivedProperties,
      pendingImages,
      propertyReviews,
      imageReviews,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({
        where: {
          roles: {
            some: {
              role: {
                name: 'LANDLORD',
              },
            },
          },
        },
      }),
      this.prisma.user.count({
        where: {
          roles: {
            some: {
              role: {
                name: 'TENANT',
              },
            },
          },
        },
      }),
      this.prisma.property.count(),
      this.prisma.property.count({
        where: { status: PropertyStatus.DRAFT },
      }),
      this.prisma.property.count({
        where: { status: PropertyStatus.PENDING_REVIEW },
      }),
      this.prisma.property.count({
        where: { status: PropertyStatus.PUBLISHED },
      }),
      this.prisma.property.count({
        where: { status: PropertyStatus.REJECTED },
      }),
      this.prisma.property.count({
        where: { status: PropertyStatus.RENTED },
      }),
      this.prisma.property.count({
        where: { status: PropertyStatus.ARCHIVED },
      }),
      this.prisma.propertyImage.count({
        where: { status: PropertyImageStatus.PENDING },
      }),
      this.prisma.propertyReview.count(),
      this.prisma.propertyImageReview.count(),
    ]);

    return {
      users: {
        total: totalUsers,
        landlords,
        tenants,
      },
      properties: {
        total: totalProperties,
        draft: draftProperties,
        pendingReview: pendingProperties,
        published: publishedProperties,
        rejected: rejectedProperties,
        rented: rentedProperties,
        archived: archivedProperties,
      },
      images: {
        pending: pendingImages,
      },
      moderation: {
        propertyReviews,
        imageReviews,
        totalReviews: propertyReviews + imageReviews,
      },
    };
  }
}

