import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { AdminLayout } from "@/layouts";

const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const BookingsPage = lazy(() => import("@/features/bookings/BookingsPage"));
const BookingDetailsPage = lazy(() => import("@/features/bookings/BookingDetailsPage"));
const BannersPage = lazy(() => import("@/features/banners/BannersPage"));
const CategoriesPage = lazy(() => import("@/features/catalog/CategoriesPage"));
const ServicesPage = lazy(() => import("@/features/catalog/ServicesPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/NotificationsPage"));
const ProfilePage = lazy(() => import("@/features/profile/ProfilePage"));
const SettingsPage = lazy(() => import("@/features/profile/SettingsPage"));
const RevenuePage = lazy(() => import("@/features/finance/RevenuePage"));
const TransactionsPage = lazy(() => import("@/features/finance/TransactionsPage"));
const SchedulePage = lazy(() => import("@/features/schedule/SchedulePage"));
const SectionsPage = lazy(() => import("@/features/sections/SectionsPage"));
const UsersPage = lazy(() => import("@/features/users/UsersPage"));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#581c3c]/20 border-t-[#581c3c] rounded-full animate-spin" />
    </div>
  );
}

function AdminLayoutWrapper() {
  return (
    <AdminLayout>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AdminLayout>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<AdminLayoutWrapper />}>
        <Route index element={<DashboardPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="bookings/details" element={<BookingDetailsPage />} />
        <Route path="banners" element={<BannersPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="revenue" element={<RevenuePage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="sections" element={<SectionsPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="users" element={<UsersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
