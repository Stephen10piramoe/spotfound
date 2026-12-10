import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  PropertyImageStatus,
  PropertyReviewDecision,
  PropertyStatus,
} from '../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SearchUsersDto } from './dto/search-users.dto';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class AdministrationService {
  constructor(private readonly prisma: PrismaService) {}

  async findUsers(dto: SearchUsersDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const conditions: Prisma.UserWhereInput[] = [];

    if (dto.keyword?.trim()) {
      const keyword = dto.keyword.trim();

      conditions.push({
        OR: [
          { firstName: { contains: keyword } },
          { lastName: { contains: keyword } },
          { email: { contains: keyword } },
          { phone: { contains: keyword } },
        ],
      });
    }

    if (dto.status) {
      conditions.push({
        status: dto.status,
      });
    }

    if (dto.role) {
      conditions.push({
        roles: {
          some: {
            role: {
              name: dto.role,
            },
          },
        },
      });
    }

    const where: Prisma.UserWhereInput = {
      AND: conditions,
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          status: true,
          emailVerified: true,
          phoneVerified: true,
          createdAt: true,
          updatedAt: true,
          roles: {
            select: {
              assignedAt: true,
              role: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async updateAccountStatus(
    administratorId: string,
    userId: string,
    newStatus: AccountStatus,
    reason?: string,
  ) {
    const normalizedReason = reason?.trim();

    if (
      newStatus !== AccountStatus.ACTIVE &&
      newStatus !== AccountStatus.SUSPENDED
    ) {
      throw new BadRequestException(
        'The requested account status cannot be assigned directly.',
      );
    }

    if (
      newStatus === AccountStatus.SUSPENDED &&
      (!normalizedReason || normalizedReason.length < 10)
    ) {
      throw new BadRequestException(
        'A suspension reason of at least 10 characters is required.',
      );
    }

    return this.prisma.$transaction(
      async (transaction) => {
        const user = await transaction.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            status: true,
            roles: {
              select: {
                role: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        });

        if (!user) {
          throw new NotFoundException('User not found.');
        }

        if (
          administratorId === userId &&
          newStatus === AccountStatus.SUSPENDED
        ) {
          throw new BadRequestException(
            'You cannot suspend your own administrator account.',
          );
        }

        const isAdministrator = user.roles.some(
          (userRole) => userRole.role.name === 'ADMINISTRATOR',
        );

        const isValidTransition =
          (user.status === AccountStatus.PENDING &&
            newStatus === AccountStatus.ACTIVE) ||
          (user.status === AccountStatus.ACTIVE &&
            newStatus === AccountStatus.SUSPENDED) ||
          (user.status === AccountStatus.SUSPENDED &&
            newStatus === AccountStatus.ACTIVE);

        if (!isValidTransition) {
          throw new BadRequestException(
            `Account status cannot be changed from ${user.status} to ${newStatus}.`,
          );
        }

        if (
          isAdministrator &&
          user.status === AccountStatus.ACTIVE &&
          newStatus === AccountStatus.SUSPENDED
        ) {
          const activeAdministrators =
            await transaction.user.count({
              where: {
                status: AccountStatus.ACTIVE,
                roles: {
                  some: {
                    role: {
                      name: 'ADMINISTRATOR',
                    },
                  },
                },
              },
            });

          if (activeAdministrators <= 1) {
            throw new BadRequestException(
              'The last active administrator cannot be suspended.',
            );
          }
        }

        const updatedUser = await transaction.user.update({
          where: { id: userId },
          data: { status: newStatus },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            status: true,
            updatedAt: true,
          },
        });

        await transaction.accountStatusHistory.create({
          data: {
            userId,
            administratorId,
            previousStatus: user.status,
            newStatus,
            reason: normalizedReason ?? null,
          },
        });

        return updatedUser;
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }
  async findAccountStatusHistory(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found.');
    }

    return this.prisma.accountStatusHistory.findMany({
      where: { userId },
      orderBy: { changedAt: 'desc' },
      select: {
        id: true,
        previousStatus: true,
        newStatus: true,
        reason: true,
        changedAt: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        administrator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }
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

      const approvedImageCount = await transaction.propertyImage.count({
        where: {
          propertyId,
          status: PropertyImageStatus.APPROVED,
        },
      });

      const pendingImageCount = await transaction.propertyImage.count({
        where: {
          propertyId,
          status: PropertyImageStatus.PENDING,
        },
      });

      if (approvedImageCount === 0) {
        throw new BadRequestException(
          'Approve at least one property photo before approving this property.',
        );
      }

      if (pendingImageCount > 0) {
        throw new BadRequestException(
          'Review all pending property photos before approving this property.',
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




