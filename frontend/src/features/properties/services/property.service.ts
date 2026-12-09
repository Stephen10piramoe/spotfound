import type {
  CreatePropertyInput,
  Property,
  PropertySearchParams,
  PropertySearchResponse,
} from "../types/property.types";

const API_BASE_URL = "/api/properties";

export class PropertyApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "PropertyApiError";
  }
}

async function handleResponse<T>(
  response: Response,
): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);

    const message =
      error?.message ??
      `Property request failed: ${response.status}`;

    throw new PropertyApiError(
      Array.isArray(message) ? message.join(", ") : message,
      response.status,
    );
  }

  return response.json() as Promise<T>;
}

export async function searchProperties(
  filters: PropertySearchParams = {},
): Promise<PropertySearchResponse> {
  const params = new URLSearchParams();

  if (filters.keyword?.trim()) {
    params.set("keyword", filters.keyword.trim());
  }

  if (filters.locationId) {
    params.set("locationId", filters.locationId);
  }

  if (filters.propertyType) {
    params.set("propertyType", filters.propertyType);
  }

  if (filters.minRent !== undefined) {
    params.set("minRent", String(filters.minRent));
  }

  if (filters.maxRent !== undefined) {
    params.set("maxRent", String(filters.maxRent));
  }

  if (filters.rentalPeriod) {
    params.set("rentalPeriod", filters.rentalPeriod);
  }

  if (filters.minBedrooms !== undefined) {
    params.set("minBedrooms", String(filters.minBedrooms));
  }

  if (filters.furnished !== undefined) {
    params.set("furnished", String(filters.furnished));
  }

  params.set("page", String(filters.page ?? 1));
  params.set("limit", String(filters.limit ?? 10));

  const response = await fetch(
    `${API_BASE_URL}?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<PropertySearchResponse>(response);
}

export async function createProperty(
  input: CreatePropertyInput,
): Promise<Property> {
  const response = await fetch(API_BASE_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  return handleResponse<Property>(response);
}