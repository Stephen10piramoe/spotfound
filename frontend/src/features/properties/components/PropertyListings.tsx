"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  searchLocation,
  type GeocodingResult,
} from "@/features/geocoding/services/geocoding.service";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  searchProperties,
  PropertyApiError,
  getMyFavourites,
  addFavourite,
  removeFavourite,
} from "../services/property.service";

import type {
  Property,
  PropertySearchParams,
  PropertySortOption,
} from "../types/property.types";

import PropertyCard from "./PropertyCard";

const PropertyExploreMap = dynamic(
  () => import("./PropertyExploreMap"),
  { ssr: false, loading: () => <div className="flex h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-500 sm:h-[540px] lg:h-[640px]">Loading map...</div> },
);

const EMPTY_FILTERS: PropertySearchParams = {};

interface PropertyListingsProps {
  filters?: PropertySearchParams;
}

const SORT_OPTIONS: {
  value: PropertySortOption;
  label: string;
}[] = [
  { value: "NEWEST", label: "Newest first" },
  { value: "OLDEST", label: "Oldest first" },
  { value: "PRICE_LOW_TO_HIGH", label: "Lowest rent first" },
  { value: "PRICE_HIGH_TO_LOW", label: "Highest rent first" },
];

export default function PropertyListings({
  filters = EMPTY_FILTERS,
}: PropertyListingsProps) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();
  const isTenant = isAuthenticated && user?.roles.includes("TENANT");
  const [favouriteIds, setFavouriteIds] = useState<Set<string>>(new Set());
  const [favouriteBusyIds, setFavouriteBusyIds] = useState<Set<string>>(new Set());
  const [favouriteError, setFavouriteError] = useState("");
  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 0,
  });

  const [sortBy, setSortBy] =
    useState<PropertySortOption>("NEWEST");

  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"LIST" | "MAP">("LIST");
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [mapSearchText, setMapSearchText] = useState("");
  const [geoSearch, setGeoSearch] = useState<GeocodingResult | null>(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [geoSearching, setGeoSearching] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadFavourites() {
      if (authLoading) return;

      if (!isTenant) {
        setFavouriteIds(new Set());
        return;
      }

      try {
        const favourites = await getMyFavourites();

        if (active) {
          setFavouriteIds(new Set(favourites.map((item) => item.id)));
        }
      } catch {
        if (active) {
          setFavouriteError("Unable to load your saved properties.");
        }
      }
    }

    void loadFavourites();

    return () => {
      active = false;
    };
  }, [authLoading, isTenant, user?.id]);

  async function togglePropertyFavourite(propertyId: string) {
    if (!isTenant) {
      router.push("/login");
      return;
    }

    if (favouriteBusyIds.has(propertyId)) return;

    setFavouriteBusyIds((current) => new Set(current).add(propertyId));
    setFavouriteError("");

    const currentlyFavourited = favouriteIds.has(propertyId);

    try {
      if (currentlyFavourited) {
        await removeFavourite(propertyId);
        setFavouriteIds((current) => {
          const updated = new Set(current);
          updated.delete(propertyId);
          return updated;
        });
      } else {
        await addFavourite(propertyId);
        setFavouriteIds((current) => new Set(current).add(propertyId));
      }
    } catch (error) {
      setFavouriteError(
        error instanceof Error
          ? error.message
          : "Unable to update your saved properties.",
      );
    } finally {
      setFavouriteBusyIds((current) => {
        const updated = new Set(current);
        updated.delete(propertyId);
        return updated;
      });
    }
  }
  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await searchProperties({
        ...filters,
        ...(geoSearch
          ? {
              latitude: geoSearch.latitude,
              longitude: geoSearch.longitude,
              radiusKm,
            }
          : {}),
        sortBy,
        page: pagination.page,
        limit: 12,
      });

      setProperties(result.data);
      setPagination(result.pagination);
    } catch (err) {
      if (err instanceof PropertyApiError) {
        setError(err.message);
      } else {
        setError(
          "Unable to load rental properties. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [filters, sortBy, pagination.page, geoSearch, radiusKm]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  useEffect(() => {
    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  }, [filters]);

  function handleSortChange(value: string) {
    setSortBy(value as PropertySortOption);
    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function handlePreviousPage() {
    setPagination((current) => ({
      ...current,
      page: Math.max(1, current.page - 1),
    }));
  }

  function handleNextPage() {
    setPagination((current) => ({
      ...current,
      page: Math.min(
        current.totalPages,
        current.page + 1,
      ),
    }));
  }

  async function handleMapLocationSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isTenant) return;

    try {
      setGeoSearching(true);
      setGeoError("");

      const result = await searchLocation(mapSearchText);

      setGeoSearch(result);
      setMapSearchText(result.formattedAddress);
      setSelectedPropertyId(null);
      setPagination((current) => ({
        ...current,
        page: 1,
      }));
    } catch (err) {
      setGeoError(
        err instanceof Error
          ? err.message
          : "Unable to search for this location.",
      );
    } finally {
      setGeoSearching(false);
    }
  }

  function handleMapClick(latitude: number, longitude: number) {
    if (!isTenant) return;

    setGeoSearch({
      formattedAddress: "Selected map area",
      latitude,
      longitude,
    });
    setMapSearchText("");
    setGeoError("");
    setSelectedPropertyId(null);
    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  function clearMapSearch() {
    setGeoSearch(null);
    setMapSearchText("");
    setGeoError("");
    setSelectedPropertyId(null);
    setPagination((current) => ({
      ...current,
      page: 1,
    }));
  }

  return (
    <section>
      <div className="mb-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Available rental properties
            </h2>

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Discover places you can call home.
            </p>

            <p className="mt-3 inline-flex rounded-full border border-teal-100 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800">
              {pagination.total}{" "}
              {pagination.total === 1 ? "property" : "properties"} found
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-4">
          <div
            className="inline-flex w-full rounded-xl border border-slate-200 bg-slate-100 p-1 sm:w-auto"
            role="group"
            aria-label="Property display mode"
          >
            <button
              type="button"
              onClick={() => { setViewMode("LIST"); setSelectedPropertyId(null); }}
              aria-pressed={viewMode === "LIST"}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors sm:flex-none ${
                viewMode === "LIST"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-white hover:text-teal-800"
              }`}
            >
              <span aria-hidden="true">☷</span>
              List
            </button>

            <button
              type="button"
              onClick={() => setViewMode("MAP")}
              aria-pressed={viewMode === "MAP"}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors sm:flex-none ${
                viewMode === "MAP"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-white hover:text-teal-800"
              }`}
            >
              <span aria-hidden="true">⌖</span>
              Map
            </button>
          </div>

          <div className="w-full sm:w-64">
            <label
              htmlFor="property-sort"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Sort properties
            </label>

            <select
              id="property-sort"
              value={sortBy}
              onChange={(event) => handleSortChange(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {favouriteError && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {favouriteError}
        </p>
      )}
      {loading ? (
        <div className="space-y-5">
          <p className="text-sm font-medium text-slate-500">
            Finding available properties...
          </p>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="aspect-[16/10] animate-pulse bg-slate-200" />

                <div className="space-y-4 p-5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />

                  <div className="flex gap-3">
                    <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
                    <div className="h-4 w-16 animate-pulse rounded bg-slate-100" />
                  </div>

                  <div className="h-px bg-slate-100" />

                  <div className="flex items-center justify-between">
                    <div className="h-6 w-28 animate-pulse rounded bg-slate-200" />
                    <div className="h-9 w-24 animate-pulse rounded-xl bg-slate-100" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div
          className="rounded-3xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm"
          role="alert"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h3 className="mt-4 text-lg font-bold text-slate-800">
            We couldn't load the properties
          </h3>

          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
            Something went wrong while retrieving available rental listings.
            Please try again.
          </p>

          <p className="mt-3 break-words text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => void loadProperties()}
            className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            Try again
          </button>
        </div>
      ) : properties.length === 0 && viewMode === "LIST" ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-3xl">
            🏠
          </div>

          <h3 className="mt-5 text-xl font-bold text-slate-800">
            No properties found
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            We couldn't find any properties matching your current search.
            Try adjusting your location, budget or other filters to discover
            more rental options.
          </p>

          <p className="mt-5 text-xs font-medium text-teal-700">
            New rental listings may become available soon.
          </p>
        </div>
      ) : (
        <>
          {viewMode === "LIST" ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <PropertyCard
                  key={property.id}
                  property={property}
                  isFavourited={favouriteIds.has(property.id)}
                  favouriteBusy={favouriteBusyIds.has(property.id)}
                  onToggleFavourite={() => void togglePropertyFavourite(property.id)}
                  showFavourite={Boolean(isTenant)}
                />
              ))}
            </div>
          ) : (
            <div className="relative space-y-3">
              {isTenant && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <form
                    onSubmit={handleMapLocationSearch}
                    className="flex flex-col gap-3 sm:flex-row"
                  >
                    <div className="min-w-0 flex-1">
                      <label
                        htmlFor="map-location-search"
                        className="mb-1.5 block text-sm font-semibold text-slate-800"
                      >
                        Search an area
                      </label>
                      <input
                        id="map-location-search"
                        type="search"
                        value={mapSearchText}
                        onChange={(event) => setMapSearchText(event.target.value)}
                        placeholder="e.g. Ntinda, Kampala"
                        minLength={2}
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100"
                      />
                    </div>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={geoSearching || mapSearchText.trim().length < 2}
                        className="w-full rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                      >
                        {geoSearching ? "Searching..." : "Search"}
                      </button>
                    </div>
                  </form>

                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="map-search-radius"
                        className="text-sm font-medium text-slate-600"
                      >
                        Search radius
                      </label>

                      <select
                        id="map-search-radius"
                        value={radiusKm}
                        onChange={(event) => {
                          setRadiusKm(Number(event.target.value));
                          setPagination((current) => ({
                            ...current,
                            page: 1,
                          }));
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      >
                        {[1, 5, 10, 20, 50, 100].map((radius) => (
                          <option key={radius} value={radius}>
                            {radius} km
                          </option>
                        ))}
                      </select>
                    </div>

                    {geoSearch && (
                      <button
                        type="button"
                        onClick={clearMapSearch}
                        className="text-left text-sm font-semibold text-teal-700 transition hover:text-teal-900 sm:text-right"
                      >
                        Clear area search
                      </button>
                    )}
                  </div>

                  {geoSearch && (
                    <p className="mt-3 text-xs text-slate-500">
                      Searching around{" "}
                      <span className="font-semibold text-slate-700">
                        {geoSearch.formattedAddress}
                      </span>
                      {" "}within {radiusKm} km.
                    </p>
                  )}

                  {geoError && (
                    <p className="mt-3 text-sm font-medium text-red-600" role="alert">
                      {geoError}
                    </p>
                  )}

                  {geoSearch && !loading && properties.length === 0 && !error && (
                    <p className="mt-3 text-sm text-slate-600">
                      No rentals found within {radiusKm} km. Try a larger radius
                      or select another area.
                    </p>
                  )}
                </div>
              )}

              <PropertyExploreMap
                properties={properties}
                selectedPropertyId={selectedPropertyId}
                onSelectProperty={setSelectedPropertyId}
                onMapClick={isTenant ? handleMapClick : undefined}
                searchCenter={geoSearch}
                radiusKm={radiusKm}
              />

              {selectedPropertyId && (() => {
                const selectedProperty = properties.find(
                  (property) => property.id === selectedPropertyId
                );

                if (!selectedProperty) return null;

                const image =
                  selectedProperty.images.find((item) => item.isPrimary) ??
                  selectedProperty.images[0];

                const rent = new Intl.NumberFormat("en-UG", {
                  style: "currency",
                  currency: selectedProperty.currency || "UGX",
                  maximumFractionDigits: 0,
                }).format(Number(selectedProperty.rentalAmount));

                return (
                  <div className="absolute bottom-3 left-3 right-3 z-[600] mx-auto max-w-lg overflow-hidden rounded-2xl border border-white/80 bg-white/95 shadow-2xl backdrop-blur-md sm:bottom-5 sm:left-5 sm:right-auto">
                    <div className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                      <div className="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-32 sm:w-32">
                        {image ? (
                          <img
                            src={image.imageUrl}
                            alt={image.altText || selectedProperty.title}
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-400">
                            No image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 text-sm font-bold leading-5 text-slate-900 sm:text-base">
                            {selectedProperty.title}
                          </h3>

                          <button
                            type="button"
                            onClick={() => setSelectedPropertyId(null)}
                            aria-label="Close property preview"
                            className="rounded-full bg-slate-100 px-2.5 text-lg leading-6 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
                          >
                            ×
                          </button>
                        </div>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          {selectedProperty.location.name}
                        </p>

                        <p className="mt-2 text-lg font-extrabold tracking-tight text-teal-700">
                          {rent}
                        </p>

                        <p className="text-xs text-slate-500">
                          {selectedProperty.rentalPeriod
                            ? `Per ${selectedProperty.rentalPeriod.toLowerCase()}`
                            : "Rental period not specified"}
                          {selectedProperty.bedrooms !== null
                            ? ` · ${selectedProperty.bedrooms} bedrooms`
                            : ""}
                          {selectedProperty.bathrooms !== null
                            ? ` · ${selectedProperty.bathrooms} bathrooms`
                            : ""}
                        </p>

                        <a
                          href={`/properties/${encodeURIComponent(selectedProperty.id)}`}
                          className="mt-3 inline-flex items-center justify-center rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
                        >
                          View property
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="mt-10 flex flex-col items-stretch justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
            <p className="text-center text-sm font-medium text-slate-500 sm:text-left">
              Page <span className="font-bold text-slate-800">{pagination.page}</span> of{" "}
              <span className="font-bold text-slate-800">{pagination.totalPages}</span>
              {" · "}
              {pagination.total} properties
            </p>

            <div
              className="grid grid-cols-2 gap-3 sm:flex sm:items-center"
              role="group"
              aria-label="Property listing pagination"
            >
              <button
                type="button"
                onClick={handlePreviousPage}
                disabled={pagination.page <= 1 || loading}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                onClick={handleNextPage}
                disabled={
                  pagination.page >= pagination.totalPages ||
                  loading
                }
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}















