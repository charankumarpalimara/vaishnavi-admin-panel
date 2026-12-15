import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";
import { ServiceItem } from "@/shared/types";

export interface ServiceStatsDto {
  totalServices: number;
  activeCount?: number;
  inactiveCount?: number;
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
  isActive?: boolean;
  imageFile?: File | Blob;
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
  isActive?: boolean;
  imageFile?: File | Blob;
}

export interface ServicePaginationQuery {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  isActive?: boolean | string;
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
      isActive: query.isActive !== undefined && query.isActive !== "all" ? String(query.isActive) : undefined,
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
    if (payload.imageFile) {
      const formData = new FormData();
      formData.append("title", payload.title);
      formData.append("categoryId", payload.categoryId);
      if (payload.categoryName) formData.append("categoryName", payload.categoryName);
      formData.append("price", String(payload.price));
      if (payload.originalPrice !== undefined) formData.append("originalPrice", String(payload.originalPrice));
      if (payload.durationMinutes !== undefined) formData.append("durationMinutes", String(payload.durationMinutes));
      if (payload.description) formData.append("description", payload.description);
      if (payload.inclusions) formData.append("inclusions", JSON.stringify(payload.inclusions));
      if (payload.isPopular !== undefined) formData.append("isPopular", String(payload.isPopular));
      if (payload.tag) formData.append("tag", payload.tag);
      if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));
      if (payload.image) formData.append("image", payload.image);
      formData.append("image", payload.imageFile);
      return apiClient.upload<ServiceItem>("/api/services/admin", formData);
    }
    return apiClient.post<ServiceItem>("/api/services/admin", payload);
  },

  // 🔒 Admin: Update service
  async updateService(id: string, payload: UpdateServicePayload): Promise<ApiClientResponse<ServiceItem>> {
    if (payload.imageFile) {
      const formData = new FormData();
      if (payload.title) formData.append("title", payload.title);
      if (payload.categoryId) formData.append("categoryId", payload.categoryId);
      if (payload.categoryName) formData.append("categoryName", payload.categoryName);
      if (payload.price !== undefined) formData.append("price", String(payload.price));
      if (payload.originalPrice !== undefined) formData.append("originalPrice", String(payload.originalPrice));
      if (payload.durationMinutes !== undefined) formData.append("durationMinutes", String(payload.durationMinutes));
      if (payload.description !== undefined) formData.append("description", payload.description);
      if (payload.inclusions) formData.append("inclusions", JSON.stringify(payload.inclusions));
      if (payload.isPopular !== undefined) formData.append("isPopular", String(payload.isPopular));
      if (payload.tag !== undefined) formData.append("tag", payload.tag);
      if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));
      if (payload.image) formData.append("image", payload.image);
      formData.append("image", payload.imageFile);
      return apiClient.upload<ServiceItem>(`/api/services/admin/${id}`, formData, "PATCH");
    }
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
