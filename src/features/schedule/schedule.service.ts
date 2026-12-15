import { apiClient, ApiClientResponse } from "@/shared/api/apiClient";

export type DayOfWeek =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export interface DaySlotItem {
  id: string;
  timeRange: string;
  isActive: boolean;
  tag?: string;
}

export interface DayScheduleConfig {
  day: DayOfWeek;
  isOpen: boolean;
  startTime: string;
  endTime: string;
  maxBookingsPerSlot: number;
  serviceTypes: "all" | "home" | "studio";
  slots: DaySlotItem[];
}

export interface SlotAvailabilitySettings {
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
  emergencyHomeVisits: boolean;
  maxBookingsPerDay: number;
  doorstepRadiusKm: number;
  blockedDates: string[];
  weeklySchedule?: DayScheduleConfig[];
}

export interface SlotAvailabilityItem {
  id: string;
  timeRange: string;
  period: "Morning" | "Afternoon" | "Evening";
  isAvailable: boolean;
  bookedCount: number;
  maxCapacity: number;
  reason?: string;
}

export interface DateAvailabilityResponse {
  date: string;
  dayOfWeek: DayOfWeek;
  isBlocked: boolean;
  blockReason?: string;
  isStoreOpen: boolean;
  totalSlots: number;
  availableSlotsCount: number;
  bookedSlotsCount: number;
  doorstepRadiusKm: number;
  emergencyHomeVisits: boolean;
  slots: SlotAvailabilityItem[];
}

export interface ToggleBlockDatePayload {
  date: string;
  reason?: string;
}

export const scheduleApiService = {
  // 🌟 User / Client: Get free slots for a specific date (real-time availability)
  async getDateAvailability(dateIso: string): Promise<ApiClientResponse<DateAvailabilityResponse>> {
    return apiClient.get<DateAvailabilityResponse>("/api/slots/availability", { date: dateIso });
  },

  // 👤 Public / User: General slot and coverage settings
  async getSettings(): Promise<ApiClientResponse<SlotAvailabilitySettings>> {
    return apiClient.get<SlotAvailabilitySettings>("/api/slots");
  },

  // 🔒 Admin: Get full schedule settings including weeklySchedule & blockedDates
  async getAdminSettings(): Promise<ApiClientResponse<SlotAvailabilitySettings>> {
    return apiClient.get<SlotAvailabilitySettings>("/api/slots/admin");
  },

  // 🔒 Admin: Update general settings, time period toggles, radius & weekly schedule
  async updateAdminSettings(
    payload: Partial<SlotAvailabilitySettings> & { fromDate?: string; toDate?: string }
  ): Promise<ApiClientResponse<SlotAvailabilitySettings & { generatedDateDocuments?: number }>> {
    return apiClient.patch<SlotAvailabilitySettings & { generatedDateDocuments?: number }>("/api/slots/admin", payload);
  },

  // 🔒 Admin: Quick toggle block/unblock on a specific calendar date
  async toggleBlockDate(
    payload: ToggleBlockDatePayload
  ): Promise<ApiClientResponse<{ blockedDates: string[]; isBlocked: boolean }>> {
    return apiClient.post<{ blockedDates: string[]; isBlocked: boolean }>("/api/slots/admin/block-date", payload);
  },
};
