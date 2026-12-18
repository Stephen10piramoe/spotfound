import type {
  Location,
  LocationDetails,
  LocationHierarchyItem,
  LocationType,
} from "../types/location.types";

const API_BASE_URL = "/api/locations";

interface LocationQuery {
  type?: LocationType;
  parentId?: string;
  search?: string;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw new Error(
      `Location request failed: ${response.status} ${response.statusText}`,
    );
  }

  return response.json() as Promise<T>;
}

export async function getLocations(
  query: LocationQuery = {},
): Promise<Location[]> {
  const params = new URLSearchParams();

  if (query.type) {
    params.set("type", query.type);
  }

  if (query.parentId) {
    params.set("parentId", query.parentId);
  }

  if (query.search?.trim()) {
    params.set("search", query.search.trim());
  }

  const queryString = params.toString();
  const url = queryString
    ? `${API_BASE_URL}?${queryString}`
    : API_BASE_URL;

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return handleResponse<Location[]>(response);
}

export async function getRegions(): Promise<Location[]> {
  return getLocations({ type: "REGION" });
}

export async function getLocationById(
  id: string,
): Promise<LocationDetails> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<LocationDetails>(response);
}

export async function getLocationHierarchy(
  id: string,
): Promise<LocationHierarchyItem[]> {
  const response = await fetch(
    `${API_BASE_URL}/${encodeURIComponent(id)}/hierarchy`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  return handleResponse<LocationHierarchyItem[]>(response);
}
