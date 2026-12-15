import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";
import { AdminBookingDto } from "@/features/bookings/bookings.service";

export interface AdminDashboardStats {
  todayCount: number;
  todayHomeCount: number;
  todayStudioCount: number;
  totalBookings: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
  totalBookingValue: number;
  totalUsers: number;
  activeServicesCount: number;
  activeCategoriesCount: number;
}

export interface AdminDashboardOverview {
  stats: AdminDashboardStats;
  todayBookings: AdminBookingDto[];
  recentBookings: AdminBookingDto[];
}

export const adminDashboardService = {
  async getOverview(): Promise<ApiClientResponse<AdminDashboardOverview>> {
    return apiClient.get<AdminDashboardOverview>("/api/admin/dashboard");
  },
};
