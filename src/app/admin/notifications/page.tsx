"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Bell,
  Send,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  Sparkles,
  Loader2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  adminNotificationsService,
  AdminNotificationLogDto,
  AdminNotificationStats,
  adminUsersService,
  AdminUserDto,
  ApiPaginationMeta,
} from "@/services";
import { requestWebPushToken } from "@/lib/firebase";

export default function AdminNotificationsPage() {
  const [logs, setLogs] = useState<AdminNotificationLogDto[]>([]);
  const [stats, setStats] = useState<AdminNotificationStats>({
    firebaseEnabled: false,
    registeredDevices: 0,
    totalCampaigns: 0,
  });
  const [pagination, setPagination] = useState<ApiPaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [customers, setCustomers] = useState<AdminUserDto[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  // Compose Form State
  const [targetType, setTargetType] = useState<"all" | "user" | "token">("all");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [directToken, setDirectToken] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isFetchingTestToken, setIsFetchingTestToken] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [notifRes, usersRes] = await Promise.all([
        adminNotificationsService.getNotifications({
          page,
          limit: 15,
          search: debouncedSearch,
        }),
        adminUsersService.getUsers({ page: 1, limit: 100 }).catch(() => null),
      ]);

      setLogs(notifRes.data || []);
      if (notifRes.meta?.pagination) {
        setPagination(notifRes.meta.pagination);
      }
      if (notifRes.meta?.stats) {
        setStats(notifRes.meta.stats);
      }
      if (usersRes?.data) {
        setCustomers(usersRes.data);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load push notification history."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGetBrowserToken = async () => {
    setIsFetchingTestToken(true);
    try {
      const token = await requestWebPushToken();
      if (!token) {
        showToast(
          "error",
          "Could not obtain browser push token. Please allow notifications in your browser."
        );
        return;
      }
      setTargetType("token");
      setDirectToken(token);
      showToast("success", "Browser FCM token loaded into target field.");
    } catch {
      showToast("error", "Failed to register browser for Web Push.");
    } finally {
      setIsFetchingTestToken(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      showToast("error", "Notification title and message are required.");
      return;
    }

    setIsSending(true);
    try {
      const res = await adminNotificationsService.sendNotification({
        title: title.trim(),
        body: body.trim(),
        targetType,
        userId: targetType === "user" ? selectedUserId : undefined,
        token: targetType === "token" ? directToken.trim() : undefined,
      });

      const log = res.data;
      if (log.status === "sent" || log.status === "partial") {
        showToast(
          "success",
          `Sent to ${log.successCount} of ${log.totalTargeted} device(s).`
        );
      } else {
        showToast(
          "error",
          log.errorMessage || "Notification logged as skipped/failed."
        );
      }
      setTitle("");
      setBody("");
      await loadData();
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to send push notification."
      );
    } finally {
      setIsSending(false);
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-md shadow-lg border text-xs sm:text-sm font-medium flex items-center gap-2 ${toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
        >
          <span>{toast.text}</span>
          <button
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
          <h1 className="text-2xl sm:text-3xl font-medium font-serif text-stone-900">
            Push Notifications
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-normal mt-1">
            Send promotional offers, appointment reminders, and announcements via Firebase Cloud Messaging.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleGetBrowserToken}
            disabled={isFetchingTestToken}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <Bell className="w-3.5 h-3.5 text-[#581c3c]" />
            <span>
              {isFetchingTestToken ? "Getting Token..." : "Test This Browser"}
            </span>
          </button>

          <button
            type="button"
            onClick={loadData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Registered Devices</span>
            <Smartphone className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {stats.registeredDevices}
          </div>
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Total Campaigns</span>
            <Sparkles className="w-4 h-4 text-[#581c3c]" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-medium text-stone-900 font-serif">
            {stats.totalCampaigns}
          </div>
        </div>

        <div className="bg-white p-5 rounded-md border border-stone-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-stone-500 text-xs sm:text-sm font-normal">
            <span>Firebase Admin SDK</span>
            {stats.firebaseEnabled ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div
            className={`mt-2 text-2xl sm:text-3xl font-medium font-serif ${stats.firebaseEnabled ? "text-emerald-700" : "text-amber-700"
              }`}
          >
            {stats.firebaseEnabled ? "Connected" : "Setup Needed"}
          </div>
        </div>
      </div>

      {!stats.firebaseEnabled && !isLoading && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Add <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> (or{" "}
            <code>GOOGLE_APPLICATION_CREDENTIALS</code>) in your backend{" "}
            <code>.env</code> to deliver live FCM push notifications.
          </span>
        </div>
      )}

      {/* Compose + History Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Compose Notification Card */}
        <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs p-5 space-y-4 h-fit">
          <h2 className="text-base sm:text-lg font-medium font-serif text-stone-900">
            Compose Notification
          </h2>

          <form onSubmit={handleSend} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Target Audience
              </label>
              <select
                value={targetType}
                onChange={(e) =>
                  setTargetType(e.target.value as "all" | "user" | "token")
                }
                className="w-full px-3 py-2 rounded-md border border-stone-200 bg-white text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-[#581c3c]"
              >
                <option value="all">All Registered Customers</option>
                <option value="user">Specific Customer</option>
                <option value="token">Direct FCM Device Token</option>
              </select>
            </div>

            {targetType === "user" && (
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Select Customer
                </label>
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-stone-200 bg-white text-xs sm:text-sm text-stone-700 focus:outline-none focus:border-[#581c3c]"
                >
                  <option value="">Choose a customer...</option>
                  {customers.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetType === "token" && (
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  FCM Device Token
                </label>
                <input
                  type="text"
                  required
                  value={directToken}
                  onChange={(e) => setDirectToken(e.target.value)}
                  placeholder="Paste device or browser FCM token..."
                  className="w-full px-3 py-2 rounded-md border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#581c3c]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Notification Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Weekend Bridal Offer 20% Off!"
                className="w-full px-3 py-2 rounded-md border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#581c3c]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Message Body *
              </label>
              <textarea
                rows={4}
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your announcement or reminder message..."
                className="w-full px-3 py-2 rounded-md border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-[#581c3c]"
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Push Notification</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Sent History Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-medium font-serif text-stone-900">
              Notification History
            </h2>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search sent notifications..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-stone-200 rounded-md focus:outline-none focus:border-[#581c3c]"
              />
            </div>
          </div>

          <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs overflow-hidden">
            {error ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-xs sm:text-sm text-rose-600 font-medium">
                  {error}
                </p>
                <button
                  onClick={loadData}
                  className="px-4 py-2 rounded-md bg-[#581c3c] text-white text-xs font-medium cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : isLoading ? (
              <div className="p-10 flex items-center justify-center gap-2 text-xs sm:text-sm text-stone-500">
                <Loader2 className="w-5 h-5 animate-spin text-[#581c3c]" />
                <span>Loading notification history...</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Bell className="w-7 h-7 text-stone-300 mx-auto" />
                <p className="text-sm font-medium text-stone-800">
                  No notifications sent yet
                </p>
                <p className="text-xs text-stone-500">
                  Compose your first push notification on the left.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50/70 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      <th className="py-3 px-4">Message</th>
                      <th className="py-3 px-4">Target</th>
                      <th className="py-3 px-4">Delivery</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Sent At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-xs sm:text-sm">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-stone-50/60">
                        <td className="py-3 px-4 max-w-xs">
                          <p className="font-medium text-stone-900 truncate">
                            {log.title}
                          </p>
                          <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                            {log.body}
                          </p>
                          {log.errorMessage && (
                            <p className="text-[11px] text-rose-600 mt-1">
                              {log.errorMessage}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-600">
                          {log.targetName || log.targetType}
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-700 whitespace-nowrap">
                          {log.successCount} / {log.totalTargeted}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-medium ${log.status === "sent"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : log.status === "partial"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : log.status === "skipped"
                                    ? "bg-stone-100 text-stone-600 border border-stone-200"
                                    : "bg-rose-50 text-rose-700 border border-rose-200"
                              }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-500 whitespace-nowrap">
                          {formatDate(log.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!isLoading && !error && pagination.total > 0 && (
              <div className="border-t border-stone-200 px-4 py-3 flex items-center justify-between bg-stone-50/50">
                <p className="text-xs text-stone-500">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
                  total)
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!pagination.hasPrevPage}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={!pagination.hasNextPage}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
