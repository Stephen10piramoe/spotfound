import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { LocationType } from '../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(type?: LocationType, parentId?: string, search?: string) {
    return this.prisma.location.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(parentId ? { parentId } : {}),
        ...(search?.trim()
          ? { name: { contains: search.trim() } }
          : {}),
      },
      take: search?.trim() ? 20 : undefined,
      select: {
        id: true,
        name: true,
        type: true,
        parentId: true,
        _count: {
          select: {
            children: true,
            properties: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findOne(id: string) {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: {
        parent: true,
        children: {
          orderBy: {
            name: 'asc',
          },
        },
      },
    });

    if (!location) {
      throw new NotFoundException('Location not found.');
    }

    return location;
  }

  async findHierarchy(id: string) {
    const location = await this.findOne(id);

    const hierarchy: {
      id: string;
      name: string;
      type: LocationType;
    }[] = [];

    let currentId: string | null = location.id;

    while (currentId) {
      const current: {
        id: string;
        name: string;
        type: LocationType;
        parentId: string | null;
      } | null = await this.prisma.location.findUnique({
        where: { id: currentId },
        select: {
          id: true,
          name: true,
          type: true,
          parentId: true,
        },
      });

      if (!current) {
        break;
      }

      hierarchy.unshift({
        id: current.id,
        name: current.name,
        type: current.type,
      });

      currentId = current.parentId;
    }

    return hierarchy;
  }
}

