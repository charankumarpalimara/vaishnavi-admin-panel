import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

// Session storage keys
export const ADMIN_TOKEN_KEY = "vaishnavi_admin_token";
export const ADMIN_USER_KEY = "vaishnavi_admin_user";
export const USER_TOKEN_KEY = "vaishnavi_user_token";
export const USER_INFO_KEY = "vaishnavi_user_info";

export interface AuthUser {
  id: string;
  username: string;
  phone?: string;
  name: string;
  role: "admin" | "user" | string;
  email?: string;
  address?: string;
  avatarUrl?: string;
}

export interface AdminLoginCredentials {
  username?: string;
  phone?: string;
  password: string;
}

export interface UserLoginCredentials {
  phone: string;
  name?: string;
}

export interface UserRegisterPayload {
  phone: string;
  name: string;
  email?: string;
  address?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  address?: string;
  phone?: string;
  altPhone?: string;
  photoUrl?: string;
}

export interface LoginResponseData {
  token: string;
  user: AuthUser;
  expiresIn?: string;
}

export const authApiService = {
  /**
   * Authenticate administrator with username/phone and password
   * Calls POST /api/admin/auth/login
   */
  async adminLogin(
    credentials: AdminLoginCredentials
  ): Promise<ApiClientResponse<LoginResponseData>> {
    return apiClient.post<LoginResponseData>("/api/admin/auth/login", {
      username: credentials.username?.trim(),
      phone: credentials.phone?.trim(),
      password: credentials.password,
    });
  },

  /**
   * Authenticate client/customer by mobile number (auto-registers if new)
   * Calls POST /api/user/auth/login
   */
  async userLogin(
    credentials: UserLoginCredentials
  ): Promise<ApiClientResponse<LoginResponseData>> {
    return apiClient.post<LoginResponseData>("/api/user/auth/login", {
      phone: credentials.phone.trim(),
      name: credentials.name?.trim(),
    });
  },

  /**
   * Explicitly register a new client user
   * Calls POST /api/user/auth/register
   */
  async registerUser(
    payload: UserRegisterPayload
  ): Promise<ApiClientResponse<LoginResponseData>> {
    return apiClient.post<LoginResponseData>("/api/user/auth/register", {
      phone: payload.phone.trim(),
      name: payload.name.trim(),
      email: payload.email?.trim(),
      address: payload.address?.trim(),
    });
  },

  /**
   * Fetch current authenticated admin profile
   * Calls GET /api/admin/auth/me
   */
  async getAdminProfile(): Promise<ApiClientResponse<AuthUser>> {
    return apiClient.get<AuthUser>("/api/admin/auth/me");
  },

  /**
   * Fetch current authenticated user profile
   * Calls GET /api/user/profile
   */
  async getUserProfile(): Promise<ApiClientResponse<AuthUser>> {
    return apiClient.get<AuthUser>("/api/user/profile");
  },

  /**
   * Update client user profile details
   * Calls PATCH /api/user/profile
   */
  async updateUserProfile(
    payload: UpdateProfilePayload
  ): Promise<ApiClientResponse<AuthUser>> {
    return apiClient.patch<AuthUser>("/api/user/profile", payload);
  },

  // ==========================================
  // Session & LocalStorage Helpers
  // ==========================================

  saveAdminSession(token: string, user: AuthUser): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
  },

  getAdminSession(): { token: string | null; user: AuthUser | null } {
    if (typeof window === "undefined") return { token: null, user: null };
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    const userStr = localStorage.getItem(ADMIN_USER_KEY);
    let user: AuthUser | null = null;
    if (userStr) {
      try {
        user = JSON.parse(userStr);
      } catch {
        user = null;
      }
    }
    return { token, user };
  },

  clearAdminSession(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  },

  isAdminAuthenticated(): boolean {
    if (typeof window === "undefined") return false;
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    return Boolean(token && token.trim().length > 0);
  },

  saveUserSession(token: string, user: AuthUser): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(USER_TOKEN_KEY, token);
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
  },

  getUserSession(): { token: string | null; user: AuthUser | null } {
    if (typeof window === "undefined") return { token: null, user: null };
    const token = localStorage.getItem(USER_TOKEN_KEY);
    const userStr = localStorage.getItem(USER_INFO_KEY);
    let user: AuthUser | null = null;
    if (userStr) {
      try {
        user = JSON.parse(userStr);
      } catch {
        user = null;
      }
    }
    return { token, user };
  },

  clearUserSession(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem(USER_INFO_KEY);
  },

  isUserAuthenticated(): boolean {
    if (typeof window === "undefined") return false;
    const token = localStorage.getItem(USER_TOKEN_KEY);
    return Boolean(token && token.trim().length > 0);
  },
};
