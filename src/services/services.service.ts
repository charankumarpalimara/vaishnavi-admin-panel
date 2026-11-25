import { apiClient, ApiClientResponse } from "./apiClient";
import { ServiceItem } from "@/types";

export interface ServiceStatsDto {
  totalServices: number;
  activeCategoriesCount: number;
  popularCount: number;
  minPrice: number;
  maxPrice: number;
  avgPrice: number;
}

export interface CreateServicePayload {
  title: string;
  categoryId: string;
  categoryName?: string;
  price: number;
  originalPrice?: number;
  durationMinutes?: number;
  description?: string;
  inclusions?: string[];
  image?: string;
  isPopular?: boolean;
  tag?: string;
}

export interface UpdateServicePayload {
  title?: string;
  categoryId?: string;
  categoryName?: string;
  price?: number;
  originalPrice?: number;
  durationMinutes?: number;
  description?: string;
  inclusions?: string[];
  image?: string;
  isPopular?: boolean;
  tag?: string;
}

export interface ServicePaginationQuery {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
}

export const servicesApiService = {
  // 👤 User/Public: Fetch paginated services ONLY (no stats exposed to normal clients)
  async getPublicServices(
    query: ServicePaginationQuery = {}
  ): Promise<ApiClientResponse<ServiceItem[]>> {
    return apiClient.get<ServiceItem[]>("/api/services", {
      page: query.page,
      limit: query.limit,
      category: query.category !== "all" ? query.category : undefined,
      search: query.search || undefined,
    });
  },

  // 🔒 Admin: Fetch paginated services WITH full business & catalog stats (Admin Only)
  async getAdminServices(
    query: ServicePaginationQuery = {}
  ): Promise<ApiClientResponse<ServiceItem[], ServiceStatsDto>> {
    return apiClient.get<ServiceItem[], ServiceStatsDto>("/api/services/admin", {
      page: query.page,
      limit: query.limit,
      category: query.category !== "all" ? query.category : undefined,
      search: query.search || undefined,
    });
  },

  // 🔒 Admin: Fetch standalone stats directly (Admin Only)
  async getAdminStats(): Promise<ApiClientResponse<ServiceStatsDto>> {
    return apiClient.get<ServiceStatsDto>("/api/services/admin/stats");
  },

  // Public: Fetch single service by ID
  async getServiceById(id: string): Promise<ApiClientResponse<ServiceItem>> {
    return apiClient.get<ServiceItem>(`/api/services/${id}`);
  },

  // 🔒 Admin: Create new service
  async createService(payload: CreateServicePayload): Promise<ApiClientResponse<ServiceItem>> {
    return apiClient.post<ServiceItem>("/api/services/admin", payload);
  },

  // 🔒 Admin: Update service
  async updateService(id: string, payload: UpdateServicePayload): Promise<ApiClientResponse<ServiceItem>> {
    return apiClient.patch<ServiceItem>(`/api/services/admin/${id}`, payload);
  },

  // 🔒 Admin: Update service price
  async updateServicePrice(id: string, price: number): Promise<ApiClientResponse<ServiceItem>> {
    return apiClient.patch<ServiceItem>(`/api/services/admin/${id}/price`, { price });
  },

  // 🔒 Admin: Delete service
  async deleteService(id: string): Promise<ApiClientResponse<{ deleted: boolean; id: string }>> {
    return apiClient.delete<{ deleted: boolean; id: string }>(`/api/services/admin/${id}`);
  },
};
