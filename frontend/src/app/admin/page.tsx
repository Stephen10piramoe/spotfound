"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { getAdministrationDashboardStats } from "@/features/administration/services/administration.service";

import type {
  AdministrationDashboardStats,
} from "@/features/administration/types/administration.types";

const numberFormat = new Intl.NumberFormat("en-UG");

function formatNumber(value: number) {
  return numberFormat.format(value);
}

export default function AdminDashboardPage() {
  const [stats, setStats] =
    useState<AdministrationDashboardStats | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getAdministrationDashboardStats();
      setStats(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load administration statistics.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summaryCards = stats
    ? [
        {
          label: "Total users",
          value: stats.users.total,
          description: "Registered platform accounts",
        },
        {
          label: "Landlords",
          value: stats.users.landlords,
          description: "Accounts with landlord access",
        },
        {
          label: "Tenants",
          value: stats.users.tenants,
          description: "Accounts with tenant access",
        },
        {
          label: "Total properties",
          value: stats.properties.total,
          description: "All recorded property listings",
        },
        {
          label: "Pending property reviews",
          value: stats.properties.pendingReview,
          description: "Listings awaiting approval",
          href: "/admin/properties",
        },
        {
          label: "Pending image reviews",
          value: stats.images.pending,
          description: "Images awaiting moderation",
          href: "/admin/images",
        },
      ]
    : [];

  const propertyStatuses = stats
    ? [
        { label: "Draft", value: stats.properties.draft },
        { label: "Pending review", value: stats.properties.pendingReview },
        { label: "Published", value: stats.properties.published },
        { label: "Rejected", value: stats.properties.rejected },
        { label: "Rented", value: stats.properties.rented },
        { label: "Archived", value: stats.properties.archived },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Dashboard overview
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Monitor platform activity, property listings, users and content moderation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "Refresh statistics"}
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <h2 className="font-semibold text-red-800">
            Dashboard data unavailable
          </h2>

          <p className="mt-2 text-sm text-red-700">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      )}

      {isLoading && !stats ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 shadow-sm">
          Loading platform statistics...
        </div>
      ) : stats ? (
        <>
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Platform statistics
              </h2>

              <span className="text-xs text-slate-500">
                Live database figures
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {summaryCards.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <p className="text-sm font-medium text-slate-500">
                    {card.label}
                  </p>

                  <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                    {formatNumber(card.value)}
                  </p>

                  <p className="mt-2 text-xs text-slate-500">
                    {card.description}
                  </p>

                  {card.href && (
                    <Link
                      href={card.href}
                      className="mt-4 inline-block text-sm font-semibold text-blue-700 hover:text-blue-900"
                    >
                      Open review queue
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </section>

          <div className="mt-8 grid gap-6 xl:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Property status
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Current distribution of property listings.
              </p>

              <div className="mt-6 divide-y divide-slate-100">
                {propertyStatuses.map((status) => (
                  <div
                    key={status.label}
                    className="flex items-center justify-between py-3"
                  >
                    <span className="text-sm text-slate-600">
                      {status.label}
                    </span>

                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {formatNumber(status.value)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 border-t border-slate-200 pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">
                    Total properties
                  </span>

                  <span className="text-lg font-bold text-slate-900">
                    {formatNumber(stats.properties.total)}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-900">
                Moderation activity
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Recorded administrator review activity.
              </p>

              <div className="mt-6 space-y-4">
                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Property review records
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatNumber(stats.moderation.propertyReviews)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Image review records
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {formatNumber(stats.moderation.imageReviews)}
                  </p>
                </div>

                <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                  <p className="text-sm font-medium text-blue-800">
                    Total moderation review records
                  </p>
                  <p className="mt-2 text-2xl font-bold text-blue-900">
                    {formatNumber(stats.moderation.totalReviews)}
                  </p>
                </div>
              </div>
            </section>
          </div>

          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Administration workspace
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Open an available moderation workspace.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Link
                href="/admin/properties"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Property reviews
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Inspect submitted listings and approve or reject properties.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Open property reviews
                </span>
              </Link>

              <Link
                href="/admin/images"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Image moderation
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Review landlord-submitted property images before publication.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Open image moderation
                </span>
              </Link>
              <Link
                href="/admin/inspection-requests"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Inspection requests
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Review tenant inspection requests, landlord responses, proposed dates and completed or cancelled inspections.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Open inspection management
                </span>
              </Link>

              <Link
                href="/admin/rental-deals"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Rental deal management
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Review rental agreements, inspect deal histories and resolve tenant-landlord disputes.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Open rental deal management
                </span>
              </Link>

              <Link
                href="/admin/commissions"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Commission management
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Track rental commissions, record payments and manage waivers.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Open commission management
                </span>
              </Link>

              <Link
                href="/admin/commission-settings"
                className="rounded-lg border border-slate-200 p-5 transition hover:border-blue-300 hover:bg-blue-50"
              >
                <h3 className="font-semibold text-slate-900">
                  Commission settings
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Configure the commission rate, currency and collection limits.
                </p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">
                  Configure commissions
                </span>
              </Link>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
