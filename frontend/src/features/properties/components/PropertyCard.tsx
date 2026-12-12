"use client";

import type { Property } from "../types/property.types";

interface PropertyCardProps {
  property: Property;
  isFavourited?: boolean;
  favouriteBusy?: boolean;
  showFavourite?: boolean;
  onToggleFavourite?: () => void;
}

function formatRent(property: Property): string {
  const amount = Number(property.rentalAmount);

  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: property.currency || "UGX",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPropertyType(type: Property["propertyType"]): string {
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatRentalPeriod(
  period: Property["rentalPeriod"],
): string {
  if (!period) return "";

  return period.charAt(0) + period.slice(1).toLowerCase();
}

export default function PropertyCard({
  property,
  isFavourited = false,
  favouriteBusy = false,
  showFavourite = false,
  onToggleFavourite,
}: PropertyCardProps) {
  const primaryImage =
    property.images.find((image) => image.isPrimary) ??
    property.images[0];

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative h-52 bg-gray-100">
        {primaryImage ? (
          <img
            src={primaryImage.imageUrl}
            alt={primaryImage.altText || property.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="42"
              height="42"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="m3 9 9-7 9 7" />
              <path d="M4 10v10h16V10" />
              <path d="M9 20v-6h6v6" />
            </svg>
            <span className="text-sm">No property image available</span>
          </div>
        )}

        {showFavourite && (
          <button
            type="button"
            onClick={onToggleFavourite}
            disabled={favouriteBusy}
            aria-label={isFavourited ? "Remove from saved properties" : "Save property"}
            aria-pressed={isFavourited}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-2xl shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={isFavourited ? "text-red-600" : "text-gray-500"}>
              {isFavourited ? "♥" : "♡"}
            </span>
          </button>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-700 shadow-sm">
          {formatPropertyType(property.propertyType)}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            {property.title}
          </h3>

          <p className="mt-1 line-clamp-2 text-sm text-gray-500">
            {property.description}
          </p>
        </div>

        <div>
          <p className="text-xl font-bold text-blue-700">
            {formatRent(property)}
          </p>

          <p className="text-xs text-gray-500">
            {property.rentalPeriod
              ? `Per ${formatRentalPeriod(property.rentalPeriod)}`
              : "Rental period not specified"}
          </p>
        </div>

        <div className="flex flex-wrap gap-4 border-t border-gray-100 pt-4 text-sm text-gray-600">
          {property.bedrooms !== null && (
            <span>{property.bedrooms} bedrooms</span>
          )}

          {property.bathrooms !== null && (
            <span>{property.bathrooms} bathrooms</span>
          )}

          {property.areaSqm !== null && (
            <span>{Number(property.areaSqm)} m²</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <span className="text-sm text-gray-500">
            {property.location.name}
          </span>

          <a
            href={`/properties/${encodeURIComponent(property.id)}`}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-800"
          >
            View details
          </a>
        </div>
      </div>
    </article>
  );
}
