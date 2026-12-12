import type {
  AppNotification,
  NotificationsQuery,
  NotificationsResponse,
  UnreadNotificationsResponse,
} from "../types/notification.types";

const API_BASE = "/api/notifications";

async function handleResponse<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      result?.message ?? "The notification request could not be completed.",
    );
  }

  return result as T;
}

export async function getNotifications(
  query: NotificationsQuery = {},
): Promise<NotificationsResponse> {
  const params = new URLSearchParams();

  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.limit !== undefined) params.set("limit", String(query.limit));
  if (query.unreadOnly !== undefined) {
    params.set("unreadOnly", String(query.unreadOnly));
  }

  const suffix = params.toString();

  const response = await fetch(
    `${API_BASE}${suffix ? `?${suffix}` : ""}`,
    { method: "GET", cache: "no-store" },
  );

  return handleResponse<NotificationsResponse>(response);
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await fetch(`${API_BASE}/unread-count`, {
    method: "GET",
    cache: "no-store",
  });

  const result =
    await handleResponse<UnreadNotificationsResponse>(response);

  return result.unreadCount;
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<AppNotification> {
  const response = await fetch(
    `${API_BASE}/${encodeURIComponent(notificationId)}/read`,
    { method: "PATCH" },
  );

  return handleResponse<AppNotification>(response);
}

export async function markNotificationAsUnread(
  notificationId: string,
): Promise<AppNotification> {
  const response = await fetch(
    `${API_BASE}/${encodeURIComponent(notificationId)}/unread`,
    { method: "PATCH" },
  );

  return handleResponse<AppNotification>(response);
}
export async function markAllNotificationsAsRead(): Promise<{
  message: string;
  updatedCount: number;
}> {
  const response = await fetch(`${API_BASE}/read-all`, {
    method: "PATCH",
  });

  return handleResponse(response);
}

export async function deleteNotification(
  notificationId: string,
): Promise<{ message: string }> {
  const response = await fetch(
    `${API_BASE}/${encodeURIComponent(notificationId)}`,
    { method: "DELETE" },
  );

  return handleResponse(response);
}
