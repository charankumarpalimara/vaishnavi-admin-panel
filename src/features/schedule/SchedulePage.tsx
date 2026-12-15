"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle2,
  Save,
  Plus,
  SlidersHorizontal,
  User,
  Sparkles,
  Ban,
  MessageCircle,
  RefreshCw,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  WeeklySlotsModal,
  DEFAULT_WEEKLY_SCHEDULE,
  DayScheduleConfig,
  DayOfWeek,
} from "@/features/schedule/components/WeeklySlotsModal";
import { SlotBookingModal } from "@/features/schedule/components/SlotBookingModal";
import {
  scheduleApiService,
  DateAvailabilityResponse,
  SlotAvailabilitySettings,
} from "@/features/schedule/schedule.service";
import { adminBookingsService, AdminBookingDto } from "@/features/bookings/bookings.service";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_NAMES: DayOfWeek[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function ScheduleManagementPage() {
  const [bookings, setBookings] = useState<AdminBookingDto[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  const loadBookings = useCallback(async () => {
    setIsLoadingBookings(true);
    try {
      const allBookings: AdminBookingDto[] = [];
      let currentPage = 1;
      let hasNext = true;

      while (hasNext && currentPage <= 10) {
        const res = await adminBookingsService.getBookings({
          page: currentPage,
          limit: 100,
        });
        if (res.data && res.data.length > 0) {
          allBookings.push(...res.data);
        }
        hasNext = Boolean(res.meta?.pagination?.hasNextPage);
        currentPage += 1;
      }

      setBookings(allBookings);
    } catch (err) {
      console.error("Failed to load dynamic bookings for schedule:", err);
    } finally {
      setIsLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  // Weekly Schedule State (Monday - Sunday)
  const [weeklySchedule, setWeeklySchedule] = useState<DayScheduleConfig[]>(
    DEFAULT_WEEKLY_SCHEDULE
  );

  // Time Window Master Toggles
  const [morningSlotActive, setMorningSlotActive] = useState(true);
  const [afternoonSlotActive, setAfternoonSlotActive] = useState(true);
  const [eveningSlotActive, setEveningSlotActive] = useState(true);
  const [emergencyHomeVisitActive, setEmergencyHomeVisitActive] = useState(true);

  // Modals state
  const [isWeeklyModalOpen, setIsWeeklyModalOpen] = useState(false);
  const [isSlotBookingModalOpen, setIsSlotBookingModalOpen] = useState(false);
  const [bookingModalInitialSlot, setBookingModalInitialSlot] = useState<string | undefined>(undefined);

  // Calendar View State
  const [currentMonthDate, setCurrentMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  // General Settings & Blocked Dates
  const [maxBookingsPerDay, setMaxBookingsPerDay] = useState("6");
  const [doorstepRadius, setDoorstepRadius] = useState("15");
  const [blockedDateInput, setBlockedDateInput] = useState("");
  const [blockedDatesList, setBlockedDatesList] = useState<string[]>([]);

  // Server Real-time Availability for the Selected Date
  const [selectedDateAvailability, setSelectedDateAvailability] = useState<DateAvailabilityResponse | null>(null);
  const [isLoadingAvailability, setIsLoadingAvailability] = useState(false);

  // Loading & Feedback
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Date Formatting Helper
  const formatIsoDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  // 1. Fetch Admin Settings from Backend API
  const loadScheduleSettings = useCallback(async () => {
    try {
      const res = await scheduleApiService.getAdminSettings();
      if (res.success && res.data) {
        const data = res.data;
        setMorningSlotActive(Boolean(data.morning));
        setAfternoonSlotActive(Boolean(data.afternoon));
        setEveningSlotActive(Boolean(data.evening));
        setEmergencyHomeVisitActive(Boolean(data.emergencyHomeVisits));
        setMaxBookingsPerDay(String(data.maxBookingsPerDay || 6));
        setDoorstepRadius(String(data.doorstepRadiusKm || 15));
        setBlockedDatesList(data.blockedDates || []);
        if (data.weeklySchedule && data.weeklySchedule.length > 0) {
          setWeeklySchedule(data.weeklySchedule);
        }
      }
    } catch (err: unknown) {
      console.warn("Could not load backend schedule settings, using defaults:", err);
    } finally {
      setIsInitialLoading(false);
    }
  }, []);

  // 2. Fetch Real-time Date-wise Availability from Backend API
  const loadDateAvailability = useCallback(async (dateObj: Date) => {
    setIsLoadingAvailability(true);
    const iso = formatIsoDate(dateObj);
    try {
      const res = await scheduleApiService.getDateAvailability(iso);
      if (res.success && res.data) {
        setSelectedDateAvailability(res.data);
      }
    } catch (err: unknown) {
      console.warn("Failed to fetch date availability:", err);
    } finally {
      setIsLoadingAvailability(false);
    }
  }, []);

  // Load on mount
  useEffect(() => {
    loadScheduleSettings();
  }, [loadScheduleSettings]);

  // When selected date changes, fetch its live slot availability
  useEffect(() => {
    loadDateAvailability(selectedDate);
  }, [selectedDate, loadDateAvailability]);

  // Save Settings to Backend API
  const handleSaveSettings = async () => {
    setIsSaving(true);
    setErrorMessage(null);
    try {
      const payload: Partial<SlotAvailabilitySettings> = {
        morning: morningSlotActive,
        afternoon: afternoonSlotActive,
        evening: eveningSlotActive,
        emergencyHomeVisits: emergencyHomeVisitActive,
        maxBookingsPerDay: Number(maxBookingsPerDay) || 6,
        doorstepRadiusKm: Number(doorstepRadius) || 15,
        blockedDates: blockedDatesList,
        weeklySchedule,
      };

      await scheduleApiService.updateAdminSettings(payload);
      showToast("Schedule and capacity settings saved to database!");
      await loadDateAvailability(selectedDate);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving schedule settings";
      setErrorMessage(msg);
    } finally {
      setIsSaving(false);
    }
  };

  // Save Weekly Schedule (and generate per-date documents for the selected date range)
  const handleSaveWeeklySchedule = async (
    updated: DayScheduleConfig[],
    dateRange?: { fromDate: string; toDate: string }
  ) => {
    setWeeklySchedule(updated);
    try {
      const res = await scheduleApiService.updateAdminSettings({
        weeklySchedule: updated,
        fromDate: dateRange?.fromDate,
        toDate: dateRange?.toDate,
      });
      const count = res.data?.generatedDateDocuments;
      if (dateRange && count) {
        showToast(
          `Saved ${count} date-wise slot documents (${dateRange.fromDate} to ${dateRange.toDate})!`
        );
      } else {
        showToast("Monday to Sunday weekly slots updated in database!");
      }
      await loadDateAvailability(selectedDate);
    } catch (err: unknown) {
      console.error("Error updating weekly schedule:", err);
      showToast("Weekly slots updated locally.");
    }
  };

  // Block a date
  const handleAddBlockedDate = async () => {
    if (!blockedDateInput) return;
    try {
      const res = await scheduleApiService.toggleBlockDate({
        date: blockedDateInput,
        reason: "Fully Booked by Vaishnavi",
      });
      if (res.success && res.data) {
        setBlockedDatesList(res.data.blockedDates);
      } else {
        setBlockedDatesList((prev) => [...prev, `${blockedDateInput} (Fully Booked)`]);
      }
      setBlockedDateInput("");
      showToast(`Date ${blockedDateInput} blocked successfully.`);
      await loadDateAvailability(selectedDate);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error blocking date");
    }
  };

  // Remove blocked date
  const handleRemoveBlockedDate = async (blockedItem: string) => {
    const isoDateMatch = blockedItem.match(/\d{4}-\d{2}-\d{2}/);
    const dateToUnblock = isoDateMatch ? isoDateMatch[0] : blockedItem;

    try {
      const res = await scheduleApiService.toggleBlockDate({ date: dateToUnblock });
      if (res.success && res.data) {
        setBlockedDatesList(res.data.blockedDates);
      } else {
        setBlockedDatesList((prev) => prev.filter((item) => item !== blockedItem));
      }
      showToast(`Date ${dateToUnblock} unblocked.`);
      await loadDateAvailability(selectedDate);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error unblocking date");
    }
  };

  // Toggle block on selected date
  const handleToggleBlockSelectedDate = async () => {
    const iso = formatIsoDate(selectedDate);
    try {
      const res = await scheduleApiService.toggleBlockDate({
        date: iso,
        reason: "Custom Studio Holiday",
      });
      if (res.success && res.data) {
        setBlockedDatesList(res.data.blockedDates);
        showToast(res.data.isBlocked ? `Date ${iso} blocked.` : `Date ${iso} unblocked.`);
      }
      await loadDateAvailability(selectedDate);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Error toggling date block");
    }
  };

  const isDateBlocked = (dateObj: Date) => {
    const iso = formatIsoDate(dateObj);
    return blockedDatesList.some((item) => item.includes(iso));
  };

  // Matches bookings to a specific calendar date
  const getBookingsForDate = (targetDate: Date) => {
    const iso = formatIsoDate(targetDate);
    const today = new Date();
    const isToday = isSameDay(targetDate, today);

    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    const isTomorrow = isSameDay(targetDate, tomorrow);

    return bookings.filter((b) => {
      if (!b.date) return false;
      const bDateLower = b.date.trim().toLowerCase();
      if (b.date === iso || b.date.includes(iso)) return true;
      if (isToday && bDateLower === "today") return true;
      if (isTomorrow && bDateLower === "tomorrow") return true;
      const parsed = new Date(b.date);
      if (!isNaN(parsed.getTime()) && formatIsoDate(parsed) === iso) return true;
      return false;
    });
  };

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonthDate(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
    );
  };

  const handleJumpToToday = () => {
    const today = new Date();
    setCurrentMonthDate(today);
    setSelectedDate(today);
  };

  // Generate 7-column calendar cells (Mon - Sun)
  const calendarCells = useMemo(() => {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    const today = new Date();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const firstDayIndex = firstDayOfMonth.getDay(); // 0 is Sun, 1 is Mon
    const mondayOffset = (firstDayIndex + 6) % 7; // 0 for Mon, 6 for Sun

    const daysInMonth = lastDayOfMonth.getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells = [];

    // Previous month filler days
    for (let i = mondayOffset - 1; i >= 0; i--) {
      const d = new Date(year, month - 1, daysInPrevMonth - i);
      const dayName = WEEKDAY_NAMES[d.getDay()];
      cells.push({
        date: d,
        isCurrentMonth: false,
        isToday: isSameDay(d, today),
        isSelected: isSameDay(d, selectedDate),
        isBlocked: isDateBlocked(d),
        bookings: getBookingsForDate(d),
        dayName,
      });
    }

    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dayName = WEEKDAY_NAMES[d.getDay()];
      cells.push({
        date: d,
        isCurrentMonth: true,
        isToday: isSameDay(d, today),
        isSelected: isSameDay(d, selectedDate),
        isBlocked: isDateBlocked(d),
        bookings: getBookingsForDate(d),
        dayName,
      });
    }

    // Next month filler days to complete rows of 7
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const dayName = WEEKDAY_NAMES[d.getDay()];
      cells.push({
        date: d,
        isCurrentMonth: false,
        isToday: isSameDay(d, today),
        isSelected: isSameDay(d, selectedDate),
        isBlocked: isDateBlocked(d),
        bookings: getBookingsForDate(d),
        dayName,
      });
    }

    return cells;
  }, [currentMonthDate, selectedDate, bookings, blockedDatesList]);

  // Selected date information
  const selectedDayName = WEEKDAY_NAMES[selectedDate.getDay()];
  const selectedDayBookings = getBookingsForDate(selectedDate);
  const isSelectedDateBlocked = isDateBlocked(selectedDate);

  const handleOpenBookingModalForSlot = (slotTime?: string) => {
    setBookingModalInitialSlot(slotTime);
    setIsSlotBookingModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium font-serif text-stone-900">
            Slot Availability &amp; Schedule
          </h1>
          <p className="text-xs sm:text-sm text-stone-500 font-normal mt-1">
            Interactive calendar view, Monday–Sunday slot configuration, and date-wise availability calculation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Refresh button */}
          <button
            type="button"
            onClick={() => {
              loadScheduleSettings();
              loadDateAvailability(selectedDate);
            }}
            disabled={isInitialLoading}
            className="px-3 py-2 rounded-md border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs disabled:opacity-50"
            title="Refresh schedule from server"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isInitialLoading ? "animate-spin" : ""}`} />
            <span>Sync</span>
          </button>

          {/* Weekly Slots Monday-to-Sunday Modal Button */}
          <button
            type="button"
            onClick={() => setIsWeeklyModalOpen(true)}
            className="px-3.5 py-2 rounded-md border border-[#581c3c]/20 bg-[#581c3c]/5 hover:bg-[#581c3c]/10 text-[#581c3c] text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
            title="Configure working hours & slots for Monday through Sunday"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Weekly Slots (Mon - Sun)</span>
          </button>

          {/* Book Slot Modal Button */}
          <button
            type="button"
            onClick={() => handleOpenBookingModalForSlot(undefined)}
            className="px-3.5 py-2 rounded-md bg-[#581c3c] hover:bg-[#481430] text-white text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4" />
            <span>Book a Slot</span>
          </button>

          {/* Save Settings Button */}
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="px-3.5 py-2 rounded-md border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-medium flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin text-stone-500" />
            ) : (
              <Save className="w-4 h-4 text-stone-500" />
            )}
            <span>{isSaving ? "Saving..." : "Save Settings"}</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {toastMessage && (
        <div className="p-3.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-center gap-2 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Calendar & Schedule Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Interactive Month Calendar (Col 8) */}
        <div className="lg:col-span-8 bg-white rounded-md border border-stone-200/80 shadow-2xs p-4 sm:p-6 space-y-4">
          {/* Calendar Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#581c3c]" />
              <h2 className="text-lg sm:text-xl font-medium font-serif text-stone-900">
                {MONTH_NAMES[currentMonthDate.getMonth()]} {currentMonthDate.getFullYear()}
              </h2>
            </div>

            <div className="flex items-center gap-1.5 self-end sm:self-auto">
              <button
                type="button"
                onClick={handleJumpToToday}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-stone-200 hover:bg-stone-50 text-stone-700 cursor-pointer transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-md border border-stone-200 hover:bg-stone-50 text-stone-600 cursor-pointer transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-md border border-stone-200 hover:bg-stone-50 text-stone-600 cursor-pointer transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Day-of-Week Headers (Mon - Sun) */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayName) => (
              <div
                key={dayName}
                className="py-1.5 text-xs font-medium text-stone-500 uppercase tracking-wider"
              >
                {dayName}
              </div>
            ))}
          </div>

          {/* Calendar Grid Matrix */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {calendarCells.map((cell, idx) => {
              const bookingCount = cell.bookings.length;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedDate(cell.date)}
                  className={`min-h-[85px] sm:min-h-[100px] p-1.5 sm:p-2 rounded-md border text-left flex flex-col justify-between transition-all cursor-pointer ${cell.isSelected
                      ? "border-[#581c3c] bg-[#581c3c]/5 ring-1.5 ring-[#581c3c]"
                      : cell.isCurrentMonth
                        ? "border-stone-200/90 bg-white hover:border-[#581c3c]/40 hover:bg-stone-50/50"
                        : "border-stone-100 bg-stone-50/40 text-stone-300 opacity-60 hover:opacity-100"
                    }`}
                >
                  {/* Top Bar inside cell: Date number & indicators */}
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs sm:text-sm font-medium rounded-full w-6 h-6 flex items-center justify-center transition-colors ${cell.isToday
                          ? "bg-[#581c3c] text-white"
                          : cell.isSelected
                            ? "text-[#581c3c] font-medium"
                            : cell.isCurrentMonth
                              ? "text-stone-800"
                              : "text-stone-400"
                        }`}
                    >
                      {cell.date.getDate()}
                    </span>

                    {/* Blocked indicator */}
                    {cell.isBlocked && (
                      <span
                        className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-rose-100 text-rose-800"
                        title="Blocked date"
                      >
                        Blocked
                      </span>
                    )}
                  </div>

                  {/* Cell Body: Booking summaries */}
                  <div className="mt-1 space-y-1 w-full overflow-hidden">
                    {bookingCount > 0 ? (
                      <div className="space-y-0.5">
                        <div className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] sm:text-[11px] font-medium truncate flex items-center justify-between">
                          <span>
                            {bookingCount} {bookingCount === 1 ? "Booking" : "Bookings"}
                          </span>
                        </div>
                        {cell.bookings.slice(0, 2).map((b) => (
                          <div
                            key={b.id}
                            className="text-[10px] text-stone-600 font-normal truncate hidden sm:flex items-center gap-1"
                            title={`${b.clientName} • ${b.timeSlot} (${b.status})`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${b.status === "Confirmed"
                                  ? "bg-emerald-500"
                                  : b.status === "Pending"
                                    ? "bg-amber-500"
                                    : b.status === "Completed"
                                      ? "bg-blue-500"
                                      : "bg-stone-400"
                                }`}
                            />
                            <span className="truncate">{b.clientName}</span>
                          </div>
                        ))}
                        {bookingCount > 2 && (
                          <div className="text-[9px] text-[#581c3c] font-medium hidden sm:block">
                            +{bookingCount - 2} more
                          </div>
                        )}
                      </div>
                    ) : (
                      cell.isCurrentMonth &&
                      !cell.isBlocked && (
                        <div className="text-[10px] text-stone-400 font-normal truncate hidden sm:block">
                          Slots open
                        </div>
                      )
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-4 text-xs text-stone-500 font-normal">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#581c3c]" />
              <span>Today</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm border border-[#581c3c] bg-[#581c3c]/10" />
              <span>Selected Day</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-300" />
              <span>Has Bookings</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-100 border border-rose-300" />
              <span>Blocked / Leave</span>
            </div>
          </div>
        </div>

        {/* Right Column: Selected Date Schedule & Slots Panel (Col 4) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Selected Date Summary Card */}
          <div className="bg-white rounded-md border border-stone-200/80 shadow-2xs p-5 space-y-4">
            <div className="pb-3 border-b border-stone-100">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-stone-400 font-medium">
                  {selectedDayName}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border ${isSelectedDateBlocked
                      ? "bg-rose-50 text-rose-800 border-rose-200"
                      : selectedDateAvailability?.isStoreOpen
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-stone-100 text-stone-600 border-stone-200"
                    }`}
                >
                  {isSelectedDateBlocked
                    ? "Day Blocked"
                    : selectedDateAvailability?.isStoreOpen
                      ? "Open for Bookings"
                      : "Day Off"}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-medium font-serif text-stone-900 mt-1">
                {selectedDate.getDate()} {MONTH_NAMES[selectedDate.getMonth()]}{" "}
                {selectedDate.getFullYear()}
              </h3>

              {/* Real-time server slot stats for this date */}
              {selectedDateAvailability && (
                <div className="mt-2 flex items-center gap-3 text-xs text-stone-500">
                  <span className="text-emerald-700 font-medium">
                    {selectedDateAvailability.availableSlotsCount} Free Slots
                  </span>
                  <span>•</span>
                  <span>{selectedDateAvailability.bookedSlotsCount} Reserved</span>
                </div>
              )}
            </div>

            {/* Quick Actions for Selected Date */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenBookingModalForSlot(undefined)}
                className="flex-1 px-3 py-2 bg-[#581c3c] hover:bg-[#481430] text-white rounded-md text-xs font-medium cursor-pointer transition-colors inline-flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Book Slot</span>
              </button>

              <button
                type="button"
                onClick={handleToggleBlockSelectedDate}
                className={`px-3 py-2 rounded-md text-xs font-medium border cursor-pointer transition-colors inline-flex items-center gap-1.5 ${isSelectedDateBlocked
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                    : "bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100"
                  }`}
                title={isSelectedDateBlocked ? "Unblock this date" : "Block this date"}
              >
                <Ban className="w-3.5 h-3.5" />
                <span>{isSelectedDateBlocked ? "Unblock" : "Block"}</span>
              </button>
            </div>

            {/* Scheduled Appointments on Selected Date */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs text-stone-600 font-medium">
                <span>Appointments ({selectedDayBookings.length})</span>
                <button
                  type="button"
                  onClick={loadBookings}
                  disabled={isLoadingBookings}
                  className="text-[11px] text-[#581c3c] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingBookings ? "animate-spin" : ""}`} />
                  <span>Sync</span>
                </button>
              </div>

              {isLoadingBookings && bookings.length === 0 ? (
                <div className="p-4 rounded-md bg-stone-50 border border-stone-200/80 flex items-center justify-center gap-2 text-xs text-stone-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#581c3c]" />
                  <span>Loading appointments...</span>
                </div>
              ) : selectedDayBookings.length > 0 ? (
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {selectedDayBookings.map((b) => (
                    <div
                      key={b.id}
                      className="p-3 rounded-md bg-stone-50 border border-stone-200/90 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-stone-900 flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-[#581c3c]" />
                          {b.clientName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-medium border ${b.status === "Confirmed"
                              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                              : b.status === "Pending"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-stone-100 text-stone-600 border-stone-200"
                            }`}
                        >
                          {b.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-stone-600 font-normal text-[11px]">
                        <Clock className="w-3 h-3 text-stone-400" />
                        <span>{b.timeSlot}</span>
                      </div>

                      <div className="text-[11px] text-stone-500 font-normal truncate">
                        {b.services.map((s) => s.title).join(", ")}
                      </div>

                      <div className="pt-1 border-t border-stone-200/60 flex items-center justify-between text-[11px]">
                        <span className="font-medium text-stone-800 font-serif">
                          ₹{b.totalAmount}
                        </span>
                        <a
                          href={`https://wa.me/91${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Hello ${b.clientName}, Vaishnavi here regarding your appointment on ${b.date} (${b.timeSlot}).`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Chat</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-md bg-stone-50 border border-dashed border-stone-200 text-center text-xs text-stone-400 font-normal">
                  No appointments scheduled for this date.
                </div>
              )}
            </div>

            {/* Real-time Calculated Free / Booked Slots from Backend API */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-700">
                  {selectedDayName}&apos;s Live Slots
                </span>
                <button
                  type="button"
                  onClick={() => setIsWeeklyModalOpen(true)}
                  className="text-[11px] text-[#581c3c] hover:underline font-medium cursor-pointer"
                >
                  Configure Weekly
                </button>
              </div>

              {isLoadingAvailability ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-stone-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#581c3c]" />
                  <span>Calculating date availability...</span>
                </div>
              ) : selectedDateAvailability && selectedDateAvailability.isStoreOpen ? (
                <div className="space-y-1.5">
                  {selectedDateAvailability.slots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`p-2 rounded-md border flex items-center justify-between text-xs transition-colors ${slot.isAvailable
                          ? "border-stone-200 bg-white"
                          : "border-stone-200/60 bg-stone-50/80 text-stone-400"
                        }`}
                    >
                      <div>
                        <div className={`font-medium ${slot.isAvailable ? "text-stone-800" : "text-stone-500"}`}>
                          {slot.timeRange}
                        </div>
                        <div className="text-[10px] text-stone-400 font-normal">
                          {slot.period} {slot.reason ? `• ${slot.reason}` : ""}
                        </div>
                      </div>

                      {slot.isAvailable ? (
                        <button
                          type="button"
                          onClick={() => handleOpenBookingModalForSlot(slot.timeRange)}
                          className="px-2 py-1 rounded bg-[#581c3c]/10 hover:bg-[#581c3c] text-[#581c3c] hover:text-white text-[11px] font-medium cursor-pointer transition-colors"
                        >
                          Book Free
                        </button>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                          Unavailable
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3 rounded-md bg-stone-50 border border-stone-200 text-xs text-stone-500 font-normal text-center">
                  {selectedDateAvailability?.blockReason || `${selectedDayName} is marked as Closed / Day Off.`}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Timeframes & Blocked Dates Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: General Slot Windows (Morning, Afternoon, Evening) */}
        <div className="lg:col-span-8 bg-white p-5 sm:p-6 rounded-md border border-stone-200/80 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-medium text-stone-900 font-serif">
                Broad Slot Windows
              </h2>
              <p className="text-xs sm:text-sm text-stone-500 font-normal mt-0.5">
                Master switch for customer morning, afternoon, and evening bookings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsWeeklyModalOpen(true)}
              className="text-xs font-medium text-[#581c3c] hover:underline cursor-pointer self-start sm:self-auto"
            >
              Open Monday–Sunday Slots Matrix →
            </button>
          </div>

          <div className="space-y-3 pt-1">
            {/* Morning */}
            <div className="p-3.5 sm:p-4 rounded-md border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm sm:text-base font-medium text-stone-900">
                  Morning Slots (08:00 AM - 12:00 PM)
                </div>
                <div className="text-xs sm:text-sm text-stone-500 font-normal mt-0.5">
                  Ideal for wedding muhurtham and morning silk saree draping.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMorningSlotActive(!morningSlotActive)}
                className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium cursor-pointer transition-colors ${morningSlotActive
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-200 text-stone-600"
                  }`}
              >
                {morningSlotActive ? "Active" : "Paused"}
              </button>
            </div>

            {/* Afternoon */}
            <div className="p-3.5 sm:p-4 rounded-md border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm sm:text-base font-medium text-stone-900">
                  Afternoon Slots (12:00 PM - 04:00 PM)
                </div>
                <div className="text-xs sm:text-sm text-stone-500 font-normal mt-0.5">
                  Popular for facials, grooming, wax sessions, and pre-pleating.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAfternoonSlotActive(!afternoonSlotActive)}
                className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium cursor-pointer transition-colors ${afternoonSlotActive
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-200 text-stone-600"
                  }`}
              >
                {afternoonSlotActive ? "Active" : "Paused"}
              </button>
            </div>

            {/* Evening */}
            <div className="p-3.5 sm:p-4 rounded-md border border-stone-200 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm sm:text-base font-medium text-stone-900">
                  Evening Slots (04:00 PM - 08:30 PM)
                </div>
                <div className="text-xs sm:text-sm text-stone-500 font-normal mt-0.5">
                  High demand for reception glam, sangeet makeup, and party hairstyling.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEveningSlotActive(!eveningSlotActive)}
                className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium cursor-pointer transition-colors ${eveningSlotActive
                    ? "bg-emerald-600 text-white"
                    : "bg-stone-200 text-stone-600"
                  }`}
              >
                {eveningSlotActive ? "Active" : "Paused"}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Blocked Dates & Vacation Bookouts */}
        <div className="lg:col-span-4 bg-white p-5 sm:p-6 rounded-md border border-stone-200/80 shadow-2xs space-y-4">
          <h2 className="text-lg sm:text-xl font-medium text-stone-900 font-serif">
            Blocked Dates &amp; Bookouts
          </h2>
          <p className="text-xs text-stone-500 font-normal">
            Block full dates for outstation bridal orders or personal holidays.
          </p>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={blockedDateInput}
              min={formatIsoDate(new Date())}
              onChange={(e) => setBlockedDateInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-stone-300 rounded-md text-xs outline-hidden focus:border-[#581c3c] font-normal"
            />
            <button
              type="button"
              onClick={handleAddBlockedDate}
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md text-xs font-medium cursor-pointer transition-colors shrink-0"
            >
              Block Date
            </button>
          </div>

          <div className="space-y-2 pt-2 max-h-[180px] overflow-y-auto">
            {blockedDatesList.map((item, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-md bg-stone-50 border border-stone-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2 text-stone-800 font-normal truncate mr-2">
                  <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="truncate">{item}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveBlockedDate(item)}
                  className="text-stone-400 hover:text-rose-700 text-xs cursor-pointer font-normal shrink-0"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Capacity & Operational Rules */}
      <div className="bg-white p-5 sm:p-6 rounded-md border border-stone-200/80 shadow-2xs space-y-4">
        <h2 className="text-lg sm:text-xl font-medium text-stone-900 font-serif">
          Capacity &amp; Doorstep Coverage Rules
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm font-normal">
          <div>
            <label className="block text-stone-700 font-medium mb-1">
              Max Bookings Per Day
            </label>
            <input
              type="number"
              value={maxBookingsPerDay}
              onChange={(e) => setMaxBookingsPerDay(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-md outline-hidden focus:border-[#581c3c]"
            />
            <span className="text-xs text-stone-400 mt-1 block">
              Limits automatic slots to preserve personalized bridal attention.
            </span>
          </div>

          <div>
            <label className="block text-stone-700 font-medium mb-1">
              Doorstep Radius (KM)
            </label>
            <input
              type="number"
              value={doorstepRadius}
              onChange={(e) => setDoorstepRadius(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-md outline-hidden focus:border-[#581c3c]"
            />
            <span className="text-xs text-stone-400 mt-1 block">
              Coverage around Bahadurpally, Gandimaisamma, and Mallampet.
            </span>
          </div>

          <div className="flex flex-col justify-between p-3.5 rounded-md bg-stone-50 border border-stone-200">
            <div>
              <div className="text-xs sm:text-sm font-medium text-stone-900">
                Emergency Home Visits
              </div>
              <div className="text-[11px] text-stone-500 font-normal">
                Accept urgent 2-hour rush requests for muhurtham.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setEmergencyHomeVisitActive(!emergencyHomeVisitActive)}
              className={`mt-2 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors self-start ${emergencyHomeVisitActive
                  ? "bg-emerald-600 text-white"
                  : "bg-stone-200 text-stone-600"
                }`}
            >
              {emergencyHomeVisitActive ? "Active" : "Off"}
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Slots Modal (Monday through Sunday) */}
      <WeeklySlotsModal
        isOpen={isWeeklyModalOpen}
        onClose={() => setIsWeeklyModalOpen(false)}
        weeklySchedule={weeklySchedule}
        onSave={handleSaveWeeklySchedule}
      />

      {/* Manual Slot Booking Modal */}
      <SlotBookingModal
        isOpen={isSlotBookingModalOpen}
        onClose={() => setIsSlotBookingModalOpen(false)}
        initialDate={formatIsoDate(selectedDate)}
        initialSlot={bookingModalInitialSlot}
        weeklySchedule={weeklySchedule}
        onBookingSuccess={() => {
          showToast("Appointment slot booked and added to schedule.");
          loadDateAvailability(selectedDate);
          loadBookings();
        }}
      />
    </div>
  );
}
