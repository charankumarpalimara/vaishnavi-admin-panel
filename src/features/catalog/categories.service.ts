import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";
import { ServiceCategory } from "@/shared/types";

export interface BackendCategoryDto {
  id: string;
  name: string;
  badge?: string;
  description: string;
  iconKey?: string;
  imageUrl?: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface CreateCategoryPayload {
  name: string;
  badge?: string;
  description?: string;
  imageUrl?: string;
  iconKey?: string;
  isActive?: boolean;
  imageFile?: File | Blob;
}

export interface UpdateCategoryPayload {
  name?: string;
  badge?: string;
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
  imageFile?: File | Blob;
}

export interface CategoryPaginationQuery {
  page?: number;
  limit?: number;
  all?: boolean;
  search?: string;
  isActive?: boolean | string;
}

// Convert Backend Category to UI ServiceCategory type
export function mapBackendToServiceCategory(item: BackendCategoryDto): ServiceCategory {
  return {
    id: item.id,
    name: item.name,
    badge: item.badge,
    description: item.description || "",
    iconName: item.iconKey || "Sparkles",
    image: item.imageUrl,
    isActive: item.isActive !== false,
  };
}

export const categoriesApiService = {
  // User/Public: Get active categories
  async getCategories(query: CategoryPaginationQuery = {}): Promise<ApiClientResponse<BackendCategoryDto[]>> {
    return apiClient.get<BackendCategoryDto[]>("/api/categories", {
      page: query.page,
      limit: query.limit,
      all: query.all !== undefined ? query.all : true,
    });
  },

  // User/Public: Get single category by ID
  async getCategoryById(id: string): Promise<ApiClientResponse<BackendCategoryDto>> {
    return apiClient.get<BackendCategoryDto>(`/api/categories/${id}`);
  },

  // Admin: Get all categories (including inactive)
  async getAdminCategories(query: CategoryPaginationQuery = {}): Promise<ApiClientResponse<BackendCategoryDto[]>> {
    return apiClient.get<BackendCategoryDto[]>("/api/admin/categories", {
      page: query.page,
      limit: query.limit,
      all: query.all !== undefined ? query.all : true,
      search: query.search || undefined,
      isActive:
        query.isActive !== undefined && query.isActive !== "all"
          ? String(query.isActive)
          : undefined,
    });
  },

  // Admin: Create new category
  async createCategory(payload: CreateCategoryPayload): Promise<ApiClientResponse<BackendCategoryDto>> {
    if (payload.imageFile) {
      const formData = new FormData();
      formData.append("name", payload.name);
      if (payload.badge) formData.append("badge", payload.badge);
      if (payload.description) formData.append("description", payload.description);
      if (payload.iconKey) formData.append("iconKey", payload.iconKey);
      if (payload.imageUrl) formData.append("imageUrl", payload.imageUrl);
      if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));
      formData.append("image", payload.imageFile);
      return apiClient.upload<BackendCategoryDto>("/api/admin/categories", formData);
    }
    return apiClient.post<BackendCategoryDto>("/api/admin/categories", payload);
  },

  // Admin: Update existing category
  async updateCategory(id: string, payload: UpdateCategoryPayload): Promise<ApiClientResponse<BackendCategoryDto>> {
    if (payload.imageFile) {
      const formData = new FormData();
      if (payload.name) formData.append("name", payload.name);
      if (payload.badge !== undefined) formData.append("badge", payload.badge);
      if (payload.description !== undefined) formData.append("description", payload.description);
      if (payload.imageUrl) formData.append("imageUrl", payload.imageUrl);
      if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));
      formData.append("image", payload.imageFile);
      return apiClient.upload<BackendCategoryDto>(`/api/admin/categories/${id}`, formData, "PATCH");
    }
    return apiClient.patch<BackendCategoryDto>(`/api/admin/categories/${id}`, payload);
  },

  // Admin: Delete category
  async deleteCategory(id: string): Promise<ApiClientResponse<{ deleted: boolean; id: string }>> {
    return apiClient.delete<{ deleted: boolean; id: string }>(`/api/admin/categories/${id}`);
  },
};
