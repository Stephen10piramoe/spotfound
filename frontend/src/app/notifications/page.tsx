"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/features/authentication/context/AuthProvider";

import {
  deleteNotification,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markNotificationAsUnread,
} from "@/features/notifications/services/notification.service";

import type {
  AppNotification,
  NotificationsResponse,
} from "@/features/notifications/types/notification.types";

const PAGE_SIZE = 20;

function formatNotificationDate(value: string) {
  return new Date(value).toLocaleString("en-UG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function NotificationsPage() {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isLoading: authLoading,
  } = useAuth();

  const [result, setResult] = useState<NotificationsResponse | null>(null);
  const [filter, setFilter] = useState<"ALL" | "UNREAD">("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getNotifications({
        page,
        limit: PAGE_SIZE,
        unreadOnly: filter === "UNREAD",
      });

      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your notifications.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      router.replace(
        "/login?returnUrl=" +
          encodeURIComponent("/notifications"),
      );
      return;
    }

    void loadNotifications();
  }, [
    authLoading,
    isAuthenticated,
    user,
    router,
    loadNotifications,
  ]);

  async function handleMarkRead(notification: AppNotification): Promise<boolean> {
    if (busyId) return false;

    setBusyId(notification.id);
    setError("");

    try {
      const updated = await markNotificationAsRead(notification.id);

      setResult((current) => {
        if (!current) return current;

        return {
          ...current,
          data: current.data.map((item) =>
            item.id === updated.id ? updated : item,
          ),
          unreadCount: Math.max(
            0,
            current.unreadCount - (notification.isRead ? 0 : 1),
          ),
        };
      });

      return true;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark this notification as read.",
      );
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkUnread(notification: AppNotification) {
    if (busyId) return;

    setBusyId(notification.id);
    setError("");

    try {
      const updated = await markNotificationAsUnread(notification.id);

      setResult((current) => {
        if (!current) return current;

        return {
          ...current,
          data: current.data.map((item) =>
            item.id === updated.id ? updated : item,
          ),
          unreadCount: current.unreadCount + (
            notification.isRead ? 1 : 0
          ),
        };
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark this notification as unread.",
      );
    } finally {
      setBusyId(null);
    }
  }
  async function handleMarkAllRead() {
    if (markingAll || !result?.unreadCount) return;

    setMarkingAll(true);
    setError("");

    try {
      await markAllNotificationsAsRead();
      await loadNotifications();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark all notifications as read.",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleDelete(notificationId: string) {
    if (busyId) return;

    setBusyId(notificationId);
    setError("");

    try {
      await deleteNotification(notificationId);

      const deleted = result?.data.find(
        (item) => item.id === notificationId,
      );

      const remainingTotal = Math.max(
        0,
        (result?.pagination.total ?? 0) - 1,
      );

      const pageSize = result?.pagination.limit ?? 20;
      const remainingPages = Math.ceil(remainingTotal / pageSize);

      setResult((current) => {
        if (!current) return current;

        return {
          ...current,
          data: current.data.filter(
            (item) => item.id !== notificationId,
          ),
          unreadCount: Math.max(
            0,
            current.unreadCount - (deleted && !deleted.isRead ? 1 : 0),
          ),
          pagination: {
            ...current.pagination,
            total: remainingTotal,
            totalPages: remainingPages,
          },
        };
      });

      if (page > Math.max(1, remainingPages)) {
        setPage(Math.max(1, remainingPages));
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete this notification.",
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleFilterChange(nextFilter: "ALL" | "UNREAD") {
    setFilter(nextFilter);
    setPage(1);
  }

  if (authLoading || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <p className="text-gray-600">Loading your notifications...</p>
      </main>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const notifications = result?.data ?? [];
  const totalPages = result?.pagination.totalPages ?? 0;

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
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
            Return home
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-blue-700">
              Your account
            </p>

            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Notifications
            </h1>

            <p className="mt-2 text-gray-600">
              Updates about inspections, rental agreements, and commissions.
            </p>

            <p className="mt-3 text-sm font-medium text-gray-500">
              {result?.unreadCount ?? 0} unread notifications
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll || !result?.unreadCount}
            className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {markingAll ? "Updating..." : "Mark all as read"}
          </button>
        </div>

        <div className="mb-6 flex gap-2 border-b border-gray-200">
          <button
            type="button"
            onClick={() => handleFilterChange("ALL")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              filter === "ALL"
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            All notifications
          </button>

          <button
            type="button"
            onClick={() => handleFilterChange("UNREAD")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              filter === "UNREAD"
                ? "border-blue-700 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Unread
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              {filter === "UNREAD"
                ? "No unread notifications"
                : "No notifications yet"}
            </h2>

            <p className="mt-2 text-gray-600">
              Updates about your SpotFound activities will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <article
                key={notification.id}
                className={`rounded-xl border p-5 transition ${
                  notification.isRead
                    ? "border-gray-200 bg-white"
                    : "border-blue-200 bg-blue-50/60"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 gap-3">
                    <div
                      className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                        notification.isRead
                          ? "bg-gray-300"
                          : "bg-blue-600"
                      }`}
                    />

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-gray-900">
                          {notification.title}
                        </h2>

                        {!notification.isRead && (
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-800">
                            New
                          </span>
                        )}
                      </div>

                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-700">
                        {notification.message}
                      </p>

                      <p className="mt-3 text-xs text-gray-500">
                        {formatNotificationDate(notification.createdAt)}
                      </p>

                      {notification.link && (
                        <Link
                          href={notification.link}
                          onClick={async (event) => {
                            event.preventDefault();

                            if (busyId) return;

                            if (!notification.isRead) {
                              const marked = await handleMarkRead(notification);
                              if (!marked) return;
                            }

                            router.push(notification.link!);
                          }}
                          className="mt-3 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-900"
                        >
                          View details
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-3 sm:flex-col sm:items-end">
                    {!notification.isRead && (
                      <button
                        type="button"
                        disabled={busyId === notification.id}
                        onClick={() => void handleMarkRead(notification)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                      >
                        Mark as read
                      </button>
                    )}

                    {notification.isRead && (
                      <button
                        type="button"
                        disabled={busyId === notification.id}
                        onClick={() => void handleMarkUnread(notification)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50"
                      >
                        Mark as unread
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === notification.id}
                      onClick={() => void handleDelete(notification.id)}
                      className="text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
