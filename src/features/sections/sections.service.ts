import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

export type DynamicSectionType =
  | "promo"
  | "announcement"
  | "gallery"
  | "testimonial"
  | "faq"
  | "custom";

export type DynamicSectionPlatform = "web" | "mobile" | "both";

export interface DynamicSectionItem {
  title: string;
  subtitle?: string;
  value?: string;
  imageUrl?: string;
}

export interface DynamicSectionDto {
  id: string;
  key: string;
  title: string;
  subtitle?: string;
  badge?: string;
  description?: string;
  sectionType: DynamicSectionType;
  platform: DynamicSectionPlatform;
  imageUrl?: string;
  ctaText?: string;
  ctaLink?: string;
  serviceIds?: string[];
  items: DynamicSectionItem[];
  priority?: number;
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DynamicSectionPayload {
  key?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  description?: string;
  sectionType?: DynamicSectionType;
  platform?: DynamicSectionPlatform;
  imageUrl?: string;
  ctaText?: string;
  ctaLink?: string;
  serviceIds?: string[];
  items?: DynamicSectionItem[];
  priority?: number;
  displayOrder?: number;
  isActive?: boolean;
}

export interface DynamicSectionStats {
  total: number;
  active: number;
  web: number;
  mobile: number;
}

export const adminSectionsService = {
  async getSections(params?: {
    platform?: string;
    sectionType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiClientResponse<DynamicSectionDto[], DynamicSectionStats>> {
    return apiClient.get<DynamicSectionDto[], DynamicSectionStats>(
      "/api/admin/sections",
      params
    );
  },

  async getStats(): Promise<ApiClientResponse<DynamicSectionStats>> {
    return apiClient.get<DynamicSectionStats>("/api/admin/sections/stats");
  },

  async createSection(
    payload: DynamicSectionPayload
  ): Promise<ApiClientResponse<DynamicSectionDto>> {
    return apiClient.post<DynamicSectionDto>("/api/admin/sections", payload);
  },

  async updateSection(
    id: string,
    payload: Partial<DynamicSectionPayload>
  ): Promise<ApiClientResponse<DynamicSectionDto>> {
    return apiClient.patch<DynamicSectionDto>(
      `/api/admin/sections/${encodeURIComponent(id)}`,
      payload
    );
  },

  async toggleSection(
    id: string
  ): Promise<ApiClientResponse<DynamicSectionDto>> {
    return apiClient.patch<DynamicSectionDto>(
      `/api/admin/sections/${encodeURIComponent(id)}/toggle`,
      {}
    );
  },

  async deleteSection(id: string): Promise<ApiClientResponse<{ id: string }>> {
    return apiClient.delete<{ id: string }>(
      `/api/admin/sections/${encodeURIComponent(id)}`
    );
  },
};
