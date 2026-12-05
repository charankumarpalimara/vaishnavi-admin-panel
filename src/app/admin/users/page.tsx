"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Users,
  UserCheck,
  UserX,
  UserPlus,
  Search,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Phone,
  Mail,
  MapPin,
  X,
  ChevronLeft,
  ChevronRight,
  Power,
  MessageCircle,
  Loader2,
} from "lucide-react";
import {
  adminUsersService,
  AdminUserDto,
  AdminUserStats,
  ApiPaginationMeta,
} from "@/services";

interface UserFormState {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  password: string;
  isActive: boolean;
}

const EMPTY_FORM: UserFormState = {
  name: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  password: "",
  isActive: true,
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserDto[]>([]);
  const [stats, setStats] = useState<AdminUserStats>({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    newThisMonth: 0,
  });
  const [pagination, setPagination] = useState<ApiPaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Filters & query state
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sortOption, setSortOption] = useState<string>("createdAt:desc");

  // UI states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserDto | null>(null);
  const [formState, setFormState] = useState<UserFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [selectedUser, setSelectedUser] = useState<AdminUserDto | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUserDto | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchUsersAndStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sortBy, sortOrder] = sortOption.split(":") as [
      "createdAt" | "updatedAt" | "name" | "phone" | "email",
      "asc" | "desc",
    ];

    try {
      const [listRes, statsRes] = await Promise.all([
        adminUsersService.getUsers({
          page,
          limit,
          search: debouncedSearch,
          status: statusFilter,
          sortBy,
          sortOrder,
        }),
        adminUsersService.getUserStats().catch(() => null),
      ]);

      setUsers(listRes.data || []);
      if (listRes.meta?.pagination) {
        setPagination(listRes.meta.pagination);
      }
      setStats({
        totalUsers:
          statsRes?.data?.totalUsers ?? listRes.meta?.stats?.totalUsers ?? 0,
        activeUsers:
          statsRes?.data?.activeUsers ?? listRes.meta?.stats?.activeUsers ?? 0,
        inactiveUsers:
          statsRes?.data?.inactiveUsers ?? listRes.meta?.stats?.inactiveUsers ?? 0,
        newThisMonth: statsRes?.data?.newThisMonth ?? 0,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load customers.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, statusFilter, sortOption]);

  useEffect(() => {
    fetchUsersAndStats();
  }, [fetchUsersAndStats]);

  const openCreateModal = () => {
    setEditingUser(null);
    setFormState(EMPTY_FORM);
    setIsFormOpen(true);
  };

  const openEditModal = (user: AdminUserDto) => {
    setEditingUser(user);
    setFormState({
      name: user.name || "",
      phone: user.phone || "",
      email: user.email || "",
      address: user.address || "",
      notes: user.notes || "",
      password: "",
      isActive: user.isActive !== false,
    });
    setIsFormOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.phone.trim()) {
      showToast("error", "Name and 10-digit phone number are required.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        await adminUsersService.updateUser(editingUser.id, {
          name: formState.name.trim(),
          phone: formState.phone.trim(),
          email: formState.email.trim(),
          address: formState.address.trim(),
          notes: formState.notes.trim(),
          isActive: formState.isActive,
          ...(formState.password.trim().length >= 6
            ? { password: formState.password.trim() }
            : {}),
        });
        showToast("success", "Customer updated successfully.");
      } else {
        await adminUsersService.createUser({
          name: formState.name.trim(),
          phone: formState.phone.trim(),
          email: formState.email.trim() || undefined,
          address: formState.address.trim() || undefined,
          notes: formState.notes.trim() || undefined,
          isActive: formState.isActive,
          ...(formState.password.trim().length >= 6
            ? { password: formState.password.trim() }
            : {}),
        });
        showToast("success", "Customer created successfully.");
      }
      setIsFormOpen(false);
      await fetchUsersAndStats();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to save customer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user: AdminUserDto) => {
    setTogglingId(user.id);
    try {
      await adminUsersService.toggleUserStatus(user.id, !user.isActive);
      showToast(
        "success",
        `Customer ${!user.isActive ? "activated" : "deactivated"}.`
      );
      await fetchUsersAndStats();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setSubmitting(true);
    try {
      await adminUsersService.deleteUser(userToDelete.id);
      showToast("success", "Customer deleted successfully.");
      setUserToDelete(null);
      if (selectedUser?.id === userToDelete.id) {
        setSelectedUser(null);
      }
      await fetchUsersAndStats();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete customer."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const startIndex =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <span>{toast.text}</span>
          <button
            onClick={() => setToast(null)}
            className="opacity-60 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium font-serif text-stone-900">
            Customers & Users
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Manage registered customers, search profiles, and control account access.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchUsersAndStats}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium rounded-md shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {stats.totalUsers}
          </div>
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Active Customers</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-emerald-700 font-serif">
            {stats.activeUsers}
          </div>
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Inactive Customers</span>
            <UserX className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-600 font-serif">
            {stats.inactiveUsers}
          </div>
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>New This Month</span>
            <UserPlus className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-[#581c3c] font-serif">
            {stats.newThisMonth ?? 0}
          </div>
        </div>
      </div>

      {/* Search & Filter Toolbar (Clean, unboxed) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, phone, email, address, or ID..."
            className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c] font-normal transition-colors"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "all" | "active" | "inactive");
              setPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="createdAt:asc">Oldest First</option>
            <option value="name:asc">Name (A–Z)</option>
            <option value="name:desc">Name (Z–A)</option>
          </select>

          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="text-xs sm:text-sm py-2 px-3 bg-white border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:border-[#581c3c] cursor-pointer"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-md border border-stone-200 overflow-hidden">
        {error ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-rose-600">{error}</p>
            <button
              onClick={fetchUsersAndStats}
              className="px-4 py-2 rounded-md bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-2 text-stone-500">
            <Loader2 className="w-6 h-6 animate-spin text-[#581c3c]" />
            <p className="text-sm">Loading customers...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-8 h-8 text-stone-300 mx-auto" />
            <p className="text-sm font-semibold text-stone-800">
              No customers found
            </p>
            <p className="text-xs text-stone-500">
              Try adjusting your search or filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Address</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {users.map((u) => {
                  const initial = (u.name || "C").trim().charAt(0).toUpperCase();
                  return (
                    <tr
                      key={u.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {u.photoUrl ? (
                            <img
                              src={u.photoUrl}
                              alt={u.name}
                              className="w-9 h-9 rounded-full object-cover border border-stone-200 shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-[#581c3c]/10 text-[#581c3c] font-semibold text-sm flex items-center justify-center shrink-0">
                              {initial}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-stone-900 truncate">
                              {u.name}
                            </p>
                            <p className="text-[11px] text-stone-400 truncate">
                              {u.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-stone-800 font-medium">{u.phone}</p>
                        {u.email && (
                          <p className="text-xs text-stone-500 truncate max-w-[200px]">
                            {u.email}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs text-stone-600 line-clamp-2 max-w-[220px]">
                          {u.address || "—"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            u.isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-stone-500 whitespace-nowrap">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedUser(u)}
                            title="View Details"
                            className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openEditModal(u)}
                            title="Edit Customer"
                            className="p-2 rounded-lg text-stone-500 hover:text-[#581c3c] hover:bg-rose-50 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(u)}
                            disabled={togglingId === u.id}
                            title={u.isActive ? "Deactivate" : "Activate"}
                            className={`p-2 rounded-lg transition-colors ${
                              u.isActive
                                ? "text-amber-600 hover:bg-amber-50"
                                : "text-emerald-600 hover:bg-emerald-50"
                            }`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setUserToDelete(u)}
                            title="Delete Customer"
                            className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {!loading && !error && pagination.total > 0 && (
          <div className="border-t border-stone-200 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 bg-stone-50/50">
            <p className="text-xs text-stone-500">
              Showing <span className="font-semibold text-stone-800">{startIndex}</span>{" "}
              to <span className="font-semibold text-stone-800">{endIndex}</span> of{" "}
              <span className="font-semibold text-stone-800">{pagination.total}</span>{" "}
              customers
            </p>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={!pagination.hasPrevPage}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="px-3 py-1.5 text-xs font-medium text-stone-700">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!pagination.hasNextPage}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-lg font-medium font-serif text-stone-900">
                {editingUser ? "Edit Customer" : "Add New Customer"}
              </h2>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={formState.phone}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, phone: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formState.email}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, email: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    {editingUser ? "New Password (optional)" : "Password (optional)"}
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    placeholder="Min 6 characters"
                    value={formState.password}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, password: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={formState.address}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, address: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, notes: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#581c3c]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, isActive: e.target.checked }))
                  }
                  className="rounded border-stone-300 text-[#581c3c] focus:ring-[#581c3c]"
                />
                Active Account
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-md border border-stone-200 bg-white text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-md bg-[#581c3c] text-white text-xs sm:text-sm font-medium hover:bg-[#481430] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingUser
                    ? "Save Changes"
                    : "Create Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
              <h2 className="text-lg font-medium font-serif text-stone-900">Customer Profile</h2>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3.5">
                {selectedUser.photoUrl ? (
                  <img
                    src={selectedUser.photoUrl}
                    alt={selectedUser.name}
                    className="w-14 h-14 rounded-full object-cover border border-stone-200"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#581c3c]/10 text-[#581c3c] font-bold text-xl flex items-center justify-center">
                    {(selectedUser.name || "C").charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-medium font-serif text-stone-900">
                    {selectedUser.name}
                  </h3>
                  <p className="text-xs text-stone-400">{selectedUser.id}</p>
                </div>
              </div>

              <div className="space-y-2.5 text-sm text-stone-700 bg-stone-50 rounded-xl p-4">
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-stone-400 shrink-0" />
                  <span>{selectedUser.phone}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-stone-400 shrink-0" />
                  <span>{selectedUser.email || "No email provided"}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <span>{selectedUser.address || "No address provided"}</span>
                </div>
                {selectedUser.notes && (
                  <p className="text-xs text-stone-500 pt-1 border-t border-stone-200">
                    Notes: {selectedUser.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`tel:${selectedUser.phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-stone-200 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Call
                </a>
                <a
                  href={`https://wa.me/91${selectedUser.phone.replace(/\D/g, "").slice(-10)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-emerald-600 text-white text-xs sm:text-sm font-medium hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {userToDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-stone-200 w-full max-w-sm p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-medium font-serif text-stone-900">Delete Customer?</h3>
            <p className="text-sm text-stone-600">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-stone-900">
                {userToDelete.name}
              </span>{" "}
              ({userToDelete.phone})? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setUserToDelete(null)}
                className="px-4 py-2 rounded-md border border-stone-200 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="px-4 py-2 rounded-md bg-rose-600 text-white text-xs sm:text-sm font-medium hover:bg-rose-700 transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
