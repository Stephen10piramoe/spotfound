import type {
  AdministrationCommissionsQuery,
  AdministrationCommissionsResponse,
  AdministrationCommission,
  MarkCommissionPaidRequest,
  WaiveCommissionRequest,
  AdministrationRentalDealsQuery,
  AdministrationRentalDealsResponse,
  AdministrationRentalDeal,
  ResolveRentalDisputeRequest,
  AdministrationInspectionRequestsResponse,
  AdministrationInspectionRequestsQuery,
} from "../types/administration.types";
import type {
  AccountStatusHistoryEntry,
  AdministrationDashboardStats,
  AdministrationUsersQuery,
  AdministrationUsersResponse,
  UpdateAccountStatusRequest,
  UpdateAccountStatusResult,
  CommissionSettings,
  UpdateCommissionSettingsRequest,
  PendingProperty,
  PendingPropertyImage,
  PropertyModerationResult,
  PropertyReviewHistory,
  RejectPropertyImageRequest,
  RejectPropertyRequest,
} from "../types/administration.types";

const API_BASE_URL = "/api/administration";

export class AdministrationApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "AdministrationApiError";
  }
}

async function handleResponse<T>(
  response: Response,
): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => null);

    const message =
      error?.message ??
      `Administration request failed: ${response.status}`;

    throw new AdministrationApiError(
      Array.isArray(message) ? message.join(", ") : message,
      response.status,
    );
  }

  return response.json() as Promise<T>;
}

// PROPERTY MODERATION

export async function getPendingProperties(): Promise<
  PendingProperty[]
> {
  const response = await fetch(
    `${API_BASE_URL}/properties/pending`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<PendingProperty[]>(response);
}

export async function approveProperty(
  propertyId: string,
): Promise<PropertyModerationResult> {
  const response = await fetch(
    `${API_BASE_URL}/properties/${encodeURIComponent(propertyId)}/approve`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
    },
  );

  return handleResponse<PropertyModerationResult>(response);
}

export async function rejectProperty(
  propertyId: string,
  request: RejectPropertyRequest,
): Promise<PropertyModerationResult> {
  const response = await fetch(
    `${API_BASE_URL}/properties/${encodeURIComponent(propertyId)}/reject`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<PropertyModerationResult>(response);
}

export async function getPropertyReviewHistory(
  propertyId: string,
): Promise<PropertyReviewHistory> {
  const response = await fetch(
    `${API_BASE_URL}/properties/${encodeURIComponent(propertyId)}/reviews`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<PropertyReviewHistory>(response);
}

// IMAGE MODERATION

export async function getPendingPropertyImages(): Promise<
  PendingPropertyImage[]
> {
  const response = await fetch(
    `${API_BASE_URL}/images/pending`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<PendingPropertyImage[]>(response);
}

export async function approvePropertyImage(
  imageId: string,
): Promise<PendingPropertyImage> {
  const response = await fetch(
    `${API_BASE_URL}/images/${encodeURIComponent(imageId)}/approve`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
      },
    },
  );

  return handleResponse<PendingPropertyImage>(response);
}

export async function rejectPropertyImage(
  imageId: string,
  request: RejectPropertyImageRequest,
): Promise<PendingPropertyImage> {
  const response = await fetch(
    `${API_BASE_URL}/images/${encodeURIComponent(imageId)}/reject`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<PendingPropertyImage>(response);
}


// ADMINISTRATION DASHBOARD

export async function getAdministrationDashboardStats(): Promise<
  AdministrationDashboardStats
> {
  const response = await fetch(
    `${API_BASE_URL}/dashboard`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationDashboardStats>(response);
}

// USER MANAGEMENT

export async function getAdministrationUsers(
  query: AdministrationUsersQuery = {},
): Promise<AdministrationUsersResponse> {
  const searchParams = new URLSearchParams();

  if (query.keyword?.trim()) {
    searchParams.set("keyword", query.keyword.trim());
  }

  if (query.role) {
    searchParams.set("role", query.role);
  }

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.page !== undefined) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit !== undefined) {
    searchParams.set("limit", String(query.limit));
  }

  const queryString = searchParams.toString();
  const endpoint = `${API_BASE_URL}/users${queryString ? `?${queryString}` : ""}`;

  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<AdministrationUsersResponse>(response);
}


export async function updateAdministrationUserStatus(
  userId: string,
  request: UpdateAccountStatusRequest,
): Promise<UpdateAccountStatusResult> {
  const response = await fetch(
    `${API_BASE_URL}/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  return handleResponse<UpdateAccountStatusResult>(response);
}

export async function getAdministrationUserStatusHistory(
  userId: string,
): Promise<AccountStatusHistoryEntry[]> {
  const response = await fetch(
    `${API_BASE_URL}/users/${encodeURIComponent(userId)}/status-history`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<AccountStatusHistoryEntry[]>(response);
}

// COMMISSION SETTINGS

export async function getCommissionSettings(): Promise<
  CommissionSettings
> {
  const response = await fetch(
    `${API_BASE_URL}/commission-settings`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<CommissionSettings>(response);
}

export async function updateCommissionSettings(
  request: UpdateCommissionSettingsRequest,
): Promise<CommissionSettings> {
  const response = await fetch(
    `${API_BASE_URL}/commission-settings`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      cache: "no-store",
    },
  );

  return handleResponse<CommissionSettings>(response);
}


// COMMISSION RECORD MANAGEMENT

export async function getAdministrationCommissions(
  query: AdministrationCommissionsQuery = {},
): Promise<AdministrationCommissionsResponse> {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.keyword?.trim()) {
    searchParams.set("keyword", query.keyword.trim());
  }

  if (query.page !== undefined) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit !== undefined) {
    searchParams.set("limit", String(query.limit));
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `${API_BASE_URL}/commissions${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationCommissionsResponse>(response);
}

export async function markAdministrationCommissionPaid(
  commissionId: string,
  request: MarkCommissionPaidRequest,
): Promise<AdministrationCommission> {
  const response = await fetch(
    `${API_BASE_URL}/commissions/${encodeURIComponent(commissionId)}/paid`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationCommission>(response);
}

export async function waiveAdministrationCommission(
  commissionId: string,
  request: WaiveCommissionRequest,
): Promise<AdministrationCommission> {
  const response = await fetch(
    `${API_BASE_URL}/commissions/${encodeURIComponent(commissionId)}/waive`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationCommission>(response);
}
// ADMINISTRATOR INSPECTION MANAGEMENT

export async function getAdministrationInspectionRequests(
  query: AdministrationInspectionRequestsQuery = {},
): Promise<AdministrationInspectionRequestsResponse> {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.keyword?.trim()) {
    searchParams.set("keyword", query.keyword.trim());
  }

  if (query.page !== undefined) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit !== undefined) {
    searchParams.set("limit", String(query.limit));
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `${API_BASE_URL}/inspection-requests${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationInspectionRequestsResponse>(response);
}
// ADMINISTRATOR RENTAL-DEAL MANAGEMENT

export async function getAdministrationRentalDeals(
  query: AdministrationRentalDealsQuery = {},
): Promise<AdministrationRentalDealsResponse> {
  const searchParams = new URLSearchParams();

  if (query.status) {
    searchParams.set("status", query.status);
  }

  if (query.keyword?.trim()) {
    searchParams.set("keyword", query.keyword.trim());
  }

  if (query.page !== undefined) {
    searchParams.set("page", String(query.page));
  }

  if (query.limit !== undefined) {
    searchParams.set("limit", String(query.limit));
  }

  const queryString = searchParams.toString();

  const response = await fetch(
    `${API_BASE_URL}/rental-deals${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationRentalDealsResponse>(response);
}

export async function resolveAdministrationRentalDispute(
  dealId: string,
  request: ResolveRentalDisputeRequest,
): Promise<AdministrationRentalDeal> {
  const response = await fetch(
    `${API_BASE_URL}/rental-deals/${encodeURIComponent(dealId)}/resolve-dispute`,
    {
      method: "PATCH",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
      cache: "no-store",
    },
  );

  return handleResponse<AdministrationRentalDeal>(response);
}

