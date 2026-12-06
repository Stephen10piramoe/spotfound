import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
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
}