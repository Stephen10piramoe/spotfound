"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  getMyInspectionRequests,
  respondToProposedInspection,
  createRentalDeal,
} from "@/features/properties/services/property.service";

import type {
  InspectionRequest,
  InspectionRequestStatus,
  RentalPeriod,
} from "@/features/properties/types/property.types";

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-UG", {
    dateStyle: "full",
    timeStyle: "short",
  });
}

function getStatusClasses(status: InspectionRequestStatus) {
  switch (status) {
    case "REQUESTED":
      return "bg-yellow-100 text-yellow-800";
    case "ACCEPTED":
      return "bg-green-100 text-green-800";
    case "DECLINED":
      return "bg-red-100 text-red-800";
    case "RESCHEDULE_PROPOSED":
      return "bg-blue-100 text-blue-800";
    case "CANCELLED":
      return "bg-gray-100 text-gray-700";
    case "COMPLETED":
      return "bg-purple-100 text-purple-800";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function formatStatus(status: InspectionRequestStatus) {
  return status.replaceAll("_", " ");
}

export default function TenantInspectionRequestsPage() {
  const router = useRouter();

  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const isTenant =
    isAuthenticated && user?.roles.includes("TENANT");

  const [requests, setRequests] = useState<InspectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [dealFormRequestId, setDealFormRequestId] = useState("");
  const [agreedRentalAmount, setAgreedRentalAmount] = useState("");
  const [rentalPeriod, setRentalPeriod] = useState<RentalPeriod>("MONTHLY");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getMyInspectionRequests();

      setRequests(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your inspection requests.",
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
          encodeURIComponent("/tenant/inspection-requests"),
      );
      return;
    }

    if (!isTenant) {
      router.replace("/");
      return;
    }

    void loadRequests();
  }, [
    authLoading,
    isAuthenticated,
    isTenant,
    loadRequests,
    router,
  ]);

  async function handleResponse(
    request: InspectionRequest,
    action:
      | "ACCEPT_PROPOSAL"
      | "DECLINE_PROPOSAL"
      | "CANCEL",
  ) {
    if (busyRequestId) return;

    if (
      action === "CANCEL" &&
      !window.confirm(
        "Are you sure you want to cancel this inspection request?",
      )
    ) {
      return;
    }

    try {
      setBusyRequestId(request.id);
      setError("");
      setFeedback("");

      await respondToProposedInspection(request.id, { action });

      const messages = {
        ACCEPT_PROPOSAL: "You accepted the proposed inspection date.",
        DECLINE_PROPOSAL: "You declined the proposed date.",
        CANCEL: "Your inspection request has been cancelled.",
      };

      setFeedback(messages[action]);

      await loadRequests();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the inspection request.",
      );
    } finally {
      setBusyRequestId("");
    }
  }

  async function handleCreateRentalDeal(request: InspectionRequest) {
    if (busyRequestId) return;

    const amount = Number(agreedRentalAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a valid rental amount greater than zero.");
      return;
    }

    try {
      setBusyRequestId(request.id);
      setError("");
      setFeedback("");

      await createRentalDeal(request.id, {
        agreedRentalAmount: amount,
        rentalPeriod,
      });

      setFeedback(
        "Rental deal created successfully. You and the landlord can now review and confirm its terms.",
      );

      setDealFormRequestId("");
      setAgreedRentalAmount("");

      await loadRequests();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create the rental deal.",
      );
    } finally {
      setBusyRequestId("");
    }
  }

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <p className="text-gray-600">
          Loading your inspection requests...
        </p>
      </main>
    );
  }

  if (!isAuthenticated || !isTenant) {
    return null;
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

          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Browse properties
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
            Your tenant account
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            My Inspection Requests
          </h1>

          <p className="mt-2 text-gray-600">
            Track your inspection requests and communicate with landlords
            about suitable viewing dates.
          </p>

          <p className="mt-3 text-sm font-medium text-gray-500">
            {requests.length} inspection{" "}
            {requests.length === 1 ? "request" : "requests"}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
          >
            {feedback}
          </div>
        )}

        {requests.length === 0 && !error ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              No inspection requests yet
            </h2>

            <p className="mt-2 text-gray-600">
              When you request to inspect a property, its details and
              responses from the landlord will appear here.
            </p>

            <Link
              href="/"
              className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
            >
              Explore properties
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((request) => {
              const isBusy = busyRequestId === request.id;

              const canCancel = [
                "REQUESTED",
                "ACCEPTED",
                "RESCHEDULE_PROPOSED",
              ].includes(request.status);

              return (
                <article
                  key={request.id}
                  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">
                        <Link
                          href={`/properties/${request.property.id}`}
                          className="transition hover:text-blue-700"
                        >
                          {request.property.title}
                        </Link>
                      </h2>

                      <p className="mt-1 text-sm text-gray-600">
                        {request.property.addressLine ||
                          request.property.location?.name ||
                          "Location not specified"}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(request.status)}`}
                    >
                      {formatStatus(request.status)}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-5 border-t border-gray-100 pt-5 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Requested inspection date
                      </p>

                      <p className="mt-2 text-sm font-medium text-gray-900">
                        {formatDate(request.preferredDateTime)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Landlord
                      </p>

                      <p className="mt-2 text-sm font-medium text-gray-900">
                        {request.landlord
                          ? `${request.landlord.firstName} ${request.landlord.lastName}`
                          : "Landlord"}
                      </p>
                    </div>
                  </div>

                  {request.tenantMessage && (
                    <div className="mt-5 rounded-lg bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Your message
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                        {request.tenantMessage}
                      </p>
                    </div>
                  )}

                  {request.landlordResponse && (
                    <div className="mt-4 rounded-lg bg-blue-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                        Landlord response
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm text-blue-900">
                        {request.landlordResponse}
                      </p>
                    </div>
                  )}

                  {request.status === "COMPLETED" && (
                    <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-5">
                      <h3 className="font-semibold text-green-900">
                        Inspection completed
                      </h3>

                      <p className="mt-2 text-sm text-green-800">
                        If you and the landlord have agreed to rent this property,
                        create a rental deal with the agreed amount and payment period.
                      </p>

                      {dealFormRequestId === request.id ? (
                        <div className="mt-4 space-y-4">
                          <div>
                            <label
                              htmlFor={`rental-amount-${request.id}`}
                              className="block text-sm font-medium text-gray-700"
                            >
                              Agreed rental amount
                            </label>

                            <input
                              id={`rental-amount-${request.id}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={agreedRentalAmount}
                              onChange={(event) =>
                                setAgreedRentalAmount(event.target.value)
                              }
                              placeholder="Enter the agreed amount"
                              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`rental-period-${request.id}`}
                              className="block text-sm font-medium text-gray-700"
                            >
                              Rental period
                            </label>

                            <select
                              id={`rental-period-${request.id}`}
                              value={rentalPeriod}
                              onChange={(event) =>
                                setRentalPeriod(event.target.value as RentalPeriod)
                              }
                              className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
                            >
                              <option value="DAILY">Daily</option>
                              <option value="WEEKLY">Weekly</option>
                              <option value="MONTHLY">Monthly</option>
                              <option value="YEARLY">Yearly</option>
                            </select>
                          </div>

                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                void handleCreateRentalDeal(request)
                              }
                              disabled={Boolean(busyRequestId)}
                              className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50"
                            >
                              {busyRequestId === request.id
                                ? "Creating deal..."
                                : "Create rental deal"}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDealFormRequestId("");
                                setAgreedRentalAmount("");
                                setError("");
                              }}
                              disabled={Boolean(busyRequestId)}
                              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setDealFormRequestId(request.id);
                            setAgreedRentalAmount(
                              request.property.rentalAmount != null
                                ? String(request.property.rentalAmount)
                                : "",
                            );
                            setRentalPeriod(
                              request.property.rentalPeriod ?? "MONTHLY",
                            );
                            setError("");
                          }}
                          className="mt-4 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
                        >
                          Start rental deal
                        </button>
                      )}
                    </div>
                  )}

                  {request.status === "RESCHEDULE_PROPOSED" &&
                    request.proposedDateTime && (
                      <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
                        <p className="text-sm font-semibold text-blue-900">
                          The landlord proposed a different inspection date.
                        </p>

                        <p className="mt-2 text-sm font-medium text-blue-800">
                          {formatDate(request.proposedDateTime)}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              void handleResponse(
                                request,
                                "ACCEPT_PROPOSAL",
                              )
                            }
                            disabled={Boolean(busyRequestId)}
                            className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                          >
                            {isBusy ? "Updating..." : "Accept new date"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void handleResponse(
                                request,
                                "DECLINE_PROPOSAL",
                              )
                            }
                            disabled={Boolean(busyRequestId)}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                          >
                            Decline new date
                          </button>
                        </div>
                      </div>
                    )}

                  {canCancel && (
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <button
                        type="button"
                        onClick={() =>
                          void handleResponse(request, "CANCEL")
                        }
                        disabled={Boolean(busyRequestId)}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        {isBusy ? "Updating..." : "Cancel inspection request"}
                      </button>
                    </div>
                  )}

                  <p className="mt-5 text-xs text-gray-400">
                    Request submitted{" "}
                    {formatDate(request.createdAt)}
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