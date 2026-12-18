import type {
  CloudinaryUploadSignature,
  CreatePropertyInput,
  Property,
  PropertyImage,
  PropertySearchParams,
  PropertySearchResponse,
  CreateInspectionRequestInput,
  InspectionRequest,
  RespondToInspectionRequestInput,
  TenantInspectionResponseInput,
  CreateRentalDealInput,
  ConfirmRentalDealInput,
  UpdateRentalDealStatusInput,
  RentalDeal,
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

  
  if (filters.latitude !== undefined) {
    params.set("latitude", String(filters.latitude));
  }

  if (filters.longitude !== undefined) {
    params.set("longitude", String(filters.longitude));
  }

  if (filters.radiusKm !== undefined) {
    params.set("radiusKm", String(filters.radiusKm));
  }

  if (filters.sortBy) {
    params.set("sortBy", filters.sortBy);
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

export async function updateProperty(
  propertyId: string,
  input: Partial<CreatePropertyInput>,
): Promise<Property> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<Property>(response);
}
export async function createImageUploadSignature(
  propertyId: string,
): Promise<CloudinaryUploadSignature> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/images/signature`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<CloudinaryUploadSignature>(response);
}

interface CloudinaryUploadResponse {
  public_id: string;
  secure_url: string;
}

export async function uploadImageToCloudinary(
  file: File,
  signature: CloudinaryUploadSignature,
): Promise<{ publicId: string; imageUrl: string }> {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("api_key", signature.apiKey);
  formData.append("timestamp", String(signature.timestamp));
  formData.append("public_id", signature.publicId);
  formData.append("signature", signature.signature);

  const response = await fetch(signature.uploadUrl, {
    method: "POST",
    body: formData,
  });

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.error?.message ?? "Cloudinary image upload failed.",
    );
  }

  const uploadResult = result as CloudinaryUploadResponse;

  if (
    uploadResult.public_id !== signature.publicId ||
    !uploadResult.secure_url?.startsWith("https://")
  ) {
    throw new Error(
      "Cloudinary returned an unexpected image response.",
    );
  }

  return {
    publicId: uploadResult.public_id,
    imageUrl: uploadResult.secure_url,
  };
}

export async function registerPropertyImage(
  propertyId: string,
  publicId: string,
  altText?: string,
): Promise<PropertyImage> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/images`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        publicId,
        ...(altText?.trim() ? { altText: altText.trim() } : {}),
      }),
      cache: "no-store",
    },
  );

  return handleResponse<PropertyImage>(response);
}
export async function submitPropertyForReview(
  propertyId: string,
): Promise<Property> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/submit`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<Property>(response);
}

export async function getMyProperties(): Promise<Property[]> {
  const response = await fetch(`${API_BASE_URL}/my-properties`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<Property[]>(response);
}
export async function deletePropertyImage(
  propertyId: string,
  imageId: string,
): Promise<{ message: string; imageId: string }> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/images/${encodeURIComponent(imageId)}`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<{ message: string; imageId: string }>(response);
}


export async function getMyFavourites(): Promise<Property[]> {
  const response = await fetch(`${API_BASE_URL}/my-favourites`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<Property[]>(response);
}

export async function addFavourite(
  propertyId: string,
): Promise<{ message: string; propertyId: string }> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/favourite`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<{ message: string; propertyId: string }>(response);
}

export async function removeFavourite(
  propertyId: string,
): Promise<{ message: string; propertyId: string }> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/favourite`,
    {
      method: "DELETE",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<{ message: string; propertyId: string }>(response);
}
export async function getRecentlyViewed(): Promise<Property[]> {
  const response = await fetch(`${API_BASE_URL}/recently-viewed`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<Property[]>(response);
}

export async function recordPropertyView(
  propertyId: string,
): Promise<{ message: string; propertyId: string }> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/view`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<{ message: string; propertyId: string }>(response);
}

export async function createInspectionRequest(
  propertyId: string,
  input: CreateInspectionRequestInput,
): Promise<InspectionRequest> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(propertyId)}/inspection-requests`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest>(response);
}

export async function getMyInspectionRequests(): Promise<InspectionRequest[]> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/tenant`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest[]>(response);
}

export async function getLandlordInspectionRequests(): Promise<InspectionRequest[]> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/landlord`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest[]>(response);
}

export async function respondToInspectionRequest(
  requestId: string,
  input: RespondToInspectionRequestInput,
): Promise<InspectionRequest> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/${encodeURIComponent(requestId)}/landlord-response`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest>(response);
}

export async function completeInspectionRequest(
  requestId: string,
): Promise<InspectionRequest> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/${encodeURIComponent(requestId)}/complete`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest>(response);
}
export async function respondToProposedInspection(
  requestId: string,
  input: TenantInspectionResponseInput,
): Promise<InspectionRequest> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/${encodeURIComponent(requestId)}/respond`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<InspectionRequest>(response);
}
export async function createRentalDeal(
  requestId: string,
  input: CreateRentalDealInput,
): Promise<RentalDeal> {
  const response = await fetch(
    `${API_BASE_URL}/inspection-requests/${encodeURIComponent(requestId)}/rental-deal`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<RentalDeal>(response);
}

export async function getTenantRentalDeals(): Promise<RentalDeal[]> {
  const response = await fetch(`${API_BASE_URL}/rental-deals/tenant`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<RentalDeal[]>(response);
}

export async function getLandlordRentalDeals(): Promise<RentalDeal[]> {
  const response = await fetch(`${API_BASE_URL}/rental-deals/landlord`, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<RentalDeal[]>(response);
}

export async function confirmRentalDeal(
  dealId: string,
  input: ConfirmRentalDealInput = {},
): Promise<RentalDeal> {
  const response = await fetch(
    `${API_BASE_URL}/rental-deals/${encodeURIComponent(dealId)}/confirm`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<RentalDeal>(response);
}

export async function updateRentalDealStatus(
  dealId: string,
  input: UpdateRentalDealStatusInput,
): Promise<RentalDeal> {
  const response = await fetch(
    `${API_BASE_URL}/rental-deals/${encodeURIComponent(dealId)}/status`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  return handleResponse<RentalDeal>(response);
}
