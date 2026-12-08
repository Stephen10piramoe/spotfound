import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../database/prisma.service';

interface JwtPayload {
  sub: string;
}

interface AuthenticatedRequest {
  method: string;
  url: string;
  headers: {
    authorization?: string;
  };
  user?: {
    sub: string;
    email: string | null;
    roles: string[];
  };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);

    console.log('[JWT AUTH DIAGNOSTIC]', {
      method: request.method,
      url: request.url,
      authorizationHeaderPresent: Boolean(authorization),
      bearerFormatMatched: Boolean(match),
    });

    if (!match) {
      throw new UnauthorizedException(
        'A valid Bearer access token is required.',
      );
    }

    let payload: JwtPayload;

    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(
        match[1],
      );
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token.',
      );
    }

    if (
      !payload ||
      typeof payload.sub !== 'string' ||
      !payload.sub.trim()
    ) {
      throw new UnauthorizedException('Invalid access token.');
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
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
      throw new UnauthorizedException(
        'User account no longer exists.',
      );
    }

    if (
      user.status === 'SUSPENDED' ||
      user.status === 'DEACTIVATED'
    ) {
      throw new UnauthorizedException(
        'This account is not currently permitted to access the platform.',
      );
    }

    request.user = {
      sub: user.id,
      email: user.email,
      roles: user.roles.map(
        (userRole) => userRole.role.name,
      ),
    };

    return true;
  }
}



