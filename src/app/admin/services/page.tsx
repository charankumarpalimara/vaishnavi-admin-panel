"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Image from "next/image";
import { Plus, Search, Clock, Edit2, Trash2, Sparkle, RefreshCw, Loader2, AlertCircle } from "lucide-react";
import { DataTable, ColumnDef } from "@/components/ui";
import { ServiceModal } from "@/components/admin";
import { ServiceItem, ServiceCategory } from "@/types";
import { servicesApiService, ServiceStatsDto } from "@/services/services.service";
import { categoriesApiService, mapBackendToServiceCategory } from "@/services/categories.service";

interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export default function ServicesManagementPage() {
  // Service Data & Server Stats State
  const [servicesList, setServicesList] = useState<ServiceItem[]>([]);
  const [categoriesList, setCategoriesList] = useState<ServiceCategory[]>([]);
  const [serverStats, setServerStats] = useState<ServiceStatsDto>({
    totalServices: 0,
    activeCategoriesCount: 0,
    popularCount: 0,
    minPrice: 0,
    maxPrice: 0,
    avgPrice: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Modal State for Add & Edit
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [serviceModalMode, setServiceModalMode] = useState<"create" | "edit">("create");
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<ServiceItem | null>(null);

  // Load Categories for dropdown filter & modal assignment
  useEffect(() => {
    async function loadCategories() {
      try {
        const res = await categoriesApiService.getCategories({ all: true });
        if (res.success && Array.isArray(res.data)) {
          setCategoriesList(res.data.map(mapBackendToServiceCategory));
        }
      } catch (err) {
        console.error("Failed to load categories for service dropdown", err);
      }
    }
    loadCategories();
  }, []);

  // Check URL query for initial category filter
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const catParam = params.get("category");
      if (catParam) {
        setSelectedCategory(catParam);
      }
    }
  }, []);

  // Fetch Services & Server-computed Stats from backend (Admin Endpoint)
  const loadServices = useCallback(async (page: number, limit: number, category: string, search: string) => {
    setIsLoading(true);
    setFetchError(null);

    try {
      const response = await servicesApiService.getAdminServices({
        page,
        limit,
        category: category !== "all" ? category : undefined,
        search: search.trim() || undefined,
      });

      if (response.success && Array.isArray(response.data)) {
        setServicesList(response.data);

        if (response.meta?.pagination) {
          setPagination(response.meta.pagination);
        }

        // Stats provided exclusively by admin backend
        if (response.meta?.stats) {
          setServerStats(response.meta.stats);
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error fetching services";
      setFetchError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Reactive fetch when filters or pagination changes
  useEffect(() => {
    loadServices(currentPage, pageSize, selectedCategory, searchQuery);
  }, [loadServices, currentPage, pageSize, selectedCategory, searchQuery]);

  const categoryFilterList = useMemo(() => {
    return [{ id: "all", name: "All Services" }, ...categoriesList];
  }, [categoriesList]);

  const handleOpenCreateModal = () => {
    setServiceModalMode("create");
    setSelectedService(null);
    setIsServiceModalOpen(true);
  };

  const handleOpenEditModal = (service: ServiceItem) => {
    setServiceModalMode("edit");
    setSelectedService(service);
    setIsServiceModalOpen(true);
  };

  const handleSaveService = async (
    serviceData: Omit<ServiceItem, "id">,
    id?: string
  ) => {
    try {
      if (serviceModalMode === "create") {
        await servicesApiService.createService({
          title: serviceData.title,
          categoryId: serviceData.categoryId,
          categoryName: serviceData.categoryName,
          price: serviceData.price,
          originalPrice: serviceData.originalPrice,
          durationMinutes: serviceData.durationMinutes,
          description: serviceData.description,
          inclusions: serviceData.inclusions,
          image: serviceData.image,
          isPopular: serviceData.isPopular,
          tag: serviceData.tag,
        });
      } else if (serviceModalMode === "edit" && id) {
        await servicesApiService.updateService(id, {
          title: serviceData.title,
          categoryId: serviceData.categoryId,
          categoryName: serviceData.categoryName,
          price: serviceData.price,
          originalPrice: serviceData.originalPrice,
          durationMinutes: serviceData.durationMinutes,
          description: serviceData.description,
          inclusions: serviceData.inclusions,
          image: serviceData.image,
          isPopular: serviceData.isPopular,
          tag: serviceData.tag,
        });
      }

      setIsServiceModalOpen(false);
      await loadServices(currentPage, pageSize, selectedCategory, searchQuery);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error saving service");
    }
  };

  const handleConfirmDelete = async () => {
    if (!serviceToDelete) return;
    try {
      await servicesApiService.deleteService(serviceToDelete.id);
      setServiceToDelete(null);
      await loadServices(currentPage, pageSize, selectedCategory, searchQuery);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error deleting service");
    }
  };

  // Table Columns
  const columns: ColumnDef<ServiceItem>[] = [
    {
      key: "title",
      header: "Service",
      sortable: true,
      sortValue: (svc) => svc.title,
      render: (svc) => (
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-md overflow-hidden bg-stone-100 border border-stone-200/80 shrink-0">
            {svc.image ? (
              <Image
                src={svc.image}
                alt={svc.title}
                fill
                sizes="48px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-stone-100 text-stone-400 text-xs">
                No img
              </div>
            )}
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-medium text-stone-900 text-xs sm:text-sm">
                {svc.title}
              </span>
              {svc.tag && (
                <span className="text-[10px] px-1.5 py-0.5 rounded-sm font-medium bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-0.5">
                  <Sparkle className="w-2.5 h-2.5 text-amber-600 fill-amber-500" />
                  <span>{svc.tag}</span>
                </span>
              )}
            </div>
            <span className="text-stone-500 text-xs line-clamp-1 mt-0.5 font-normal">
              {svc.description}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "categoryName",
      header: "Category",
      sortable: true,
      render: (svc) => (
        <span className="bg-stone-100 text-stone-700 px-2.5 py-1 rounded-md text-xs font-normal">
          {svc.categoryName}
        </span>
      ),
    },
    {
      key: "durationMinutes",
      header: "Duration",
      sortable: true,
      sortValue: (svc) => svc.durationMinutes,
      render: (svc) => (
        <span className="flex items-center gap-1.5 text-xs sm:text-sm text-stone-600 font-normal">
          <Clock className="w-3.5 h-3.5 text-stone-400" />
          {svc.durationMinutes} mins
        </span>
      ),
    },
    {
      key: "price",
      header: "Price",
      sortable: true,
      sortValue: (svc) => svc.price,
      render: (svc) => (
        <div>
          <span className="font-medium text-[#581c3c] text-xs sm:text-sm font-serif">
            ₹{svc.price}
          </span>
          {svc.originalPrice && svc.originalPrice > svc.price && (
            <span className="text-stone-400 line-through text-xs ml-1.5 font-normal">
              ₹{svc.originalPrice}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (svc) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEditModal(svc)}
            className="px-2.5 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white border border-blue-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Edit service"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setServiceToDelete(svc)}
            className="px-2.5 py-1.5 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
            title="Delete service"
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
            Services Catalog
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-normal mt-1">
            Manage your beauty, bridal, and salon services with live server statistics &amp; categories.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => loadServices(currentPage, pageSize, selectedCategory, searchQuery)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh services from server"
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
            <span>Add New Service</span>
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
            onClick={() => loadServices(currentPage, pageSize, selectedCategory, searchQuery)}
            className="underline font-medium hover:text-rose-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* Server Stats Dashboard - Generated directly from backend API */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="text-stone-500 text-xs sm:text-sm font-normal">
            Total Services
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {serverStats.totalServices}
          </div>
          <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            Across {serverStats.activeCategoriesCount} active categories
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="text-stone-500 text-xs sm:text-sm font-normal">
            Popular Offerings
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-amber-700 font-serif">
            {serverStats.popularCount}
          </div>
          <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            Featured with badges
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="text-stone-500 text-xs sm:text-sm font-normal">
            Average Price
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-[#581c3c] font-serif">
            ₹{serverStats.avgPrice}
          </div>
          <div className="text-xs sm:text-sm text-emerald-700 mt-1 font-normal">
            Studio &amp; Doorstep average
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="text-stone-500 text-xs sm:text-sm font-normal">
            Price Range
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-medium text-stone-900 font-serif truncate">
            ₹{serverStats.minPrice} - ₹{serverStats.maxPrice}
          </div>
          <div className="text-xs sm:text-sm text-stone-500 mt-1 font-normal">
            Min to max service pricing
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search services by title, category, description..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] font-normal transition-colors"
          />
        </div>

        {/* Category Filter Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            {categoryFilterList.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Services Table with Backend Pagination */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 z-10 bg-white/70 backdrop-blur-[1px] flex items-center justify-center rounded-md">
            <div className="flex items-center gap-2 text-sm text-[#581c3c] font-medium">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading services from server...</span>
            </div>
          </div>
        )}

        <DataTable
          data={servicesList}
          columns={columns}
          keyExtractor={(svc) => svc.id}
          emptyTitle="No services found"
          emptyDescription="Try clearing your search query or choosing another category."
          pagination={{
            currentPage: pagination.page,
            pageSize: pagination.limit,
            totalItems: pagination.total,
            onPageChange: (newPage) => setCurrentPage(newPage),
            onPageSizeChange: (newLimit) => {
              setPageSize(newLimit);
              setCurrentPage(1);
            },
            pageSizeOptions: [5, 10, 20, 50],
          }}
        />
      </div>

      {/* Service Add/Edit Modal */}
      <ServiceModal
        isOpen={isServiceModalOpen}
        mode={serviceModalMode}
        service={selectedService}
        categories={categoriesList}
        onClose={() => setIsServiceModalOpen(false)}
        onSave={handleSaveService}
      />

      {/* Delete Confirmation Modal */}
      {serviceToDelete && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-md border border-stone-200/80 shadow-xl max-w-md w-full p-5 sm:p-6 space-y-4">
            <h3 className="text-base font-medium font-serif text-stone-900">
              Delete Service &quot;{serviceToDelete.title}&quot;?
            </h3>
            <p className="text-xs text-stone-500 font-normal">
              Are you sure you want to remove this service from your catalog? This action will remove it from the live customer booking menu.
            </p>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setServiceToDelete(null)}
                className="px-4 py-2 rounded-md border border-stone-200 text-stone-700 text-xs sm:text-sm font-medium hover:bg-stone-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer shadow-2xs"
              >
                Delete Service
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
