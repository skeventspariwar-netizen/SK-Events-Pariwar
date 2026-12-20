export type LanguageCode =
  | 'hi'
  | 'en'
  | 'mr'
  | 'gu'
  | 'pa'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'or'
  | 'as';

export type ServiceMode = 'take' | 'give';

export type PageId =
  | 'dashboard'
  | 'tent'
  | 'dj'
  | 'band'
  | 'venue'
  | 'calculator'
  | 'bookings'
  | 'tracking'
  | 'wallet'
  | 'reviews'
  | 'ai'
  | 'admin'
  | 'legal';

export type PaymentStatus = 'unpaid' | 'submitted' | 'verified' | 'rejected';

export interface BusinessSettings {
  businessName: string;
  whatsappNumber: string;
  upiId: string;
  upiPayeeName: string;
  supportEmail: string;
  hubCity: string;
  updatedAt?: string;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'dispatched'
  | 'completed'
  | 'cancelled';

export type TrackingStage =
  | 'packed'
  | 'dispatched'
  | 'en_route'
  | 'arrived'
  | 'setup_done';

export type ComplaintStatus = 'open' | 'in_review' | 'resolved';

export type ComplaintCategory =
  | 'Late Arrival'
  | 'Quality Issue'
  | 'Billing & Refund'
  | 'Crew Behavior'
  | 'Other';

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  city: string;
  avatarUrl?: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface LocationState {
  label: string;
  coords: Coordinates | null;
  source: 'gps' | 'city' | 'manual';
  distanceKm: number;
  etaText: string;
  updatedAt: string;
}

export interface ServicePackage {
  id: string;
  category: 'tent' | 'dj' | 'band' | 'venue';
  nameEn: string;
  nameHi: string;
  descEn: string;
  descHi: string;
  priceMin: number;
  priceMax: number;
  basePrice: number;
  priceLabel: string;
  capacity: string;
  setupTime: string;
  imageUrl?: string;
  inclusions: string[];
  isCustom?: boolean;
  ownerId?: string;
}

export interface BookingRecord {
  id: string;
  invoiceNo: string;
  category: 'Tent House' | 'DJ & Sound' | 'Band Baja' | 'Hotel & Garden' | 'Combo Event';
  packageName: string;
  eventDate: string;
  days: number;
  spaceText: string;
  guests: number;
  locationLabel: string;
  distanceKm: number;
  originalRate?: number;
  estimatedAmount: number;
  advanceRequired?: number;
  advancePaid: number;
  rateNote?: string;
  paymentUtr?: string;
  paymentStatus?: PaymentStatus;
  photos?: string[];
  status: BookingStatus;
  notes: string;
  customerName?: string;
  customerEmail: string;
  customerPhone: string;
  ownerId?: string;
  createdAt: string;
}

export interface TrackingUnit {
  id: string;
  unitName: string;
  driverName: string;
  driverPhone: string;
  vehicleNo: string;
  bookingRef: string;
  locationLabel: string;
  distanceKm: number;
  etaText: string;
  stage: TrackingStage;
  ownerId?: string;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  title: string;
  note: string;
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  authorName: string;
  authorRole: ServiceMode;
  targetName: string;
  bookingRef: string;
  rating: number;
  comment: string;
  photoUrl?: string;
  ownerId?: string;
  createdAt: string;
}

export interface ComplaintRecord {
  id: string;
  ticketNo: string;
  authorName: string;
  authorEmail: string;
  bookingRef: string;
  category: ComplaintCategory;
  priority: 'normal' | 'high';
  description: string;
  photoUrl?: string;
  status: ComplaintStatus;
  adminReply?: string;
  ownerId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  text: string;
  time: string;
  category: 'booking' | 'tracking' | 'wallet' | 'location' | 'review' | 'complaint' | 'system';
}

export interface AiPlanResult {
  title: string;
  summary: string;
  recommendedTent: string;
  recommendedDj: string;
  suggestedSpaces: string;
  suggestedDays: number;
  estimatedTotalInr: number;
  checklist: string[];
  logisticsNote: string;
}

export interface DraftBooking {
  category: 'tent' | 'dj' | 'band' | 'venue';
  packageName: string;
  estimatedAmount: number;
  spaceText: string;
  days: number;
  notes: string;
}

export interface AppState {
  isAuthenticated: boolean;
  user: UserProfile;
  role: ServiceMode;
  language: LanguageCode;
  theme: 'dark' | 'light';
  walletBalance: number;
  location: LocationState;
  packages: ServicePackage[];
  bookings: BookingRecord[];
  trackingUnits: TrackingUnit[];
  transactions: WalletTransaction[];
  reviews: ReviewRecord[];
  complaints: ComplaintRecord[];
  logs: ActivityLog[];
}
