"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Image from "@/components/AppImage";
import {
  Image as ImageIcon,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  Sparkles,
  RefreshCw,
  Loader2,
  Upload,
  ExternalLink,
  Gift,
  X,
  Smartphone,
  Globe,
  LogIn,
  Home,
  Layers,
  UploadCloud,
  Check,
} from "lucide-react";
import { DataTable, ColumnDef } from "@/components/ui";
import { BannerItem, BannerPlatform, BannerScreen } from "@/types";
import {
  bannersApiService,
  CreateBannerPayload,
  UpdateBannerPayload,
  BannerStats,
} from "@/services/banners.service";
import { ApiPaginationMeta } from "@/services/apiClient";
import { uploadApiService } from "@/services/upload.service";
import { compressImageFile } from "@/utils/imageCompressor";

// Platform & Screen Presentation Configuration
const PLATFORM_CONFIG: Record<
  BannerPlatform,
  { label: string; icon: React.ElementType; badgeClass: string }
> = {
  web: {
    label: "Website",
    icon: Globe,
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  mobile: {
    label: "Mobile App",
    icon: Smartphone,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

const SCREEN_CONFIG: Record<
  BannerScreen,
  {
    label: string;
    platform: BannerPlatform;
    description: string;
    icon: React.ElementType;
    badgeClass: string;
  }
> = {
  web_hero: {
    label: "Home Page Hero Section",
    platform: "web",
    description: "Featured in the main carousel on the website homepage",
    icon: Home,
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  mobile_home: {
    label: "Home Page Banners",
    platform: "mobile",
    description: "Main promotional carousel & banner feed on mobile home screen",
    icon: Home,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  mobile_auth: {
    label: "Login & Register Screen",
    platform: "mobile",
    description: "Shared promotional banner for customer sign-in & sign-up on the mobile app",
    icon: LogIn,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export default function BannersManagementPage() {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [stats, setStats] = useState<BannerStats>({
    total: 0,
    active: 0,
    webHeroCount: 0,
    mobileCount: 0,
    mobileHomeCount: 0,
    mobileAuthCount: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [screenFilter, setScreenFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Pagination for DataTable
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [paginationMeta, setPaginationMeta] = useState<ApiPaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);

  // Form Fields
  const [formTitle, setFormTitle] = useState("");
  const [formSubtitle, setFormSubtitle] = useState("");
  const [formBadge, setFormBadge] = useState("");
  const [formDiscountText, setFormDiscountText] = useState("");
  const [formButtonText, setFormButtonText] = useState("Book Now");
  const [formLinkUrl, setFormLinkUrl] = useState("/#services");
  const [formPlatform, setFormPlatform] = useState<BannerPlatform>("web");
  const [formScreen, setFormScreen] = useState<BannerScreen>("web_hero");
  const [formDisplayOrder, setFormDisplayOrder] = useState("1");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formImageUrl, setFormImageUrl] = useState("");
  const [imageFileName, setImageFileName] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [isUploadingSingleImage, setIsUploadingSingleImage] = useState(false);
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete State
  const [bannerToDelete, setBannerToDelete] = useState<BannerItem | null>(null);

  // Bulk / Multiple Images Upload State
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkPlatform, setBulkPlatform] = useState<BannerPlatform>("web");
  const [bulkScreen, setBulkScreen] = useState<BannerScreen>("web_hero");
  const [bulkImages, setBulkImages] = useState<
    {
      id: string;
      name: string;
      file: File;
      previewUrl: string;
      title: string;
      subtitle: string;
      badge: string;
      discountText: string;
    }[]
  >([]);
  const [bulkDefaultButtonText, setBulkDefaultButtonText] = useState("Book Now");
  const [bulkDefaultLinkUrl, setBulkDefaultLinkUrl] = useState("/#services");
  const [isBulkCompressing, setIsBulkCompressing] = useState(false);
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const bulkFileInputRef = useRef<HTMLInputElement>(null);

  // Load Banners with Live Backend Pagination & Filters
  const loadBanners = useCallback(async (
    page = currentPage,
    limit = pageSize,
    platform = platformFilter,
    screen = screenFilter,
    status = statusFilter,
    search = searchQuery
  ) => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const response = await bannersApiService.getBanners({
        page,
        limit,
        platform: platform === "all" ? undefined : platform,
        screen: screen === "all" ? undefined : screen,
        isActive: status === "all" ? undefined : status === "active",
        search: search.trim() || undefined,
      });

      if (response.success && Array.isArray(response.data)) {
        setBanners(response.data);
        if (response.meta?.stats) {
          setStats(response.meta.stats);
        }
        if (response.meta?.pagination) {
          setPaginationMeta(response.meta.pagination);
        } else {
          setPaginationMeta({
            page,
            limit,
            total: response.data.length,
            totalPages: Math.ceil(response.data.length / limit) || 1,
            hasNextPage: false,
            hasPrevPage: page > 1,
          });
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching banners";
      setFetchError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, platformFilter, screenFilter, statusFilter, searchQuery]);

  useEffect(() => {
    loadBanners(currentPage, pageSize, platformFilter, screenFilter, statusFilter, searchQuery);
  }, [loadBanners, currentPage, pageSize, platformFilter, screenFilter, statusFilter, searchQuery]);

  // When platform in form changes, auto-adjust the screen
  const handleFormPlatformChange = (newPlatform: BannerPlatform) => {
    setFormPlatform(newPlatform);
    if (newPlatform === "web") {
      setFormScreen("web_hero");
      setFormLinkUrl("/#packages");
    } else {
      if (formScreen === "web_hero") {
        setFormScreen("mobile_home");
      }
      setFormLinkUrl("/services");
    }
  };

  // Filtered List (already sorted & paginated from server)
  const filteredBanners = banners;

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setModalMode("create");
    setEditingBannerId(null);
    setFormTitle("");
    setFormSubtitle("");
    setFormBadge("");
    setFormDiscountText("");
    setFormButtonText("Book Now");
    setFormLinkUrl("/#services");
    setFormPlatform("web");
    setFormScreen("web_hero");
    setFormDisplayOrder(String(banners.length + 1));
    setFormIsActive(true);
    setSelectedImageFile(null);
    setFormImageUrl(
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80"
    );
    setImageFileName("");
    setFormError("");
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (b: BannerItem) => {
    setModalMode("edit");
    setEditingBannerId(b.id);
    setFormTitle(b.title);
    setFormSubtitle(b.subtitle || "");
    setFormBadge(b.badge || "");
    setFormDiscountText(b.discountText || "");
    setFormButtonText(b.buttonText || "Book Now");
    setFormLinkUrl(b.linkUrl || "/#services");
    setFormPlatform(b.platform || "web");
    setFormScreen(
      b.screen || (b.platform === "mobile" ? "mobile_home" : "web_hero")
    );
    setFormDisplayOrder(String(b.displayOrder));
    setFormIsActive(b.isActive);
    setSelectedImageFile(null);
    setFormImageUrl(b.imageUrl);
    setImageFileName("");
    setFormError("");
    setIsModalOpen(true);
  };

  // Image Selection with local zero-waste preview (only uploads to Cloudinary upon clicking Save!)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (PNG, JPG, WEBP)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFormError("Image size should be less than 10MB");
      return;
    }

    // Revoke previous blob URL if any to free browser memory
    if (formImageUrl.startsWith("blob:")) {
      URL.revokeObjectURL(formImageUrl);
    }

    // Generate local preview without uploading anything to Cloudinary yet!
    const localPreviewUrl = URL.createObjectURL(file);
    setSelectedImageFile(file);
    setImageFileName(file.name);
    setFormImageUrl(localPreviewUrl);
    setFormError("");
  };

  const handleRemoveImage = () => {
    if (formImageUrl.startsWith("blob:")) {
      URL.revokeObjectURL(formImageUrl);
    }
    setSelectedImageFile(null);
    setFormImageUrl("");
    setImageFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Toggle Status
  const handleToggleStatus = async (banner: BannerItem) => {
    const updatedStatus = !banner.isActive;
    try {
      await bannersApiService.toggleBannerStatus(banner.id, updatedStatus);
      setBanners((prev) =>
        prev.map((b) => (b.id === banner.id ? { ...b, isActive: updatedStatus } : b))
      );
      setStats((prev) => ({
        ...prev,
        active: updatedStatus ? prev.active + 1 : prev.active - 1,
      }));
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error updating banner status");
    }
  };

  // Save Banner Form
  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError("Banner title is required");
      return;
    }
    if (!formImageUrl.trim()) {
      setFormError("Please provide an image URL or upload a photo");
      return;
    }

    setIsSubmitting(true);
    setFormError("");
    try {
      // Enforce: if platform is web, screen is strictly web_hero
      const validatedScreen: BannerScreen =
        formPlatform === "web" ? "web_hero" : formScreen;

      if (modalMode === "create") {
        const payload: CreateBannerPayload = {
          title: formTitle.trim(),
          subtitle: formSubtitle.trim() || undefined,
          badge: formBadge.trim() || undefined,
          discountText: formDiscountText.trim() || undefined,
          buttonText: formButtonText.trim() || "Book Now",
          linkUrl: formLinkUrl.trim() || "/#services",
          platform: formPlatform,
          screen: validatedScreen,
          placement: validatedScreen,
          displayOrder: parseInt(formDisplayOrder, 10) || 1,
          isActive: formIsActive,
          imageUrl: selectedImageFile ? undefined : formImageUrl.trim(),
          imageFile: selectedImageFile || undefined,
        };

        await bannersApiService.createBanner(payload);
      } else if (modalMode === "edit" && editingBannerId) {
        const payload: UpdateBannerPayload = {
          title: formTitle.trim(),
          subtitle: formSubtitle.trim() || undefined,
          badge: formBadge.trim() || undefined,
          discountText: formDiscountText.trim() || undefined,
          buttonText: formButtonText.trim() || "Book Now",
          linkUrl: formLinkUrl.trim() || "/#services",
          platform: formPlatform,
          screen: validatedScreen,
          placement: validatedScreen,
          displayOrder: parseInt(formDisplayOrder, 10) || 1,
          isActive: formIsActive,
          imageUrl: selectedImageFile ? undefined : formImageUrl.trim(),
          imageFile: selectedImageFile || undefined,
        };

        await bannersApiService.updateBanner(editingBannerId, payload);
      }

      // Clean up local blob preview
      if (formImageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(formImageUrl);
      }
      setSelectedImageFile(null);

      setIsModalOpen(false);
      await loadBanners();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Error saving banner");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Banner
  const handleConfirmDelete = async () => {
    if (!bannerToDelete) return;

    try {
      await bannersApiService.deleteBanner(bannerToDelete.id);
      setBannerToDelete(null);
      await loadBanners();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error deleting banner");
    }
  };

  // Open Bulk Upload Modal
  const handleOpenBulkModal = (initialScreen?: BannerScreen) => {
    const defaultPlatform =
      initialScreen?.startsWith("mobile") || platformFilter === "mobile"
        ? "mobile"
        : "web";

    let targetScreen: BannerScreen = "web_hero";
    if (defaultPlatform === "mobile") {
      if (initialScreen === "mobile_auth" || screenFilter === "mobile_auth") {
        targetScreen = "mobile_auth";
      } else {
        targetScreen = "mobile_home";
      }
    }

    setBulkPlatform(defaultPlatform);
    setBulkScreen(targetScreen);
    setBulkImages([]);
    setBulkDefaultButtonText("Book Now");
    setBulkDefaultLinkUrl(defaultPlatform === "mobile" ? "/services" : "/#packages");
    setBulkError("");
    setIsBulkModalOpen(true);
  };

  const handleBulkPlatformChange = (newPlatform: BannerPlatform) => {
    setBulkPlatform(newPlatform);
    if (newPlatform === "web") {
      setBulkScreen("web_hero");
      setBulkDefaultLinkUrl("/#packages");
    } else {
      setBulkScreen("mobile_home");
      setBulkDefaultLinkUrl("/services");
    }
  };

  const handleBulkImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setIsBulkCompressing(true);
    setBulkError("");

    const newItems: {
      id: string;
      name: string;
      file: File;
      previewUrl: string;
      title: string;
      subtitle: string;
      badge: string;
      discountText: string;
    }[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;

      // Local preview URL only - zero network/Cloudinary calls until admin clicks Save!
      const previewUrl = URL.createObjectURL(file);
      const cleanName = file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

      newItems.push({
        id: `bulk-img-${Date.now()}-${i}-${Math.random().toString(36).substring(2, 6)}`,
        name: file.name,
        file,
        previewUrl,
        title: cleanName || `Banner ${bulkImages.length + newItems.length + 1}`,
        subtitle: "",
        badge: "",
        discountText: "",
      });
    }

    setBulkImages((prev) => [...prev, ...newItems]);
    setIsBulkCompressing(false);
    if (bulkFileInputRef.current) {
      bulkFileInputRef.current.value = "";
    }
  };

  const handleRemoveBulkImage = (id: string) => {
    setBulkImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUpdateBulkImage = (
    id: string,
    field: "title" | "subtitle" | "badge" | "discountText",
    value: string
  ) => {
    setBulkImages((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveBulkUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkImages.length === 0) {
      setBulkError("Please select at least one image to upload");
      return;
    }

    setIsBulkSubmitting(true);
    setBulkError("");

    try {
      const targetPlacement = bulkPlatform === "web" ? "web_hero" : bulkScreen;
      const files = bulkImages.map((img) => img.file);

      // Send binary files directly to backend as FormData in one atomic request
      await bannersApiService.uploadBulkFiles(files, {
        platform: bulkPlatform,
        screen: targetPlacement,
        buttonText: bulkDefaultButtonText,
        linkUrl: bulkDefaultLinkUrl,
      });

      // Clean up object preview URLs
      bulkImages.forEach((img) => {
        if (img.previewUrl?.startsWith("blob:")) {
          URL.revokeObjectURL(img.previewUrl);
        }
      });

      setIsBulkModalOpen(false);
      setBulkImages([]);
      await loadBanners();
    } catch (err: unknown) {
      setBulkError(err instanceof Error ? err.message : "Error uploading banners");
    } finally {
      setIsBulkSubmitting(false);
    }
  };

  // Columns for DataTable
  const columns: ColumnDef<BannerItem>[] = [
    {
      key: "banner",
      header: "Banner",
      sortable: true,
      sortValue: (b) => b.title,
      render: (b) => (
        <div className="flex items-center gap-3">
          <div className="relative w-16 h-10 rounded-md overflow-hidden bg-stone-100 shrink-0 border border-stone-200">
            <Image
              src={b.imageUrl}
              alt={b.title}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
          <div className="min-w-0 max-w-xs">
            <span className="font-medium text-stone-900 block text-xs sm:text-sm truncate">
              {b.title}
            </span>
            {b.subtitle && (
              <span className="text-[11px] text-stone-500 font-normal line-clamp-1">
                {b.subtitle}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "platform",
      header: "Platform & Screen",
      // sortable: true,
      sortValue: (b) => b.platform,
      render: (b) => {
        const plat = PLATFORM_CONFIG[b.platform] || PLATFORM_CONFIG.web;
        const scr = SCREEN_CONFIG[b.screen] || SCREEN_CONFIG.web_hero;
        const PlatIcon = plat.icon;
        const ScrIcon = scr.icon;

        return (
          <div className="space-y-1">
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-medium border inline-flex items-center gap-1 ${plat.badgeClass}`}
            >
              <PlatIcon className="w-3 h-3" />
              <span>{plat.label}</span>
            </span>
            <div className="text-xs text-stone-800 font-medium flex items-center gap-1">
              <ScrIcon className="w-3 h-3 text-stone-400" />
              <span>{scr.label}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: "order",
      header: "Order",
      // sortable: true,
      sortValue: (b) => b.displayOrder,
      align: "center",
      render: (b) => (
        <span className="text-xs font-mono font-medium text-stone-700 bg-stone-100 px-2 py-0.5 rounded-md">
          #{b.displayOrder}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      // sortable: true,
      sortValue: (b) => (b.isActive ? 1 : 0),
      align: "center",
      render: (b) => (
        <button
          type="button"
          onClick={() => handleToggleStatus(b)}
          className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${b.isActive
            ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
            : "bg-stone-100 text-stone-500 border-stone-200 hover:bg-stone-200"
            }`}
          title="Click to toggle status"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${b.isActive ? "bg-emerald-500" : "bg-stone-400"
              }`}
          />
          <span>{b.isActive ? "Active" : "Inactive"}</span>
        </button>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (b) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEditModal(b)}
            className="px-2.5 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Edit banner"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setBannerToDelete(b)}
            className="px-2.5 py-1.5 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Delete banner"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Area */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium font-serif text-stone-900">
            Promotional Banners
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-normal mt-1">
            Manage Website Home Hero slides and Mobile App banners for Home screen and Login/Register.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={() => loadBanners()}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh banners"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium rounded-md shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Single Banner</span>
          </button>
        </div>
      </div>

      {/* Network Error Banner */}
      {fetchError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-md text-rose-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={() => loadBanners()}
            className="underline font-medium hover:text-rose-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Total Banners</span>
            <ImageIcon className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {stats.total}
          </div>
          {/* <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            Across Website & Mobile App
          </div> */}
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Active Live</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-emerald-700 font-serif">
            {stats.active}
          </div>
          {/* <div className="text-xs sm:text-sm text-emerald-700 mt-1 font-normal">
            {stats.total > 0
              ? `${Math.round((stats.active / stats.total) * 100)}% currently active`
              : "0 active"}
          </div> */}
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Website (Hero)</span>
            <Globe className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-blue-900 font-serif">
            {stats.webHeroCount}
          </div>

        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Mobile App</span>
            <Smartphone className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-emerald-900 font-serif">
            {stats.mobileCount}
          </div>
        </div>
      </div>

      {/* Search & Platform Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by title, badge, discount..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] font-normal transition-colors"
          />
        </div>

        {/* Filters and View Switcher */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Platform Filter */}
          <select
            value={platformFilter}
            onChange={(e) => {
              setPlatformFilter(e.target.value);
              setScreenFilter("all");
              setCurrentPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value="all">All Platforms</option>
            <option value="web">Website Only</option>
            <option value="mobile">Mobile App Only</option>
          </select>

          {/* Screen / Placement Filter */}
          <select
            value={screenFilter}
            onChange={(e) => {
              setScreenFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value="all">All Screens</option>
            {(platformFilter === "all" || platformFilter === "web") && (
              <option value="web_hero">Website: Home Page Hero Section</option>
            )}
            {(platformFilter === "all" || platformFilter === "mobile") && (
              <>
                <option value="mobile_home">Mobile: Home Page Banners</option>
                <option value="mobile_auth">Mobile: Login & Register Screen</option>
              </>
            )}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-[1px] flex items-center justify-center rounded-md min-h-[300px]">
            <div className="flex items-center gap-2 text-sm text-[#581c3c] font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading banners from server...</span>
            </div>
          </div>
        )}

        <DataTable<BannerItem>
          columns={columns}
          data={filteredBanners}
          keyExtractor={(b) => b.id}
          emptyTitle="No promotional banners found"
          emptyDescription={
            searchQuery || platformFilter !== "all" || screenFilter !== "all" || statusFilter !== "all"
              ? "No promotional banners match your filter criteria."
              : "No banners found. Click 'Add New Banner' to create your first promotion."
          }
          pagination={{
            currentPage: paginationMeta.page,
            pageSize: paginationMeta.limit,
            totalItems: paginationMeta.total,
            onPageChange: (newPage) => setCurrentPage(newPage),
            onPageSizeChange: (newLimit) => {
              setPageSize(newLimit);
              setCurrentPage(1);
            },
            pageSizeOptions: [5, 8, 12, 20],
          }}
        />
      </div>

      {/* Add / Edit Banner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:px-6 sm:py-4 border-b border-stone-100 shrink-0">
              <h2 className="text-lg font-medium font-serif text-stone-900">
                {modalMode === "create" ? "Add New Banner" : "Edit Banner"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveBanner}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {formError && (
                  <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* 1. Target Platform Selection */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Target Platform <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleFormPlatformChange("web")}
                      className={`p-3 rounded-md border text-left flex items-center gap-2.5 transition-all cursor-pointer ${formPlatform === "web"
                        ? "border-[#581c3c] bg-rose-50/50 text-[#581c3c] ring-1 ring-[#581c3c]"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                        }`}
                    >
                      <Globe
                        className={`w-4 h-4 ${formPlatform === "web" ? "text-[#581c3c]" : "text-stone-400"
                          }`}
                      />
                      <div>
                        <div className="text-xs font-semibold">Website</div>
                        <div className="text-[11px] text-stone-500 font-normal">
                          Desktop & Web visitors
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFormPlatformChange("mobile")}
                      className={`p-3 rounded-md border text-left flex items-center gap-2.5 transition-all cursor-pointer ${formPlatform === "mobile"
                        ? "border-[#581c3c] bg-rose-50/50 text-[#581c3c] ring-1 ring-[#581c3c]"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                        }`}
                    >
                      <Smartphone
                        className={`w-4 h-4 ${formPlatform === "mobile" ? "text-[#581c3c]" : "text-stone-400"
                          }`}
                      />
                      <div>
                        <div className="text-xs font-semibold">Mobile App</div>
                        <div className="text-[11px] text-stone-500 font-normal">
                          iOS & Android app users
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Target Screen / Placement Selection */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Screen / Section <span className="text-rose-500">*</span>
                  </label>

                  {formPlatform === "web" ? (
                    <div className="p-3 rounded-md border border-stone-200 bg-stone-50/70">
                      <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                        <Home className="w-3.5 h-3.5 text-[#581c3c]" />
                        <span>Home Page Hero Section</span>
                      </div>
                      {/* <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                        Only placement available for the website. Displays in the main hero slider on the website landing page.
                      </p> */}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <label
                        className={`p-3 rounded-md border flex items-start gap-3 cursor-pointer transition-all ${formScreen === "mobile_home"
                          ? "border-[#581c3c] bg-rose-50/40 text-stone-900 ring-1 ring-[#581c3c]"
                          : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                          }`}
                      >
                        <input
                          type="radio"
                          name="singleMobileScreen"
                          value="mobile_home"
                          checked={formScreen === "mobile_home"}
                          onChange={() => setFormScreen("mobile_home")}
                          className="mt-0.5 w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Home
                              className={`w-3.5 h-3.5 ${formScreen === "mobile_home" ? "text-[#581c3c]" : "text-stone-400"
                                }`}
                            />
                            <span className="text-xs font-semibold text-stone-900">
                              Home Page Banners
                            </span>
                          </div>
                          {/* <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                            Main carousel on mobile home feed
                          </p> */}
                        </div>
                      </label>

                      <label
                        className={`p-3 rounded-md border flex items-start gap-3 cursor-pointer transition-all ${formScreen === "mobile_auth"
                          ? "border-[#581c3c] bg-rose-50/40 text-stone-900 ring-1 ring-[#581c3c]"
                          : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                          }`}
                      >
                        <input
                          type="radio"
                          name="singleMobileScreen"
                          value="mobile_auth"
                          checked={formScreen === "mobile_auth"}
                          onChange={() => setFormScreen("mobile_auth")}
                          className="mt-0.5 w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <LogIn
                              className={`w-3.5 h-3.5 ${formScreen === "mobile_auth" ? "text-[#581c3c]" : "text-stone-400"
                                }`}
                            />
                            <span className="text-xs font-semibold text-stone-900">
                              Login & Register Screen
                            </span>
                          </div>
                          {/* <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                            Shared banner for Sign-In & Sign-Up
                          </p> */}
                        </div>
                      </label>
                    </div>
                  )}
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Banner Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      formScreen === "mobile_auth"
                        ? "e.g. Welcome to Vaishnavi Beauty"
                        : "e.g. Wedding Season Bridal Glow"
                    }
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
                  />
                </div>


                {/* Display Order & Active */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Display Priority Order
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="99"
                      value={formDisplayOrder}
                      onChange={(e) => setFormDisplayOrder(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
                    />
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      1 = Displayed first in sequence
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1.5">
                      Status <span className="text-rose-500">*</span>
                    </label>
                    <div className="flex items-center gap-4 py-1.5">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="bannerStatusRadio"
                          value="active"
                          checked={formIsActive}
                          onChange={() => setFormIsActive(true)}
                          className="w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer"
                        />
                        <span className="text-xs sm:text-sm font-medium text-stone-800">
                          Active
                        </span>
                      </label>

                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="radio"
                          name="bannerStatusRadio"
                          value="inactive"
                          checked={!formIsActive}
                          onChange={() => setFormIsActive(false)}
                          className="w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer"
                        />
                        <span className="text-xs sm:text-sm font-medium text-stone-800">
                          Inactive
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Banner Visual Image */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Banner Visual Image <span className="text-rose-500">*</span>
                  </label>

                  <input
                    type="text"
                    placeholder="https://... or upload local image file below"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] mb-2"
                  />

                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="banner-image-file-input"
                  />

                  {isUploadingSingleImage ? (
                    <div className="w-full p-6 border border-stone-200 rounded-md bg-stone-50 flex items-center justify-center gap-2 text-xs font-medium text-[#581c3c]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading directly to Cloudinary...</span>
                    </div>
                  ) : formImageUrl ? (
                    <div className="relative rounded-md border border-stone-200 overflow-hidden bg-stone-50 p-2.5 flex items-center gap-3">
                      <div className="relative w-20 h-12 rounded-md overflow-hidden bg-stone-200 shrink-0 border border-stone-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={formImageUrl}
                          alt="Banner preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-stone-900 truncate">
                          {imageFileName || "Banner image ready"}
                        </p>
                        <div className="text-[11px] text-stone-500 font-normal mt-0.5 flex items-center gap-1.5">
                          {formImageUrl.startsWith("http") ? (
                            <span className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[10px] font-medium">
                              ☁️ Stored in Cloudinary CDN
                            </span>
                          ) : (
                            <span>Optimized for {formPlatform === "web" ? "Website" : "Mobile App"}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[11px] font-medium text-[#581c3c] hover:underline cursor-pointer"
                          >
                            Change Photo
                          </button>
                          <span className="text-stone-300">•</span>
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full p-4 border-2 border-dashed border-stone-200 hover:border-[#581c3c] rounded-md bg-stone-50/50 hover:bg-stone-50 transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer group text-center"
                    >
                      <div className="w-9 h-9 rounded-full bg-stone-100 group-hover:bg-[#581c3c]/10 text-stone-500 group-hover:text-[#581c3c] flex items-center justify-center transition-colors">
                        <Upload className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-stone-800 group-hover:text-[#581c3c] transition-colors">
                          Click to upload banner image
                        </span>
                        <span className="block text-[11px] text-stone-400 font-normal mt-0.5">
                          Directly uploads to Cloudinary (PNG, JPG, WEBP)
                        </span>
                      </div>
                    </button>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
                    <span>Need to upload multiple photos for this placement?</span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false);
                        handleOpenBulkModal(formScreen);
                      }}
                      className="text-[#581c3c] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Layers className="w-3 h-3" />
                      <span>Upload Multiple at Once</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2 p-4 sm:px-6 sm:py-3 border-t border-stone-100 shrink-0 bg-stone-50/50">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium rounded-md shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalMode === "create" ? "Create Banner" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk / Multi-Image Upload Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 sm:px-6 sm:py-4 border-b border-stone-100 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-md bg-[#581c3c]/10 text-[#581c3c] flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-medium font-serif text-stone-900">
                    Upload Multiple Images to Placement
                  </h2>
                  <p className="text-[11px] text-stone-500 font-normal">
                    Select multiple photos to immediately populate or expand your banner carousel
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveBulkUpload}
              className="flex flex-col flex-1 min-h-0 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {bulkError && (
                  <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{bulkError}</span>
                  </div>
                )}

                {/* 1. Target Platform Selection */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Target Platform <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleBulkPlatformChange("web")}
                      className={`p-3 rounded-md border text-left flex items-center gap-2.5 transition-all cursor-pointer ${bulkPlatform === "web"
                        ? "border-[#581c3c] bg-rose-50/50 text-[#581c3c] ring-1 ring-[#581c3c]"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                        }`}
                    >
                      <Globe
                        className={`w-4 h-4 ${bulkPlatform === "web" ? "text-[#581c3c]" : "text-stone-400"
                          }`}
                      />
                      <div>
                        <div className="text-xs font-semibold">Website</div>
                        <div className="text-[11px] text-stone-500 font-normal">
                          Desktop & Web visitors
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBulkPlatformChange("mobile")}
                      className={`p-3 rounded-md border text-left flex items-center gap-2.5 transition-all cursor-pointer ${bulkPlatform === "mobile"
                        ? "border-[#581c3c] bg-rose-50/50 text-[#581c3c] ring-1 ring-[#581c3c]"
                        : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                        }`}
                    >
                      <Smartphone
                        className={`w-4 h-4 ${bulkPlatform === "mobile" ? "text-[#581c3c]" : "text-stone-400"
                          }`}
                      />
                      <div>
                        <div className="text-xs font-semibold">Mobile App</div>
                        <div className="text-[11px] text-stone-500 font-normal">
                          iOS & Android app users
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* 2. Target Placement Selection */}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Screen / Placement Destination <span className="text-rose-500">*</span>
                  </label>

                  {bulkPlatform === "web" ? (
                    <div className="p-3 rounded-md border border-stone-200 bg-stone-50/70">
                      <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                        <Home className="w-3.5 h-3.5 text-[#581c3c]" />
                        <span>Home Page Hero Section</span>
                      </div>
                      <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                        Multiple images will rotate in the main hero slider on the website landing page.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label
                        className={`p-3 rounded-md border flex items-start gap-3 cursor-pointer transition-all ${bulkScreen === "mobile_home"
                          ? "border-[#581c3c] bg-rose-50/40 text-stone-900 ring-1 ring-[#581c3c]"
                          : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                          }`}
                      >
                        <input
                          type="radio"
                          name="bulkMobileScreen"
                          value="mobile_home"
                          checked={bulkScreen === "mobile_home"}
                          onChange={() => setBulkScreen("mobile_home")}
                          className="mt-0.5 w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Home
                              className={`w-3.5 h-3.5 ${bulkScreen === "mobile_home" ? "text-[#581c3c]" : "text-stone-400"
                                }`}
                            />
                            <span className="text-xs font-semibold text-stone-900">
                              Home Page Banners
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                            Main carousel on mobile home feed
                          </p>
                        </div>
                      </label>

                      <label
                        className={`p-3 rounded-md border flex items-start gap-3 cursor-pointer transition-all ${bulkScreen === "mobile_auth"
                          ? "border-[#581c3c] bg-rose-50/40 text-stone-900 ring-1 ring-[#581c3c]"
                          : "border-stone-200 bg-stone-50/50 hover:bg-stone-50 text-stone-700"
                          }`}
                      >
                        <input
                          type="radio"
                          name="bulkMobileScreen"
                          value="mobile_auth"
                          checked={bulkScreen === "mobile_auth"}
                          onChange={() => setBulkScreen("mobile_auth")}
                          className="mt-0.5 w-4 h-4 text-[#581c3c] border-stone-300 focus:ring-[#581c3c] accent-[#581c3c] cursor-pointer shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <LogIn
                              className={`w-3.5 h-3.5 ${bulkScreen === "mobile_auth" ? "text-[#581c3c]" : "text-stone-400"
                                }`}
                            />
                            <span className="text-xs font-semibold text-stone-900">
                              Login & Register Screen
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 font-normal mt-0.5">
                            Shared banner for Sign-In & Sign-Up
                          </p>
                        </div>
                      </label>
                    </div>
                  )}
                </div>

                {/* 3. Multi-Image File Picker Dropzone */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-stone-700">
                      Select Images <span className="text-rose-500">*</span>
                    </label>
                    {bulkImages.length > 0 && (
                      <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {bulkImages.length} image{bulkImages.length > 1 ? "s" : ""} selected
                      </span>
                    )}
                  </div>

                  <input
                    ref={bulkFileInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleBulkImageSelect}
                    className="hidden"
                  />

                  <div
                    onClick={() => bulkFileInputRef.current?.click()}
                    className="w-full p-5 border-2 border-dashed border-stone-200 hover:border-[#581c3c] rounded-md bg-stone-50/50 hover:bg-stone-50 transition-colors flex flex-col items-center justify-center gap-2 cursor-pointer group text-center"
                  >
                    {isBulkCompressing ? (
                      <div className="flex items-center gap-2 text-xs font-medium text-[#581c3c]">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Compressing and preparing images...</span>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-full bg-stone-100 group-hover:bg-[#581c3c]/10 text-stone-500 group-hover:text-[#581c3c] flex items-center justify-center transition-colors">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-xs sm:text-sm font-medium text-stone-800 group-hover:text-[#581c3c] transition-colors">
                            Click to browse & select multiple photos
                          </span>
                          <span className="block text-[11px] text-stone-400 font-normal mt-0.5">
                            Hold Shift or Ctrl/Cmd to select 2, 5, or 10+ photos (PNG, JPG, WEBP)
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* 4. Selected Images Gallery & Title Customization */}
                {bulkImages.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800">
                        Images Ready to Add ({bulkImages.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setBulkImages([])}
                        className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {bulkImages.map((img, idx) => (
                        <div
                          key={img.id}
                          className="p-2.5 bg-stone-50 rounded-md border border-stone-200/90 flex items-center gap-3"
                        >
                          <div className="relative w-16 h-11 rounded-md overflow-hidden bg-stone-200 shrink-0 border border-stone-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={img.previewUrl}
                              alt={img.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-0.5 left-0.5 bg-stone-900/80 text-white text-[9px] px-1 rounded font-medium">
                              #{idx + 1}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0 space-y-1">
                            <input
                              type="text"
                              value={img.title}
                              placeholder="Banner title"
                              onChange={(e) =>
                                handleUpdateBulkImage(img.id, "title", e.target.value)
                              }
                              className="w-full text-xs px-2 py-1 bg-white border border-stone-200 rounded-sm focus:outline-none focus:border-[#581c3c]"
                            />
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={img.subtitle}
                                placeholder="Subtitle (optional)"
                                onChange={(e) =>
                                  handleUpdateBulkImage(img.id, "subtitle", e.target.value)
                                }
                                className="w-1/2 text-[11px] px-2 py-0.5 bg-white border border-stone-200 rounded-sm focus:outline-none focus:border-[#581c3c]"
                              />
                              <input
                                type="text"
                                value={img.badge}
                                placeholder="Badge tag (optional)"
                                onChange={(e) =>
                                  handleUpdateBulkImage(img.id, "badge", e.target.value)
                                }
                                className="w-1/2 text-[11px] px-2 py-0.5 bg-white border border-stone-200 rounded-sm focus:outline-none focus:border-[#581c3c]"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveBulkImage(img.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Remove this image"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between p-4 sm:px-6 sm:py-3 border-t border-stone-100 shrink-0 bg-stone-50/50">
                <span className="text-xs text-stone-500 font-normal">
                  {bulkImages.length > 0
                    ? `Will be added in sequence (Order 1, 2, ...)`
                    : "Select photos to continue"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsBulkModalOpen(false)}
                    disabled={isBulkSubmitting}
                    className="px-4 py-2 border border-stone-200 hover:bg-stone-100 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bulkImages.length === 0 || isBulkSubmitting || isBulkCompressing}
                    className="px-5 py-2 bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium rounded-md shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {isBulkSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>
                      {bulkImages.length > 0
                        ? `Upload ${bulkImages.length} Banner${bulkImages.length > 1 ? "s" : ""} to Placement`
                        : "Upload Banners"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {bannerToDelete && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-medium font-serif text-stone-900">
                  Delete Banner &quot;{bannerToDelete.title}&quot;?
                </h3>
                <p className="text-xs text-stone-500 font-normal mt-0.5">
                  This will remove the banner from {PLATFORM_CONFIG[bannerToDelete.platform]?.label} ({SCREEN_CONFIG[bannerToDelete.screen]?.label}).
                </p>
              </div>
            </div>

            <div className="p-3 bg-stone-50 rounded-md border border-stone-200 flex items-center gap-3">
              <div className="relative w-16 h-10 rounded-md overflow-hidden bg-stone-200 shrink-0 border border-stone-200">
                <Image
                  src={bannerToDelete.imageUrl}
                  alt={bannerToDelete.title}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-stone-900 truncate">
                  {bannerToDelete.title}
                </p>
                <p className="text-[11px] text-stone-500 capitalize">
                  {PLATFORM_CONFIG[bannerToDelete.platform]?.label} • {SCREEN_CONFIG[bannerToDelete.screen]?.label}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setBannerToDelete(null)}
                className="px-4 py-2 rounded-md border border-stone-200 text-stone-700 text-xs sm:text-sm font-medium hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-2xs"
              >
                Delete Banner
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
