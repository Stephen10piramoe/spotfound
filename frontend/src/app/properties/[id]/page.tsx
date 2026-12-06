"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import type { Property } from "@/features/properties/types/property.types";

const API_BASE_URL = "/api/properties";

function formatRent(property: Property): string {
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: property.currency || "UGX",
    maximumFractionDigits: 0,
  }).format(Number(property.rentalAmount));
}

function formatPropertyType(type: Property["propertyType"]): string {
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function PropertyDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProperty() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API_BASE_URL}/${encodeURIComponent(params.id)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
            cache: "no-store",
          },
        );

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error(
              "This property could not be found or is no longer available.",
            );
          }

          throw new Error("Unable to retrieve property details.");
        }

        const result = await response.json();

        if (active) {
          setProperty(result as Property);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "An unexpected error occurred.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    if (params.id) {
      void loadProperty();
    }

    return () => {
      active = false;
    };
  }, [params.id]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading property details...</p>
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-gray-900">
            Property unavailable
          </h1>

          <p className="mt-3 text-sm text-gray-600">
            {error || "The requested property could not be found."}
          </p>

          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
          >
            Return to properties
          </Link>
        </div>
      </main>
    );
  }

  const primaryImage =
    property.images.find((image) => image.isPrimary) ??
    property.images[0];

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-2xl font-extrabold text-blue-800">
            SpotFound
          </Link>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Back to properties
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-6">
          <p className="text-sm font-medium text-blue-700">
            {formatPropertyType(property.propertyType)}
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {property.title}
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {property.location.name}
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="h-72 bg-gray-100 md:h-96">
            {primaryImage ? (
              <img
                src={primaryImage.imageUrl}
                alt={primaryImage.altText || property.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-gray-400">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="56"
                  height="56"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="m3 9 9-7 9 7" />
                  <path d="M4 10v10h16V10" />
                  <path d="M9 20v-6h6v6" />
                </svg>

                <p>No property image has been uploaded.</p>
              </div>
            )}
          </div>

          <div className="grid gap-8 p-6 md:grid-cols-[1fr_300px] md:p-8">
            <section>
              <h2 className="text-xl font-bold text-gray-900">
                Property description
              </h2>

              <p className="mt-4 whitespace-pre-line leading-7 text-gray-600">
                {property.description}
              </p>

              <h2 className="mt-8 text-xl font-bold text-gray-900">
                Property features
              </h2>

              <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-gray-600">
                {property.bedrooms !== null && (
                  <p>{property.bedrooms} bedrooms</p>
                )}

                {property.bathrooms !== null && (
                  <p>{property.bathrooms} bathrooms</p>
                )}

                {property.toilets !== null && (
                  <p>{property.toilets} toilets</p>
                )}

                <p>{property.furnished ? "Furnished" : "Unfurnished"}</p>

                {property.areaSqm !== null && (
                  <p>{Number(property.areaSqm)} m²</p>
                )}
              </div>

              {property.amenities.length > 0 && (
                <>
                  <h2 className="mt-8 text-xl font-bold text-gray-900">
                    Amenities
                  </h2>

                  <ul className="mt-4 grid grid-cols-2 gap-3 text-sm text-gray-600">
                    {property.amenities.map((item) => (
                      <li key={item.amenity.id}>
                        {item.amenity.name}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>

            <aside className="h-fit rounded-xl border border-gray-200 p-6">
              <p className="text-sm text-gray-500">Rental price</p>

              <p className="mt-2 text-2xl font-bold text-blue-800">
                {formatRent(property)}
              </p>

              <p className="mt-1 text-sm text-gray-500">
                {property.rentalPeriod
                  ? `Per ${property.rentalPeriod.toLowerCase()}`
                  : "Rental period not specified"}
              </p>

              <div className="mt-6 border-t border-gray-100 pt-5">
                <p className="text-sm text-gray-500">Location</p>

                <p className="mt-1 font-semibold text-gray-800">
                  {property.location.name}
                </p>
              </div>

              {property.availableFrom && (
                <div className="mt-5 border-t border-gray-100 pt-5">
                  <p className="text-sm text-gray-500">Available from</p>

                  <p className="mt-1 font-semibold text-gray-800">
                    {new Date(property.availableFrom).toLocaleDateString("en-UG")}
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function PropertyDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-gray-50">
          <p className="text-gray-500">Loading property details...</p>
        </main>
      }
    >
      <PropertyDetailsContent />
    </Suspense>
  );
}