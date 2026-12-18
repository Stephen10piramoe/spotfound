export interface GeocodingResult {
  formattedAddress: string;
  latitude: number;
  longitude: number;
}

const API_BASE_URL = "/api/geocoding";

export async function searchLocation(
  query: string,
): Promise<GeocodingResult> {
  const trimmedQuery = query.trim();

  if (trimmedQuery.length < 2) {
    throw new Error("Enter at least two characters to search.");
  }

  const params = new URLSearchParams({
    query: trimmedQuery,
  });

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

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const message = Array.isArray(error?.message)
      ? error.message.join(", ")
      : error?.message;

    throw new Error(
      message || `Location search failed: ${response.status}`,
    );
  }

  const result = (await response.json()) as GeocodingResult;

  if (
    !result.formattedAddress ||
    !Number.isFinite(result.latitude) ||
    !Number.isFinite(result.longitude)
  ) {
    throw new Error("The location service returned invalid coordinates.");
  }

  return result;
}
