import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

jest.mock('../../database/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  const mockJwtService = {
    verifyAsync: jest.fn(),
  };

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
  };

  let request: {
    headers: { authorization?: string };
    user?: {
      sub: string;
      email: string | null;
      roles: string[];
    };
  };

  const mockContext = {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  const activeUser = {
    id: 'user123',
    email: 'landlord@example.com',
    status: 'ACTIVE',
    roles: [
      { role: { name: 'LANDLORD' } },
      { role: { name: 'TENANT' } },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();

    guard = new JwtAuthGuard(
      mockJwtService as unknown as JwtService,
      mockPrismaService as never,
    );

    request = {
      headers: {
        authorization: 'Bearer valid-token',
      },
    };
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should reject a request without an authorization header', async () => {
    request.headers.authorization = undefined;

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
  });

  it('should reject an incorrectly formatted Bearer token', async () => {
    request.headers.authorization = 'Basic invalid-token';

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('should reject an invalid or expired token', async () => {
    mockJwtService.verifyAsync.mockRejectedValue(
      new Error('Token expired'),
    );

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow('Invalid or expired access token.');
  });

  it('should reject a token without a valid user ID', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({ sub: '' });

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow('Invalid access token.');
  });

  it('should reject a token with no user ID', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({});

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow('Invalid access token.');
  });

  it('should reject a user account that no longer exists', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user123',
    });

    mockPrismaService.user.findUnique.mockResolvedValue(null);

    await expect(
      guard.canActivate(mockContext),
    ).rejects.toThrow('User account no longer exists.');
  });

  it.each(['SUSPENDED', 'DEACTIVATED'])(
    'should reject an account with status %s',
    async (status) => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 'user123',
      });

      mockPrismaService.user.findUnique.mockResolvedValue({
        ...activeUser,
        status,
      });

      await expect(
        guard.canActivate(mockContext),
      ).rejects.toThrow(
        'This account is not currently permitted to access the platform.',
      );
    },
  );

  it('should allow an authorized user and load current roles from the database', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user123',
      roles: ['ADMINISTRATOR'],
    });

    mockPrismaService.user.findUnique.mockResolvedValue(activeUser);

    await expect(
      guard.canActivate(mockContext),
    ).resolves.toBe(true);

    expect(request.user).toEqual({
      sub: 'user123',
      email: 'landlord@example.com',
      roles: ['LANDLORD', 'TENANT'],
    });
  });

  it('should use the verified token user ID when querying the database', async () => {
    mockJwtService.verifyAsync.mockResolvedValue({
      sub: 'user123',
    });

    mockPrismaService.user.findUnique.mockResolvedValue(activeUser);

    await guard.canActivate(mockContext);

    expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user123' },
      }),
    );
  });
});

