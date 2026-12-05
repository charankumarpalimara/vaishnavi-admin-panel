const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" && window.location.hostname === "localhost"
    ? "http://localhost:5001"
    : "https://vaishavi-beauty-services-backend.vercel.app");



// const API_BASE_URL = "https://vaishavi-beauty-services-backend.vercel.app"

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("vaishnavi_admin_token") ||
    localStorage.getItem("vaishnavi_user_token")
  );
}

function getHeaders(customHeaders: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...customHeaders,
  };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export interface ApiPaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiClientResponse<T, TStats = unknown> {
  success: boolean;
  count?: number;
  data: T;
  meta?: {
    pagination?: ApiPaginationMeta;
    stats?: TStats;
  };
  message?: string;
}

export const apiClient = {
  async get<T, TStats = unknown>(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): Promise<ApiClientResponse<T, TStats>> {
    let url = `${API_BASE_URL}${endpoint}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          searchParams.append(key, String(val));
        }
      });
      const query = searchParams.toString();
      if (query) url += `?${query}`;
    }

    const res = await fetch(url, {
      method: "GET",
      headers: getHeaders(),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Request failed with status ${res.status}`);
    }
    return json;
  },

  async post<T>(endpoint: string, body: unknown): Promise<ApiClientResponse<T>> {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Request failed with status ${res.status}`);
    }
    return json;
  },

  async patch<T>(endpoint: string, body: unknown): Promise<ApiClientResponse<T>> {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify(body),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Request failed with status ${res.status}`);
    }
    return json;
  },

  async delete<T>(endpoint: string): Promise<ApiClientResponse<T>> {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "DELETE",
      headers: getHeaders(),
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Request failed with status ${res.status}`);
    }
    return json;
  },

  async upload<T>(
    endpoint: string,
    formData: FormData,
    method: "POST" | "PATCH" | "PUT" = "POST"
  ): Promise<ApiClientResponse<T>> {
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: formData,
    });

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || `Upload failed with status ${res.status}`);
    }
    return json;
  },
};
