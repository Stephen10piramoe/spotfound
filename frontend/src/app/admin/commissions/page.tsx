"use client";

import { useCallback, useEffect, useState } from "react";

import {
  getAdministrationCommissions,
  markAdministrationCommissionPaid,
  waiveAdministrationCommission,
} from "@/features/administration/services/administration.service";

import type {
  AdministrationCommission,
  AdministrationCommissionStatus,
  AdministrationCommissionsResponse,
} from "@/features/administration/types/administration.types";

const numberFormat = new Intl.NumberFormat("en-UG", {
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  dateStyle: "medium",
  timeStyle: "short",
});

const statusStyles: Record<AdministrationCommissionStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  WAIVED: "bg-slate-100 text-slate-600 ring-slate-200",
};

function formatAmount(value: number | string, currency: string) {
  return `${currency} ${numberFormat.format(Number(value))}`;
}

function formatDate(value: string | null) {
  if (!value) return "Not recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Invalid date"
    : dateFormatter.format(date);
}

function personName(person: {
  firstName: string;
  lastName: string;
}) {
  return `${person.firstName} ${person.lastName}`;
}

export default function AdminCommissionsPage() {
  const [result, setResult] =
    useState<AdministrationCommissionsResponse | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] =
    useState<AdministrationCommissionStatus | "">("");
  const [page, setPage] = useState(1);

  const [selectedCommission, setSelectedCommission] =
    useState<AdministrationCommission | null>(null);
  const [action, setAction] = useState<"PAID" | "WAIVED" | null>(null);

  const [paymentReference, setPaymentReference] = useState("");
  const [waiverReason, setWaiverReason] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadCommissions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAdministrationCommissions({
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
          : "Unable to load commission records.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [keyword, status, page]);

  useEffect(() => {
    void loadCommissions();
  }, [loadCommissions]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
    setFeedback(null);
  }

  function openAction(
    commission: AdministrationCommission,
    nextAction: "PAID" | "WAIVED",
  ) {
    setSelectedCommission(commission);
    setAction(nextAction);
    setPaymentReference("");
    setWaiverReason("");
    setError(null);
    setFeedback(null);
  }

  function closeAction() {
    if (isSubmitting) return;

    setSelectedCommission(null);
    setAction(null);
    setPaymentReference("");
    setWaiverReason("");
  }

  async function handleActionSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedCommission || !action || isSubmitting) return;

    if (action === "PAID" && paymentReference.trim().length < 3) {
      setError("Enter a payment reference containing at least 3 characters.");
      return;
    }

    if (action === "WAIVED" && waiverReason.trim().length < 10) {
      setError("The waiver reason must contain at least 10 characters.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      if (action === "PAID") {
        await markAdministrationCommissionPaid(selectedCommission.id, {
          paymentReference: paymentReference.trim(),
        });

        setFeedback("Commission payment recorded successfully.");
      } else {
        await waiveAdministrationCommission(selectedCommission.id, {
          reason: waiverReason.trim(),
        });

        setFeedback("Commission waived successfully.");
      }

      setSelectedCommission(null);
      setAction(null);
      setPaymentReference("");
      setWaiverReason("");

      await loadCommissions();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update this commission record.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const commissions = result?.data ?? [];
  const pagination = result?.pagination;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Financial management
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Commission records
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Review commissions generated by confirmed rental deals, record
            payments and manage approved waivers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCommissions()}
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

      <section className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ["All records", pagination?.total ?? 0],
            [
              "Current page",
              commissions.length,
            ],
            [
              "Pending on this page",
              commissions.filter((item) => item.status === "PENDING").length,
            ],
          ] as [string, number][]
        ).map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
              {numberFormat.format(value)}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="font-semibold text-slate-900">
            Find commission records
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search by property, tenant, landlord or payment reference.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-3 md:grid-cols-[1fr_220px_auto]"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Enter a name, property or reference..."
            className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={status}
            onChange={(event) => {
              setStatus(
                event.target.value as AdministrationCommissionStatus | "",
              );
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
            <option value="WAIVED">Waived</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Search records
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            Commission register
          </h2>

          <span className="text-xs text-slate-500">
            {pagination
              ? `Page ${pagination.page} of ${Math.max(pagination.totalPages, 1)}`
              : " "}
          </span>
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading commission records...
          </div>
        ) : commissions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h3 className="font-semibold text-slate-900">
              No commission records found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try changing the search term or status filter.
            </p>
          </div>
        ) : (
          commissions.map((commission) => (
            <article
              key={commission.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">
                      {commission.rentalDeal.property.title}
                    </h3>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[commission.status]}`}
                    >
                      {commission.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {commission.rentalDeal.property.addressLine ||
                      "No address supplied"}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Commission ID: {commission.id}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Commission amount
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {formatAmount(
                      commission.commissionAmount,
                      commission.currency,
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Rate: {commission.commissionRate}%
                  </p>
                </div>
              </div>

              <div className="grid gap-5 py-5 sm:grid-cols-2 xl:grid-cols-4">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Rental amount
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatAmount(
                      commission.rentalAmount,
                      commission.currency,
                    )}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Tenant
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {personName(commission.rentalDeal.tenant)}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {commission.rentalDeal.tenant.email || "No email"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Landlord
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {personName(commission.rentalDeal.landlord)}
                  </p>
                  <p className="mt-1 break-all text-xs text-slate-500">
                    {commission.rentalDeal.landlord.email || "No email"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Recorded
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatDate(commission.createdAt)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Rental period: {commission.rentalDeal.rentalPeriod}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <div className="text-sm">
                  {commission.status === "PAID" ? (
                    <>
                      <p className="font-medium text-emerald-700">
                        Payment reference: {commission.paymentReference || "Not supplied"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Paid: {formatDate(commission.paidAt)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Recorded by: {commission.paidBy
                          ? `${commission.paidBy.firstName} ${commission.paidBy.lastName} (${commission.paidBy.email})`
                          : "Administrator details unavailable"}
                      </p>
                    </>
                  ) : commission.status === "WAIVED" ? (
                    <>
                      <p className="font-medium text-slate-700">
                        Commission waived
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {commission.waiverReason || "No reason supplied"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Waived: {formatDate(commission.waivedAt)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Waived by: {commission.waivedBy
                          ? `${commission.waivedBy.firstName} ${commission.waivedBy.lastName} (${commission.waivedBy.email})`
                          : "Administrator details unavailable"}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-700">
                      Awaiting payment or an administrator waiver decision.
                    </p>
                  )}
                </div>

                {commission.status === "PENDING" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openAction(commission, "PAID")}
                      className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                    >
                      Record payment
                    </button>

                    <button
                      type="button"
                      onClick={() => openAction(commission, "WAIVED")}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Waive commission
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </section>

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Showing page {pagination.page} of {pagination.totalPages}
            {" · "}
            {numberFormat.format(pagination.total)} records
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= pagination.totalPages || isLoading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedCommission && action && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAction();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="commission-action-title"
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id="commission-action-title"
              className="text-xl font-bold text-slate-900"
            >
              {action === "PAID"
                ? "Record commission payment"
                : "Waive commission"}
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              {selectedCommission.rentalDeal.property.title}
              {" · "}
              {formatAmount(
                selectedCommission.commissionAmount,
                selectedCommission.currency,
              )}
            </p>

            <form onSubmit={handleActionSubmit} className="mt-6 space-y-5">
              {action === "PAID" ? (
                <div>
                  <label
                    htmlFor="paymentReference"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Payment reference
                  </label>

                  <input
                    id="paymentReference"
                    type="text"
                    required
                    minLength={3}
                    maxLength={191}
                    value={paymentReference}
                    onChange={(event) =>
                      setPaymentReference(event.target.value)
                    }
                    placeholder="Enter transaction or receipt reference"
                    className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Enter the reference associated with the received payment.
                  </p>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="waiverReason"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Reason for waiver
                  </label>

                  <textarea
                    id="waiverReason"
                    required
                    minLength={10}
                    maxLength={1000}
                    rows={4}
                    value={waiverReason}
                    onChange={(event) =>
                      setWaiverReason(event.target.value)
                    }
                    placeholder="Explain why this commission is being waived..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    A clear explanation is required for the commission record.
                  </p>
                </div>
              )}

              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={closeAction}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
                    action === "PAID"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-slate-700 hover:bg-slate-800"
                  }`}
                >
                  {isSubmitting
                    ? "Saving..."
                    : action === "PAID"
                      ? "Confirm payment"
                      : "Confirm waiver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}