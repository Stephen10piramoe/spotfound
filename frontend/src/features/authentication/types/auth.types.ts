export type AccountStatus =
  | "PENDING"
  | "ACTIVE"
  | "SUSPENDED"
  | "DEACTIVATED";

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: AccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  roles: string[];
  createdAt?: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: AuthUser;
}

export interface AuthError {
  message: string | string[];
  statusCode?: number;
}