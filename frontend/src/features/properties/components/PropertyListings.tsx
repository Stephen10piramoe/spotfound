"use client";

import { useCallback, useEffect, useState } from "react";

import {
  searchProperties,
  PropertyApiError,
} from "../services/property.service";

import type {
  Property,
  PropertySearchParams,
} from "../types/property.types";

import PropertyCard from "./PropertyCard";

const EMPTY_FILTERS: PropertySearchParams = {};

interface PropertyListingsProps {
  filters?: PropertySearchParams;
}

export default function PropertyListings({
  filters = EMPTY_FILTERS,
}: PropertyListingsProps) {
  const [properties, setProperties] = useState<Property[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProperties = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await searchProperties(filters);

      setProperties(result.data);
      setTotal(result.pagination.total);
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
  }, [filters]);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-700" />
        <p className="mt-4 text-sm text-gray-500">
          Loading available properties...
        </p>
      </div>
    );
  }

  if (error) {
    return (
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
    );
  }

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Available rental properties
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Discover places you can call home.
          </p>
        </div>

        <span className="text-sm text-gray-500">
          {total} {total === 1 ? "property" : "properties"}
        </span>
      </div>

      {properties.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
          <h3 className="text-lg font-semibold text-gray-800">
            No properties found
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Try changing your search filters or check again later.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
            />
          ))}
        </div>
      )}
    </section>
  );
}
