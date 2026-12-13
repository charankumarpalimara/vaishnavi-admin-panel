import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { FirebaseAnalytics } from "@/components/FirebaseAnalytics";
import AdminLayout from "@/app/admin/layout";
import AdminDashboardPage from "@/app/admin/page";
import AdminLoginPage from "@/app/admin/login/page";
import AdminBookingsPage from "@/app/admin/bookings/page";
import AdminBookingDetailsPage from "@/app/admin/bookings/details/page";
import AdminBannersPage from "@/app/admin/banners/page";
import AdminCategoriesPage from "@/app/admin/categories/page";
import AdminNotificationsPage from "@/app/admin/notifications/page";
import AdminProfilePage from "@/app/admin/profile/page";
import AdminRevenuePage from "@/app/admin/revenue/page";
import AdminSchedulePage from "@/app/admin/schedule/page";
import AdminServicesPage from "@/app/admin/services/page";
import AdminSettingsPage from "@/app/admin/settings/page";
import AdminTransactionsPage from "@/app/admin/transactions/page";
import AdminUsersPage from "@/app/admin/users/page";

function AdminLayoutWrapper() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <FirebaseAnalytics />
      <Routes>
        <Route path="/" element={<AdminLayoutWrapper />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="login" element={<AdminLoginPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="bookings/details" element={<AdminBookingDetailsPage />} />
          <Route path="banners" element={<AdminBannersPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="profile" element={<AdminProfilePage />} />
          <Route path="revenue" element={<AdminRevenuePage />} />
          <Route path="schedule" element={<AdminSchedulePage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
