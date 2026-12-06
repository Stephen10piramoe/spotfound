import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';
import { PrismaService } from '../database/prisma.service';

jest.mock('../database/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
  argon2id: 2,
}));

describe('AuthService', () => {
  let service: AuthService;

  const mockCreatedUser = {
    id: 'user123',
    firstName: 'Stephen',
    lastName: 'Piramoe',
    email: 'stephen@example.com',
    phone: '0700000000',
    status: 'PENDING',
    emailVerified: false,
    phoneVerified: false,
    createdAt: new Date('2026-12-06T00:00:00Z'),
    roles: [{ role: { name: 'TENANT' } }],
  };

  const mockLoginUser = {
    ...mockCreatedUser,
    passwordHash: 'argon2-hashed-password',
  };

  const mockTransaction = {
    role: {
      findUnique: jest.fn(),
    },
    user: {
      create: jest.fn(),
    },
  };

  const mockPrismaService = {
    $transaction: jest.fn(),
    user: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockPrismaService.$transaction.mockImplementation(
      async (
        callback: (tx: typeof mockTransaction) => Promise<unknown>,
      ) => callback(mockTransaction),
    );

    mockTransaction.role.findUnique.mockResolvedValue({ id: 2 });
    mockTransaction.user.create.mockResolvedValue(mockCreatedUser);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('register', () => {
    const registerDto = {
      firstName: 'Stephen',
      lastName: 'Piramoe',
      email: 'stephen@example.com',
      phone: '0700000000',
      password: 'StrongPassword123',
    };

    it('should register a user and assign the default TENANT role', async () => {
      jest.mocked(argon2.hash).mockResolvedValue('hashed-password');

      const result = await service.register(registerDto);

      expect(argon2.hash).toHaveBeenCalledWith(
        registerDto.password,
        { type: argon2.argon2id },
      );

      expect(mockTransaction.role.findUnique).toHaveBeenCalledWith({
        where: { name: 'TENANT' },
        select: { id: true },
      });

      expect(mockTransaction.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            firstName: 'Stephen',
            lastName: 'Piramoe',
            email: 'stephen@example.com',
            phone: '0700000000',
            passwordHash: 'hashed-password',
            roles: {
              create: {
                role: {
                  connect: { id: 2 },
                },
              },
            },
          }),
        }),
      );

      expect(result).toEqual(mockCreatedUser);
    });

    it('should trim names and normalize the email address', async () => {
      jest.mocked(argon2.hash).mockResolvedValue('hashed-password');

      await service.register({
        ...registerDto,
        firstName: '  Stephen  ',
        lastName: '  Piramoe  ',
        email: '  STEPHEN@EXAMPLE.COM  ',
        phone: ' 0700000000 ',
      });

      expect(mockTransaction.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            firstName: 'Stephen',
            lastName: 'Piramoe',
            email: 'stephen@example.com',
            phone: '0700000000',
          }),
        }),
      );
    });

    it('should reject registration without an email or phone number', async () => {
      await expect(
        service.register({
          ...registerDto,
          email: undefined,
          phone: undefined,
        }),
      ).rejects.toThrow(
        'Provide at least an email address or phone number.',
      );

      expect(argon2.hash).not.toHaveBeenCalled();
    });

    it('should reject a first name shorter than two characters', async () => {
      await expect(
        service.register({
          ...registerDto,
          firstName: ' S ',
        }),
      ).rejects.toThrow(
        'First name and last name must contain at least two characters.',
      );
    });

    it('should reject registration when the default TENANT role is missing', async () => {
      jest.mocked(argon2.hash).mockResolvedValue('hashed-password');
      mockTransaction.role.findUnique.mockResolvedValue(null);

      await expect(
        service.register(registerDto),
      ).rejects.toThrow(
        'The default TENANT role has not been configured.',
      );

      expect(mockTransaction.user.create).not.toHaveBeenCalled();
    });

    it('should reject duplicate accounts with a conflict error', async () => {
      jest.mocked(argon2.hash).mockResolvedValue('hashed-password');

      mockTransaction.user.create.mockRejectedValue({
        code: 'P2002',
      });

      await expect(
        service.register(registerDto),
      ).rejects.toThrow(
        'An account with that email address or phone number already exists.',
      );
    });
  });

  describe('login', () => {
    const loginDto = {
      identifier: 'stephen@example.com',
      password: 'StrongPassword123',
    };

    it('should log in a user with valid credentials', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(mockLoginUser);
      jest.mocked(argon2.verify).mockResolvedValue(true);
      mockJwtService.signAsync.mockResolvedValue('mock-access-token');

      const result = await service.login(loginDto);

      expect(mockPrismaService.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            OR: [
              { email: 'stephen@example.com' },
              { phone: 'stephen@example.com' },
            ],
          },
        }),
      );

      expect(argon2.verify).toHaveBeenCalledWith(
        'argon2-hashed-password',
        loginDto.password,
      );

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: 'user123',
        email: 'stephen@example.com',
        roles: ['TENANT'],
      });

      expect(result).toEqual(
        expect.objectContaining({
          accessToken: 'mock-access-token',
          tokenType: 'Bearer',
          expiresIn: 900,
          user: expect.objectContaining({
            id: 'user123',
            roles: ['TENANT'],
          }),
        }),
      );

      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('should reject an identifier that is empty', async () => {
      await expect(
        service.login({
          ...loginDto,
          identifier: '   ',
        }),
      ).rejects.toThrow('Invalid login credentials.');

      expect(mockPrismaService.user.findFirst).not.toHaveBeenCalled();
    });

    it('should reject an account that does not exist', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);

      await expect(
        service.login(loginDto),
      ).rejects.toThrow('Invalid login credentials.');

      expect(argon2.verify).not.toHaveBeenCalled();
    });

    it('should reject an incorrect password', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(mockLoginUser);
      jest.mocked(argon2.verify).mockResolvedValue(false);

      await expect(
        service.login(loginDto),
      ).rejects.toThrow('Invalid login credentials.');

      expect(mockJwtService.signAsync).not.toHaveBeenCalled();
    });

    it.each(['SUSPENDED', 'DEACTIVATED'])(
      'should reject a user with status %s',
      async (status) => {
        mockPrismaService.user.findFirst.mockResolvedValue({
          ...mockLoginUser,
          status,
        });

        jest.mocked(argon2.verify).mockResolvedValue(true);

        await expect(
          service.login(loginDto),
        ).rejects.toThrow(
          'This account is not currently permitted to log in.',
        );

        expect(mockJwtService.signAsync).not.toHaveBeenCalled();
      },
    );
  });

  describe('getProfile', () => {
    it('should return a user profile with role names', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(
        mockCreatedUser,
      );

      const result = await service.getProfile('user123');

      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'user123' },
        }),
      );

      expect(result).toEqual({
        ...mockCreatedUser,
        roles: ['TENANT'],
      });
    });

    it('should reject a user account that no longer exists', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.getProfile('missing-user'),
      ).rejects.toThrow('User account no longer exists.');
    });

    it.each(['SUSPENDED', 'DEACTIVATED'])(
      'should reject a profile belonging to a %s account',
      async (status) => {
        mockPrismaService.user.findUnique.mockResolvedValue({
          ...mockCreatedUser,
          status,
        });

        await expect(
          service.getProfile('user123'),
        ).rejects.toThrow(
          'This account is not currently permitted to access the platform.',
        );
      },
    );
  });
});
