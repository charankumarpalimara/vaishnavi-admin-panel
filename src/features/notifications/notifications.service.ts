import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

export interface AdminNotificationLogDto {
  id: string;
  title: string;
  body: string;
  targetType: "all" | "user" | "token";
  targetUserId?: string;
  targetName?: string;
  totalTargeted: number;
  successCount: number;
  failureCount: number;
  status: "sent" | "partial" | "failed" | "skipped";
  errorMessage?: string;
  createdAt?: string;
}

export interface AdminNotificationStats {
  firebaseEnabled: boolean;
  registeredDevices: number;
  totalCampaigns: number;
}

export interface SendPushNotificationPayload {
  title: string;
  body: string;
  targetType: "all" | "user" | "token";
  userId?: string;
  token?: string;
  data?: Record<string, string>;
}

export const adminNotificationsService = {
  async getNotifications(params: {
    page?: number;
    limit?: number;
    search?: string;
  } = {}): Promise<
    ApiClientResponse<AdminNotificationLogDto[], AdminNotificationStats>
  > {
    return apiClient.get<AdminNotificationLogDto[], AdminNotificationStats>(
      "/api/admin/notifications",
      {
        page: params.page ?? 1,
        limit: params.limit ?? 15,
        search: params.search?.trim() || undefined,
      }
    );
  },

  async sendNotification(
    payload: SendPushNotificationPayload
  ): Promise<ApiClientResponse<AdminNotificationLogDto>> {
    return apiClient.post<AdminNotificationLogDto>(
      "/api/admin/notifications/send",
      payload
    );
  },
};
