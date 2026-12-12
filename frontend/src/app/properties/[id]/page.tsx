"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/features/authentication/context/AuthProvider";

import type { Property, PropertyImage } from "@/features/properties/types/property.types";
import { createInspectionRequest } from "@/features/properties/services/property.service";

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

function formatRentalPeriod(period: Property["rentalPeriod"]): string {
  if (!period) return "Rental period not specified";

  return `Per ${period.charAt(0) + period.slice(1).toLowerCase()}`;
}

function formatLocationType(type: string): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

function PropertyDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const isTenant = isAuthenticated && user?.roles.includes("TENANT");
  const recordedPropertyId = useRef("");

  const [property, setProperty] = useState<Property | null>(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inspectionDateTime, setInspectionDateTime] = useState("");
  const [inspectionMessage, setInspectionMessage] = useState("");
  const [inspectionSubmitting, setInspectionSubmitting] = useState(false);
  const [inspectionFeedback, setInspectionFeedback] = useState("");
  const [inspectionError, setInspectionError] = useState("");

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

        const result = (await response.json()) as Property;

        if (active) {
          setProperty(result);
          setSelectedImageIndex(0);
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


  useEffect(() => {
    if (authLoading || !isTenant || !property?.id) {
      return;
    }

    if (recordedPropertyId.current === property.id) {
      return;
    }

    recordedPropertyId.current = property.id;

    void fetch(
      `${API_BASE_URL}/${encodeURIComponent(property.id)}/view`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
      },
    ).catch(() => {
      // Viewing history must never prevent access to property details.
    });
  }, [property?.id, isTenant, authLoading]);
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

  const images: PropertyImage[] = [...property.images].sort(
    (a, b) => {
      if (a.isPrimary !== b.isPrimary) {
        return a.isPrimary ? -1 : 1;
      }

      return a.displayOrder - b.displayOrder;
    },
  );

  const selectedImage = images[selectedImageIndex];

  function showPreviousImage() {
    setSelectedImageIndex((current) =>
      current === 0 ? images.length - 1 : current - 1,
    );
  }

  function showNextImage() {
    setSelectedImageIndex((current) =>
      current === images.length - 1 ? 0 : current + 1,
    );
  }

  async function handleInspectionRequest(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!isAuthenticated || !isTenant) {
      router.push(
        "/login?returnUrl=" +
          encodeURIComponent(`/properties/${property.id}`),
      );
      return;
    }

    if (!inspectionDateTime || inspectionSubmitting) {
      return;
    }

    const selectedDate = new Date(inspectionDateTime);

    if (Number.isNaN(selectedDate.getTime()) || selectedDate <= new Date()) {
      setInspectionError("Please select a future inspection date and time.");
      return;
    }

    try {
      setInspectionSubmitting(true);
      setInspectionError("");
      setInspectionFeedback("");

      await createInspectionRequest(property.id, {
        preferredDateTime: selectedDate.toISOString(),
        ...(inspectionMessage.trim()
          ? { tenantMessage: inspectionMessage.trim() }
          : {}),
      });

      setInspectionFeedback(
        "Your inspection request has been sent to the landlord.",
      );
      setInspectionDateTime("");
      setInspectionMessage("");
    } catch (err) {
      setInspectionError(
        err instanceof Error
          ? err.message
          : "Unable to submit your inspection request.",
      );
    } finally {
      setInspectionSubmitting(false);
    }
  }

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

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800">
              {formatPropertyType(property.propertyType)}
            </span>

            <span className="text-sm text-gray-500">
              {formatLocationType(property.location.type)}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">
            {property.title}
          </h1>

          <p className="mt-2 flex items-center gap-2 text-sm text-gray-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>

            {property.location.name}
          </p>
        </div>

        <section
          aria-label="Property photo gallery"
          className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
        >
          <div className="relative h-64 bg-gray-100 sm:h-80 lg:h-[480px]">
            {selectedImage ? (
              <>
                <img
                  src={selectedImage.imageUrl}
                  alt={selectedImage.altText || property.title}
                  className="h-full w-full object-cover"
                />

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={showPreviousImage}
                      aria-label="Previous property image"
                      className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/80"
                    >
                      &#8249;
                    </button>

                    <button
                      type="button"
                      onClick={showNextImage}
                      aria-label="Next property image"
                      className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-2xl text-white transition hover:bg-black/80"
                    >
                      &#8250;
                    </button>

                    <span className="absolute bottom-4 right-4 rounded-full bg-black/70 px-3 py-1.5 text-xs font-medium text-white">
                      {selectedImageIndex + 1} / {images.length}
                    </span>
                  </>
                )}
              </>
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

                <p>No property images available.</p>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto border-t border-gray-100 p-4">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`View property image ${index + 1}`}
                  aria-pressed={selectedImageIndex === index}
                  className={`h-20 w-28 flex-shrink-0 overflow-hidden rounded-lg border-2 transition ${
                    selectedImageIndex === index
                      ? "border-blue-700"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={image.imageUrl}
                    alt={image.altText || `${property.title} image ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-8">
            <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-gray-900">
                Property description
              </h2>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-gray-600 sm:text-base">
                {property.description}
              </p>
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-gray-900">
                Property features
              </h2>

              <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3">
                {property.bedrooms !== null && (
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {property.bedrooms}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">Bedrooms</p>
                  </div>
                )}

                {property.bathrooms !== null && (
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {property.bathrooms}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">Bathrooms</p>
                  </div>
                )}

                {property.toilets !== null && (
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {property.toilets}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">Toilets</p>
                  </div>
                )}

                <div>
                  <p className="text-lg font-bold text-gray-900">
                    {property.furnished ? "Furnished" : "Unfurnished"}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">Furnishing</p>
                </div>

                {property.areaSqm !== null && (
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {Number(property.areaSqm).toLocaleString("en-UG")}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">Area (m²)</p>
                  </div>
                )}
              </div>
            </section>

            {property.amenities.length > 0 && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-gray-900">
                  Amenities
                </h2>

                <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {property.amenities.map((item) => (
                    <li
                      key={item.amenity.id}
                      className="flex items-center gap-3 text-sm text-gray-700"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="m5 12 4 4L19 6" />
                        </svg>
                      </span>

                      {item.amenity.name}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="h-fit rounded-2xl border border-gray-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
            <p className="text-sm font-medium text-gray-500">
              Rental price
            </p>

            <p className="mt-2 text-2xl font-bold text-blue-800">
              {formatRent(property)}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {formatRentalPeriod(property.rentalPeriod)}
            </p>

            <div className="mt-6 space-y-5 border-t border-gray-100 pt-5">
              <div>
                <p className="text-sm text-gray-500">Location</p>

                <p className="mt-1 font-semibold text-gray-800">
                  {property.location.name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {formatLocationType(property.location.type)}
                </p>
              </div>

              {property.availableFrom && (
                <div>
                  <p className="text-sm text-gray-500">Available from</p>

                  <p className="mt-1 font-semibold text-gray-800">
                    {new Date(property.availableFrom).toLocaleDateString(
                      "en-UG",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      },
                    )}
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm text-gray-500">Listing type</p>

                <p className="mt-1 font-semibold text-gray-800">
                  {formatPropertyType(property.propertyType)}
                </p>
              </div>
            </div>

            <p className="mt-6 rounded-lg bg-blue-50 p-4 text-sm leading-6 text-blue-800">
              Review the property information and photos before arranging a
              physical inspection.
            </p>

            {isTenant && (
              <section className="mt-6 border-t border-gray-100 pt-6">
                <h2 className="text-lg font-bold text-gray-900">
                  Request an inspection
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Choose a convenient date and time. The landlord will review
                  your request and respond.
                </p>

                {inspectionFeedback && (
                  <div
                    role="status"
                    className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800"
                  >
                    {inspectionFeedback}
                    <Link
                      href="/tenant/inspection-requests"
                      className="mt-2 block font-semibold underline"
                    >
                      View my inspection requests
                    </Link>
                  </div>
                )}

                {inspectionError && (
                  <div
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                  >
                    {inspectionError}
                  </div>
                )}

                <form
                  onSubmit={handleInspectionRequest}
                  className="mt-4 space-y-4"
                >
                  <div>
                    <label
                      htmlFor="inspectionDateTime"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Preferred inspection date and time
                    </label>

                    <input
                      id="inspectionDateTime"
                      type="datetime-local"
                      required
                      value={inspectionDateTime}
                      min={new Date(
                        Date.now() - new Date().getTimezoneOffset() * 60000,
                      ).toISOString().slice(0, 16)}
                      onChange={(event) =>
                        setInspectionDateTime(event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inspectionMessage"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Message to landlord (optional)
                    </label>

                    <textarea
                      id="inspectionMessage"
                      rows={3}
                      maxLength={1000}
                      value={inspectionMessage}
                      onChange={(event) =>
                        setInspectionMessage(event.target.value)
                      }
                      placeholder="Introduce yourself or share any inspection details..."
                      className="w-full resize-y rounded-lg border border-gray-300 px-3 py-3 text-sm text-gray-800 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={inspectionSubmitting}
                    className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {inspectionSubmitting
                      ? "Sending request..."
                      : "Request property inspection"}
                  </button>
                </form>
              </section>
            )}

            {!isAuthenticated && !authLoading && (
              <div className="mt-6 border-t border-gray-100 pt-6">
                <p className="text-sm text-gray-600">
                  Sign in with a tenant account to request a physical
                  inspection.
                </p>

                <Link
                  href={
                    "/login?returnUrl=" +
                    encodeURIComponent(`/properties/${property.id}`)
                  }
                  className="mt-3 inline-flex w-full justify-center rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  Sign in to request inspection
                </Link>
              </div>
            )}
          </aside>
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