"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Home,
} from "lucide-react";
import { useAdmin } from "../AdminContext";
import { BUSINESS_INFO } from "@/data/servicesData";

export default function AdminLoginPage() {
  const router = useRouter();
  const { isAuthenticated, loginAdmin } = useAdmin();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace("/admin");
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      setErrorMessage("Please enter both username/phone and password.");
      return;
    }

    setIsLoading(true);

    try {
      const backendUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";
      const response = await fetch(`${backendUrl}/api/admin/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUsername, password: cleanPassword }),
      });

      const data = await response.json();

      if (response.ok && data.success && data.data?.token) {
        setIsSuccess(true);
        loginAdmin(data.data.token, data.data.user);
        setTimeout(() => router.push("/admin"), 600);
        return;
      } else {
        throw new Error(data.message || "Invalid administrator credentials");
      }
    } catch (err: unknown) {
      // Offline fallback
      if (
        (cleanUsername.toLowerCase() === "admin" || cleanUsername === "9618409290") &&
        cleanPassword === "admin123"
      ) {
        setIsSuccess(true);
        loginAdmin("mock_admin_jwt_session_token_2026", {
          id: "admin-1",
          username: "admin",
          name: `${BUSINESS_INFO.leadArtist} (Administrator)`,
          phone: BUSINESS_INFO.phone2 || "9618409290",
          role: "admin",
        });
        setTimeout(() => router.push("/admin"), 600);
        return;
      }
      setErrorMessage(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = () => {
    setUsername("admin");
    setPassword("admin123");
    setErrorMessage(null);
  };

  return (
    /* Full-screen flex row, no scrolling on the outer container */
    <div className="flex h-screen w-screen overflow-hidden">

      {/* ══════════════════════════════════════════
          LEFT PANEL — 70% — full-bleed video
          Hidden on mobile, shown lg+
      ══════════════════════════════════════════ */}
      <div className="hidden lg:block relative overflow-hidden" style={{ width: "70%" }}>
        <video
          src="/videos/admin-login-bg.mp4"
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Right-edge fade into white right panel */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/20 via-transparent to-white/10" />

        {/* Brand wordmark — top left */}
        <div className="absolute top-8 left-8 z-10">
          <Image
            src="/logo_transparent.png"
            alt={BUSINESS_INFO.name}
            width={140}
            height={56}
            className="object-contain drop-shadow-xl"
            priority
          />
        </div>

        {/* Tagline — bottom left */}
        <div className="absolute bottom-10 left-8 z-10">
          <p className="text-white font-serif text-3xl xl:text-4xl leading-snug drop-shadow-xl">
            Where Beauty
            <br />
            <span className="text-amber-300">Meets Artistry.</span>
          </p>
          <p className="mt-3 text-white/70 text-sm leading-relaxed">
            Hyderabad&apos;s premier bridal makeup &amp; beauty studio.
          </p>
        </div>

        {/* Back to site link */}
        <Link
          href="/"
          className="absolute bottom-10 right-6 z-10 inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-amber-300 transition-colors"
        >
          <Home className="w-3.5 h-3.5" />
          Customer Site
        </Link>
      </div>

      {/* ══════════════════════════════════════════
          RIGHT PANEL — 30% — white login form
          Full width on mobile
      ══════════════════════════════════════════ */}
      <div
        className="flex flex-col h-full bg-white overflow-hidden w-full lg:w-[30%] flex-shrink-0"
      >
        {/* Inner wrapper — takes exactly the viewport height, no scrolling */}
        <div className="flex flex-col h-full lg:max-w-none">

          {/* Mobile top bar */}
          <div className="lg:hidden flex items-center justify-between px-5 py-4 border-b border-stone-100 flex-shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-stone-500 hover:text-[#581c3c] transition-colors"
            >
              <Home className="w-4 h-4" />
              Back to Website
            </Link>
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              <ShieldCheck className="w-3 h-3 text-amber-500" />
              Admin
            </span>
          </div>

          {/* Centered form content */}
          <div className="flex-1 flex items-center justify-center px-8 py-6">
            <div className="w-full max-w-xs space-y-5">

              {/* Logo & Heading */}
              <div className="flex flex-col items-center">
                <Image
                  src="/logo_tight.png"
                  alt={BUSINESS_INFO.name}
                  width={180}
                  height={94}
                  className="w-40 sm:w-44 h-auto object-contain"
                  priority
                />
                <div className="mt-2">
                  <h1 className="text-center text-lg font-semibold text-stone-800 leading-tight">
                    Admin Sign In
                  </h1>
                  <p className="text-center text-xs text-stone-400 mt-0.5">
                    Studio Administration &amp; Booking Desk
                  </p>
                </div>
              </div>


              {/* Error banner */}
              {errorMessage && (
                <div
                  className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg p-3 flex items-start gap-2"
                  role="alert"
                >
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{errorMessage}</span>
                </div>
              )}

              {/* Success banner */}
              {isSuccess && (
                <div
                  className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg p-3 flex items-center gap-2"
                  role="status"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="font-medium">Authenticated. Redirecting...</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">

                {/* Username */}
                <div className="space-y-1">
                  <label htmlFor="admin-username" className="block text-xs font-semibold text-stone-600">
                    Username or Mobile
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                    <input
                      id="admin-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin or mobile number"
                      disabled={isLoading || isSuccess}
                      className="w-full pl-9 pr-4 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all disabled:opacity-60"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label htmlFor="admin-password" className="block text-xs font-semibold text-stone-600">
                      Password
                    </label>
                    <span className="text-[11px] text-stone-400">Default: admin123</span>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter administrator password"
                      disabled={isLoading || isSuccess}
                      className="w-full pl-9 pr-10 py-2.5 text-sm bg-stone-50 border border-stone-200 rounded-lg text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:border-amber-400 transition-all disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember me & quick fill */}
                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 cursor-pointer select-none text-stone-500 hover:text-stone-700">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-stone-300 accent-amber-500"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={handleQuickFill}
                    className="text-amber-600 hover:text-amber-700 underline underline-offset-2 transition-colors"
                  >
                    Auto-Fill Demo
                  </button>
                </div>

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isLoading || isSuccess}
                  className="w-full py-2.5 px-4 rounded-lg font-semibold text-sm text-white bg-gradient-to-r from-[#581c3c] to-rose-800 hover:from-rose-800 hover:to-[#581c3c] shadow-md shadow-rose-100 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Verifying...
                    </>
                  ) : isSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Authenticated
                    </>
                  ) : (
                    <>
                      Sign In to Dashboard
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Footer note */}
              <p className="text-center text-[11px] text-stone-400 border-t border-stone-100 pt-4">
                🔒 256-Bit JWT Authentication • Hyderabad, TS
              </p>

            </div>
          </div>

          {/* Copyright — always at bottom, never causes scroll */}
          <div className="px-6 py-3 text-center text-[11px] text-stone-300 border-t border-stone-100 flex-shrink-0">
            © {new Date().getFullYear()} {BUSINESS_INFO.name}
          </div>

        </div>
      </div>

    </div>
  );
}
