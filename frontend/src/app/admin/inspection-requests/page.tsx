"use client";

import { useCallback, useEffect, useState } from "react";

import { getAdministrationInspectionRequests } from "@/features/administration/services/administration.service";

import type {
  AdministrationInspectionRequest,
  AdministrationInspectionRequestStatus,
  AdministrationInspectionRequestsResponse,
} from "@/features/administration/types/administration.types";

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  dateStyle: "medium",
  timeStyle: "short",
});

const numberFormat = new Intl.NumberFormat("en-UG", {
  maximumFractionDigits: 2,
});

const statusStyles: Record<AdministrationInspectionRequestStatus, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 ring-amber-200",
  ACCEPTED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  DECLINED: "bg-red-50 text-red-700 ring-red-200",
  RESCHEDULE_PROPOSED: "bg-blue-50 text-blue-700 ring-blue-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
  COMPLETED: "bg-purple-50 text-purple-700 ring-purple-200",
};

const statusLabels: Record<AdministrationInspectionRequestStatus, string> = {
  REQUESTED: "Requested",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  RESCHEDULE_PROPOSED: "Reschedule proposed",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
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

function StatusBadge({
  status,
}: {
  status: AdministrationInspectionRequestStatus;
}) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <div className="mt-1 break-words text-sm text-slate-700">
        {children}
      </div>
    </div>
  );
}

export default function AdminInspectionRequestsPage() {
  const [result, setResult] =
    useState<AdministrationInspectionRequestsResponse | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] =
    useState<AdministrationInspectionRequestStatus | "">("");
  const [page, setPage] = useState(1);

  const [expandedRequestId, setExpandedRequestId] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAdministrationInspectionRequests({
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
          : "Unable to load inspection requests.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [keyword, status, page]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setKeyword(searchInput.trim());
    setExpandedRequestId(null);
  }

  const requests = result?.data ?? [];
  const pagination = result?.pagination;

  const completedCount = requests.filter(
    (request) => request.status === "COMPLETED",
  ).length;

  const pendingCount = requests.filter(
    (request) =>
      request.status === "REQUESTED" ||
      request.status === "RESCHEDULE_PROPOSED",
  ).length;

  const declinedCount = requests.filter(
    (request) => request.status === "DECLINED",
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Platform oversight
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Inspection management
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Review inspection requests, tenant and landlord responses,
            scheduling decisions and completed inspections across SpotFound.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRequests()}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "Refresh records"}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Pending action
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            On this page
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Completed inspections
          </p>
          <p className="mt-2 text-3xl font-bold text-purple-600">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            On this page
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">
            Declined requests
          </p>
          <p className="mt-2 text-3xl font-bold text-red-600">
            {declinedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            On this page
          </p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Inspection records
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Search and review inspection activity.
              </p>
            </div>

            <form
              onSubmit={handleSearch}
              className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-xl"
            >
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search ID, property, tenant or landlord..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
              />

              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Search
              </button>
            </form>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="inspection-status"
              className="text-sm font-medium text-slate-600"
            >
              Filter by status
            </label>

            <select
              id="inspection-status"
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value as AdministrationInspectionRequestStatus | "",
                );
                setPage(1);
                setExpandedRequestId(null);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 sm:w-64"
            >
              <option value="">All statuses</option>
              <option value="REQUESTED">Requested</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="DECLINED">Declined</option>
              <option value="RESCHEDULE_PROPOSED">Reschedule proposed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadRequests()}
              className="mt-2 text-sm font-semibold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-500">
              Loading inspection records...
            </p>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center">
            <h3 className="text-base font-semibold text-slate-900">
              No inspection requests found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try changing your search term or status filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {requests.map((request: AdministrationInspectionRequest) => {
              const expanded = expandedRequestId === request.id;

              return (
                <article key={request.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={request.status} />
                        <span className="text-xs text-slate-400">
                          Request {request.id}
                        </span>
                      </div>

                      <h3 className="mt-3 text-base font-bold text-slate-900">
                        {request.property.title}
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        {request.property.addressLine || "Address not provided"}
                      </p>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Tenant
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {personName(request.tenant)}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {request.tenant.email || request.tenant.phone || "No contact details"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            Landlord
                          </p>
                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {personName(request.landlord)}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {request.landlord.email || request.landlord.phone || "No contact details"}
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 text-sm text-slate-600">
                        <span className="font-semibold">Preferred inspection:</span>{" "}
                        {formatDate(request.preferredDateTime)}
                      </p>

                      {request.proposedDateTime && (
                        <p className="mt-1 text-sm text-blue-700">
                          <span className="font-semibold">Proposed alternative:</span>{" "}
                          {formatDate(request.proposedDateTime)}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRequestId(expanded ? null : request.id)
                      }
                      aria-expanded={expanded}
                      className="shrink-0 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      {expanded ? "Hide details" : "View details"}
                    </button>
                  </div>

                  {expanded && (
                    <div className="mt-5 space-y-5 border-t border-slate-200 pt-5">
                      <div>
                        <h4 className="mb-3 text-sm font-bold text-slate-900">
                          Inspection information
                        </h4>

                        <div className="grid gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
                          <DetailField label="Request ID">
                            {request.id}
                          </DetailField>
                          <DetailField label="Property ID">
                            {request.propertyId}
                          </DetailField>
                          <DetailField label="Property status">
                            {request.property.status.replaceAll("_", " ")}
                          </DetailField>
                          <DetailField label="Preferred date">
                            {formatDate(request.preferredDateTime)}
                          </DetailField>
                          <DetailField label="Proposed date">
                            {formatDate(request.proposedDateTime)}
                          </DetailField>
                          <DetailField label="Response recorded">
                            {formatDate(request.respondedAt)}
                          </DetailField>
                          <DetailField label="Request created">
                            {formatDate(request.createdAt)}
                          </DetailField>
                          <DetailField label="Last updated">
                            {formatDate(request.updatedAt)}
                          </DetailField>
                        </div>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="text-sm font-bold text-slate-900">
                            Tenant details
                          </h4>
                          <div className="mt-3 space-y-3">
                            <DetailField label="Full name">
                              {personName(request.tenant)}
                            </DetailField>
                            <DetailField label="Email">
                              {request.tenant.email || "Not provided"}
                            </DetailField>
                            <DetailField label="Phone">
                              {request.tenant.phone || "Not provided"}
                            </DetailField>
                            <DetailField label="Tenant ID">
                              {request.tenantId}
                            </DetailField>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="text-sm font-bold text-slate-900">
                            Landlord details
                          </h4>
                          <div className="mt-3 space-y-3">
                            <DetailField label="Full name">
                              {personName(request.landlord)}
                            </DetailField>
                            <DetailField label="Email">
                              {request.landlord.email || "Not provided"}
                            </DetailField>
                            <DetailField label="Phone">
                              {request.landlord.phone || "Not provided"}
                            </DetailField>
                            <DetailField label="Landlord ID">
                              {request.landlordId}
                            </DetailField>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="text-sm font-bold text-slate-900">
                            Tenant message
                          </h4>
                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {request.tenantMessage || "No message provided."}
                          </p>
                        </div>

                        <div className="rounded-lg border border-slate-200 p-4">
                          <h4 className="text-sm font-bold text-slate-900">
                            Landlord response
                          </h4>
                          <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {request.landlordResponse || "No response recorded."}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-slate-200 p-4">
                        <h4 className="text-sm font-bold text-slate-900">
                          Property rental details
                        </h4>
                        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          <DetailField label="Rental amount">
                            {formatAmount(
                              request.property.rentalAmount,
                              request.property.currency,
                            )}
                          </DetailField>
                          <DetailField label="Rental period">
                            {request.property.rentalPeriod}
                          </DetailField>
                          <DetailField label="Property address">
                            {request.property.addressLine || "Not provided"}
                          </DetailField>
                        </div>
                      </div>

                      {request.rentalDeal && (
                        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                          <h4 className="text-sm font-bold text-blue-900">
                            Associated rental deal
                          </h4>
                          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <DetailField label="Rental deal ID">
                              {request.rentalDeal.id}
                            </DetailField>
                            <DetailField label="Deal status">
                              {request.rentalDeal.status.replaceAll("_", " ")}
                            </DetailField>
                            <DetailField label="Agreed rental amount">
                              {formatAmount(
                                request.rentalDeal.rentalAmount,
                                request.rentalDeal.currency,
                              )}
                            </DetailField>
                            <DetailField label="Rental period">
                              {request.rentalDeal.rentalPeriod}
                            </DetailField>
                          </div>
                        </div>
                      )}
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
              {pagination.total} total requests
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
    </div>
  );
}
