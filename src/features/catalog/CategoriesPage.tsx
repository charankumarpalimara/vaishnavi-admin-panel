"use client";

import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  Layers,
  Sparkles,
  Plus,
  Search,
  Edit2,
  Trash2,
  Award,
  CheckCircle2,
  X,
  AlertCircle,
  Sparkle,
  Palette,
  Scissors,
  Gift,
  Smile,
  Feather,
  Heart,
  Crown,
  Flower2,
  Gem,
  Upload,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { useAdmin } from "@/context/AdminContext";
import { ServiceCategory } from "@/shared/types";
import { DataTable, ColumnDef } from "@/shared/components";
import {
  categoriesApiService,
  mapBackendToServiceCategory,
  CreateCategoryPayload,
  UpdateCategoryPayload,
} from "@/features/catalog/categories.service";
import { uploadApiService } from "@/shared/api/upload.service";
import { compressImageFile } from "@/shared/utils/imageCompressor";

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

// Icon selector options
const AVAILABLE_ICONS = [
  { name: "Sparkles", icon: Sparkles, label: "Sparkles" },
  { name: "Sparkle", icon: Sparkle, label: "Star" },
  { name: "Palette", icon: Palette, label: "Palette" },
  { name: "Scissors", icon: Scissors, label: "Scissors" },
  { name: "Gift", icon: Gift, label: "Gift Pack" },
  { name: "Smile", icon: Smile, label: "Facial" },
  { name: "Feather", icon: Feather, label: "Feather" },
  { name: "Heart", icon: Heart, label: "Heart" },
  { name: "Crown", icon: Crown, label: "Crown" },
  { name: "Flower2", icon: Flower2, label: "Floral" },
  { name: "Gem", icon: Gem, label: "Gem" },
  { name: "Layers", icon: Layers, label: "Layers" },
];

const getCategoryIconComponent = (iconName?: string) => {
  const match = AVAILABLE_ICONS.find(
    (i) => i.name.toLowerCase() === (iconName || "Sparkles").toLowerCase()
  );
  return match ? match.icon : Layers;
};

export default function CategoriesManagementPage() {
  const { services } = useAdmin();

  // Categories & Loading State
  const [categoriesList, setCategoriesList] = useState<ServiceCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categoryStats, setCategoryStats] = useState<{ total: number; active: number; inactive: number }>({
    total: 0,
    active: 0,
    inactive: 0,
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 8,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formBadge, setFormBadge] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formIsActive, setFormIsActive] = useState(true);
  const [formImage, setFormImage] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState("");
  const [formError, setFormError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete Confirmation State
  const [categoryToDelete, setCategoryToDelete] = useState<ServiceCategory | null>(null);

  // Fetch Categories using external categoriesApiService
  const loadCategories = useCallback(
    async (page: number, limit: number, search: string, status: string) => {
      setIsLoading(true);
      setFetchError(null);

      try {
        const response = await categoriesApiService.getAdminCategories({
          page,
          limit,
          all: true,
          search: search.trim() || undefined,
          isActive: status === "all" ? undefined : status === "active",
        });

        if (response.success && Array.isArray(response.data)) {
          const mapped = response.data.map(mapBackendToServiceCategory);
          setCategoriesList(mapped);

          if (response.meta?.stats) {
            setCategoryStats(response.meta.stats as { total: number; active: number; inactive: number });
          } else {
            setCategoryStats({
              total: mapped.length,
              active: mapped.filter((c) => c.isActive !== false).length,
              inactive: mapped.filter((c) => c.isActive === false).length,
            });
          }

          if (response.meta?.pagination) {
            setPaginationMeta(response.meta.pagination);
            if (
              mapped.length === 0 &&
              page > 1 &&
              response.meta.pagination.totalPages < page
            ) {
              setCurrentPage(Math.max(1, response.meta.pagination.totalPages));
            }
          } else {
            setPaginationMeta({
              page,
              limit,
              total: mapped.length,
              totalPages: Math.ceil(mapped.length / limit) || 1,
              hasNextPage: false,
              hasPrevPage: page > 1,
            });
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Network error fetching categories";
        setFetchError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Debounce search query before calling API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Initial and reactive fetch on page / pageSize / filter change
  useEffect(() => {
    loadCategories(currentPage, pageSize, debouncedSearch, statusFilter);
  }, [loadCategories, currentPage, pageSize, debouncedSearch, statusFilter]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file (PNG, JPG, WEBP, etc.)");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFormError("Image size should be less than 10MB");
      return;
    }

    // Local preview URL only - zero network/Cloudinary calls until admin clicks Save!
    if (formImage.startsWith("blob:")) {
      URL.revokeObjectURL(formImage);
    }
    const previewUrl = URL.createObjectURL(file);
    setSelectedImageFile(file);
    setFormImage(previewUrl);
    setImageFileName(file.name);
    setFormError("");
  };

  const handleRemoveImage = () => {
    if (formImage.startsWith("blob:")) {
      URL.revokeObjectURL(formImage);
    }
    setSelectedImageFile(null);
    setFormImage("");
    setImageFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Derive stats per category
  const categoriesWithStats = useMemo(() => {
    return categoriesList.map((cat) => {
      const catServices = services.filter((s) => s.categoryId === cat.id);
      const count = catServices.length;
      const prices = catServices.map((s) => s.price);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;
      const priceRange =
        prices.length === 0
          ? "—"
          : minPrice === maxPrice
            ? `₹${minPrice}`
            : `₹${minPrice} - ₹${maxPrice}`;

      return {
        ...cat,
        servicesCount: count,
        priceRange,
        sampleServices: catServices.slice(0, 3).map((s) => s.title),
      };
    });
  }, [categoriesList, services]);

  // Filtered categories (for search & badge filter)
  const filteredCategories = useMemo(() => {
    return categoriesWithStats.filter((cat) => {
      const matchesSearch =
        searchQuery.trim() === "" ||
        cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cat.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (cat.badge && cat.badge.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesBadge =
        badgeFilter === "all" ||
        (badgeFilter === "with-badge" && Boolean(cat.badge)) ||
        (badgeFilter === "no-badge" && !cat.badge);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && cat.isActive !== false) ||
        (statusFilter === "inactive" && cat.isActive === false);

      return matchesSearch && matchesBadge && matchesStatus;
    });
  }, [categoriesWithStats, searchQuery, badgeFilter, statusFilter]);

  // Overall KPI stats - Total, Active, Inactive
  const totalCategoriesCount = categoryStats.total || paginationMeta.total || categoriesList.length;
  const activeCategoriesCount = categoryStats.total
    ? categoryStats.active
    : categoriesList.filter((c) => c.isActive !== false).length;
  const inactiveCategoriesCount = categoryStats.total
    ? categoryStats.inactive
    : categoriesList.filter((c) => c.isActive === false).length;

  // Modal Handlers
  const handleOpenCreateModal = () => {
    setModalMode("create");
    setEditingId(null);
    setFormName("");
    setFormBadge("");
    setFormDescription("");
    setFormIsActive(true);
    setFormImage("");
    setSelectedImageFile(null);
    setImageFileName("");
    setFormError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (cat: ServiceCategory) => {
    setModalMode("edit");
    setEditingId(cat.id);
    setFormName(cat.name);
    setFormBadge(cat.badge || "");
    setFormDescription(cat.description || "");
    setFormIsActive(cat.isActive !== false);
    setFormImage(cat.image || "");
    setSelectedImageFile(null);
    setImageFileName(cat.image ? "Current category image" : "");
    setFormError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setIsModalOpen(true);
  };

  // Submit Create or Edit via categoriesApiService
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("Please enter a category name");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      if (modalMode === "create") {
        const payload: CreateCategoryPayload = {
          name: formName.trim(),
          badge: formBadge.trim() || undefined,
          description:
            formDescription.trim() ||
            "Specialized salon & bridal services by Vaishnavi in Hyderabad.",
          imageUrl:
            formImage && !formImage.startsWith("blob:")
              ? formImage
              : "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80",
          iconKey: "sparkles",
          isActive: formIsActive,
          imageFile: selectedImageFile || undefined,
        };
        await categoriesApiService.createCategory(payload);
      } else if (modalMode === "edit" && editingId) {
        const payload: UpdateCategoryPayload = {
          name: formName.trim(),
          badge: formBadge.trim() || undefined,
          description: formDescription.trim(),
          imageUrl: formImage && !formImage.startsWith("blob:") ? formImage : undefined,
          isActive: formIsActive,
          imageFile: selectedImageFile || undefined,
        };
        await categoriesApiService.updateCategory(editingId, payload);
      }

      setIsModalOpen(false);
      setSelectedImageFile(null);
      await loadCategories(currentPage, pageSize, debouncedSearch, statusFilter);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving category";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete via categoriesApiService
  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;

    try {
      await categoriesApiService.deleteCategory(categoryToDelete.id);
      setCategoryToDelete(null);
      await loadCategories(currentPage, pageSize, debouncedSearch, statusFilter);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error deleting category");
    }
  };

  // DataTable Column Definitions
  const columns: ColumnDef<typeof categoriesWithStats[number]>[] = [
    {
      key: "name",
      header: "Category",
      // sortable: true,
      sortValue: (cat) => cat.name,
      render: (cat) => {
        const IconComponent = getCategoryIconComponent(cat.iconName);
        return (
          <div className="flex items-center gap-3">
            <div className="relative w-12 h-12 rounded-md overflow-hidden bg-stone-100 border border-stone-200/80 shrink-0">
              {cat.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#581c3c]">
                  <IconComponent className="w-5 h-5" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-medium text-stone-900 text-xs sm:text-sm">
                  {cat.name}
                </span>
                {/* {cat.badge && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                    <Sparkle className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
                    <span>{cat.badge}</span>
                  </span>
                )} */}
              </div>
              <p className="text-xs text-stone-500 truncate max-w-xs font-normal mt-0.5">
                {cat.description}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "badge",
      header: "Badge",
      // sortable: true,
      sortValue: (cat) => cat.badge || "",
      render: (cat) =>
        cat.badge ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
            <Sparkle className="w-3 h-3 text-amber-600 fill-amber-500" />
            <span>{cat.badge}</span>
          </span>
        ) : (
          <span className="text-xs text-stone-400 font-normal">Standard</span>
        ),
    },
    {
      key: "isActive",
      header: "Status",
      render: (cat) =>
        cat.isActive !== false ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-600 border border-stone-200">
            <span className="w-1.5 h-1.5 rounded-full bg-stone-400" />
            Inactive
          </span>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (cat) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEditModal(cat)}
            className="px-2.5 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Edit category"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryToDelete(cat)}
            className="px-2.5 py-1.5 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Delete category"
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
            Service Categories
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-normal mt-1">
            Organize bridal, salon, and beauty offerings into catalog categories, assign icons, and configure highlight badges.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => loadCategories(currentPage, pageSize, debouncedSearch, statusFilter)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh categories from backend"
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
            <span>Add New Category</span>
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
            onClick={() => loadCategories(currentPage, pageSize, debouncedSearch, statusFilter)}
            className="underline font-medium hover:text-rose-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Stats Cards - Total, Active, Inactive Only */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Categories */}
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Total Categories</span>
            <Layers className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {totalCategoriesCount}
          </div>
          <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            All service categories
          </div>
        </div>

        {/* Active Categories */}
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Active Categories</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-emerald-700 font-serif">
            {activeCategoriesCount}
          </div>
          {/* <div className="text-xs sm:text-sm text-emerald-700 mt-1 font-normal">
            Live in client catalog
          </div> */}
        </div>

        {/* Inactive Categories */}
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Inactive Categories</span>
            <AlertCircle className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-600 font-serif">
            {inactiveCategoriesCount}
          </div>
          {/* <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            Hidden from catalog
          </div> */}
        </div>
      </div>

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search categories by name, badge, description..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] font-normal transition-colors"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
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

      {/* Categories Table with Live Backend Pagination */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-[1px] flex items-center justify-center rounded-md">
            <div className="flex items-center gap-2 text-sm text-[#581c3c] font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading categories from server...</span>
            </div>
          </div>
        )}

        <DataTable
          data={filteredCategories}
          columns={columns}
          keyExtractor={(cat) => cat.id}
          emptyTitle="No categories found"
          emptyDescription="Try clearing your search query or changing the badge filter."
          pagination={
            paginationMeta.total > 0
              ? {
                  currentPage,
                  pageSize,
                  totalItems: paginationMeta.total,
                  onPageChange: (newPage) => {
                    setCurrentPage(newPage);
                  },
                  onPageSizeChange: (newLimit) => {
                    setPageSize(newLimit);
                    setCurrentPage(1);
                  },
                  pageSizeOptions: [5, 8, 12, 24],
                  showPageSizeSelector: true,
                }
              : undefined
          }
        />
      </div>

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:px-6 sm:py-4 border-b border-stone-100 shrink-0">
              <h2 className="text-lg font-medium font-serif text-stone-900">
                {modalMode === "create" ? "Add New Category" : "Edit Category"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {formError && (
                  <div className="p-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Category Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mehendi & Henna Art"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Highlight Badge (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Specialist, Trending, Save 30%, Popular"
                    value={formBadge}
                    onChange={(e) => setFormBadge(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
                  />
                  <p className="text-[11px] text-stone-400 font-normal mt-1">
                    Shown as a gold highlight tag on customer cards.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Category Image URL or Upload
                  </label>

                  <input
                    type="text"
                    placeholder="https://... or upload below"
                    value={formImage}
                    onChange={(e) => setFormImage(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] mb-2"
                  />

                  {/* Hidden File Input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="category-image-file-input"
                  />

                  {formImage ? (
                    <div className="relative rounded-md border border-stone-200 overflow-hidden bg-stone-50 p-2.5 flex items-center gap-3">
                      <div className="relative w-16 h-16 rounded-md overflow-hidden bg-stone-200 shrink-0 border border-stone-200">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={formImage}
                          alt="Category preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-stone-900 truncate">
                          {imageFileName || "Category image URL preview"}
                        </p>
                        <p className="text-[11px] text-stone-400 font-normal mt-0.5">
                          Image ready to save with category
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[11px] font-medium text-[#581c3c] hover:underline cursor-pointer"
                          >
                            Upload Local File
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
                          Click to upload category image
                        </span>
                        <span className="block text-[11px] text-stone-400 font-normal mt-0.5">
                          PNG, JPG, WEBP, or SVG (max. 5MB)
                        </span>
                      </div>
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe the services and styling covered under this category..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
                  />
                </div>

                {/* Status Radio Buttons */}
                <div className="pt-2 border-t border-stone-100">
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-5 h-9">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="radio"
                        name="categoryStatusRadio"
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
                        name="categoryStatusRadio"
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

              <div className="flex items-center justify-end gap-2 p-3 sm:px-6 sm:py-3.5 border-t border-stone-100 bg-stone-50/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-md border border-stone-200 text-stone-700 text-xs sm:text-sm font-medium hover:bg-stone-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-md bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{modalMode === "create" ? "Create Category" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {categoryToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-medium font-serif text-stone-900">
                  Delete Category &quot;{categoryToDelete.name}&quot;?
                </h3>
                <p className="text-xs text-stone-500 font-normal mt-0.5">
                  This action removes the category from the database catalog.
                </p>
              </div>
            </div>

            {services.filter((s) => s.categoryId === categoryToDelete.id).length > 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-800 text-xs font-normal">
                Notice: There are{" "}
                <span className="font-medium">
                  {
                    services.filter(
                      (s) => s.categoryId === categoryToDelete.id
                    ).length
                  }
                </span>{" "}
                services assigned to this category.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setCategoryToDelete(null)}
                className="px-4 py-2 rounded-md border border-stone-200 text-stone-700 text-xs sm:text-sm font-medium hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-2xs"
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
