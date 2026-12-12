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
          <h1 className="text-3xl font-bold text-blue-800">
            SpotFound
          </h1>

          <p className="mt-3 text-gray-600">
            Find rental homes and properties across Uganda.
          </p>

          <div className="mt-8 flex flex-col gap-3">
            <Link
              href="/login"
              className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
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
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="text-2xl font-extrabold tracking-tight text-blue-800"
          >
            SpotFound
          </Link>

          <div className="flex items-center gap-4">
            <NotificationBell />
            {user?.roles.includes("TENANT") && (
              <>
                <Link
                  href="/tenant/favourites"
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  Saved Properties
                </Link>
                <Link
                  href="/tenant/recently-viewed"
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Recently Viewed
                </Link>
                <Link
                  href="/tenant/inspection-requests"
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  My Inspections
                </Link>
                <Link
                  href="/tenant/rental-deals"
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  My Rental Deals
                </Link>
              </>
            )}

            {user?.roles.includes("LANDLORD") && (
              <>
                <Link
                  href="/landlord/inspection-requests"
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  Inspection Requests
                </Link>
                <Link
                  href="/landlord/rental-deals"
                  className="rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
                >
                  Rental Deals
                </Link>
                <Link
                  href="/landlord/properties/new"
                  className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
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
      </header>

      <section className="bg-blue-900 px-6 py-16 text-white">
        <div className="mx-auto max-w-7xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-200">
            Your next home starts here
          </p>

          <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight md:text-5xl">
            Find a place that feels like home.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-7 text-blue-100">
            Explore rooms, apartments, houses and other rental
            properties across Uganda. Connect directly with
            property owners through SpotFound.
          </p>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-8 max-w-7xl px-6">
        <form
          onSubmit={handleSearch}
          className="grid gap-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-lg md:grid-cols-2 lg:grid-cols-4"
        >
          <div>
            <label
              htmlFor="property-keyword"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Search properties
            </label>

            <input
              id="property-keyword"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Enter a property name..."
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="property-type"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Property type
            </label>

            <select
              id="property-type"
              value={propertyType}
              onChange={(event) => setPropertyType(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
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
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Location
            </label>

            <LocationSelector
              value={locationId}
              onChange={setLocationId}
            />
          </div>

          <div>
            <label
              htmlFor="minimum-rent"
              className="mb-2 block text-sm font-semibold text-gray-700"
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
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="maximum-rent"
              className="mb-2 block text-sm font-semibold text-gray-700"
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
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="rental-period"
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Rental period
            </label>

            <select
              id="rental-period"
              value={rentalPeriod}
              onChange={(event) => setRentalPeriod(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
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
              className="mb-2 block text-sm font-semibold text-gray-700"
            >
              Minimum bedrooms
            </label>

            <select
              id="minimum-bedrooms"
              value={minBedrooms}
              onChange={(event) => setMinBedrooms(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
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
                className="h-4 w-4 rounded border-gray-300 text-blue-700 focus:ring-blue-600"
              />
              Furnished properties only
            </label>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Search properties
            </button>
          </div>
        </form>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <PropertyListings filters={appliedFilters} />
      </section>

      <footer className="border-t border-gray-200 bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-sm text-gray-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} SpotFound. All rights reserved.
          </p>

          <p>
            A NAPIRIA rental marketplace initiative.
          </p>
        </div>
      </footer>
    </main>
  );
}
