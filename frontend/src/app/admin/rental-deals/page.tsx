"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getAdministrationRentalDeals,
  resolveAdministrationRentalDispute,
} from "@/features/administration/services/administration.service";

import type {
  AdministrationRentalDeal,
  AdministrationRentalDealStatus,
  AdministrationRentalDealsResponse,
  AdministrationRentalDealResolution,
} from "@/features/administration/types/administration.types";

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  dateStyle: "medium",
  timeStyle: "short",
});

const numberFormat = new Intl.NumberFormat("en-UG", {
  maximumFractionDigits: 2,
});

const statusStyles: Record<AdministrationRentalDealStatus, string> = {
  PENDING_CONFIRMATION: "bg-amber-50 text-amber-700 ring-amber-200",
  CONFIRMED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  DISPUTED: "bg-red-50 text-red-700 ring-red-200",
  RESOLVED: "bg-blue-50 text-blue-700 ring-blue-200",
};

const statusLabels: Record<AdministrationRentalDealStatus, string> = {
  PENDING_CONFIRMATION: "Pending confirmation",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  DISPUTED: "Disputed",
  RESOLVED: "Resolved",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Invalid date"
    : dateFormatter.format(date);
}

function formatAmount(value: number | string, currency: string) {
  return `${currency} ${numberFormat.format(Number(value))}`;
}

function personName(person: {
  firstName: string;
  lastName: string;
}) {
  return `${person.firstName} ${person.lastName}`;
}

export default function AdminRentalDealsPage() {
  const [result, setResult] =
    useState<AdministrationRentalDealsResponse | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] =
    useState<AdministrationRentalDealStatus | "">("");
  const [page, setPage] = useState(1);

  const [expandedDealId, setExpandedDealId] = useState<string | null>(null);
  const [selectedDeal, setSelectedDeal] =
    useState<AdministrationRentalDeal | null>(null);

  const [resolution, setResolution] =
    useState<AdministrationRentalDealResolution>("UPHOLD_DEAL");
  const [resolutionReason, setResolutionReason] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadDeals = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAdministrationRentalDeals({
        keyword,
        status: status || undefined,
        page,
        limit: 20,
      });

      setResult(response);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load rental-deal records.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [keyword, status, page]);

  useEffect(() => {
    void loadDeals();
  }, [loadDeals]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
    setFeedback(null);
  }

  function openResolution(deal: AdministrationRentalDeal) {
    setSelectedDeal(deal);
    setResolution("UPHOLD_DEAL");
    setResolutionReason("");
    setError(null);
    setFeedback(null);
  }

  function closeResolution() {
    if (isSubmitting) return;

    setSelectedDeal(null);
    setResolutionReason("");
  }

  async function handleResolutionSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedDeal || isSubmitting) return;

    if (resolutionReason.trim().length < 10) {
      setError("The resolution reason must contain at least 10 characters.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      await resolveAdministrationRentalDispute(selectedDeal.id, {
        resolution,
        reason: resolutionReason.trim(),
      });

      setSelectedDeal(null);
      setResolutionReason("");
      setFeedback("Rental dispute resolved and audit history recorded.");

      await loadDeals();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to resolve this rental dispute.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const deals = result?.data ?? [];
  const pagination = result?.pagination;

  const disputedCount = deals.filter(
    (deal) => deal.status === "DISPUTED",
  ).length;

  const resolvedCount = deals.filter(
    (deal) => deal.status === "RESOLVED",
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Rental operations
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Rental deal management
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Review rental agreements, inspect party confirmations, monitor
            disputed deals and record administrator dispute resolutions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDeals()}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "Refresh records"}
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {feedback}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Deals on this page
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {deals.length}
          </p>
        </div>

        <div className="rounded-xl border border-red-200 bg-white p-5">
          <p className="text-sm font-medium text-red-600">
            Disputed deals on this page
          </p>
          <p className="mt-2 text-2xl font-bold text-red-700">
            {disputedCount}
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-white p-5">
          <p className="text-sm font-medium text-blue-600">
            Resolved deals on this page
          </p>
          <p className="mt-2 text-2xl font-bold text-blue-700">
            {resolvedCount}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <form
          onSubmit={handleSearch}
          className="grid gap-4 md:grid-cols-[1fr_220px_auto]"
        >
          <div>
            <label
              htmlFor="deal-search"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Search rental deals
            </label>
            <input
              id="deal-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Deal ID, property, tenant or landlord..."
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="deal-status"
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Filter by status
            </label>
            <select
              id="deal-status"
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as AdministrationRentalDealStatus | "",
                );
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All statuses</option>
              <option value="PENDING_CONFIRMATION">Pending confirmation</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="DISPUTED">Disputed</option>
              <option value="RESOLVED">Resolved</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 md:w-auto"
            >
              Search
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Rental deal records
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Select a deal to inspect its agreement and audit history.
          </p>
        </div>

        {isLoading ? (
          <div className="px-5 py-16 text-center text-sm text-slate-500">
            Loading rental deals...
          </div>
        ) : deals.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <p className="font-semibold text-slate-800">
              No rental deals found
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Try changing your search terms or status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {deals.map((deal) => {
              const expanded = expandedDealId === deal.id;

              return (
                <article key={deal.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900">
                          {deal.property.title}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${statusStyles[deal.status]}`}
                        >
                          {statusLabels[deal.status]}
                        </span>
                      </div>

                      <p className="mt-1 break-all text-xs text-slate-500">
                        Deal ID: {deal.id}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        {deal.property.addressLine || "Address not provided"}
                      </p>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Agreed rental amount
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {formatAmount(
                              deal.agreedRentalAmount,
                              deal.currency,
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {deal.rentalPeriod}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Tenant
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {personName(deal.tenant)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Landlord
                          </p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {personName(deal.landlord)}
                          </p>
                        </div>
                      </div>

                      <p className="mt-3 text-xs text-slate-500">
                        Created: {formatDate(deal.createdAt)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDealId(expanded ? null : deal.id)
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {expanded ? "Hide details" : "View details"}
                      </button>

                      {deal.status === "DISPUTED" && (
                        <button
                          type="button"
                          onClick={() => openResolution(deal)}
                          className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                        >
                          Resolve dispute
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="mt-5 space-y-5 border-t border-slate-200 pt-5">
                      <div className="grid gap-5 md:grid-cols-2">
                        <div className="rounded-lg bg-slate-50 p-4">
                          <h4 className="font-semibold text-slate-900">
                            Agreement details
                          </h4>
                          <dl className="mt-3 space-y-2 text-sm">
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">Rental amount</dt>
                              <dd className="text-right font-medium text-slate-900">
                                {formatAmount(
                                  deal.agreedRentalAmount,
                                  deal.currency,
                                )}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">Rental period</dt>
                              <dd className="text-right font-medium text-slate-900">
                                {deal.rentalPeriod}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">Property status</dt>
                              <dd className="text-right font-medium text-slate-900">
                                {deal.property.status}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">Inspection date</dt>
                              <dd className="text-right font-medium text-slate-900">
                                {formatDate(
                                  deal.inspectionRequest.preferredDateTime,
                                )}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-slate-500">Inspection status</dt>
                              <dd className="text-right font-medium text-slate-900">
                                {deal.inspectionRequest.status}
                              </dd>
                            </div>
                          </dl>
                        </div>

                        <div className="rounded-lg bg-slate-50 p-4">
                          <h4 className="font-semibold text-slate-900">
                            Party confirmations
                          </h4>
                          <dl className="mt-3 space-y-3 text-sm">
                            <div>
                              <dt className="text-slate-500">Tenant confirmation</dt>
                              <dd className="mt-1 font-medium text-slate-900">
                                {formatDate(deal.tenantConfirmedAt)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Landlord confirmation</dt>
                              <dd className="mt-1 font-medium text-slate-900">
                                {formatDate(deal.landlordConfirmedAt)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-slate-500">Deal confirmed</dt>
                              <dd className="mt-1 font-medium text-slate-900">
                                {formatDate(deal.confirmedAt)}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <h4 className="font-semibold text-slate-900">
                            Tenant contact
                          </h4>
                          <p className="mt-2 text-sm text-slate-700">
                            {personName(deal.tenant)}
                          </p>
                          <p className="text-sm text-slate-500">
                            {deal.tenant.email || "No email"}
                          </p>
                          <p className="text-sm text-slate-500">
                            {deal.tenant.phone || "No phone"}
                          </p>
                        </div>

                        <div>
                          <h4 className="font-semibold text-slate-900">
                            Landlord contact
                          </h4>
                          <p className="mt-2 text-sm text-slate-700">
                            {personName(deal.landlord)}
                          </p>
                          <p className="text-sm text-slate-500">
                            {deal.landlord.email || "No email"}
                          </p>
                          <p className="text-sm text-slate-500">
                            {deal.landlord.phone || "No phone"}
                          </p>
                        </div>
                      </div>

                      {deal.commission && (
                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="font-semibold text-slate-900">
                            Commission record
                          </h4>
                          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            <p>
                              <span className="text-slate-500">Amount: </span>
                              <span className="font-semibold text-slate-900">
                                {formatAmount(
                                  deal.commission.commissionAmount,
                                  deal.commission.currency,
                                )}
                              </span>
                            </p>
                            <p>
                              <span className="text-slate-500">Status: </span>
                              <span className="font-semibold text-slate-900">
                                {deal.commission.status}
                              </span>
                            </p>
                          </div>
                        </div>
                      )}

                      {(deal.cancellationReason || deal.disputeReason) && (
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                          <h4 className="font-semibold text-amber-900">
                            Deal issue details
                          </h4>
                          {deal.cancellationReason && (
                            <p className="mt-2 text-sm text-amber-800">
                              <strong>Cancellation reason:</strong>{" "}
                              {deal.cancellationReason}
                            </p>
                          )}
                          {deal.disputeReason && (
                            <p className="mt-2 text-sm text-amber-800">
                              <strong>Dispute reason:</strong>{" "}
                              {deal.disputeReason}
                            </p>
                          )}
                        </div>
                      )}

                      {deal.disputeResolution && (
                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                          <h4 className="font-semibold text-blue-900">
                            Dispute resolution
                          </h4>
                          <p className="mt-2 text-sm text-blue-800">
                            Decision:{" "}
                            <strong>{deal.disputeResolution}</strong>
                          </p>
                          <p className="mt-1 text-sm text-blue-800">
                            Reason: {deal.disputeResolutionReason}
                          </p>
                          <p className="mt-1 text-sm text-blue-800">
                            Resolved: {formatDate(deal.disputeResolvedAt)}
                          </p>
                          <p className="mt-1 text-sm text-blue-800">
                            Administrator:{" "}
                            {deal.disputeResolvedBy
                              ? `${personName(deal.disputeResolvedBy)} (${deal.disputeResolvedBy.email || "No email"})`
                              : "Administrator details unavailable"}
                          </p>
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-slate-900">
                          Deal audit history
                        </h4>

                        {deal.history.length === 0 ? (
                          <p className="mt-2 text-sm text-slate-500">
                            No history entries recorded.
                          </p>
                        ) : (
                          <ol className="mt-3 space-y-3 border-l-2 border-slate-200 pl-4">
                            {deal.history.map((entry) => (
                              <li key={entry.id} className="relative">
                                <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-blue-500" />
                                <p className="text-sm font-semibold text-slate-900">
                                  {entry.action.replaceAll("_", " ")}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {personName(entry.actor)} ·{" "}
                                  {formatDate(entry.createdAt)}
                                </p>
                                {entry.description && (
                                  <p className="mt-1 text-sm text-slate-600">
                                    {entry.description}
                                  </p>
                                )}
                                <p className="mt-1 text-xs text-slate-500">
                                  {entry.previousStatus || "Initial"}{" "}
                                  {"→"} {entry.newStatus}
                                </p>
                              </li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {pagination && pagination.totalPages > 0 && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Showing page {pagination.page} of {pagination.totalPages} ·{" "}
              {pagination.total} total deals
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || isLoading}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
                disabled={page >= pagination.totalPages || isLoading}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedDeal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeResolution();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="resolve-dispute-title"
            className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id="resolve-dispute-title"
              className="text-xl font-bold text-slate-900"
            >
              Resolve rental dispute
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              {selectedDeal.property.title} · Deal {selectedDeal.id}
            </p>

            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="text-sm font-semibold text-red-800">
                Original dispute reason
              </p>
              <p className="mt-1 text-sm text-red-700">
                {selectedDeal.disputeReason || "No dispute reason recorded."}
              </p>
            </div>

            <form
              onSubmit={handleResolutionSubmit}
              className="mt-6 space-y-5"
            >
              <div>
                <label
                  htmlFor="resolution"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Administrator decision
                </label>
                <select
                  id="resolution"
                  value={resolution}
                  onChange={(event) =>
                    setResolution(
                      event.target.value as AdministrationRentalDealResolution,
                    )
                  }
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="UPHOLD_DEAL">
                    Uphold the rental deal
                  </option>
                  <option value="CANCEL_DEAL">
                    Cancel the rental deal
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="resolution-reason"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Resolution reason
                </label>
                <textarea
                  id="resolution-reason"
                  value={resolutionReason}
                  onChange={(event) =>
                    setResolutionReason(event.target.value)
                  }
                  minLength={10}
                  maxLength={1000}
                  rows={5}
                  required
                  disabled={isSubmitting}
                  placeholder="Explain the evidence considered and why this decision was reached..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Minimum 10 characters; maximum 1,000 characters.
                </p>
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={closeResolution}
                  disabled={isSubmitting}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || resolutionReason.trim().length < 10}
                  className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting ? "Saving resolution..." : "Record resolution"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}