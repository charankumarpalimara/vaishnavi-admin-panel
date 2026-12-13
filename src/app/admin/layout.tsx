"use client";

import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AdminProvider, useAdmin } from "./AdminContext";
import { AdminSidebar } from "@/components/admin/layout/Sidebar";
import { AdminHeader } from "@/components/admin/layout/Header";

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isLoginPage = pathname === "/login";

  const { isAuthenticated, isAuthChecking } = useAdmin();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Redirect to login if not authenticated on non-login admin pages
  useEffect(() => {
    if (!isLoginPage && !isAuthChecking && !isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isLoginPage, isAuthChecking, isAuthenticated, navigate]);

  // If on /admin/login, render standalone without sidebar/header
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Show clean verifying state while reading stored session
  if (isAuthChecking) {
    return (
      <div className="h-screen h-dvh bg-[#150a11] flex flex-col items-center justify-center text-amber-50 gap-3">
        <div className="w-9 h-9 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
        <p className="text-xs text-stone-400 font-serif tracking-wide">
          Verifying administrative credentials...
        </p>
      </div>
    );
  }

  // If not authenticated yet, wait for redirect
  if (!isAuthenticated) {
    return (
      <div className="h-screen h-dvh bg-[#150a11] flex flex-col items-center justify-center text-amber-50 gap-3">
        <p className="text-xs text-stone-400">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <div className="h-screen h-dvh bg-[#faf7f5] text-stone-900 flex flex-col md:flex-row selection:bg-rose-200 overflow-hidden">
      {/* Sidebar Component - fixed & independent on desktop */}
      <AdminSidebar
        mobileMenuOpen={mobileMenuOpen}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Header Component */}
        <AdminHeader
          mobileMenuOpen={mobileMenuOpen}
          onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        />

        {/* Scrollable Page Content Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AdminProvider>
  );
}
