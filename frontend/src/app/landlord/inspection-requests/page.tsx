"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  getLandlordInspectionRequests,
  respondToInspectionRequest,
  completeInspectionRequest,
  createRentalDeal,
} from "@/features/properties/services/property.service";

import type {
  InspectionRequest,
  InspectionRequestStatus,
  RespondToInspectionRequestInput,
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

function getMinimumDateTime() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;

  return new Date(now.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

export default function LandlordInspectionRequestsPage() {
  const router = useRouter();

  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const isLandlord =
    isAuthenticated && user?.roles.includes("LANDLORD");

  const [requests, setRequests] = useState<InspectionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyRequestId, setBusyRequestId] = useState("");
  const [rescheduleRequestId, setRescheduleRequestId] = useState("");
  const [proposedDateTime, setProposedDateTime] = useState("");
  const [landlordResponse, setLandlordResponse] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const [dealFormRequestId, setDealFormRequestId] = useState("");
  const [agreedRentalAmount, setAgreedRentalAmount] = useState("");
  const [rentalPeriod, setRentalPeriod] = useState<RentalPeriod>("MONTHLY");

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getLandlordInspectionRequests();
      setRequests(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load inspection requests.",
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
          encodeURIComponent("/landlord/inspection-requests"),
      );
      return;
    }

    if (!isLandlord) {
      router.replace("/");
      return;
    }

    void loadRequests();
  }, [
    authLoading,
    isAuthenticated,
    isLandlord,
    loadRequests,
    router,
  ]);

  async function handleResponse(
    request: InspectionRequest,
    status: RespondToInspectionRequestInput["status"],
  ) {
    if (busyRequestId) return;

    if (
      status === "RESCHEDULE_PROPOSED" &&
      !proposedDateTime
    ) {
      setError("Select an alternative inspection date and time.");
      return;
    }

    if (
      status === "RESCHEDULE_PROPOSED" &&
      new Date(proposedDateTime).getTime() <= Date.now()
    ) {
      setError("The alternative date and time must be in the future.");
      return;
    }

    try {
      setBusyRequestId(request.id);
      setError("");
      setFeedback("");

      const input: RespondToInspectionRequestInput = {
        status,
        ...(status === "RESCHEDULE_PROPOSED"
          ? {
              proposedDateTime: new Date(
                proposedDateTime,
              ).toISOString(),
            }
          : {}),
        ...(landlordResponse.trim()
          ? { landlordResponse: landlordResponse.trim() }
          : {}),
      };

      await respondToInspectionRequest(request.id, input);

      const messages = {
        ACCEPTED: "Inspection request accepted successfully.",
        DECLINED: "Inspection request declined.",
        RESCHEDULE_PROPOSED: "Alternative inspection date sent to the tenant.",
      };

      setFeedback(messages[status]);
      setRescheduleRequestId("");
      setProposedDateTime("");
      setLandlordResponse("");

      const result = await getLandlordInspectionRequests();
      setRequests(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to respond to the inspection request.",
      );
    } finally {
      setBusyRequestId("");
    }
  }

  async function handleCompleteInspection(request: InspectionRequest) {
    if (busyRequestId) return;

    if (
      !window.confirm(
        "Confirm that this property inspection has taken place?"
      )
    ) {
      return;
    }

    try {
      setBusyRequestId(request.id);
      setError("");
      setFeedback("");

      await completeInspectionRequest(request.id);

      setFeedback("Inspection marked as completed successfully.");

      const result = await getLandlordInspectionRequests();
      setRequests(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the inspection.",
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
        "Rental deal created successfully. Both parties can now review and confirm the agreed terms.",
      );

      setDealFormRequestId("");
      setAgreedRentalAmount("");

      const result = await getLandlordInspectionRequests();
      setRequests(result);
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

  if (!isAuthenticated || !isLandlord) {
    return null;
  }

  const pendingCount = requests.filter(
    (request) => request.status === "REQUESTED",
  ).length;

  const acceptedCount = requests.filter(
    (request) => request.status === "ACCEPTED",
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
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
          >
            Back to landlord dashboard
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
            Landlord workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            Inspection requests
          </h1>

          <p className="mt-2 text-slate-600">
            Review tenant requests, arrange property visits, and communicate
            inspection decisions.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total requests</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {requests.length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Awaiting response</p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Accepted inspections</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {acceptedCount}
            </p>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {feedback}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {requests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-slate-900">
              No inspection requests yet
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Tenant requests for your published properties will appear here.
            </p>
            <Link
              href="/landlord"
              className="mt-6 inline-flex rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800"
            >
              View my properties
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((request) => {
              const canRespond = request.status === "REQUESTED";
              const isBusy = busyRequestId === request.id;
              const isRescheduling =
                rescheduleRequestId === request.id;

              const tenantName = [
                request.tenant?.firstName,
                request.tenant?.lastName,
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <article
                  key={request.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <Link
                        href={`/properties/${request.property.id}`}
                        className="text-lg font-bold text-slate-900 hover:text-blue-700"
                      >
                        {request.property.title}
                      </Link>

                      <p className="mt-1 text-sm text-slate-500">
                        {request.property.addressLine ||
                          "Property location not specified"}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Requested on {formatDate(request.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusClasses(request.status)}`}
                    >
                      {formatStatus(request.status)}
                    </span>
                  </div>

                  <div className="grid gap-6 p-5 md:grid-cols-2">
                    <section>
                      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                        Tenant details
                      </h2>

                      <p className="mt-3 font-semibold text-slate-900">
                        {tenantName || "Tenant"}
                      </p>

                      {request.tenant?.email && (
                        <p className="mt-1 text-sm text-slate-600">
                          Email:{" "}
                          <a
                            href={`mailto:${request.tenant.email}`}
                            className="text-blue-700 hover:underline"
                          >
                            {request.tenant.email}
                          </a>
                        </p>
                      )}

                      {request.tenant?.phone && (
                        <p className="mt-1 text-sm text-slate-600">
                          Phone:{" "}
                          <a
                            href={`tel:${request.tenant.phone}`}
                            className="text-blue-700 hover:underline"
                          >
                            {request.tenant.phone}
                          </a>
                        </p>
                      )}

                      {!request.tenant?.email &&
                        !request.tenant?.phone && (
                          <p className="mt-2 text-sm text-slate-500">
                            Contact details are not available.
                          </p>
                        )}

                      {request.tenantMessage && (
                        <div className="mt-4 rounded-lg bg-slate-50 p-3">
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Tenant message
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                            {request.tenantMessage}
                          </p>
                        </div>
                      )}
                    </section>

                    <section>
                      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                        Inspection schedule
                      </h2>

                      <p className="mt-3 text-sm text-slate-600">
                        Requested date and time
                      </p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {formatDate(request.preferredDateTime)}
                      </p>

                      {request.proposedDateTime && (
                        <div className="mt-3 rounded-lg bg-blue-50 p-3">
                          <p className="text-xs font-semibold uppercase text-blue-700">
                            Proposed alternative
                          </p>
                          <p className="mt-1 text-sm font-semibold text-blue-900">
                            {formatDate(request.proposedDateTime)}
                          </p>
                        </div>
                      )}

                      {request.landlordResponse && (
                        <div className="mt-4 rounded-lg bg-slate-50 p-3">
                          <p className="text-xs font-semibold uppercase text-slate-500">
                            Your response
                          </p>
                          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                            {request.landlordResponse}
                          </p>
                        </div>
                      )}

                      {request.respondedAt && (
                        <p className="mt-3 text-xs text-slate-500">
                          Responded on {formatDate(request.respondedAt)}
                        </p>
                      )}
                    </section>
                  </div>

                  {canRespond && (
                    <div className="border-t border-slate-100 bg-slate-50 p-5">
                      <h2 className="font-semibold text-slate-900">
                        Respond to this request
                      </h2>

                      <label
                        htmlFor={`response-${request.id}`}
                        className="mt-4 block text-sm font-medium text-slate-700"
                      >
                        Message to tenant (optional)
                      </label>

                      <textarea
                        id={`response-${request.id}`}
                        value={
                          isRescheduling ? landlordResponse : ""
                        }
                        onChange={(event) => {
                          setRescheduleRequestId(request.id);
                          setLandlordResponse(event.target.value);
                        }}
                        maxLength={1000}
                        rows={3}
                        placeholder="Add information about the inspection or your decision..."
                        className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      />

                      {isRescheduling && (
                        <div className="mt-4">
                          <label
                            htmlFor={`date-${request.id}`}
                            className="block text-sm font-medium text-slate-700"
                          >
                            Alternative inspection date and time
                          </label>

                          <input
                            id={`date-${request.id}`}
                            type="datetime-local"
                            min={getMinimumDateTime()}
                            value={proposedDateTime}
                            onChange={(event) =>
                              setProposedDateTime(event.target.value)
                            }
                            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
                          />
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleResponse(request, "ACCEPTED")
                          }
                          className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isBusy ? "Please wait..." : "Accept request"}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleResponse(request, "DECLINED")
                          }
                          className="rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Decline
                        </button>

                        {isRescheduling ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleResponse(
                                  request,
                                  "RESCHEDULE_PROPOSED",
                                )
                              }
                              className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Propose alternative date
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRescheduleRequestId("");
                                setProposedDateTime("");
                                setLandlordResponse("");
                                setError("");
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setRescheduleRequestId(request.id);
                              setLandlordResponse("");
                              setError("");
                            }}
                            className="rounded-lg border border-blue-300 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Propose another date
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {request.status === "ACCEPTED" && (
                    <div className="border-t border-slate-100 bg-slate-50 p-5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleCompleteInspection(request)
                        }
                        className="rounded-lg bg-purple-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isBusy
                          ? "Please wait..."
                          : "Mark inspection as completed"}
                      </button>
                      <p className="mt-2 text-xs text-slate-500">
                        Use this after the physical property inspection has taken place.
                      </p>
                    </div>
                  )}
                  {request.status === "COMPLETED" && (
                    <div className="border-t border-green-100 bg-green-50 p-5">
                      <h2 className="font-semibold text-green-900">
                        Inspection completed
                      </h2>

                      <p className="mt-2 text-sm text-green-800">
                        If you and the tenant have agreed on the rental terms,
                        create a deal for both parties to review and confirm.
                      </p>

                      {dealFormRequestId === request.id ? (
                        <div className="mt-4 space-y-4">
                          <div>
                            <label
                              htmlFor={`landlord-rental-amount-${request.id}`}
                              className="block text-sm font-medium text-slate-700"
                            >
                              Agreed rental amount
                            </label>

                            <input
                              id={`landlord-rental-amount-${request.id}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={agreedRentalAmount}
                              onChange={(event) =>
                                setAgreedRentalAmount(event.target.value)
                              }
                              placeholder="Enter the agreed amount"
                              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`landlord-rental-period-${request.id}`}
                              className="block text-sm font-medium text-slate-700"
                            >
                              Rental period
                            </label>

                            <select
                              id={`landlord-rental-period-${request.id}`}
                              value={rentalPeriod}
                              onChange={(event) =>
                                setRentalPeriod(event.target.value as RentalPeriod)
                              }
                              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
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
                              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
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
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8">
          <Link
            href="/landlord"
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Return to landlord dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}