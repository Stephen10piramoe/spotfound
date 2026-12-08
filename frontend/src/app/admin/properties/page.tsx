"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  approveProperty,
  getPendingProperties,
  getPropertyReviewHistory,
  rejectProperty,
  AdministrationApiError,
} from "@/features/administration/services/administration.service";

import type {
  PendingProperty,
  PropertyReviewHistory,
} from "@/features/administration/types/administration.types";

export default function AdminPropertyModerationPage() {
  const router = useRouter();

  const {
    user,
    isLoading: isAuthLoading,
    isAuthenticated,
  } = useAuth();

  const [properties, setProperties] = useState<PendingProperty[]>([]);
  const [isLoadingProperties, setIsLoadingProperties] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [processingPropertyId, setProcessingPropertyId] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<Record<string, PropertyReviewHistory>>({});
  const [loadingHistoryId, setLoadingHistoryId] = useState<string | null>(null);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  const isAdministrator =
    user?.roles.includes("ADMINISTRATOR") ?? false;

  const loadPendingProperties = useCallback(async () => {
    setError(null);
    setIsLoadingProperties(true);

    try {
      const pendingProperties = await getPendingProperties();
      setProperties(pendingProperties);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load pending properties.",
      );
    } finally {
      setIsLoadingProperties(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!isAdministrator) {
      router.replace("/");
      return;
    }

    void loadPendingProperties();
  }, [
    isAuthLoading,
    isAuthenticated,
    isAdministrator,
    router,
    loadPendingProperties,
  ]);

  async function handleApprove(propertyId: string) {
    setError(null);
    setSuccess(null);
    setProcessingPropertyId(propertyId);

    try {
      await approveProperty(propertyId);

      setProperties((current) =>
        current.filter((property) => property.id !== propertyId),
      );

      setSuccess("Property approved successfully and published.");
    } catch (err) {
      setError(
        err instanceof AdministrationApiError
          ? err.message
          : "Unable to approve this property.",
      );
    } finally {
      setProcessingPropertyId(null);
    }
  }

  async function handleReject(propertyId: string) {
    const rejectionComments = comments[propertyId]?.trim() ?? "";

    if (rejectionComments.length < 10) {
      setError("Rejection comments must contain at least 10 characters.");
      return;
    }

    setError(null);
    setSuccess(null);
    setProcessingPropertyId(propertyId);

    try {
      await rejectProperty(propertyId, {
        comments: rejectionComments,
      });

      setProperties((current) =>
        current.filter((property) => property.id !== propertyId),
      );

      setComments((current) => {
        const updated = { ...current };
        delete updated[propertyId];
        return updated;
      });

      setSuccess("Property rejected successfully.");
    } catch (err) {
      setError(
        err instanceof AdministrationApiError
          ? err.message
          : "Unable to reject this property.",
      );
    } finally {
      setProcessingPropertyId(null);
    }
  }

  async function toggleReviewHistory(propertyId: string) {
    if (expandedHistoryId === propertyId) {
      setExpandedHistoryId(null);
      return;
    }

    setExpandedHistoryId(propertyId);

    if (history[propertyId]) return;

    setLoadingHistoryId(propertyId);
    setError(null);

    try {
      const result = await getPropertyReviewHistory(propertyId);

      setHistory((current) => ({
        ...current,
        [propertyId]: result,
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load property review history.",
      );
      setExpandedHistoryId(null);
    } finally {
      setLoadingHistoryId(null);
    }
  }


  function formatRentalAmount(property: PendingProperty) {
    const amount = Number(property.rentalAmount);

    if (!Number.isFinite(amount)) return "Amount unavailable";

    return `${property.currency} ${new Intl.NumberFormat("en-UG").format(amount)} / ${property.rentalPeriod.toLowerCase()}`;
  }

  if (
    isAuthLoading ||
    !isAuthenticated ||
    !isAdministrator
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="text-sm text-slate-600">
          Verifying administrator access...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
              Content moderation
            </p>

            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              Property reviews
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Inspect property listings and approve or reject them before publication.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadPendingProperties()}
            disabled={isLoadingProperties}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoadingProperties ? "Refreshing..." : "Refresh queue"}
          </button>
        </div>

        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">
            Properties awaiting review
          </p>

          <p className="mt-1 text-3xl font-bold text-slate-900">
            {properties.length}
          </p>
        </div>

        {success && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isLoadingProperties ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">
              Loading pending properties...
            </p>
          </div>
        ) : properties.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              No properties awaiting review
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              All submitted property listings have been reviewed.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {properties.map((property) => {
              const isProcessing =
                processingPropertyId === property.id;

              const propertyImages = [...property.images].sort(
                (a, b) => a.displayOrder - b.displayOrder,
              );

              return (
                <article
                  key={property.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  {propertyImages.length > 0 ? (
                    <div className="grid grid-cols-1 gap-1 bg-slate-100 sm:grid-cols-2">
                      {propertyImages.slice(0, 4).map((image) => (
                        <div
                          key={image.id}
                          className="relative bg-slate-100"
                        >
                          <img
                            src={image.imageUrl}
                            alt={image.altText ?? property.title}
                            className="h-64 w-full object-cover"
                          />

                          {image.isPrimary && (
                            <span className="absolute left-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                              Primary image
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-slate-100 text-sm text-slate-500">
                      No property images submitted
                    </div>
                  )}

                  <div className="space-y-6 p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">
                          {property.title}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                          {property.location.name}
                          {property.addressLine
                            ? ` · ${property.addressLine}`
                            : ""}
                        </p>
                      </div>

                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                        Pending review
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-slate-500">Rental amount</p>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {formatRentalAmount(property)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Property type</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {property.propertyType.replaceAll("_", " ")}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Bedrooms</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {property.bedrooms}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">Bathrooms</p>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {property.bathrooms}
                        </p>
                      </div>
                    </div>

                    <section>
                      <h3 className="text-sm font-bold text-slate-900">
                        Property description
                      </h3>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                        {property.description}
                      </p>
                    </section>

                    <section>
                      <h3 className="text-sm font-bold text-slate-900">
                        Additional details
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-2 text-sm text-slate-700">
                        <span className="rounded-lg bg-slate-100 px-3 py-2">
                          Toilets: {property.toilets}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-3 py-2">
                          {property.furnished ? "Furnished" : "Not furnished"}
                        </span>

                        {property.areaSqm !== null && (
                          <span className="rounded-lg bg-slate-100 px-3 py-2">
                            Area: {property.areaSqm} m²
                          </span>
                        )}

                        {property.availableFrom && (
                          <span className="rounded-lg bg-slate-100 px-3 py-2">
                            Available from: {new Date(property.availableFrom).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </section>

                    {property.amenities.length > 0 && (
                      <section>
                        <h3 className="text-sm font-bold text-slate-900">
                          Amenities
                        </h3>

                        <div className="mt-2 flex flex-wrap gap-2">
                          {property.amenities.map((item) => (
                            <span
                              key={item.amenityId}
                              className="rounded-full border border-slate-200 px-3 py-1.5 text-sm text-slate-700"
                            >
                              {item.amenity.name}
                            </span>
                          ))}
                        </div>
                      </section>
                    )}

                    <div className="rounded-lg border border-slate-200 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Submission information
                      </p>

                      <p className="mt-2 text-sm text-slate-700">
                        Property ID: <span className="break-all">{property.id}</span>
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        Submitted: {new Date(property.createdAt).toLocaleString()}
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        Landlord ID: <span className="break-all">{property.landlordId}</span>
                      </p>
                    </div>

                    <section className="border-t border-slate-200 pt-5">
                      <button
                        type="button"
                        onClick={() => void toggleReviewHistory(property.id)}
                        disabled={loadingHistoryId === property.id}
                        className="text-sm font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-50"
                      >
                        {loadingHistoryId === property.id
                          ? "Loading review history..."
                          : expandedHistoryId === property.id
                            ? "Hide review history"
                            : "View review history"}
                      </button>

                      {expandedHistoryId === property.id && (
                        <div className="mt-4 rounded-lg bg-slate-50 p-4">
                          {!history[property.id] ? (
                            <p className="text-sm text-slate-600">
                              Loading review history...
                            </p>
                          ) : history[property.id].reviews.length === 0 ? (
                            <p className="text-sm text-slate-600">
                              No previous review decisions for this property.
                            </p>
                          ) : (
                            <div className="space-y-4">
                              {history[property.id].reviews.map((review) => (
                                <div
                                  key={review.id}
                                  className="border-b border-slate-200 pb-4 last:border-0 last:pb-0"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span
                                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                        review.decision === "APPROVED"
                                          ? "bg-green-100 text-green-800"
                                          : "bg-red-100 text-red-800"
                                      }`}
                                    >
                                      {review.decision}
                                    </span>

                                    <span className="text-xs text-slate-500">
                                      {new Date(review.reviewedAt).toLocaleString()}
                                    </span>
                                  </div>

                                  <p className="mt-2 text-sm text-slate-700">
                                    Reviewed by: {review.reviewer.firstName} {review.reviewer.lastName}
                                  </p>

                                  {review.comments && (
                                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
                                      Comments: {review.comments}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </section>

                    <section className="border-t border-slate-200 pt-5">
                      <label
                        htmlFor={`comments-${property.id}`}
                        className="mb-2 block text-sm font-semibold text-slate-700"
                      >
                        Rejection comments
                      </label>

                      <textarea
                        id={`comments-${property.id}`}
                        rows={3}
                        maxLength={2000}
                        value={comments[property.id] ?? ""}
                        onChange={(event) =>
                          setComments((current) => ({
                            ...current,
                            [property.id]: event.target.value,
                          }))
                        }
                        placeholder="Explain why this property should be rejected (at least 10 characters)."
                        disabled={isProcessing}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
                      />

                      <p className="mt-1 text-xs text-slate-500">
                        {(comments[property.id] ?? "").trim().length}/2000 characters. Minimum 10 characters.
                      </p>
                    </section>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        onClick={() => void handleApprove(property.id)}
                        disabled={isProcessing}
                        className="flex-1 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isProcessing ? "Processing..." : "Approve and publish"}
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleReject(property.id)}
                        disabled={
                          isProcessing ||
                          (comments[property.id] ?? "").trim().length < 10
                        }
                        className="flex-1 rounded-lg bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Reject property
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}


