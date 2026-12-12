"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  searchProperties,
  PropertyApiError,
} from "../services/property.service";

import type {
  Property,
  PropertySearchParams,
  PropertySortOption,
} from "../types/property.types";

import PropertyCard from "./PropertyCard";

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
  const [error, setError] = useState("");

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
  }, [filters, sortBy, pagination.page]);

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

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Available rental properties
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Discover places you can call home.
          </p>

          <p className="mt-2 text-sm font-medium text-gray-700">
            {pagination.total}{" "}
            {pagination.total === 1 ? "property" : "properties"} found
          </p>
        </div>

        <div className="w-full sm:w-56">
          <label
            htmlFor="property-sort"
            className="mb-2 block text-sm font-semibold text-gray-700"
          >
            Sort properties
          </label>

          <select
            id="property-sort"
            value={sortBy}
            onChange={(event) => handleSortChange(event.target.value)}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {favouriteError && (
        <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {favouriteError}
        </p>
      )}
      {loading ? (
        <div className="py-16 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-700" />
          <p className="mt-4 text-sm text-gray-500">
            Loading available properties...
          </p>
        </div>
      ) : error ? (
        <div
          className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
          role="alert"
        >
          <p className="font-medium text-red-700">
            Unable to display properties
          </p>

          <p className="mt-2 text-sm text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => void loadProperties()}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-800">
            No properties found
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Try changing your search filters or check again later.
          </p>
        </div>
      ) : (
        <>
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

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-gray-200 pt-6 sm:flex-row">
            <p className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
              {" · "}
              {pagination.total} properties
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handlePreviousPage}
                disabled={pagination.page <= 1 || loading}
                className="rounded-lg border border-gray-300 px-5 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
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
                className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40"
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