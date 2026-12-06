import type {
  AuthUser,
  LoginRequest,
  RegisterRequest,
} from "../types/auth.types";

const API_BASE_URL = "/api/auth";

export interface SessionLoginResponse {
  user: AuthUser;
  expiresIn: number;
}

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

async function handleResponse<T>(
  response: Response,
): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);

    const message =
      error?.message ??
      `Authentication request failed: ${response.status}`;

    throw new AuthApiError(
      Array.isArray(message) ? message.join(", ") : message,
      response.status,
    );
  }

  return response.json() as Promise<T>;
}

export async function registerUser(
  data: RegisterRequest,
): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(data),
    credentials: "same-origin",
  });

  return handleResponse<AuthUser>(response);
}

export async function loginUser(
  data: LoginRequest,
): Promise<SessionLoginResponse> {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(data),
    credentials: "same-origin",
  });

  return handleResponse<SessionLoginResponse>(response);
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/me`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    credentials: "same-origin",
    cache: "no-store",
  });

  return handleResponse<AuthUser>(response);
}

export async function logoutUser(): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/logout`, {
    method: "POST",
    headers: {
      Accept: "application/json",
    },
    credentials: "same-origin",
  });

  await handleResponse<{ message: string }>(response);
}