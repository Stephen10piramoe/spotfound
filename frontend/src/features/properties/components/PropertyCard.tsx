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

function formatRentalPeriod(period: Property["rentalPeriod"]): string {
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
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition-[transform,box-shadow,border-color] duration-300 ease-in-out hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-lg focus-within:ring-2 focus-within:ring-teal-600 focus-within:ring-offset-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-3xl bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300">
        {primaryImage ? (
          <img
            src={primaryImage.imageUrl}
            alt={primaryImage.altText || `Photo of ${property.title}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full bg-slate-100 object-cover transition-transform duration-500 ease-in-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-100 via-white to-teal-50 text-slate-500">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="52"
              height="52"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="m3 9 9-7 9 7" />
              <path d="M4 10v10h16V10" />
              <path d="M9 20v-6h6v6" />
            </svg>
            <span className="text-sm font-semibold tracking-wide">No property image available</span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/15 to-transparent"
        />

        {showFavourite && (
          <button
            type="button"
            onClick={onToggleFavourite}
            disabled={favouriteBusy}
            aria-busy={favouriteBusy}
            aria-label={
              isFavourited
                ? "Remove from saved properties"
                : "Save property"
            }
            aria-pressed={isFavourited}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full sm:h-11 sm:w-11 border border-slate-200 bg-white/95 text-2xl shadow-lg backdrop-blur transition-all duration-300 ease-out hover:scale-110 active:scale-95 hover:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 focus:ring-offset-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span className={`text-xl transition-colors duration-200 sm:text-2xl ${isFavourited ? "scale-110 text-red-600" : "text-slate-500"}`}>
              {isFavourited ? "♥" : "♡"}
            </span>
          </button>
        )}

        <span className="absolute left-3 top-3 max-w-[75%] truncate rounded-full border border-white/90 bg-white/95 px-2.5 py-1.5 text-[11px] font-extrabold tracking-wider text-slate-900 sm:px-3 sm:text-xs shadow-md backdrop-blur">
          {formatPropertyType(property.propertyType)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 sm:gap-4 sm:p-6">
        <div>
          <h3 className="line-clamp-2 min-h-14 text-base font-bold leading-7 tracking-tight text-slate-900 sm:text-lg transition-colors duration-300 group-hover:text-teal-700">
            {property.title}
          </h3>

          <p className="mt-3 line-clamp-2 min-h-12 text-xs leading-6 text-slate-500 sm:text-sm">
            {property.description}
          </p>
        </div>

        <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 via-white to-teal-50/60 px-3 py-4 shadow-sm sm:px-5 sm:py-5">
          <p className="break-words text-xl font-black tracking-tight text-teal-800 sm:text-2xl">
            {formatRent(property)}
          </p>

          <p className="mt-2 text-xs font-bold leading-5 tracking-wide text-teal-700">
            {property.rentalPeriod
              ? `Per ${formatRentalPeriod(property.rentalPeriod)}`
              : "Rental period not specified"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600 sm:text-sm">
          {property.bedrooms !== null && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700">
              <span aria-hidden="true">🛏</span>
              {property.bedrooms} bedrooms
            </span>
          )}

          {property.bathrooms !== null && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700">
              <span aria-hidden="true">🚿</span>
              {property.bathrooms} bathrooms
            </span>
          )}

          {property.areaSqm !== null && (
            <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-slate-700">
              <span aria-hidden="true">↔</span>
              {Number(property.areaSqm)} m²
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-stretch sm:justify-between sm:gap-3">
          <span
            className="flex min-w-0 items-center gap-2 max-w-full self-start rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:self-center sm:text-sm sm:flex-1"
            title={property.location.name}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
             className="shrink-0">
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            <span className="min-w-0 truncate">{property.location.name}</span>
          </span>

          <a
            href={`/properties/${encodeURIComponent(property.id)}`}
            className="inline-flex w-full min-h-11 shrink-0 items-center justify-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-md transition-all duration-300 ease-in-out hover:-translate-y-0.5 hover:bg-teal-800 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-4 sm:w-auto"
          >
            <span>View details</span>
            <span aria-hidden="true" className="ml-2 transition-transform duration-200 group-hover:translate-x-1">→</span>
          </a>
        </div>
      </div>
    </article>
  );
}






















































































