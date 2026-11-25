"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X,
  MapPin,
  Phone,
  User,
  MessageCircle,
  CheckCircle,
  CheckCircle2,
  Home,
  Building2,
  ChevronRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { BUSINESS_INFO } from "@/data/servicesData";
import { CartItem } from "@/types";
import { scheduleApiService, DateAvailabilityResponse } from "@/services/schedule.service";

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onBookingComplete?: () => void;
}

const DEFAULT_TIME_SLOTS = [
  { label: "08:00 AM - 10:00 AM", period: "Morning", isAvailable: true },
  { label: "10:00 AM - 12:00 PM", period: "Morning", isAvailable: true },
  { label: "12:00 PM - 02:00 PM", period: "Afternoon", isAvailable: true },
  { label: "02:00 PM - 04:00 PM", period: "Afternoon", isAvailable: true },
  { label: "04:00 PM - 06:00 PM", period: "Evening", isAvailable: true },
  { label: "06:00 PM - 08:30 PM", period: "Evening", isAvailable: true },
];

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  onClose,
  cart,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form State
  const [selectedDateOption, setSelectedDateOption] = useState<"today" | "tomorrow" | "custom">("today");
  const [customDate, setCustomDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(DEFAULT_TIME_SLOTS[1].label);

  // Live Date-wise Free Slots from Backend API
  const [dateAvailability, setDateAvailability] = useState<DateAvailabilityResponse | null>(null);
  const [isLoadingSlots, setIsLoadingSlots] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [flatNo, setFlatNo] = useState("");
  const [address, setAddress] = useState("KCR Double Bed Rooms, Bahadurpally");
  const [landmark, setLandmark] = useState("");
  const [serviceType, setServiceType] = useState<"home" | "studio">("home");
  const [specialNotes, setSpecialNotes] = useState("");

  const [formError, setFormError] = useState("");
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [confirmedId, setConfirmedId] = useState("");

  // Calculate Selected ISO Date String
  const selectedIsoDate = useMemo(() => {
    const today = new Date();
    if (selectedDateOption === "today") {
      return today.toISOString().split("T")[0];
    }
    if (selectedDateOption === "tomorrow") {
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);
      return tomorrow.toISOString().split("T")[0];
    }
    if (customDate) {
      return customDate;
    }
    return today.toISOString().split("T")[0];
  }, [selectedDateOption, customDate]);

  // 🌟 Fetch real-time available/free slots for the selected date from backend API
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function fetchFreeSlots() {
      setIsLoadingSlots(true);
      try {
        const res = await scheduleApiService.getDateAvailability(selectedIsoDate);
        if (isMounted && res.success && res.data) {
          setDateAvailability(res.data);

          // Auto-select the first available slot if current selection is not available
          const freeSlot = res.data.slots.find((s) => s.isAvailable);
          if (freeSlot) {
            setSelectedSlot(freeSlot.timeRange);
          }
        }
      } catch (err) {
        console.warn("Could not fetch date availability from API, using defaults:", err);
      } finally {
        if (isMounted) setIsLoadingSlots(false);
      }
    }

    fetchFreeSlots();
    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedIsoDate]);

  // Transform slots for display
  const displaySlots = useMemo(() => {
    if (dateAvailability && dateAvailability.slots && dateAvailability.slots.length > 0) {
      return dateAvailability.slots.map((s) => ({
        label: s.timeRange,
        period: s.period,
        isAvailable: s.isAvailable,
        reason: s.reason,
      }));
    }
    return DEFAULT_TIME_SLOTS;
  }, [dateAvailability]);

  const isSelectedDateBlocked = dateAvailability ? dateAvailability.isBlocked : false;
  const isStoreOpen = dateAvailability ? dateAvailability.isStoreOpen : true;

  const handleConfirmAndSave = () => {
    const generatedId = `VB-${Math.floor(100 + Math.random() * 900)}`;
    setConfirmedId(generatedId);
    setIsConfirmed(true);
  };

  const handleProceedToStep2 = () => {
    if (selectedDateOption === "custom" && !customDate) {
      setFormError("Please select a date for your appointment.");
      return;
    }
    if (isSelectedDateBlocked) {
      setFormError(
        dateAvailability?.blockReason ||
          "The selected date is fully booked. Please choose another date."
      );
      return;
    }
    if (!isStoreOpen) {
      setFormError("The salon is closed on this day. Please choose another date.");
      return;
    }
    setFormError("");
    setStep(2);
  };

  const handleProceedToStep3 = () => {
    if (!fullName.trim()) {
      setFormError("Please enter your name.");
      return;
    }
    if (!phone.trim() || phone.replace(/\D/g, "").length < 10) {
      setFormError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (serviceType === "home" && !flatNo.trim()) {
      setFormError("Please enter your Flat / House number.");
      return;
    }
    setFormError("");
    setStep(3);
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.service.price * item.quantity, 0);
  };

  const totalAmount = calculateSubtotal();

  const getDisplayDateText = () => {
    if (selectedDateOption === "today") return "Today";
    if (selectedDateOption === "tomorrow") return "Tomorrow";
    if (customDate) {
      const parts = customDate.split("-").map(Number);
      if (parts.length === 3) {
        return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    }
    return customDate || "Selected Date";
  };

  return (
    <dialog
      ref={dialogRef}
      open={isOpen}
      className={`fixed inset-0 z-50 overflow-y-auto bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 w-full h-full ${
        isOpen ? "block" : "hidden"
      }`}
    >
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#581c3c] to-[#782850] text-white flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase tracking-wider text-amber-200 font-medium block">
              {step === 1 && "Step 1 of 3: Live Date & Free Slots"}
              {step === 2 && "Step 2 of 3: Address & Details"}
              {step === 3 && "Step 3 of 3: Booking Summary"}
            </span>
            <h2 id="booking-modal-title" className="text-lg sm:text-xl font-normal font-serif leading-tight">
              {step === 1 && "Select Date & Free Time Slot"}
              {step === 2 && "Where Should We Arrive?"}
              {step === 3 && "Confirm Your Booking"}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 max-h-[70vh] overflow-y-auto space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              ⚠️ {formError}
            </div>
          )}

          {/* STEP 1: DATE & TIME */}
          {step === 1 && (
            <div className="space-y-4">
              {/* Date selection */}
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-stone-600 mb-2">
                  Select Date
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDateOption("today")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedDateOption === "today"
                        ? "bg-[#581c3c] text-white border-[#581c3c] shadow-xs"
                        : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    Today
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDateOption("tomorrow")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedDateOption === "tomorrow"
                        ? "bg-[#581c3c] text-white border-[#581c3c] shadow-xs"
                        : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    Tomorrow
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedDateOption("custom")}
                    className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      selectedDateOption === "custom"
                        ? "bg-[#581c3c] text-white border-[#581c3c] shadow-xs"
                        : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                    }`}
                  >
                    Pick Date
                  </button>
                </div>

                {selectedDateOption === "custom" && (
                  <div className="mt-2">
                    <input
                      type="date"
                      value={customDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                    />
                  </div>
                )}
              </div>

              {/* Blocked Date Notice from Server */}
              {isSelectedDateBlocked && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-normal flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <div>
                    <span className="font-medium block">
                      {dateAvailability?.blockReason || "Date Reserved by Vaishnavi"}
                    </span>
                    <span>
                      This date is fully booked or blocked for special bridal orders. Please select another date or contact us directly on WhatsApp.
                    </span>
                  </div>
                </div>
              )}

              {/* Time Slots */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-stone-600">
                    Free Time Slots ({dateAvailability?.dayOfWeek || "Selected Day"})
                  </label>
                  {isLoadingSlots ? (
                    <span className="text-[11px] text-stone-400 flex items-center gap-1">
                      <Loader2 className="w-3 h-3 animate-spin text-[#581c3c]" />
                      Checking availability...
                    </span>
                  ) : dateAvailability ? (
                    <span className="text-[11px] text-emerald-700 font-medium">
                      {dateAvailability.availableSlotsCount} Slots Available
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {displaySlots.map((slot) => {
                    const isSelected = selectedSlot === slot.label;
                    return (
                      <button
                        key={slot.label}
                        type="button"
                        disabled={!slot.isAvailable}
                        onClick={() => slot.isAvailable && setSelectedSlot(slot.label)}
                        className={`p-2.5 rounded-xl text-left border transition-all ${
                          !slot.isAvailable
                            ? "bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed opacity-60"
                            : isSelected
                            ? "bg-[#581c3c]/10 border-[#581c3c] text-[#581c3c] cursor-pointer"
                            : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50 cursor-pointer"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="block text-[10px] uppercase font-normal text-stone-400">
                            {slot.period}
                          </span>
                          {!slot.isAvailable && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-stone-200 text-stone-600">
                              Booked
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-medium block mt-0.5">{slot.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ADDRESS & CLIENT DETAILS */}
          {step === 2 && (
            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Service Location Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setServiceType("home")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                      serviceType === "home"
                        ? "border-[#581c3c] bg-[#581c3c]/5 text-[#581c3c] font-medium"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <Home className="w-4 h-4" />
                    <span>Doorstep (Home Visit)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setServiceType("studio")}
                    className={`p-3 rounded-xl border flex items-center gap-2.5 transition-all cursor-pointer ${
                      serviceType === "studio"
                        ? "border-[#581c3c] bg-[#581c3c]/5 text-[#581c3c] font-medium"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    <span>Visiting Studio</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Your Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sravani Reddy"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Phone (WhatsApp) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Alternate Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="Optional"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                  />
                </div>
              </div>

              {serviceType === "home" ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Flat / House No. <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Flat 324, 2nd Block"
                        value={flatNo}
                        onChange={(e) => setFlatNo(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-700 mb-1">
                        Landmark / Building
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Near Water Tank"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Locality & Area
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                    />
                  </div>
                </>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <span className="font-medium block mb-1">📍 Studio Address:</span>
                  {BUSINESS_INFO.address}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Special Instructions / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Bride's sister, need neat box pleats, bring waterproof foundation."
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 rounded-xl outline-hidden focus:border-[#581c3c]"
                />
              </div>
            </div>
          )}

          {/* STEP 3: SUMMARY & CONFIRMATION */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              {isConfirmed ? (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="text-base font-serif font-medium text-emerald-950">
                    Appointment Confirmed!
                  </h3>
                  <p className="text-xs text-emerald-800">
                    Booking ID: <span className="font-semibold">{confirmedId}</span>
                  </p>
                  <p className="text-xs text-stone-600">
                    Vaishnavi will reach out via WhatsApp at <span className="font-medium">{phone}</span> to confirm.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-stone-500">Date & Slot:</span>
                      <span className="font-medium text-stone-900">
                        {getDisplayDateText()} ({selectedSlot})
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-stone-500">Client:</span>
                      <span className="font-medium text-stone-900">{fullName}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-stone-500">Service Location:</span>
                      <span className="font-medium text-stone-900 capitalize">
                        {serviceType === "home" ? `Doorstep (${flatNo}, ${address})` : "Visiting Studio"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-2 space-y-1.5">
                    <div className="text-xs font-medium text-stone-700">Selected Services ({cart.length})</div>
                    {cart.map((item) => (
                      <div key={item.service.id} className="flex justify-between text-xs text-stone-600">
                        <span>
                          {item.service.title} × {item.quantity}
                        </span>
                        <span className="font-medium text-stone-900">
                          ₹{item.service.price * item.quantity}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm font-serif font-semibold text-[#581c3c] pt-2 border-t border-stone-200">
                      <span>Total Amount:</span>
                      <span>₹{totalAmount}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer Controls */}
        <div className="p-4 sm:px-6 sm:py-3.5 border-t border-stone-100 bg-stone-50/60 flex items-center justify-between">
          {step > 1 && !isConfirmed ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-stone-700 hover:bg-stone-200/60 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {isConfirmed ? (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-xl bg-[#581c3c] text-white text-xs font-medium hover:bg-[#481430] transition-colors cursor-pointer"
              >
                Done
              </button>
            ) : step === 1 ? (
              <button
                type="button"
                onClick={handleProceedToStep2}
                disabled={isLoadingSlots || isSelectedDateBlocked || !isStoreOpen}
                className="px-5 py-2 rounded-xl bg-[#581c3c] text-white text-xs font-medium hover:bg-[#481430] transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : step === 2 ? (
              <button
                type="button"
                onClick={handleProceedToStep3}
                className="px-5 py-2 rounded-xl bg-[#581c3c] text-white text-xs font-medium hover:bg-[#481430] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <span>Review Summary</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmAndSave}
                className="px-5 py-2 rounded-xl bg-[#581c3c] text-white text-xs font-medium hover:bg-[#481430] transition-colors flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#581c3c]/20"
              >
                <span>Confirm Booking</span>
                <CheckCircle className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
};
