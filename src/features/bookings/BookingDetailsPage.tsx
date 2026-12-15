"use client";

import React, { Suspense, useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppLink as Link } from "@/shared/components/AppLink";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  Home,
  Building2,
  Printer,
  CreditCard,
  RefreshCw,
  Loader2,
  AlertCircle,
  Trash2,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { adminBookingsService, AdminBookingDto } from "@/features/bookings/bookings.service";

function BookingDetailsContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const bookingId = searchParams.get("id") || "";

  const [booking, setBooking] = useState<AdminBookingDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchBooking = useCallback(async () => {
    if (!bookingId) {
      setError("No booking ID provided.");
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminBookingsService.getBookingById(bookingId);
      setBooking(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load booking details."
      );
    } finally {
      setIsLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  const handleStatusUpdate = async (
    newStatus: "Pending" | "Confirmed" | "Completed" | "Cancelled"
  ) => {
    if (!booking) return;
    setIsUpdating(true);
    try {
      const res = await adminBookingsService.updateBookingStatus(
        booking.id,
        newStatus
      );
      setBooking(res.data || { ...booking, status: newStatus });
      showToast("success", `Booking status updated to ${newStatus}.`);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!booking) return;
    setIsUpdating(true);
    try {
      await adminBookingsService.deleteBooking(booking.id);
      navigate("/bookings");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete booking."
      );
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-md shadow-lg border text-xs sm:text-sm font-medium ${toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
        >
          {toast.text}
        </div>
      )}

      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-stone-500 hover:text-[#581c3c] font-medium transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Bookings</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap pt-1">
            <h1 className="text-2xl sm:text-3xl font-medium font-serif text-stone-900">
              Appointment Details
            </h1>
            {booking && (
              <span className="text-xs font-medium text-[#581c3c] bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200/60">
                {booking.id}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            type="button"
            onClick={fetchBooking}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          {booking && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-stone-500" />
              <span>Print Receipt</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading / Error States */}
      {isLoading ? (
        <div className="bg-white rounded-md border border-stone-200/80 p-12 flex flex-col items-center justify-center gap-2 text-stone-500">
          <Loader2 className="w-6 h-6 animate-spin text-[#581c3c]" />
          <p className="text-sm">Loading booking details...</p>
        </div>
      ) : error || !booking ? (
        <div className="bg-white rounded-md border border-stone-200/80 p-10 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
          <p className="text-sm font-medium text-stone-800">
            {error || "Booking not found."}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Link
              href="/bookings"
              className="px-4 py-2 rounded-md border border-stone-200 text-xs sm:text-sm font-medium text-stone-700 hover:bg-stone-50"
            >
              Go Back
            </Link>
            <button
              onClick={fetchBooking}
              className="px-4 py-2 rounded-md bg-[#581c3c] text-white text-xs sm:text-sm font-medium hover:bg-[#481430] cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Client & Schedule Card */}
            <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2 pb-4 border-b border-stone-100">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-md font-medium ${booking.status === "Confirmed"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : booking.status === "Pending"
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : booking.status === "Completed"
                            ? "bg-blue-50 text-blue-700 border border-blue-200"
                            : "bg-stone-100 text-stone-600"
                      }`}
                  >
                    {booking.status}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-md font-medium inline-flex items-center gap-1 ${booking.serviceType === "home"
                        ? "bg-purple-50 text-purple-700 border border-purple-200"
                        : "bg-teal-50 text-teal-700 border border-teal-200"
                      }`}
                  >
                    {booking.serviceType === "home" ? (
                      <>
                        <Home className="w-3.5 h-3.5" /> Doorstep Home Visit
                      </>
                    ) : (
                      <>
                        <Building2 className="w-3.5 h-3.5" /> Visiting Studio
                      </>
                    )}
                  </span>
                </div>
                <span className="text-xs text-stone-400">
                  Booked {booking.createdAt}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-stone-400">Client Name</div>
                  <div className="text-base font-medium font-serif text-stone-900 mt-0.5">
                    {booking.clientName}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-400">Phone Number</div>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <a
                      href={`tel:${booking.phone}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#581c3c]" />
                      {booking.phone}
                    </a>
                    <a
                      href={`https://wa.me/91${booking.phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                        `Hello ${booking.clientName}, Anusha from Vaishnavi Beauty regarding appointment ${booking.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-stone-400">Date & Time Slot</div>
                  <div className="mt-1 space-y-1">
                    <div className="text-sm font-medium text-stone-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#581c3c] shrink-0" />
                      <span>{booking.date}</span>
                    </div>
                    <div className="text-xs text-stone-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <span>{booking.timeSlot}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-stone-400 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#581c3c]" /> Service Location
                  </div>
                  <div className="text-xs sm:text-sm text-stone-700 mt-1 leading-relaxed">
                    {booking.address}
                  </div>
                </div>
              </div>

              {booking.notes && (
                <div className="bg-stone-50 border border-stone-200/80 rounded-md p-3 text-xs text-stone-700">
                  <span className="font-medium text-stone-500">Notes: </span>
                  <span className="italic">&quot;{booking.notes}&quot;</span>
                </div>
              )}
            </div>

            {/* Booked Services Card */}
            <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-stone-100">
                <h2 className="text-base sm:text-lg font-medium font-serif text-stone-900">
                  Booked Services
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-stone-50 border-b border-stone-200 text-stone-500">
                    <tr>
                      <th className="py-2.5 px-4 font-medium">Service</th>
                      <th className="py-2.5 px-4 text-center font-medium">Qty</th>
                      <th className="py-2.5 px-4 text-right font-medium">Price</th>
                      <th className="py-2.5 px-4 text-right font-medium">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {booking.services.map((s, idx) => (
                      <tr key={idx} className="text-stone-700">
                        <td className="py-3 px-4 font-medium text-stone-900">
                          {s.title}
                        </td>
                        <td className="py-3 px-4 text-center">{s.quantity}</td>
                        <td className="py-3 px-4 text-right">₹{s.price}</td>
                        <td className="py-3 px-4 text-right font-medium text-stone-900">
                          ₹{s.price * s.quantity}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-stone-50 border-t border-stone-200">
                    <tr>
                      <td colSpan={3} className="py-3 px-4 font-medium text-stone-900">
                        Grand Total
                      </td>
                      <td className="py-3 px-4 text-right text-base sm:text-lg font-medium text-[#581c3c] font-serif">
                        ₹{booking.totalAmount}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Right Sidebar Actions */}
          <div className="space-y-4">
            <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs p-5 space-y-3">
              <h2 className="text-base font-medium font-serif text-stone-900">
                Manage Status
              </h2>

              {booking.status === "Pending" && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusUpdate("Confirmed")}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm Appointment
                </button>
              )}

              {booking.status === "Confirmed" && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusUpdate("Completed")}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Mark as Completed
                </button>
              )}

              {booking.status !== "Cancelled" && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleStatusUpdate("Cancelled")}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Booking
                </button>
              )}

              <Link
                href="/transactions"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-stone-200 text-stone-700 hover:bg-stone-50 text-xs sm:text-sm font-medium transition-colors"
              >
                <CreditCard className="w-4 h-4 text-[#581c3c]" />
                View Payments
              </Link>

              <button
                type="button"
                disabled={isUpdating}
                onClick={handleDelete}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md border border-stone-200 text-stone-500 hover:text-rose-700 hover:bg-rose-50 text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                Delete Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-white rounded-md border border-stone-200/80 p-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#581c3c]" />
        </div>
      }
    >
      <BookingDetailsContent />
    </Suspense>
  );
}
