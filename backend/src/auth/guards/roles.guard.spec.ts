import {
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Role } from '../roles/role.enum';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const mockReflector = {
    getAllAndOverride: jest.fn(),
  };

  let request: {
    user?: {
      sub: string;
      email: string | null;
      roles: string[];
    };
  };

  const mockContext = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  beforeEach(() => {
    jest.clearAllMocks();

    guard = new RolesGuard(
      mockReflector as unknown as Reflector,
    );

    request = {
      user: {
        sub: 'user123',
        email: 'user@example.com',
        roles: ['TENANT'],
      },
    };
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow access when no roles are required', () => {
    mockReflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('should allow access when the user has the required role', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      Role.TENANT,
    ]);

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('should reject a user who does not have the required role', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      Role.LANDLORD,
    ]);

    expect(() => guard.canActivate(mockContext)).toThrow(
      ForbiddenException,
    );
  });

  it('should reject a request without an authenticated user', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      Role.LANDLORD,
    ]);

    request.user = undefined;

    expect(() => guard.canActivate(mockContext)).toThrow(
      ForbiddenException,
    );
  });

  it('should allow access when the user has at least one of the required roles', () => {
    mockReflector.getAllAndOverride.mockReturnValue([
      Role.LANDLORD,
      Role.TENANT,
    ]);

    expect(guard.canActivate(mockContext)).toBe(true);
  });
});