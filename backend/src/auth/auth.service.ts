import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();
    const email = dto.email?.trim().toLowerCase() || null;
    const phone = dto.phone?.trim() || null;

    if (firstName.length < 2 || lastName.length < 2) {
      throw new BadRequestException(
        'First name and last name must contain at least two characters.',
      );
    }

    if (!email && !phone) {
      throw new BadRequestException(
        'Provide at least an email address or phone number.',
      );
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    try {
      return await this.prisma.$transaction(async (tx) => {
        const tenantRole = await tx.role.findUnique({
          where: { name: 'TENANT' },
          select: { id: true },
        });

        if (!tenantRole) {
          throw new InternalServerErrorException(
            'The default TENANT role has not been configured.',
          );
        }

        return tx.user.create({
          data: {
            firstName,
            lastName,
            email,
            phone,
            passwordHash,
            roles: {
              create: {
                role: {
                  connect: { id: tenantRole.id },
                },
              },
            },
          },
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
      });
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'An account with that email address or phone number already exists.',
        );
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const identifier = dto.identifier.trim();

    if (!identifier) {
      throw new UnauthorizedException('Invalid login credentials.');
    }

    const normalizedIdentifier = identifier.toLowerCase();

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedIdentifier },
          { phone: identifier },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        passwordHash: true,
        status: true,
        emailVerified: true,
        phoneVerified: true,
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
      throw new UnauthorizedException('Invalid login credentials.');
    }

    const passwordMatches = await argon2.verify(
      user.passwordHash,
      dto.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid login credentials.');
    }

    if (
      user.status === 'SUSPENDED' ||
      user.status === 'DEACTIVATED'
    ) {
      throw new UnauthorizedException(
        'This account is not currently permitted to log in.',
      );
    }

    const roles = user.roles.map((userRole) => userRole.role.name);

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      roles,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        status: user.status,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
        roles,
      },
    };
  }
  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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
      throw new UnauthorizedException('User account no longer exists.');
    }

    if (
      user.status === 'SUSPENDED' ||
      user.status === 'DEACTIVATED'
    ) {
      throw new UnauthorizedException(
        'This account is not currently permitted to access the platform.',
      );
    }

    return {
      ...user,
      roles: user.roles.map((userRole) => userRole.role.name),
    };
  }
}
