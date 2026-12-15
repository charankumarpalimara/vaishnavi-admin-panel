import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

export interface AdminUserDto {
  _id: string;
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  photoUrl?: string;
  role: "user" | "admin";
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminUserStats {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  newThisMonth?: number;
}

export interface AdminUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: "all" | "active" | "inactive";
  sortBy?: "createdAt" | "updatedAt" | "name" | "phone" | "email";
  sortOrder?: "asc" | "desc";
}

export interface CreateAdminUserPayload {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
  password?: string;
  isActive?: boolean;
}

export interface UpdateAdminUserPayload {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  password?: string;
  isActive?: boolean;
}

export const adminUsersService = {
  async getUsers(
    query: AdminUsersQuery = {}
  ): Promise<ApiClientResponse<AdminUserDto[], AdminUserStats>> {
    return apiClient.get<AdminUserDto[], AdminUserStats>("/api/admin/users", {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
      search: query.search?.trim() || undefined,
      status: query.status && query.status !== "all" ? query.status : undefined,
      sortBy: query.sortBy || "createdAt",
      sortOrder: query.sortOrder || "desc",
    });
  },

  async getUserStats(): Promise<ApiClientResponse<AdminUserStats>> {
    return apiClient.get<AdminUserStats>("/api/admin/users/stats");
  },

  async getUserById(id: string): Promise<ApiClientResponse<AdminUserDto>> {
    return apiClient.get<AdminUserDto>(`/api/admin/users/${encodeURIComponent(id)}`);
  },

  async createUser(
    payload: CreateAdminUserPayload
  ): Promise<ApiClientResponse<AdminUserDto>> {
    return apiClient.post<AdminUserDto>("/api/admin/users", payload);
  },

  async updateUser(
    id: string,
    payload: UpdateAdminUserPayload
  ): Promise<ApiClientResponse<AdminUserDto>> {
    return apiClient.patch<AdminUserDto>(
      `/api/admin/users/${encodeURIComponent(id)}`,
      payload
    );
  },

  async toggleUserStatus(
    id: string,
    isActive?: boolean
  ): Promise<ApiClientResponse<AdminUserDto>> {
    return apiClient.patch<AdminUserDto>(
      `/api/admin/users/${encodeURIComponent(id)}/status`,
      isActive !== undefined ? { isActive } : {}
    );
  },

  async deleteUser(id: string): Promise<ApiClientResponse<AdminUserDto>> {
    return apiClient.delete<AdminUserDto>(
      `/api/admin/users/${encodeURIComponent(id)}`
    );
  },
};
