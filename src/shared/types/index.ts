export interface ServiceItem {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  price: number;
  originalPrice?: number;
  durationMinutes: number;
  rating: number;
  reviewsCount: number;
  description: string;
  inclusions: string[];
  image: string;
  isPopular?: boolean;
  tag?: string;
  isActive?: boolean;
}

export interface ServiceCategory {
  id: string;
  name: string;
  iconName?: string;
  image?: string;
  badge?: string;
  description: string;
  isActive?: boolean;
}

export interface CartItem {
  service: ServiceItem;
  quantity: number;
}

export interface BookingDetails {
  fullName: string;
  phone: string;
  altPhone?: string;
  address: string;
  flatNo: string;
  landmark: string;
  bookingDate: string;
  timeSlot: string;
  serviceType: "home" | "studio";
  specialNotes?: string;
}

export type BannerPlatform = "web" | "mobile";

export type BannerScreen =
  | "web_hero"
  | "mobile_home"
  | "mobile_auth";

export type BannerPlacement = BannerScreen | "hero" | "category" | "offer" | "mobile";

export interface BannerItem {
  id: string;
  title: string;
  subtitle?: string;
  badge?: string;
  discountText?: string;
  imageUrl: string;
  linkUrl?: string;
  buttonText?: string;
  platform: BannerPlatform;
  screen: BannerScreen;
  placement?: string;
  displayOrder: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  createdAt?: string;
  updatedAt?: string;
}


