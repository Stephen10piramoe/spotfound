"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  getMyFavourites,
  removeFavourite,
} from "@/features/properties/services/property.service";

import type { Property } from "@/features/properties/types/property.types";

import PropertyCard from "@/features/properties/components/PropertyCard";

export default function TenantFavouritesPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const isTenant =
    isAuthenticated && user?.roles.includes("TENANT");

  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadFavourites = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getMyFavourites();
      setProperties(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your saved properties.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.replace(
        "/login?returnUrl=" +
          encodeURIComponent("/tenant/favourites"),
      );
      return;
    }

    if (!isTenant) {
      router.replace("/");
      return;
    }

    void loadFavourites();
  }, [
    authLoading,
    isAuthenticated,
    isTenant,
    loadFavourites,
    router,
  ]);

  async function handleRemoveFavourite(propertyId: string) {
    if (removingId) return;

    setRemovingId(propertyId);
    setError("");

    try {
      await removeFavourite(propertyId);

      setProperties((current) =>
        current.filter((property) => property.id !== propertyId),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove this saved property.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <p className="text-gray-600">Loading your saved properties...</p>
      </main>
    );
  }

  if (!isAuthenticated || !isTenant) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="text-2xl font-extrabold tracking-tight text-blue-800"
          >
            SpotFound
          </Link>

          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Browse properties
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Your tenant account
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Saved Properties
          </h1>

          <p className="mt-2 text-gray-600">
            Properties you have saved for future reference.
          </p>

          <p className="mt-3 text-sm font-medium text-gray-500">
            {properties.length} saved {properties.length === 1 ? "property" : "properties"}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {properties.length === 0 && !error ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              No saved properties yet
            </h2>

            <p className="mt-2 text-gray-600">
              Browse available rentals and use the heart button to save properties here.
            </p>

            <Link
              href="/"
              className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Explore properties
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <div key={property.id} className="relative">
                <PropertyCard
                  property={property}
                  isFavourited={true}
                  showFavourite={true}
                  favouriteBusy={removingId === property.id}
                  onToggleFavourite={() =>
                    void handleRemoveFavourite(property.id)
                  }
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}