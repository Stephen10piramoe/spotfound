"use client";

import NotificationBell from "@/features/notifications/components/NotificationBell";

import { useState } from "react";
import { useRouter } from "next/navigation";

import Link from "next/link";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import LocationSelector from "@/features/locations/components/LocationSelector";

import PropertyListings from "@/features/properties/components/PropertyListings";

import type {
  PropertySearchParams,
  PropertyType,
  RentalPeriod,
} from "@/features/properties/types/property.types";

const PROPERTY_TYPES: {
  value: PropertyType;
  label: string;
}[] = [
  { value: "ROOM", label: "Room" },
  { value: "SELF_CONTAINED", label: "Self-contained" },
  { value: "APARTMENT", label: "Apartment" },
  { value: "HOUSE", label: "House" },
  { value: "FURNISHED_APARTMENT", label: "Furnished apartment" },
  { value: "HOSTEL", label: "Hostel" },
  { value: "COMMERCIAL", label: "Commercial" },
];

export default function Home() {
  const router = useRouter();

  const {
    user,
    isLoading,
    isAuthenticated,
    logout,
  } = useAuth();

  const [keyword, setKeyword] = useState("");
  const [locationId, setLocationId] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [rentalPeriod, setRentalPeriod] = useState("");
  const [minBedrooms, setMinBedrooms] = useState("");
  const [furnished, setFurnished] = useState(false);

  const [appliedFilters, setAppliedFilters] =
    useState<PropertySearchParams>({
      page: 1,
      limit: 12,
    });

  const [loggingOut, setLoggingOut] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setAppliedFilters({
      keyword: keyword.trim() || undefined,
      locationId: locationId || undefined,
      propertyType: propertyType
        ? (propertyType as PropertyType)
        : undefined,
      minRent: minRent.trim() ? Number(minRent) : undefined,
      maxRent: maxRent.trim() ? Number(maxRent) : undefined,
      rentalPeriod: rentalPeriod
        ? (rentalPeriod as RentalPeriod)
        : undefined,
      minBedrooms: minBedrooms.trim()
        ? Number(minBedrooms)
        : undefined,
      furnished: furnished ? true : undefined,
      page: 1,
      limit: 12,
    });
  }

  function handleClearFilters() {
    setKeyword("");
    setLocationId("");
    setPropertyType("");
    setMinRent("");
    setMaxRent("");
    setRentalPeriod("");
    setMinBedrooms("");
    setFurnished(false);
    setShowMoreFilters(false);

    setAppliedFilters({
      page: 1,
      limit: 12,
    });
  }

  async function handleLogout() {
    try {
      setLoggingOut(true);
      await logout();
      router.push("/login");
      router.refresh();
    } catch {
      setLoggingOut(false);
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-sm text-gray-500">
          Checking your account...
        </p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-3xl font-bold text-teal-800">
            SpotFound
          </h1>

          <p className="mt-3 text-gray-600">
            Find rental homes and properties across Uganda.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800"
            >
              Log in
            </Link>

            <Link
              href="/register"
              className="rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50"
            >
              Create an account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="shrink-0 text-2xl font-extrabold tracking-tight leading-tight text-teal-800"
          >
            SpotFound
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationBell />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-50 lg:hidden"
            >
              <span className="text-xl" aria-hidden="true">
                {mobileMenuOpen ? "×" : "☰"}
              </span>
            </button>
            {user?.roles.includes("TENANT") && (
              <>
                <Link
                  href="/tenant/favourites"
                  className="hidden lg:inline-flex rounded-lg border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
                >
                  Saved Properties
                </Link>
                <Link
                  href="/tenant/recently-viewed"
                  className="hidden lg:inline-flex rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Recently Viewed
                </Link>
                <Link
                  href="/tenant/inspection-requests"
                  className="hidden lg:inline-flex rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  My Inspections
                </Link>
                <Link
                  href="/tenant/rental-deals"
                  className="hidden lg:inline-flex rounded-lg border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
                >
                  My Rental Deals
                </Link>
              </>
            )}

            {user?.roles.includes("LANDLORD") && (
              <>
                <Link
                  href="/landlord/inspection-requests"
                  className="hidden lg:inline-flex rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Inspection Requests
                </Link>
                <Link
                  href="/landlord/rental-deals"
                  className="hidden lg:inline-flex rounded-lg border border-teal-200 px-4 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
                >
                  Rental Deals
                </Link>
                <Link
                  href="/landlord/properties/new"
                  className="hidden lg:inline-flex rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  + Add Property
                </Link>
              </>
            )}

            <span className="hidden text-sm text-gray-600 sm:block">
              Welcome, {user?.firstName}
            </span>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
            <nav className="mx-auto grid max-w-7xl gap-2" aria-label="Mobile navigation">
              <p className="mb-2 text-sm font-semibold text-slate-500">
                Welcome, {user?.firstName}
              </p>

              {user?.roles.includes("TENANT") && (
                <>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/tenant/favourites" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    Saved Properties
                  </Link>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/tenant/recently-viewed" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    Recently Viewed
                  </Link>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/tenant/inspection-requests" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    My Inspections
                  </Link>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/tenant/rental-deals" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    My Rental Deals
                  </Link>
                </>
              )}

              {user?.roles.includes("LANDLORD") && (
                <>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/landlord/inspection-requests" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    Inspection Requests
                  </Link>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/landlord/rental-deals" className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-800">
                    Rental Deals
                  </Link>
                  <Link onClick={() => setMobileMenuOpen(false)} href="/landlord/properties/new" className="rounded-xl bg-teal-700 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-teal-800">
                    + Add Property
                  </Link>
                </>
              )}
            </nav>
          </div>
        )}
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-teal-950 via-teal-900 to-teal-800 px-5 py-16 text-white sm:px-6 sm:py-20">
        <div className="relative z-10 mx-auto max-w-7xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-200 sm:text-sm">
            Your next home starts here
          </p>

          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold tracking-tight leading-tight leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Find a place that feels like home.
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-teal-50 sm:text-lg">
            Explore rooms, apartments, houses and other rental
            properties across Uganda. Connect directly with
            property owners through SpotFound.
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-10 max-w-7xl px-4 sm:-mt-12 sm:px-6">
        <form
          onSubmit={handleSearch}
          className="grid gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:gap-6 sm:p-8 md:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="property-keyword"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Search properties
            </label>

            <input
              id="property-keyword"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Enter a property name..."
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            />
          </div>

          <div>
            <label
              htmlFor="property-type"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Property type
            </label>

            <select
              id="property-type"
              value={propertyType}
              onChange={(event) => setPropertyType(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            >
              <option value="">All property types</option>

              {PROPERTY_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Location
            </label>

            <LocationSelector
              value={locationId}
              onChange={setLocationId}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMoreFilters((current) => !current)}
            aria-expanded={showMoreFilters}
            className="flex items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-800 transition hover:bg-teal-100 md:col-span-2 lg:col-span-4"
          >
            <span>{showMoreFilters ? "Hide filters" : "More filters"}</span>
            <span aria-hidden="true">{showMoreFilters ? "−" : "+"}</span>
          </button>

          <div className={showMoreFilters ? "contents" : "hidden"}>

          <div>
            <label
              htmlFor="minimum-rent"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Minimum rent (UGX)
            </label>

            <input
              id="minimum-rent"
              type="number"
              min="0"
              step="1000"
              value={minRent}
              onChange={(event) => setMinRent(event.target.value)}
              placeholder="e.g. 100000"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            />
          </div>

          <div>
            <label
              htmlFor="maximum-rent"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Maximum rent (UGX)
            </label>

            <input
              id="maximum-rent"
              type="number"
              min="0"
              step="1000"
              value={maxRent}
              onChange={(event) => setMaxRent(event.target.value)}
              placeholder="e.g. 1000000"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            />
          </div>

          <div>
            <label
              htmlFor="rental-period"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Rental period
            </label>

            <select
              id="rental-period"
              value={rentalPeriod}
              onChange={(event) => setRentalPeriod(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            >
              <option value="">Any rental period</option>
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="minimum-bedrooms"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Minimum bedrooms
            </label>

            <select
              id="minimum-bedrooms"
              value={minBedrooms}
              onChange={(event) => setMinBedrooms(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition hover:border-slate-300 focus:border-teal-600 focus:ring-4 focus:ring-teal-50"
            >
              <option value="">Any number</option>
              <option value="1">1 or more</option>
              <option value="2">2 or more</option>
              <option value="3">3 or more</option>
              <option value="4">4 or more</option>
              <option value="5">5 or more</option>
            </select>
          </div>

          <div className="flex items-center">
            <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-gray-700">
              <input
                type="checkbox"
                checked={furnished}
                onChange={(event) => setFurnished(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-teal-700 focus:ring-blue-600"
              />
              Furnished properties only
            </label>
          </div>

          </div>

          <div className="flex flex-col items-end gap-2 sm:flex-row">
            <button
              type="submit"
              className="w-full rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              Search properties
            </button>

            <button
              type="button"
              onClick={handleClearFilters}
              className="w-full rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-600 transition hover:border-teal-200 hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-50 sm:w-auto"
            >
              Clear filters
            </button>
          </div>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16">
        <PropertyListings filters={appliedFilters} />
      </section>

      <footer className="border-t border-gray-200 bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-sm text-gray-500 sm:flex-row">
          <p>
            Â© {new Date().getFullYear()} SpotFound. All rights reserved.
          </p>

          <p>
            FLORIDA rental marketplace initiative.
          </p>
        </div>
      </footer>
    </main>
  );
}








