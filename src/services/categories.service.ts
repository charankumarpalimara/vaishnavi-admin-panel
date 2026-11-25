import { apiClient, ApiClientResponse } from "./apiClient";
import { ServiceCategory } from "@/types";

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
  imageUrl: string;
  iconKey?: string;
}

export interface UpdateCategoryPayload {
  name?: string;
  badge?: string;
  description?: string;
  imageUrl?: string;
}

export interface CategoryPaginationQuery {
  page?: number;
  limit?: number;
  all?: boolean;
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
  };
}

export const categoriesApiService = {
  // Get paginated categories
  async getCategories(query: CategoryPaginationQuery = {}): Promise<ApiClientResponse<BackendCategoryDto[]>> {
    return apiClient.get<BackendCategoryDto[]>("/api/categories", {
      page: query.page,
      limit: query.limit,
      all: query.all !== undefined ? query.all : true,
    });
  },

  // Get single category by ID
  async getCategoryById(id: string): Promise<ApiClientResponse<BackendCategoryDto>> {
    return apiClient.get<BackendCategoryDto>(`/api/categories/${id}`);
  },

  // Admin: Create new category
  async createCategory(payload: CreateCategoryPayload): Promise<ApiClientResponse<BackendCategoryDto>> {
    return apiClient.post<BackendCategoryDto>("/api/categories/admin", payload);
  },

  // Admin: Update existing category
  async updateCategory(id: string, payload: UpdateCategoryPayload): Promise<ApiClientResponse<BackendCategoryDto>> {
    return apiClient.patch<BackendCategoryDto>(`/api/categories/admin/${id}`, payload);
  },

  // Admin: Delete category
  async deleteCategory(id: string): Promise<ApiClientResponse<{ deleted: boolean; id: string }>> {
    return apiClient.delete<{ deleted: boolean; id: string }>(`/api/categories/admin/${id}`);
  },
};
