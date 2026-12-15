import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutTemplate,
  Plus,
  Search,
  RefreshCw,
  Edit3,
  Trash2,
  Power,
  X,
  Loader2,
  Globe,
  Smartphone,
  Layers,
  Check,
  Sparkles,
} from "lucide-react";
import {
  adminSectionsService,
  DynamicSectionDto,
  DynamicSectionPayload,
  DynamicSectionPlatform,
  DynamicSectionStats,
  DynamicSectionType,
} from "@/features/sections/sections.service";
import { servicesApiService } from "@/features/catalog/services.service";
import { SERVICES } from "@/features/catalog/servicesData";
import { ServiceItem } from "@/shared/types";
import { MetricCard, Pagination } from "@/shared/components";

const SECTION_TYPE_META: Record<
  DynamicSectionType,
  { label: string; badgeClass: string }
> = {
  promo: {
    label: "Promo Block",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  announcement: {
    label: "Announcement",
    badgeClass: "bg-rose-50 text-[#581c3c] border-rose-200",
  },
  gallery: {
    label: "Gallery",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  testimonial: {
    label: "Testimonial",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  faq: {
    label: "FAQ",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  custom: {
    label: "Custom",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
};

const EMPTY_FORM: DynamicSectionPayload = {
  title: "",
  description: "",
  serviceIds: [],
  priority: 1,
  sectionType: "custom",
  platform: "web",
  isActive: true,
};

export default function SectionsPage() {
  const [sections, setSections] = useState<DynamicSectionDto[]>([]);
  const [availableServices, setAvailableServices] = useState<ServiceItem[]>(SERVICES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const [totalItems, setTotalItems] = useState(0);
  const [stats, setStats] = useState<DynamicSectionStats>({
    total: 0,
    active: 0,
    web: 0,
    mobile: 0,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DynamicSectionPayload>(EMPTY_FORM);
  const [serviceSearch, setServiceSearch] = useState("");
  const [modalServices, setModalServices] = useState<ServiceItem[]>(SERVICES);
  const [searchingServices, setSearchingServices] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  const loadSections = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sectionsRes, servicesRes] = await Promise.all([
        adminSectionsService.getSections({
          search: search.trim() || undefined,
          platform: platformFilter !== "all" ? platformFilter : undefined,
          sectionType: typeFilter !== "all" ? typeFilter : undefined,
          page,
          limit: pageSize,
        }),
        servicesApiService.getPublicServices({ limit: 100 }).catch(() => null),
      ]);
      const list = Array.isArray(sectionsRes.data) ? sectionsRes.data : [];
      setSections(list);
      setTotalItems(sectionsRes.meta?.pagination?.total ?? list.length);
      if (sectionsRes.meta?.stats) {
        setStats(sectionsRes.meta.stats);
      } else {
        setStats({
          total: list.length,
          active: list.filter((s) => s.isActive).length,
          web: list.filter((s) => s.platform === "web" || s.platform === "both").length,
          mobile: list.filter((s) => s.platform === "mobile" || s.platform === "both").length,
        });
      }
      if (servicesRes && Array.isArray(servicesRes.data) && servicesRes.data.length > 0) {
        setAvailableServices(servicesRes.data);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load dynamic sections."
      );
    } finally {
      setLoading(false);
    }
  }, [search, platformFilter, typeFilter, page, pageSize]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadSections();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadSections]);

  useEffect(() => {
    if (!isModalOpen) return;

    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchingServices(true);
      try {
        const res = await servicesApiService.getPublicServices({
          search: serviceSearch.trim() || undefined,
          limit: 20,
        });
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setModalServices(list);
        if (list.length > 0) {
          setAvailableServices((prev) => {
            const map = new Map(prev.map((s) => [s.id, s]));
            list.forEach((s) => map.set(s.id, s));
            return Array.from(map.values());
          });
        }
      } catch {
        if (active) setModalServices([]);
      } finally {
        if (active) setSearchingServices(false);
      }
    }, 300);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isModalOpen, serviceSearch]);

  // stats updated from API meta.stats in loadSections

  const openCreateModal = () => {
    setEditingId(null);
    setServiceSearch("");
    setForm({
      ...EMPTY_FORM,
      priority: sections.length + 1,
      displayOrder: sections.length + 1,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (sec: DynamicSectionDto) => {
    setEditingId(sec.id);
    setServiceSearch("");
    setForm({
      title: sec.title,
      description: sec.description || "",
      serviceIds: Array.isArray(sec.serviceIds) ? sec.serviceIds : [],
      priority: sec.priority ?? 1,
      sectionType: sec.sectionType || "custom",
      platform: sec.platform || "web",
      displayOrder: sec.displayOrder,
      isActive: sec.isActive,
    });
    setIsModalOpen(true);
  };

  const toggleServiceSelection = (serviceId: string) => {
    setForm((prev) => {
      const current = prev.serviceIds || [];
      const exists = current.includes(serviceId);
      return {
        ...prev,
        serviceIds: exists
          ? current.filter((id) => id !== serviceId)
          : [...current, serviceId],
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const payload: DynamicSectionPayload = {
        title: form.title.trim(),
        description: (form.description || "").trim(),
        serviceIds: form.serviceIds || [],
        priority: Number(form.priority ?? 1),
        sectionType: form.sectionType || "custom",
        platform: form.platform || "web",
        displayOrder: form.displayOrder,
        isActive: form.isActive ?? true,
      };
      if (editingId) {
        const res = await adminSectionsService.updateSection(editingId, payload);
        setSections((prev) =>
          prev.map((s) => (s.id === editingId ? res.data : s))
        );
        showToast("success", "Section updated successfully.");
      } else {
        const res = await adminSectionsService.createSection(payload);
        setSections((prev) => [...prev, res.data]);
        showToast("success", "Section created successfully.");
      }
      setIsModalOpen(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save section.";
      setError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id: string) => {
    try {
      const res = await adminSectionsService.toggleSection(id);
      setSections((prev) => prev.map((s) => (s.id === id ? res.data : s)));
      showToast(
        "success",
        res.data.isActive
          ? `"${res.data.title}" is now Active.`
          : `"${res.data.title}" is now Hidden.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to update section status.";
      setError(msg);
      showToast("error", msg);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this dynamic section?")) return;
    try {
      await adminSectionsService.deleteSection(id);
      setSections((prev) => prev.filter((s) => s.id !== id));
      showToast("success", "Section deleted successfully.");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to delete section.";
      setError(msg);
      showToast("error", msg);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 ${toast.type === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
        >
          <span>{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-stone-900 flex items-center gap-2">
            <LayoutTemplate className="w-6 h-6 text-[#581c3c]" />
            <span>Dynamic Sections</span>
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">
            Create curated homepage sections with a title, description, and
            selected services.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadSections}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#581c3c] hover:bg-[#481430] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Section</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Total Sections"
          value={stats.total}
          icon={<LayoutTemplate className="w-4 h-4 text-[#581c3c]" />}
        />
        <MetricCard
          label="Active Live"
          value={stats.active}
          valueClassName="text-emerald-700"
          icon={<Power className="w-4 h-4 text-emerald-600" />}
        />
        <MetricCard
          label="Website Sections"
          value={stats.web}
          valueClassName="text-blue-900"
          icon={<Globe className="w-4 h-4 text-blue-600" />}
        />
        <MetricCard
          label="Mobile Sections"
          value={stats.mobile}
          valueClassName="text-emerald-900"
          icon={<Smartphone className="w-4 h-4 text-emerald-600" />}
        />
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-600 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by section name or description..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={platformFilter}
            onChange={(e) => {
              setPlatformFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none"
          >
            <option value="all">All Platforms</option>
            <option value="web">Web</option>
            <option value="mobile">Mobile</option>
            <option value="both">Both</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none"
          >
            <option value="all">All Types</option>
            {Object.entries(SECTION_TYPE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sections Grid */}
      {loading ? (
        <div className="bg-white p-12 rounded-xl border border-stone-200 flex items-center justify-center gap-2 text-stone-500 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-[#581c3c]" />
          <span>Loading dynamic sections...</span>
        </div>
      ) : sections.length === 0 ? (
        <div className="bg-white p-12 rounded-xl border border-stone-200 text-center">
          <Layers className="w-10 h-10 text-stone-300 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-stone-800">
            No dynamic sections yet
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            Create your first section with a name, description, and services.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-[#581c3c] text-white text-xs font-medium rounded-xl cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Section
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sections.map((sec) => {
            const selectedIds = Array.isArray(sec.serviceIds)
              ? sec.serviceIds
              : [];
            const matchedServices = availableServices.filter((srv) =>
              selectedIds.includes(srv.id)
            );
            return (
              <div
                key={sec.id}
                className="bg-white rounded-xl border border-stone-200 overflow-hidden flex flex-col justify-between shadow-2xs"
              >
                <div className="p-4 flex-1 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-stone-900">
                        {sec.title}
                      </h3>
                      <span className="text-[11px] text-stone-400">
                        Priority #{sec.priority ?? 1}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-rose-50 text-[#581c3c] border border-rose-200/70 shrink-0">
                      {selectedIds.length} service
                      {selectedIds.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {sec.description && (
                    <p className="text-xs text-stone-600 line-clamp-2">
                      {sec.description}
                    </p>
                  )}

                  {matchedServices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {matchedServices.slice(0, 4).map((srv) => (
                        <span
                          key={srv.id}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 border border-stone-200/80 truncate max-w-[160px]"
                        >
                          {srv.title}
                        </span>
                      ))}
                      {matchedServices.length > 4 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-500">
                          +{matchedServices.length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3 border-t border-stone-100 bg-stone-50/50 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggle(sec.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${sec.isActive
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-stone-100 text-stone-500 border border-stone-200"
                      }`}
                  >
                    <Power className="w-3 h-3" />
                    <span>{sec.isActive ? "Active" : "Hidden"}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(sec)}
                      className="p-1.5 rounded-lg bg-[#581c3c]/10 text-[#581c3c] hover:bg-[#581c3c] hover:text-white border border-[#581c3c]/20 transition-colors cursor-pointer"
                      title="Edit section"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(sec.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white border border-rose-200 transition-colors cursor-pointer"
                      title="Delete section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && totalItems > 0 && (
        <Pagination
          currentPage={page}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setPage(1);
          }}
          pageSizeOptions={[6, 9, 18, 30]}
        />
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-2xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-stone-900">
                {editingId ? "Edit Dynamic Section" : "Create Dynamic Section"}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="p-5 overflow-y-auto space-y-4 text-xs"
            >
              {/* Section Name */}
              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Section Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="e.g. Festive Bridal Specials"
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
                />
              </div>

              {/* Priority, Platform & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">
                    Priority
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.priority ?? 1}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        priority: Math.max(1, Number(e.target.value) || 1),
                      }))
                    }
                    placeholder="1"
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">
                    Platform
                  </label>
                  <select
                    value={form.platform || "web"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        platform: e.target.value as DynamicSectionPlatform,
                      }))
                    }
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-stone-400"
                  >
                    <option value="web">Web</option>
                    <option value="mobile">Mobile</option>
                    <option value="both">Web &amp; Mobile</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-stone-700 mb-1">
                    Status
                  </label>
                  <select
                    value={form.isActive ?? true ? "active" : "inactive"}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        isActive: e.target.value === "active",
                      }))
                    }
                    className="w-full px-3 py-2 border border-stone-200 rounded-lg bg-white focus:outline-none focus:border-stone-400"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Hidden</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-medium text-stone-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description || ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Short description for this section..."
                  className="w-full px-3 py-2 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
                />
              </div>

              {/* Service Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-medium text-stone-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#581c3c]" />
                    <span>Select Services</span>
                  </label>
                  <span className="text-[11px] font-medium text-[#581c3c]">
                    {(form.serviceIds || []).length} selected
                  </span>
                </div>

                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    placeholder="Search services from server..."
                    className="w-full pl-8 pr-8 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400"
                  />
                  {searchingServices && (
                    <Loader2 className="w-3.5 h-3.5 text-[#581c3c] animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  )}
                </div>

                <div className="max-h-60 overflow-y-auto border border-stone-200 rounded-xl divide-y divide-stone-100">
                  {searchingServices && modalServices.length === 0 ? (
                    <div className="p-4 text-center text-stone-400 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#581c3c]" />
                      <span>Searching services...</span>
                    </div>
                  ) : modalServices.length === 0 ? (
                    <div className="p-4 text-center text-stone-400">
                      No matching services found.
                    </div>
                  ) : (
                    modalServices.map((srv) => {
                      const isChecked = (form.serviceIds || []).includes(
                        srv.id
                      );
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => toggleServiceSelection(srv.id)}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${isChecked
                            ? "bg-[#581c3c]/5"
                            : "bg-white hover:bg-stone-50"
                            }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={srv.image}
                              alt={srv.title}
                              className="w-9 h-9 rounded-lg object-cover bg-stone-100 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-medium text-stone-900 truncate">
                                {srv.title}
                              </div>
                              <div className="text-[11px] text-stone-500">
                                {srv.categoryName} • ₹
                                {srv.price.toLocaleString("en-IN")}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${isChecked
                              ? "bg-[#581c3c] border-[#581c3c] text-white"
                              : "border-stone-300 bg-white"
                              }`}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#581c3c] hover:bg-[#481430] text-white font-medium cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingId ? "Save Changes" : "Create Section"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
