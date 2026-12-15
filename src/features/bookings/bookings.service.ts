import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

export interface BookingServiceItemDto {
  id?: string;
  title: string;
  price: number;
  quantity: number;
}

export interface AdminBookingDto {
  id: string;
  userId?: string;
  clientName: string;
  phone: string;
  altPhone?: string;
  serviceType: "home" | "studio";
  address: string;
  date: string;
  timeSlot: string;
  services: BookingServiceItemDto[];
  totalAmount: number;
  status: "Pending" | "Confirmed" | "Completed" | "Cancelled";
  notes?: string;
  createdAt: string;
}

export interface AdminBookingStats {
  totalBookings: number;
  pendingCount: number;
  confirmedCount: number;
  completedCount: number;
  cancelledCount: number;
}

export interface AdminBookingsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  type?: string;
  sortOrder?: "asc" | "desc";
}

export interface CreateAdminBookingPayload {
  clientName: string;
  phone: string;
  altPhone?: string;
  serviceType: "home" | "studio";
  address: string;
  date: string;
  timeSlot: string;
  services: BookingServiceItemDto[];
  totalAmount: number;
  status?: "Pending" | "Confirmed" | "Completed" | "Cancelled";
  notes?: string;
}

export const adminBookingsService = {
  async getBookings(
    query: AdminBookingsQuery = {}
  ): Promise<ApiClientResponse<AdminBookingDto[], AdminBookingStats>> {
    return apiClient.get<AdminBookingDto[], AdminBookingStats>(
      "/api/admin/bookings",
      {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
        search: query.search?.trim() || undefined,
        status:
          query.status && query.status !== "all" ? query.status : undefined,
        type: query.type && query.type !== "all" ? query.type : undefined,
        sortOrder: query.sortOrder || "desc",
      }
    );
  },

  async getBookingById(id: string): Promise<ApiClientResponse<AdminBookingDto>> {
    return apiClient.get<AdminBookingDto>(
      `/api/admin/bookings/${encodeURIComponent(id)}`
    );
  },

  async createBooking(
    payload: CreateAdminBookingPayload
  ): Promise<ApiClientResponse<AdminBookingDto>> {
    return apiClient.post<AdminBookingDto>("/api/admin/bookings", payload);
  },

  async updateBookingStatus(
    id: string,
    status: "Pending" | "Confirmed" | "Completed" | "Cancelled"
  ): Promise<ApiClientResponse<AdminBookingDto>> {
    return apiClient.patch<AdminBookingDto>(
      `/api/admin/bookings/${encodeURIComponent(id)}/status`,
      { status }
    );
  },

  async deleteBooking(id: string): Promise<ApiClientResponse<AdminBookingDto>> {
    return apiClient.delete<AdminBookingDto>(
      `/api/admin/bookings/${encodeURIComponent(id)}`
    );
  },
};
