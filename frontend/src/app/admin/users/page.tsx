"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  getAdministrationUsers,
  getAdministrationUserStatusHistory,
  updateAdministrationUserStatus,
} from "@/features/administration/services/administration.service";

import type {
  AccountStatus,
  AccountStatusHistoryEntry,
  AdministrationUser,
  AdministrationUserRole,
  AdministrationUsersResponse,
} from "@/features/administration/types/administration.types";

const numberFormat = new Intl.NumberFormat("en-UG");

const statusStyles: Record<AccountStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  SUSPENDED: "bg-red-50 text-red-700 ring-red-200",
  DEACTIVATED: "bg-slate-100 text-slate-600 ring-slate-200",
};

const dateFormatter = new Intl.DateTimeFormat("en-UG", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function displayName(user: AdministrationUser) {
  return `${user.firstName} ${user.lastName}`;
}

function displayContact(user: AdministrationUser) {
  return {
    email: user.email || "No email address",
    phone: user.phone || "No phone number",
  };
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [result, setResult] =
    useState<AdministrationUsersResponse | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState<AdministrationUserRole | "">("");
  const [status, setStatus] = useState<AccountStatus | "">("");
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] =
    useState<AdministrationUser | null>(null);

  const [statusHistory, setStatusHistory] = useState<
    AccountStatusHistoryEntry[]
  >([]);
  const [isLoadingStatusHistory, setIsLoadingStatusHistory] =
    useState(false);
  const [statusHistoryError, setStatusHistoryError] =
    useState<string | null>(null);

  const [pendingStatusChange, setPendingStatusChange] = useState<
    { user: AdministrationUser; status: AccountStatus } | null
  >(null);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const [statusActionError, setStatusActionError] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function handleViewUser(user: AdministrationUser) {
    setSelectedUser(user);
    setStatusHistory([]);
    setStatusHistoryError(null);
    setIsLoadingStatusHistory(true);

    try {
      const history = await getAdministrationUserStatusHistory(user.id);
      setStatusHistory(history);
    } catch (requestError) {
      setStatusHistoryError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to load account status history.",
      );
    } finally {
      setIsLoadingStatusHistory(false);
    }
  }
  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getAdministrationUsers({
        keyword,
        role: role || undefined,
        status: status || undefined,
        page,
        limit: 20,
      });

      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load platform users.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [keyword, role, status, page]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKeyword(searchInput);
    setPage(1);
  }

  function clearFilters() {
    setSearchInput("");
    setKeyword("");
    setRole("");
    setStatus("");
    setPage(1);
  }

  async function handleAccountStatusChange() {
    if (!pendingStatusChange || isUpdatingStatus) {
      return;
    }

    const { user, status: newStatus } = pendingStatusChange;
    const reason = suspensionReason.trim();

    if (
      newStatus === "SUSPENDED" &&
      (reason.length < 10 || reason.length > 500)
    ) {
      setStatusActionError(
        "Enter a suspension reason between 10 and 500 characters.",
      );
      return;
    }

    setIsUpdatingStatus(true);
    setStatusActionError(null);
    setStatusFeedback(null);

    try {
      const updatedUser = await updateAdministrationUserStatus(
        user.id,
        {
          status: newStatus,
          ...(newStatus === "SUSPENDED" ? { reason } : {}),
        },
      );

      if (selectedUser?.id === updatedUser.id) {
        setSelectedUser({
          ...selectedUser,
          status: updatedUser.status,
          updatedAt: updatedUser.updatedAt,
        });
      }

      setPendingStatusChange(null);
      setSuspensionReason("");

      setStatusFeedback(
        `${displayName(user)}'s account is now ${updatedUser.status.toLowerCase()}.`,
      );

      await loadUsers();
    } catch (err) {
      setStatusActionError(
        err instanceof Error
          ? err.message
          : "Unable to update the account status.",
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  }
  const users = result?.data ?? [];
  const pagination = result?.pagination;

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            Administration
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            User management
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            View registered accounts, assigned roles and account verification.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={isLoading}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? "Refreshing..." : "Refresh users"}
        </button>
      </div>

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Matching accounts
          </p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {pagination ? numberFormat.format(pagination.total) : "--"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Current page
          </p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {pagination ? `${pagination.page} / ${Math.max(pagination.totalPages, 1)}` : "--"}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Records per page
          </p>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {pagination ? numberFormat.format(pagination.limit) : "--"}
          </p>
        </div>
      </section>

      <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="font-bold text-slate-900">
            Find platform users
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Search by name, email or phone number.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="grid gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_180px_auto_auto]"
        >
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search users..."
            className="min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={role}
            onChange={(event) => {
              setRole(event.target.value as AdministrationUserRole | "");
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All roles</option>
            <option value="ADMINISTRATOR">Administrator</option>
            <option value="LANDLORD">Landlord</option>
            <option value="TENANT">Tenant</option>
          </select>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as AccountStatus | "");
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="DEACTIVATED">Deactivated</option>
          </select>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Search
          </button>

          <button
            type="button"
            onClick={clearFilters}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Clear
          </button>
        </form>
      </section>

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
          <h2 className="font-semibold text-red-800">
            User records unavailable
          </h2>
          <p className="mt-2 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      )}

      {statusFeedback && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {statusFeedback}
        </div>
      )}

      {statusActionError && !pendingStatusChange && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {statusActionError}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-slate-900">
              Registered accounts
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              User information retrieved from the platform database.
            </p>
          </div>

          {pagination && (
            <span className="text-sm text-slate-500">
              {numberFormat.format(pagination.total)} total records
            </span>
          )}
        </div>

        {isLoading && !result ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading user records...
          </div>
        ) : !isLoading && users.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="font-semibold text-slate-800">
              No users found
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-semibold">User</th>
                  <th className="px-5 py-4 font-semibold">Roles</th>
                  <th className="px-5 py-4 font-semibold">Account status</th>
                  <th className="px-5 py-4 font-semibold">Verification</th>
                  <th className="px-5 py-4 font-semibold">Joined</th>
                  <th className="px-5 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        {displayName(user)}
                      </p>
                      <div className="mt-2 space-y-1">
                        <p className="text-sm text-slate-500">
                          {displayContact(user).email}
                        </p>
                        <p className="text-xs text-slate-400">
                          {displayContact(user).phone}
                        </p>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {user.roles.length > 0 ? (
                          user.roles.map((assignment) => (
                            <span
                              key={assignment.role.name}
                              className={`rounded-md px-2 py-1 text-xs font-semibold ${assignment.role.name === "ADMINISTRATOR" ? "bg-purple-50 text-purple-700" : assignment.role.name === "LANDLORD" ? "bg-emerald-50 text-emerald-700" : "bg-blue-50 text-blue-700"}`}
                            >
                              {assignment.role.name.replace("_", " ")}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            No role assigned
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[user.status]}`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="space-y-1.5 text-xs">
                        <p className={user.emailVerified ? "text-emerald-700" : "text-slate-500"}>
                          Email: {user.emailVerified ? "Verified" : "Not verified"}
                        </p>
                        <p className={user.phoneVerified ? "text-emerald-700" : "text-slate-500"}>
                          Phone: {user.phoneVerified ? "Verified" : "Not verified"}
                        </p>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {formatDate(user.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleViewUser(user)}
                          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          View details
                        </button>

                        {user.status === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => {
                              setStatusActionError(null);
                              setPendingStatusChange({
                                user,
                                status: "ACTIVE",
                              });
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            Activate
                          </button>
                        )}

                        {user.status === "ACTIVE" &&
                          currentUser?.id !== user.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setSuspensionReason("");
                                setStatusActionError(null);
                                setPendingStatusChange({
                                  user,
                                  status: "SUSPENDED",
                                });
                              }}
                              className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                            >
                              Suspend
                            </button>
                          )}

                        {user.status === "SUSPENDED" && (
                          <button
                            type="button"
                            onClick={() => {
                              setStatusActionError(null);
                              setPendingStatusChange({
                                user,
                                status: "ACTIVE",
                              });
                            }}
                            className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-col justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages || isLoading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setSelectedUser(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-details-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
                  Account information
                </p>
                <h2
                  id="user-details-title"
                  className="mt-2 text-2xl font-bold text-slate-900"
                >
                  {displayName(selectedUser)}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Registered platform user
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                aria-label="Close user details"
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Email address
                </p>
                <p className="mt-1 break-all text-sm text-slate-800">
                  {selectedUser.email || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Phone number
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {selectedUser.phone || "Not provided"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Account status
                </p>
                <span
                  className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[selectedUser.status]}`}
                >
                  {selectedUser.status}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Assigned roles
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedUser.roles.length > 0 ? (
                    selectedUser.roles.map((assignment) => (
                      <span
                        key={assignment.role.name}
                        className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700"
                      >
                        {assignment.role.name.replace("_", " ")}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">
                      No role assigned
                    </span>
                  )}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Email verification
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {selectedUser.emailVerified ? "Verified" : "Not verified"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Phone verification
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {selectedUser.phoneVerified ? "Verified" : "Not verified"}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Date registered
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {formatDate(selectedUser.createdAt)}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Last updated
                </p>
                <p className="mt-1 text-sm text-slate-800">
                  {formatDate(selectedUser.updatedAt)}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Account ID
                </p>
                <p className="mt-1 break-all font-mono text-xs text-slate-600">
                  {selectedUser.id}
                </p>
              </div>
            </div>

            <section className="mt-7 border-t border-slate-200 pt-6">
              <h3 className="text-base font-bold text-slate-900">
                Account status history
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Recorded changes to this account's status.
              </p>

              {isLoadingStatusHistory ? (
                <p className="mt-4 text-sm text-slate-500">
                  Loading account status history...
                </p>
              ) : statusHistoryError ? (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {statusHistoryError}
                </p>
              ) : statusHistory.length === 0 ? (
                <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                  No status changes have been recorded for this account.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {statusHistory.map((entry) => (
                    <article
                      key={entry.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {entry.previousStatus} {"to"} {entry.newStatus}
                        </p>
                        <span className="text-xs text-slate-500">
                          {new Date(entry.changedAt).toLocaleString("en-UG")}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 text-sm">
                        <p className="text-slate-600">
                          <span className="font-semibold text-slate-800">
                            Administrator:
                          </span>{" "}
                          {entry.administrator.firstName}{" "}
                          {entry.administrator.lastName}
                          {entry.administrator.email
                            ? ` (${entry.administrator.email})`
                            : ""}
                        </p>

                        <p className="text-slate-600">
                          <span className="font-semibold text-slate-800">
                            Reason:
                          </span>{" "}
                          {entry.reason || "No reason provided."}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <div className="mt-7 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                Done
              </button>
            </div>
          </section>
        </div>
      )}

      {pendingStatusChange && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => {
            if (!isUpdatingStatus) {
              setPendingStatusChange(null);
              setSuspensionReason("");
              setStatusActionError(null);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-status-dialog-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h2
              id="account-status-dialog-title"
              className="text-xl font-bold text-slate-900"
            >
              {pendingStatusChange.status === "SUSPENDED"
                ? "Suspend user account"
                : pendingStatusChange.user.status === "PENDING"
                  ? "Activate user account"
                  : "Reactivate user account"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              You are about to change the account status of{" "}
              <span className="font-semibold text-slate-900">
                {displayName(pendingStatusChange.user)}
              </span>{" "}
              from{" "}
              <span className="font-semibold">
                {pendingStatusChange.user.status}
              </span>{" "}
              to{" "}
              <span className="font-semibold">
                {pendingStatusChange.status}
              </span>.
            </p>

            {pendingStatusChange.status === "SUSPENDED" && (
              <div className="mt-5">
                <label
                  htmlFor="suspension-reason"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Reason for suspension
                </label>

                <textarea
                  id="suspension-reason"
                  value={suspensionReason}
                  onChange={(event) => {
                    setSuspensionReason(event.target.value);
                    setStatusActionError(null);
                  }}
                  rows={4}
                  minLength={10}
                  maxLength={500}
                  placeholder="Explain why this account is being suspended..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />

                <div className="mt-1 flex justify-between text-xs text-slate-500">
                  <span>Minimum 10 characters, maximum 500.</span>
                  <span>{suspensionReason.length}/500</span>
                </div>
              </div>
            )}

            {statusActionError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
              >
                {statusActionError}
              </div>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={isUpdatingStatus}
                onClick={() => {
                  setPendingStatusChange(null);
                  setSuspensionReason("");
                  setStatusActionError(null);
                }}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={
                  isUpdatingStatus ||
                  (pendingStatusChange.status === "SUSPENDED" &&
                    (suspensionReason.trim().length < 10 ||
                      suspensionReason.trim().length > 500))
                }
                onClick={() => void handleAccountStatusChange()}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  pendingStatusChange.status === "SUSPENDED"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {isUpdatingStatus
                  ? "Updating..."
                  : pendingStatusChange.status === "SUSPENDED"
                    ? "Confirm suspension"
                    : "Confirm activation"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}







