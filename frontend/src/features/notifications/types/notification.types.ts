export type NotificationType =
  | "INSPECTION_REQUEST"
  | "INSPECTION_RESPONSE"
  | "INSPECTION_RESCHEDULE"
  | "RENTAL_DEAL"
  | "RENTAL_DEAL_STATUS"
  | "RENTAL_DEAL_DISPUTE"
  | "RENTAL_DEAL_RESOLUTION"
  | "COMMISSION_UPDATE"
  | "SYSTEM";

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsQuery {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
}

export interface NotificationsResponse {
  data: AppNotification[];
  unreadCount: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UnreadNotificationsResponse {
  unreadCount: number;
}
