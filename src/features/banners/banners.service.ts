import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";
import { BannerItem, BannerPlatform, BannerScreen } from "@/shared/types";

export const INITIAL_BANNERS: BannerItem[] = [
  {
    id: "banner-web-1",
    title: "Wedding Season Bridal Glow",
    subtitle:
      "Signature HD Muhurtham Bridal Makeup & Saree Draping with Complimentary Hair Poola Jada",
    badge: "Grand Bridal Offer",
    discountText: "Save 30%",
    imageUrl:
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/#packages",
    buttonText: "Explore Packages",
    platform: "web",
    screen: "web_hero",
    placement: "web_hero",
    displayOrder: 1,
    isActive: true,
    createdAt: "2026-11-01T10:00:00Z",
  },
  {
    id: "banner-web-2",
    title: "Flawless Saree Draping at Doorstep",
    subtitle:
      "Specialist Box Pleats, Mermaid & South Indian Bridal Silks styling by Vaishnavi in Hyderabad",
    badge: "Specialist Service",
    discountText: "Starts ₹399",
    imageUrl:
      "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/#saree",
    buttonText: "Book Draping",
    platform: "web",
    screen: "web_hero",
    placement: "web_hero",
    displayOrder: 2,
    isActive: true,
    createdAt: "2026-11-05T10:00:00Z",
  },
  {
    id: "banner-mobile-1",
    title: "Party Ready Trio (Hair + Makeup + Saree)",
    subtitle:
      "Salon-grade transformation right at your doorstep in Bahadurpally, Pragathi Nagar & Miyapur",
    badge: "Trending on App",
    discountText: "Flat ₹2,799",
    imageUrl:
      "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/services",
    buttonText: "Book Trio",
    platform: "mobile",
    screen: "mobile_home",
    placement: "mobile_home",
    displayOrder: 1,
    isActive: true,
    createdAt: "2026-11-08T10:00:00Z",
  },
  {
    id: "banner-mobile-2",
    title: "Welcome to Vaishnavi Beauty",
    subtitle:
      "Sign in or register to unlock instant welcome perks, certified doorstep artists & quick appointments",
    badge: "Member Perks",
    discountText: "₹200 Off First Service",
    imageUrl:
      "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80",
    linkUrl: "/auth",
    buttonText: "Get Started",
    platform: "mobile",
    screen: "mobile_auth",
    placement: "mobile_auth",
    displayOrder: 1,
    isActive: true,
    createdAt: "2026-11-12T10:00:00Z",
  },
];

const LOCAL_STORAGE_BANNERS = "vaishnavi_admin_banners";

export interface CreateBannerPayload {
  title: string;
  subtitle?: string;
  badge?: string;
  discountText?: string;
  imageUrl?: string;
  imageFile?: File | Blob;
  linkUrl?: string;
  buttonText?: string;
  platform: BannerPlatform;
  screen: BannerScreen;
  placement?: string;
  displayOrder?: number;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
}

export type UpdateBannerPayload = Partial<CreateBannerPayload>;

export interface BannerQueryFilter {
  platform?: string;
  screen?: string;
  placement?: string;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
  all?: boolean;
}

export interface BannerStats {
  total: number;
  active: number;
  webHeroCount: number;
  mobileCount: number;
  mobileHomeCount?: number;
  mobileAuthCount?: number;
}

function getStoredBanners(): BannerItem[] {
  if (typeof window === "undefined") return INITIAL_BANNERS;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BANNERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((b) => ({
          ...b,
          platform: b.platform || (b.placement?.startsWith("mobile") ? "mobile" : "web"),
          screen:
            b.screen === "mobile_login" || b.screen === "mobile_register" || b.screen === "mobile_auth"
              ? "mobile_auth"
              : b.screen === "mobile_home" || b.placement === "mobile_home"
                ? "mobile_home"
                : "web_hero",
        }));
      }
    }
  } catch {
    // fallback
  }
  return INITIAL_BANNERS;
}

function saveStoredBanners(banners: BannerItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_STORAGE_BANNERS, JSON.stringify(banners));
  } catch {
    // ignore
  }
}

export const bannersApiService = {
  /**
   * Fetch all banners with optional platform, screen, and status filtering
   */
  async getBanners(
    query: BannerQueryFilter = {}
  ): Promise<ApiClientResponse<BannerItem[], BannerStats>> {
    try {
      const params: Record<string, string | number | boolean | undefined> = {
        platform: query.platform === "all" ? undefined : query.platform,
        screen: query.screen === "all" ? undefined : query.screen,
        isActive: query.isActive,
        search: query.search || undefined,
        page: query.page,
        limit: query.limit,
        all: query.all,
      };

      const res = await apiClient.get<BannerItem[], BannerStats>(
        "/api/admin/banners",
        params
      );
      if (res.success && Array.isArray(res.data)) {
        saveStoredBanners(res.data);
        return res;
      }
    } catch {
      // LocalStorage / Mock fallback if backend is offline
    }

    let items = getStoredBanners();

    if (query.platform && query.platform !== "all") {
      items = items.filter((b) => b.platform === query.platform);
    }
    if (query.screen && query.screen !== "all") {
      items = items.filter((b) => b.screen === query.screen);
    }
    if (query.isActive !== undefined) {
      items = items.filter((b) => b.isActive === query.isActive);
    }
    if (query.search) {
      const s = query.search.toLowerCase();
      items = items.filter(
        (b) =>
          b.title.toLowerCase().includes(s) ||
          b.subtitle?.toLowerCase().includes(s) ||
          b.badge?.toLowerCase().includes(s) ||
          b.discountText?.toLowerCase().includes(s)
      );
    }

    // Sort by displayOrder ascending
    items.sort((a, b) => a.displayOrder - b.displayOrder);

    const allBanners = getStoredBanners();
    const stats: BannerStats = {
      total: allBanners.length,
      active: allBanners.filter((b) => b.isActive).length,
      webHeroCount: allBanners.filter((b) => b.platform === "web").length,
      mobileCount: allBanners.filter((b) => b.platform === "mobile").length,
      mobileHomeCount: allBanners.filter((b) => b.screen === "mobile_home").length,
      mobileAuthCount: allBanners.filter((b) => b.screen === "mobile_auth").length,
    };

    const totalMatching = items.length;
    const page = query.page || 1;
    const limit = query.limit || 8;
    const isAll = query.all === true;
    const totalPages = isAll ? 1 : Math.ceil(totalMatching / limit) || 1;
    const paginatedItems = isAll ? items : items.slice((page - 1) * limit, page * limit);

    return {
      success: true,
      count: paginatedItems.length,
      data: paginatedItems,
      meta: {
        stats,
        pagination: {
          page,
          limit,
          total: totalMatching,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    };
  },

  /**
   * Create a new banner - sends binary file via multipart/form-data directly to backend
   */
  async createBanner(
    payload: CreateBannerPayload
  ): Promise<ApiClientResponse<BannerItem>> {
    try {
      if (payload.imageFile) {
        const formData = new FormData();
        formData.append("image", payload.imageFile);
        formData.append("title", payload.title);
        if (payload.subtitle) formData.append("subtitle", payload.subtitle);
        if (payload.badge) formData.append("badge", payload.badge);
        if (payload.discountText) formData.append("discountText", payload.discountText);
        if (payload.buttonText) formData.append("buttonText", payload.buttonText);
        if (payload.linkUrl) formData.append("linkUrl", payload.linkUrl);
        formData.append("platform", payload.platform);
        formData.append("screen", payload.screen);
        formData.append("placement", payload.placement || payload.screen);
        if (payload.displayOrder !== undefined) formData.append("displayOrder", String(payload.displayOrder));
        if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));

        const res = await apiClient.upload<BannerItem>("/api/admin/banners", formData);
        if (res.success && res.data) {
          const stored = getStoredBanners();
          stored.push(res.data);
          saveStoredBanners(stored);
          return res;
        }
      } else {
        const res = await apiClient.post<BannerItem>("/api/admin/banners", payload);
        if (res.success && res.data) {
          const stored = getStoredBanners();
          stored.push(res.data);
          saveStoredBanners(stored);
          return res;
        }
      }
    } catch {
      // fallback
    }

    const current = getStoredBanners();
    const newBanner: BannerItem = {
      id: `banner-${Date.now()}`,
      title: payload.title,
      subtitle: payload.subtitle,
      badge: payload.badge,
      discountText: payload.discountText,
      imageUrl: payload.imageUrl || "",
      linkUrl: payload.linkUrl || "/#services",
      buttonText: payload.buttonText || "Book Now",
      platform: payload.platform,
      screen: payload.screen,
      placement: payload.screen,
      displayOrder: payload.displayOrder ?? current.length + 1,
      isActive: payload.isActive !== false,
      startDate: payload.startDate,
      endDate: payload.endDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    current.push(newBanner);
    saveStoredBanners(current);

    return {
      success: true,
      data: newBanner,
      message: "Banner created successfully",
    };
  },

  /**
   * Create multiple banners in batch for a placement
   */
  async createManyBanners(
    payloads: CreateBannerPayload[]
  ): Promise<ApiClientResponse<BannerItem[]>> {
    try {
      const res = await apiClient.post<BannerItem[]>("/api/admin/banners", payloads);
      if (res.success && Array.isArray(res.data)) {
        const stored = getStoredBanners();
        stored.push(...res.data);
        saveStoredBanners(stored);
        return res;
      }
    } catch {
      // fallback
    }

    const createdList: BannerItem[] = [];
    const stored = getStoredBanners();
    for (const payload of payloads) {
      const newItem: BannerItem = {
        id: `banner-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        title: payload.title,
        subtitle: payload.subtitle,
        badge: payload.badge,
        discountText: payload.discountText,
        imageUrl: payload.imageUrl || "",
        linkUrl: payload.linkUrl || "/#services",
        buttonText: payload.buttonText || "Book Now",
        platform: payload.platform,
        screen: payload.screen,
        placement: payload.placement || payload.screen,
        displayOrder: payload.displayOrder ?? stored.length + createdList.length + 1,
        isActive: payload.isActive !== false,
        startDate: payload.startDate,
        endDate: payload.endDate,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      createdList.push(newItem);
    }

    stored.push(...createdList);
    saveStoredBanners(stored);

    return {
      success: true,
      data: createdList,
      message: `${createdList.length} banners created successfully`,
    };
  },

  /**
   * Update an existing banner - supports binary file via FormData
   */
  async updateBanner(
    id: string,
    payload: UpdateBannerPayload
  ): Promise<ApiClientResponse<BannerItem>> {
    try {
      if (payload.imageFile) {
        const formData = new FormData();
        formData.append("image", payload.imageFile);
        if (payload.title) formData.append("title", payload.title);
        if (payload.subtitle !== undefined) formData.append("subtitle", payload.subtitle);
        if (payload.badge !== undefined) formData.append("badge", payload.badge);
        if (payload.discountText !== undefined) formData.append("discountText", payload.discountText);
        if (payload.buttonText) formData.append("buttonText", payload.buttonText);
        if (payload.linkUrl) formData.append("linkUrl", payload.linkUrl);
        if (payload.platform) formData.append("platform", payload.platform);
        if (payload.screen) formData.append("screen", payload.screen);
        if (payload.displayOrder !== undefined) formData.append("displayOrder", String(payload.displayOrder));
        if (payload.isActive !== undefined) formData.append("isActive", String(payload.isActive));

        const res = await apiClient.upload<BannerItem>(`/api/admin/banners/${id}`, formData, "PATCH");
        if (res.success && res.data) {
          const stored = getStoredBanners().map((b) => (b.id === id ? res.data : b));
          saveStoredBanners(stored);
          return res;
        }
      } else {
        const res = await apiClient.patch<BannerItem>(`/api/admin/banners/${id}`, payload);
        if (res.success && res.data) {
          const stored = getStoredBanners().map((b) => (b.id === id ? res.data : b));
          saveStoredBanners(stored);
          return res;
        }
      }
    } catch {
      // fallback
    }

    const current = getStoredBanners();
    const index = current.findIndex((b) => b.id === id);
    if (index === -1) {
      throw new Error("Banner not found");
    }

    const updated: BannerItem = {
      ...current[index],
      ...payload,
      placement: payload.screen || current[index].screen,
      updatedAt: new Date().toISOString(),
    };

    current[index] = updated;
    saveStoredBanners(current);

    return {
      success: true,
      data: updated,
      message: "Banner updated successfully",
    };
  },

  /**
   * Upload multiple binary files with FormData in one single request directly to backend
   */
  async uploadBulkFiles(
    files: File[],
    metadata: {
      platform: BannerPlatform;
      screen: BannerScreen;
      buttonText?: string;
      linkUrl?: string;
    }
  ): Promise<ApiClientResponse<BannerItem[]>> {
    try {
      const formData = new FormData();
      files.forEach((f) => {
        formData.append("images", f, f.name);
      });
      formData.append("platform", metadata.platform);
      formData.append("screen", metadata.screen);
      formData.append("placement", metadata.screen);
      if (metadata.buttonText) formData.append("buttonText", metadata.buttonText);
      if (metadata.linkUrl) formData.append("linkUrl", metadata.linkUrl);

      const res = await apiClient.upload<BannerItem[]>("/api/admin/banners", formData);
      if (res.success && Array.isArray(res.data)) {
        const stored = getStoredBanners();
        stored.push(...res.data);
        saveStoredBanners(stored);
        return res;
      }
    } catch {
      // fallback
    }

    return this.createManyBanners(
      files.map((f, i) => ({
        title: f.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || `Banner ${i + 1}`,
        imageUrl: URL.createObjectURL(f),
        platform: metadata.platform,
        screen: metadata.screen,
        buttonText: metadata.buttonText || "Book Now",
        linkUrl: metadata.linkUrl || "/#services",
        displayOrder: i + 1,
        isActive: true,
      }))
    );
  },

  /**
   * Toggle active status
   */
  async toggleBannerStatus(
    id: string,
    isActive: boolean
  ): Promise<ApiClientResponse<BannerItem>> {
    return this.updateBanner(id, { isActive });
  },

  /**
   * Delete a banner
   */
  async deleteBanner(
    id: string
  ): Promise<ApiClientResponse<{ deleted: boolean; id: string }>> {
    try {
      const res = await apiClient.delete<{ deleted: boolean; id: string }>(
        `/api/admin/banners/${id}`
      );
      if (res.success) {
        const stored = getStoredBanners().filter((b) => b.id !== id);
        saveStoredBanners(stored);
        return res;
      }
    } catch {
      // fallback
    }

    const current = getStoredBanners().filter((b) => b.id !== id);
    saveStoredBanners(current);

    return {
      success: true,
      data: { deleted: true, id },
      message: "Banner deleted successfully",
    };
  },
};
