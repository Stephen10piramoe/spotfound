import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  CommissionStatus,
  PropertyImageStatus,
  PropertyReviewDecision,
  PropertyStatus,
  RentalDealStatus,
  RentalDealResolution,
  InspectionRequestStatus,
} from '../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../generated/prisma/client';
import { SearchUsersDto } from './dto/search-users.dto';
import { UpdateCommissionSettingsDto } from './dto/update-commission-settings.dto';
import { SearchCommissionsDto } from './dto/search-commissions.dto';
import { MarkCommissionPaidDto } from './dto/mark-commission-paid.dto';
import { WaiveCommissionDto } from './dto/waive-commission.dto';
import { SearchRentalDealsDto } from './dto/search-rental-deals.dto';
import { ResolveRentalDisputeDto } from './dto/resolve-rental-dispute.dto';
import { SearchInspectionRequestsDto } from './dto/search-inspection-requests.dto';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class AdministrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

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


  async getCommissionSettings() {
    return this.prisma.commissionSettings.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        commissionRate: 0,
        isEnabled: false,
        currency: 'UGX',
        minimumCommission: 0,
        maximumCommission: null,
      },
      update: {},
      include: {
        updatedBy: {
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

  async updateCommissionSettings(
    administratorId: string,
    dto: UpdateCommissionSettingsDto,
  ) {
    const minimumCommission = dto.minimumCommission;
    const maximumCommission = dto.maximumCommission ?? null;

    if (
      maximumCommission !== null &&
      minimumCommission > maximumCommission
    ) {
      throw new BadRequestException(
        'Minimum commission cannot exceed maximum commission.',
      );
    }

    if (dto.isEnabled && dto.commissionRate <= 0) {
      throw new BadRequestException(
        'A commission rate greater than zero is required when commission collection is enabled.',
      );
    }

    return this.prisma.commissionSettings.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        commissionRate: dto.commissionRate,
        isEnabled: dto.isEnabled,
        currency: dto.currency ?? 'UGX',
        minimumCommission,
        maximumCommission,
        updatedById: administratorId,
      },
      update: {
        commissionRate: dto.commissionRate,
        isEnabled: dto.isEnabled,
        currency: dto.currency ?? 'UGX',
        minimumCommission,
        maximumCommission,
        updatedById: administratorId,
      },
      include: {
        updatedBy: {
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
  async findCommissionRecords(dto: SearchCommissionsDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const conditions: Prisma.CommissionRecordWhereInput[] = [];

    if (dto.status) {
      conditions.push({ status: dto.status });
    }

    if (dto.keyword?.trim()) {
      const keyword = dto.keyword.trim();

      conditions.push({
        OR: [
          { paymentReference: { contains: keyword } },
          {
            rentalDeal: {
              property: { title: { contains: keyword } },
            },
          },
          {
            rentalDeal: {
              tenant: {
                OR: [
                  { firstName: { contains: keyword } },
                  { lastName: { contains: keyword } },
                  { email: { contains: keyword } },
                ],
              },
            },
          },
          {
            rentalDeal: {
              landlord: {
                OR: [
                  { firstName: { contains: keyword } },
                  { lastName: { contains: keyword } },
                  { email: { contains: keyword } },
                ],
              },
            },
          },
        ],
      });
    }

    const where: Prisma.CommissionRecordWhereInput = {
      AND: conditions,
    };

    const [records, total] = await Promise.all([
      this.prisma.commissionRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          paidBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          waivedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          rentalDeal: {
            include: {
              property: {
                select: {
                  id: true,
                  title: true,
                  addressLine: true,
                  status: true,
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
              landlord: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.commissionRecord.count({ where }),
    ]);

    return {
      data: records,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async markCommissionPaid(
    administratorId: string,
    commissionId: string,
    dto: MarkCommissionPaidDto,
  ) {
    const existing = await this.prisma.commissionRecord.findUnique({
      where: { id: commissionId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Commission record not found.');
    }

    if (existing.status !== CommissionStatus.PENDING) {
      throw new BadRequestException(
        'Only pending commissions can be marked as paid.',
      );
    }

    const result = await this.prisma.commissionRecord.updateMany({
      where: {
        id: commissionId,
        status: CommissionStatus.PENDING,
      },
      data: {
        status: CommissionStatus.PAID,
        paymentReference: dto.paymentReference.trim(),
        paidAt: new Date(),
        paidById: administratorId,
        waivedAt: null,
        waivedById: null,
        waiverReason: null,
      },
    });

    if (result.count !== 1) {
      throw new BadRequestException(
        'This commission has already been processed. Refresh and try again.',
      );
    }

    const updatedCommission = await this.prisma.commissionRecord.findUnique({
      where: { id: commissionId },
      include: {
        paidBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        waivedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        rentalDeal: {
          include: {
            property: true,
            tenant: true,
            landlord: true,
          },
        },
      },
    });

    if (updatedCommission?.rentalDeal) {
      const recipients = [
        {
          userId: updatedCommission.rentalDeal.tenantId,
          link: '/tenant/rental-deals',
        },
        {
          userId: updatedCommission.rentalDeal.landlordId,
          link: '/landlord/rental-deals',
        },
      ];

      for (const recipient of recipients) {
        try {
          await this.notificationsService.createNotification({
            userId: recipient.userId,
            type: NotificationType.COMMISSION_UPDATE,
            title: 'Commission marked as paid',
            message: `The administrator has marked the commission as paid for ${updatedCommission.rentalDeal.property.title}. Commission: ${updatedCommission.currency} ${updatedCommission.commissionAmount}.`,
            link: recipient.link,
          });
        } catch (error) {
          console.error(
            `Failed to send commission notification to ${recipient.userId}:`,
            error,
          );
        }
      }
    }

    return updatedCommission;
  }

  async waiveCommission(
    administratorId: string,
    commissionId: string,
    dto: WaiveCommissionDto,
  ) {
    const existing = await this.prisma.commissionRecord.findUnique({
      where: { id: commissionId },
      select: { id: true, status: true },
    });

    if (!existing) {
      throw new NotFoundException('Commission record not found.');
    }

    if (existing.status !== CommissionStatus.PENDING) {
      throw new BadRequestException(
        'Only pending commissions can be waived.',
      );
    }

    const result = await this.prisma.commissionRecord.updateMany({
      where: {
        id: commissionId,
        status: CommissionStatus.PENDING,
      },
      data: {
        status: CommissionStatus.WAIVED,
        waivedAt: new Date(),
        waivedById: administratorId,
        waiverReason: dto.reason.trim(),
        paymentReference: null,
        paidAt: null,
        paidById: null,
      },
    });

    if (result.count !== 1) {
      throw new BadRequestException(
        'This commission has already been processed. Refresh and try again.',
      );
    }

    const updatedCommission = await this.prisma.commissionRecord.findUnique({
      where: { id: commissionId },
      include: {
        paidBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        waivedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        rentalDeal: {
          include: {
            property: true,
            tenant: true,
            landlord: true,
          },
        },
      },
    });

    if (updatedCommission?.rentalDeal) {
      const recipients = [
        {
          userId: updatedCommission.rentalDeal.tenantId,
          link: '/tenant/rental-deals',
        },
        {
          userId: updatedCommission.rentalDeal.landlordId,
          link: '/landlord/rental-deals',
        },
      ];

      for (const recipient of recipients) {
        try {
          await this.notificationsService.createNotification({
            userId: recipient.userId,
            type: NotificationType.COMMISSION_UPDATE,
            title: 'Commission waived',
            message: `The administrator has waived the commission for ${updatedCommission.rentalDeal.property.title}. Commission: ${updatedCommission.currency} ${updatedCommission.commissionAmount}.`,
            link: recipient.link,
          });
        } catch (error) {
          console.error(
            `Failed to send commission notification to ${recipient.userId}:`,
            error,
          );
        }
      }
    }

    return updatedCommission;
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

  async findRentalDeals(dto: SearchRentalDealsDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const conditions: Prisma.RentalDealWhereInput[] = [];

    if (dto.status) {
      conditions.push({ status: dto.status });
    }

    if (dto.keyword?.trim()) {
      const keyword = dto.keyword.trim();

      conditions.push({
        OR: [
          { id: { contains: keyword } },
          { property: { title: { contains: keyword } } },
          { property: { addressLine: { contains: keyword } } },
          { tenant: { firstName: { contains: keyword } } },
          { tenant: { lastName: { contains: keyword } } },
          { tenant: { email: { contains: keyword } } },
          { tenant: { phone: { contains: keyword } } },
          { landlord: { firstName: { contains: keyword } } },
          { landlord: { lastName: { contains: keyword } } },
          { landlord: { email: { contains: keyword } } },
          { landlord: { phone: { contains: keyword } } },
        ],
      });
    }

    const where: Prisma.RentalDealWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};

    const [data, total] = await Promise.all([
      this.prisma.rentalDeal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
            orderBy: { createdAt: 'desc' },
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
      }),
      this.prisma.rentalDeal.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async resolveRentalDispute(
    administratorId: string,
    dealId: string,
    dto: ResolveRentalDisputeDto,
  ) {
    const existingDeal = await this.prisma.rentalDeal.findUnique({
      where: { id: dealId },
      select: {
        id: true,
        status: true,
        disputeResolvedAt: true,
      },
    });

    if (!existingDeal) {
      throw new NotFoundException('Rental deal not found.');
    }

    if (
      existingDeal.status !== RentalDealStatus.DISPUTED ||
      existingDeal.disputeResolvedAt
    ) {
      throw new BadRequestException(
        'Only unresolved disputed rental deals can be resolved.',
      );
    }

    const reason = dto.reason.trim();

    const resolvedDeal = await this.prisma.$transaction(async (tx) => {
      const update = await tx.rentalDeal.updateMany({
        where: {
          id: dealId,
          status: RentalDealStatus.DISPUTED,
          disputeResolvedAt: null,
        },
        data: {
          status: RentalDealStatus.RESOLVED,
          disputeResolution: dto.resolution,
          disputeResolutionReason: reason,
          disputeResolvedAt: new Date(),
          disputeResolvedById: administratorId,
        },
      });

      if (update.count !== 1) {
        throw new BadRequestException(
          'This dispute has already been resolved or its status has changed. Refresh and try again.',
        );
      }

      await tx.rentalDealHistory.create({
        data: {
          rentalDealId: dealId,
          actorId: administratorId,
          previousStatus: RentalDealStatus.DISPUTED,
          newStatus: RentalDealStatus.RESOLVED,
          action: 'DISPUTE_RESOLVED',
          description: `Resolution: ${dto.resolution}. Reason: ${reason}`,
        },
      });

      return tx.rentalDeal.findUnique({
        where: { id: dealId },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              addressLine: true,
              status: true,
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
          landlord: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
          disputeResolvedBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          history: {
            orderBy: { createdAt: 'desc' },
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
    });

    if (resolvedDeal) {
      const resolutionLabel =
        dto.resolution === 'UPHOLD_DEAL'
          ? 'the rental agreement has been upheld'
          : 'the rental agreement has been cancelled';

      const message =
        `The administrator has resolved the dispute concerning ${resolvedDeal.property.title}: ${resolutionLabel}. Decision: ${reason}`;

      for (const userId of [
        resolvedDeal.tenantId,
        resolvedDeal.landlordId,
      ]) {
        try {
          await this.notificationsService.createNotification({
            userId,
            type: NotificationType.RENTAL_DEAL_RESOLUTION,
            title: 'Rental dispute resolved',
            message,
            link: userId === resolvedDeal.tenantId
              ? '/tenant/rental-deals'
              : '/landlord/rental-deals',
          });
        } catch (error) {
          console.error(
            `Failed to notify user ${userId} about rental dispute resolution:`,
            error,
          );
        }
      }
    }

    return resolvedDeal;
  }
  async findInspectionRequests(dto: SearchInspectionRequestsDto) {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 20;
    const skip = (page - 1) * limit;

    const conditions: Prisma.InspectionRequestWhereInput[] = [];

    if (dto.status) {
      conditions.push({ status: dto.status });
    }

    if (dto.keyword?.trim()) {
      const keyword = dto.keyword.trim();

      conditions.push({
        OR: [
          { id: { contains: keyword } },
          {
            property: {
              is: {
                OR: [
                  { title: { contains: keyword } },
                  { addressLine: { contains: keyword } },
                ],
              },
            },
          },
          {
            tenant: {
              is: {
                OR: [
                  { firstName: { contains: keyword } },
                  { lastName: { contains: keyword } },
                  { email: { contains: keyword } },
                  { phone: { contains: keyword } },
                ],
              },
            },
          },
          {
            landlord: {
              is: {
                OR: [
                  { firstName: { contains: keyword } },
                  { lastName: { contains: keyword } },
                  { email: { contains: keyword } },
                  { phone: { contains: keyword } },
                ],
              },
            },
          },
        ],
      });
    }

    const where: Prisma.InspectionRequestWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};

    const [data, total] = await Promise.all([
      this.prisma.inspectionRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          landlord: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
          rentalDeal: {
            select: {
              id: true,
              status: true,
              rentalAmount: true,
              currency: true,
              rentalPeriod: true,
            },
          },
        },
      }),
      this.prisma.inspectionRequest.count({ where }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}


