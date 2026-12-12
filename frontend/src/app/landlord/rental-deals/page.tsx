"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  getLandlordRentalDeals,
  confirmRentalDeal,
  updateRentalDealStatus,
} from "@/features/properties/services/property.service";

import type {
  RentalDeal,
  RentalDealStatus,
} from "@/features/properties/types/property.types";

function formatDate(value: string | null) {
  if (!value) return "Not yet confirmed";

  return new Date(value).toLocaleString("en-UG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatAmount(amount: string | number, currency: string) {
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

function formatStatus(status: string) {
  return status.replaceAll("_", " ");
}

function getStatusClasses(status: RentalDealStatus) {
  switch (status) {
    case "PENDING_CONFIRMATION":
      return "bg-yellow-100 text-yellow-800";
    case "CONFIRMED":
      return "bg-green-100 text-green-800";
    case "CANCELLED":
      return "bg-gray-100 text-gray-700";
    case "DISPUTED":
      return "bg-red-100 text-red-800";
    case "RESOLVED":
      return "bg-blue-100 text-blue-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function getCommissionClasses(status?: string) {
  switch (status) {
    case "PAID":
      return "bg-green-100 text-green-800";
    case "WAIVED":
      return "bg-gray-100 text-gray-700";
    case "PENDING":
      return "bg-yellow-100 text-yellow-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

export default function LandlordRentalDealsPage() {
  const router = useRouter();

  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const isLandlord =
    isAuthenticated && user?.roles.includes("LANDLORD");

  const [deals, setDeals] = useState<RentalDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyDealId, setBusyDealId] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [statusPanelDealId, setStatusPanelDealId] = useState("");
  const [statusAction, setStatusAction] = useState<
    "CANCELLED" | "DISPUTED"
  >("CANCELLED");
  const [statusReason, setStatusReason] = useState("");

  const loadDeals = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getLandlordRentalDeals();

      setDeals(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load landlord rental deals.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.replace(
        "/login?returnUrl=" +
          encodeURIComponent("/landlord/rental-deals"),
      );
      return;
    }

    if (!isLandlord) {
      router.replace("/");
      return;
    }

    void loadDeals();
  }, [
    authLoading,
    isAuthenticated,
    isLandlord,
    loadDeals,
    router,
  ]);

  async function handleConfirmation(deal: RentalDeal) {
    if (busyDealId) return;

    if (
      !window.confirm(
        "Confirm that you agree to this rental deal and its stated terms?",
      )
    ) {
      return;
    }

    try {
      setBusyDealId(deal.id);
      setError("");
      setFeedback("");

      await confirmRentalDeal(deal.id, {});

      setFeedback(
        "Your confirmation was recorded. The deal becomes confirmed after both parties agree.",
      );

      await loadDeals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to confirm the rental deal.",
      );
    } finally {
      setBusyDealId("");
    }
  }

  function openStatusPanel(
    deal: RentalDeal,
    action: "CANCELLED" | "DISPUTED",
  ) {
    setStatusPanelDealId(deal.id);
    setStatusAction(action);
    setStatusReason("");
    setError("");
  }

  async function handleStatusUpdate(deal: RentalDeal) {
    if (busyDealId) return;

    const reason = statusReason.trim();

    if (reason.length < 10) {
      setError("Please provide a reason of at least 10 characters.");
      return;
    }

    const actionLabel =
      statusAction === "CANCELLED" ? "cancel this deal" : "dispute this deal";

    if (!window.confirm(`Are you sure you want to ${actionLabel}?`)) {
      return;
    }

    try {
      setBusyDealId(deal.id);
      setError("");
      setFeedback("");

      await updateRentalDealStatus(deal.id, {
        status: statusAction,
        reason,
      });

      setFeedback(
        statusAction === "CANCELLED"
          ? "The rental deal has been cancelled."
          : "Your rental deal dispute has been submitted.",
      );

      setStatusPanelDealId("");
      setStatusReason("");

      await loadDeals();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the rental deal.",
      );
    } finally {
      setBusyDealId("");
    }
  }

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <p className="text-gray-600">
          Loading your rental deals...
        </p>
      </main>
    );
  }

  if (!isAuthenticated || !isLandlord) {
    return null;
  }

  const pendingCount = deals.filter(
    (deal) => deal.status === "PENDING_CONFIRMATION",
  ).length;

  const confirmedCount = deals.filter(
    (deal) => deal.status === "CONFIRMED",
  ).length;

  const disputedCount = deals.filter(
    (deal) => deal.status === "DISPUTED",
  ).length;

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

          <Link
            href="/landlord"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Landlord dashboard
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Landlord workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Rental Deals
          </h1>

          <p className="mt-2 text-gray-600">
            Manage rental agreements, confirm completed arrangements,
            communicate with tenants and track transaction records.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Total deals</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {deals.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Awaiting confirmation</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Confirmed deals</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {confirmedCount}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Disputed deals</p>
            <p className="mt-2 text-3xl font-bold text-red-700">
              {disputedCount}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {feedback}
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

        {deals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              No rental deals yet
            </h2>

            <p className="mt-2 text-gray-600">
              Deals created after completed inspections of your properties
              will appear here.
            </p>

            <Link
              href="/landlord/inspection-requests"
              className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
            >
              View inspection requests
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {deals.map((deal) => {
              const isBusy = busyDealId === deal.id;

              const canCancel =
                deal.status === "PENDING_CONFIRMATION";

              const canDispute = [
                "PENDING_CONFIRMATION",
                "CONFIRMED",
              ].includes(deal.status);

              return (
                <article
                  key={deal.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-start">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">
                        <Link
                          href={`/properties/${deal.property.id}`}
                          className="hover:text-blue-700"
                        >
                          {deal.property.title}
                        </Link>
                      </h2>

                      <p className="mt-1 text-sm text-gray-600">
                        {deal.property.addressLine ||
                          deal.property.location?.name ||
                          "Location not specified"}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        Created {formatDate(deal.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(deal.status)}`}
                    >
                      {formatStatus(deal.status)}
                    </span>
                  </div>

                  <div className="grid gap-6 p-6 md:grid-cols-2 lg:grid-cols-3">
                    <section>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Agreed rental amount
                      </h3>

                      <p className="mt-2 text-xl font-bold text-gray-900">
                        {formatAmount(
                          deal.agreedRentalAmount,
                          deal.currency,
                        )}
                      </p>

                      <p className="mt-1 text-sm text-gray-500">
                        {formatStatus(deal.rentalPeriod)}
                      </p>
                    </section>

                    <section>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Tenant
                      </h3>

                      <p className="mt-2 font-semibold text-gray-900">
                        {deal.tenant
                          ? `${deal.tenant.firstName} ${deal.tenant.lastName}`
                          : "Tenant"}
                      </p>

                      {deal.tenant?.phone && (
                        <p className="mt-1 text-sm text-gray-600">
                          Phone:{" "}
                          <a
                            href={`tel:${deal.tenant.phone}`}
                            className="text-blue-700 hover:underline"
                          >
                            {deal.tenant.phone}
                          </a>
                        </p>
                      )}

                      {deal.tenant?.email && (
                        <p className="mt-1 break-all text-sm text-gray-600">
                          Email:{" "}
                          <a
                            href={`mailto:${deal.tenant.email}`}
                            className="text-blue-700 hover:underline"
                          >
                            {deal.tenant.email}
                          </a>
                        </p>
                      )}
                    </section>

                    <section>
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Deal reference
                      </h3>

                      <p className="mt-2 break-all text-sm font-medium text-gray-900">
                        {deal.id}
                      </p>

                      {deal.confirmedAt && (
                        <p className="mt-2 text-sm text-green-700">
                          Confirmed {formatDate(deal.confirmedAt)}
                        </p>
                      )}
                    </section>
                  </div>

                  <div className="mx-6 rounded-xl border border-gray-200 p-5">
                    <h3 className="font-semibold text-gray-900">
                      Confirmation progress
                    </h3>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          Tenant confirmation
                        </p>

                        <p className={`mt-1 text-sm ${
                          deal.tenantConfirmedAt
                            ? "text-green-700"
                            : "text-yellow-700"
                        }`}>
                          {deal.tenantConfirmedAt
                            ? `Confirmed ${formatDate(deal.tenantConfirmedAt)}`
                            : "Awaiting tenant confirmation"}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          Your confirmation
                        </p>

                        <p className={`mt-1 text-sm ${
                          deal.landlordConfirmedAt
                            ? "text-green-700"
                            : "text-yellow-700"
                        }`}>
                          {deal.landlordConfirmedAt
                            ? `Confirmed ${formatDate(deal.landlordConfirmedAt)}`
                            : "Awaiting your confirmation"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {deal.commission && (
                    <div className="mx-6 mt-5 rounded-xl border border-gray-200 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="font-semibold text-gray-900">
                          Commission record
                        </h3>

                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getCommissionClasses(deal.commission.status)}`}>
                          {formatStatus(deal.commission.status)}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div>
                          <p className="text-xs text-gray-500">
                            Commission rate
                          </p>
                          <p className="mt-1 font-semibold text-gray-900">
                            {Number(deal.commission.commissionRate)}%
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Commission amount
                          </p>
                          <p className="mt-1 font-semibold text-gray-900">
                            {formatAmount(
                              deal.commission.commissionAmount,
                              deal.commission.currency,
                            )}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Record created
                          </p>
                          <p className="mt-1 text-sm text-gray-900">
                            {formatDate(deal.commission.createdAt)}
                          </p>
                        </div>
                      </div>

                      {deal.commission.paymentReference && (
                        <p className="mt-3 text-sm text-gray-600">
                          Payment reference: {deal.commission.paymentReference}
                        </p>
                      )}

                      {deal.commission.waiverReason && (
                        <p className="mt-3 text-sm text-gray-600">
                          Waiver reason: {deal.commission.waiverReason}
                        </p>
                      )}
                    </div>
                  )}

                  {deal.cancellationReason && (
                    <div className="mx-6 mt-5 rounded-lg bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Cancellation reason
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                        {deal.cancellationReason}
                      </p>
                    </div>
                  )}

                  {deal.disputeReason && (
                    <div className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                        Dispute reason
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm text-red-900">
                        {deal.disputeReason}
                      </p>
                    </div>
                  )}

                  {deal.status === "RESOLVED" && (
                    <div className="mx-6 mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
                      <h3 className="font-semibold text-blue-900">
                        Administrator dispute resolution
                      </h3>

                      <p className="mt-3 text-sm font-semibold text-blue-800">
                        Decision:{" "}
                        {deal.disputeResolution === "UPHOLD_DEAL"
                          ? "Rental deal upheld"
                          : deal.disputeResolution === "CANCEL_DEAL"
                            ? "Rental deal cancelled"
                            : "Resolution recorded"}
                      </p>

                      {deal.disputeResolutionReason && (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-blue-900">
                          {deal.disputeResolutionReason}
                        </p>
                      )}

                      {deal.disputeResolvedAt && (
                        <p className="mt-3 text-xs text-blue-700">
                          Resolved: {formatDate(deal.disputeResolvedAt)}
                        </p>
                      )}

                      {deal.disputeResolvedBy && (
                        <p className="mt-1 text-xs text-blue-700">
                          Reviewed by:{" "}
                          {`${deal.disputeResolvedBy.firstName} ${deal.disputeResolvedBy.lastName}`}
                        </p>
                      )}
                    </div>
                  )}

                  {deal.history && deal.history.length > 0 && (
                    <div className="mx-6 mt-6 border-t border-gray-100 pt-5">
                      <h3 className="font-semibold text-gray-900">
                        Transaction history
                      </h3>

                      <div className="mt-4 space-y-4">
                        {deal.history.map((entry) => (
                          <div
                            key={entry.id}
                            className="border-l-2 border-blue-200 pl-4"
                          >
                            <p className="text-sm font-semibold text-gray-900">
                              {formatStatus(entry.action)}
                            </p>

                            {entry.description && (
                              <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">
                                {entry.description}
                              </p>
                            )}

                            <p className="mt-1 text-xs text-gray-400">
                              {entry.actor.firstName} {entry.actor.lastName}
                              {" Â· "}
                              {formatDate(entry.createdAt)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {deal.status === "PENDING_CONFIRMATION" &&
                    !deal.landlordConfirmedAt && (
                      <div className="mx-6 mt-6 border-t border-gray-100 pt-5">
                        <button
                          type="button"
                          onClick={() => void handleConfirmation(deal)}
                          disabled={Boolean(busyDealId)}
                          className="rounded-lg bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                        >
                          {isBusy ? "Processing..." : "Confirm rental deal"}
                        </button>
                      </div>
                    )}

                  {(canCancel || canDispute) && (
                    <div className="mx-6 mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-5">
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() =>
                            openStatusPanel(deal, "CANCELLED")
                          }
                          disabled={Boolean(busyDealId)}
                          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          Cancel deal
                        </button>
                      )}

                      {canDispute && (
                        <button
                          type="button"
                          onClick={() =>
                            openStatusPanel(deal, "DISPUTED")
                          }
                          disabled={Boolean(busyDealId)}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                        >
                          Raise a dispute
                        </button>
                      )}
                    </div>
                  )}

                  {statusPanelDealId === deal.id && (
                    <div className="mx-6 mt-5 rounded-xl border border-gray-200 bg-gray-50 p-5">
                      <h3 className="font-semibold text-gray-900">
                        {statusAction === "CANCELLED"
                          ? "Cancel rental deal"
                          : "Raise a rental deal dispute"}
                      </h3>

                      <p className="mt-2 text-sm text-gray-600">
                        Explain your decision. This reason will be stored
                        in the transaction record.
                      </p>

                      <textarea
                        value={statusReason}
                        onChange={(event) =>
                          setStatusReason(event.target.value)
                        }
                        rows={4}
                        maxLength={1000}
                        placeholder="Enter your reason (at least 10 characters)..."
                        className="mt-4 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />

                      <p className="mt-1 text-right text-xs text-gray-500">
                        {statusReason.length}/1000 characters
                      </p>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => void handleStatusUpdate(deal)}
                          disabled={Boolean(busyDealId) || statusReason.trim().length < 10}
                          className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
                        >
                          {isBusy ? "Submitting..." : "Submit"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setStatusPanelDealId("");
                            setStatusReason("");
                          }}
                          disabled={Boolean(busyDealId)}
                          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-50"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="mx-6 mb-5 mt-5 text-xs text-gray-400">
                    Inspection reference: {deal.inspectionRequestId}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}