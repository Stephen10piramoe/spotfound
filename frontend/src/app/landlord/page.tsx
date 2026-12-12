"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getMyProperties } from "@/features/properties/services/property.service";
import type {
  Property,
  PropertyStatus,
} from "@/features/properties/types/property.types";

const STATUS_STYLES: Record<PropertyStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PENDING_REVIEW: "bg-amber-100 text-amber-800",
  PUBLISHED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
  RENTED: "bg-blue-100 text-blue-800",
  ARCHIVED: "bg-gray-100 text-gray-600",
};

const STATUS_LABELS: Record<PropertyStatus, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Pending review",
  PUBLISHED: "Published",
  REJECTED: "Rejected",
  RENTED: "Rented",
  ARCHIVED: "Archived",
};

function formatRent(property: Property): string {
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: property.currency || "UGX",
    maximumFractionDigits: 0,
  }).format(Number(property.rentalAmount));
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-UG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function SummaryCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default function LandlordDashboardPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProperties() {
      try {
        setIsLoading(true);
        setError("");

        const result = await getMyProperties();

        if (active) {
          setProperties(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your properties.",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProperties();

    return () => {
      active = false;
    };
  }, []);

  const countByStatus = (status: PropertyStatus) =>
    properties.filter((property) => property.status === status).length;

  const summary = [
    {
      label: "Total properties",
      value: properties.length,
      description: "All your submitted properties",
    },
    {
      label: "Drafts",
      value: countByStatus("DRAFT"),
      description: "Saved but not submitted",
    },
    {
      label: "Pending review",
      value: countByStatus("PENDING_REVIEW"),
      description: "Awaiting administrator review",
    },
    {
      label: "Published",
      value: countByStatus("PUBLISHED"),
      description: "Visible to prospective tenants",
    },
    {
      label: "Rejected",
      value: countByStatus("REJECTED"),
      description: "Require your attention",
    },
  ];

  if (isLoading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <p className="text-sm text-slate-500">
          Loading your property dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-blue-700">
            LANDLORD OVERVIEW
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Your properties
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Track your listings and monitor their review status.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/landlord/inspection-requests"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Inspection Requests
          </Link>

          <Link
            href="/landlord/rental-deals"
            className="inline-flex items-center justify-center rounded-lg border border-blue-300 bg-white px-5 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            Rental Deals
          </Link>

          <Link
            href="/landlord/properties/new"
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            + Add a property
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-semibold text-red-800">
            Unable to load properties
          </p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 text-sm font-semibold text-red-800 underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {summary.map((item) => (
          <SummaryCard
            key={item.label}
            label={item.label}
            value={item.value}
            description={item.description}
          />
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Property listings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Properties associated with your landlord account.
            </p>
          </div>
          <span className="text-sm font-medium text-slate-500">
            {properties.length} {properties.length === 1 ? "property" : "properties"}
          </span>
        </div>

        {properties.length === 0 && !error ? (
          <div className="px-6 py-16 text-center">
            <h3 className="text-lg font-semibold text-slate-900">
              You have not added any properties yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              Start by adding a rental property. You can save it as a draft,
              upload photos and submit it for review.
            </p>
            <Link
              href="/landlord/properties/new"
              className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Add your first property
            </Link>
          </div>
        ) : properties.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {properties.map((property) => {
              const primaryImage =
                property.images.find((image) => image.isPrimary) ??
                property.images[0];

              return (
                <article
                  key={property.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="h-24 w-full shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:w-32">
                    {primaryImage ? (
                      <img
                        src={primaryImage.imageUrl}
                        alt={primaryImage.altText || property.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        No photo uploaded
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">
                        {property.title}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          STATUS_STYLES[property.status]
                        }`}
                      >
                        {STATUS_LABELS[property.status]}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      {property.location.name} · {property.propertyType
                        .toLowerCase()
                        .replace(/_/g, " ")}
                    </p>

                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {formatRent(property)}
                      {property.rentalPeriod
                        ? ` / ${property.rentalPeriod.toLowerCase()}`
                        : ""}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Added {formatDate(property.createdAt)}
                    </p>

                    {property.images.some(
                      (image) => image.status === "PENDING",
                    ) && (
                      <p className="mt-2 text-xs font-medium text-amber-700">
                        {property.images.filter(
                          (image) => image.status === "PENDING",
                        ).length} photo(s) awaiting administrator approval.
                      </p>
                    )}

                    {property.reviews[0] && (
                      <div
                        className={`mt-3 rounded-lg border p-3 ${
                          property.reviews[0].decision === "REJECTED"
                            ? "border-red-200 bg-red-50"
                            : "border-green-200 bg-green-50"
                        }`}
                      >
                        <p
                          className={`text-xs font-semibold ${
                            property.reviews[0].decision === "REJECTED"
                              ? "text-red-800"
                              : "text-green-800"
                          }`}
                        >
                          Latest property review: {property.reviews[0].decision}
                        </p>
                        {property.reviews[0].comments && (
                          <p className="mt-1 text-sm text-slate-700">
                            {property.reviews[0].comments}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-500">
                          Reviewed {formatDate(property.reviews[0].reviewedAt)}
                        </p>
                      </div>
                    )}

                    {property.images
                      .filter(
                        (image) =>
                          image.status === "REJECTED" &&
                          image.reviews[0]?.decision === "REJECTED",
                      )
                      .map((image) => (
                        <div
                          key={image.id}
                          className="mt-2 rounded-lg border border-red-200 bg-red-50 p-3"
                        >
                          <p className="text-xs font-semibold text-red-800">
                            Photo rejected
                          </p>
                          {image.reviews[0].comments && (
                            <p className="mt-1 text-sm text-slate-700">
                              {image.reviews[0].comments}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-slate-500">
                            Reviewed {formatDate(image.reviews[0].reviewedAt)}
                          </p>
                        </div>
                      ))}
                  </div>

                  <div className="flex shrink-0 items-center sm:justify-end">
                    {property.status === "PUBLISHED" ? (
                      <Link
                        href={`/properties/${encodeURIComponent(property.id)}`}
                        className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        View listing
                      </Link>
                    ) : property.status === "DRAFT" ||
                      property.status === "REJECTED" ? (
                      <Link
                        href={`/landlord/properties/${encodeURIComponent(property.id)}/edit`}
                        className="rounded-lg border border-blue-300 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                      >
                        {property.status === "REJECTED"
                          ? "Edit and resubmit"
                          : "Continue editing"}
                      </Link>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Processing
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : null}
      </section>
    </div>
  );
}
