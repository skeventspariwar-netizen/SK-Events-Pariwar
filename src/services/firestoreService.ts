import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ADVANCE_RATE, DEFAULT_SUPPORT_EMAIL } from '../data/catalog';
import type {
  BookingRecord,
  BookingStatus,
  BusinessSettings,
  ComplaintRecord,
  ComplaintStatus,
  PaymentStatus,
  ReviewRecord,
  ServiceMode,
  ServicePackage,
  TrackingStage,
  TrackingUnit,
  UserProfile,
} from '../types';

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'SK Events Pariwar',
  whatsappNumber: '',
  upiId: '',
  upiPayeeName: 'SK Events Pariwar',
  supportEmail: DEFAULT_SUPPORT_EMAIL,
  hubCity: 'Bikaner, Rajasthan',
};

function sanitizeDigits(val: string, maxLen = 15): string {
  return (val || '').replace(/\D/g, '').slice(0, maxLen);
}

function clampStr(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampNum(val: number, min = 0, max = 100000000): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

export function buildSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function buildWhatsAppUrl(rawNumber: string, text: string): string | null {
  const digits = sanitizeDigits(rawNumber, 15);
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function buildUpiPayUrl(
  settings: BusinessSettings,
  amount: number,
  invoiceNo: string
): string | null {
  const upiId = clampStr(settings.upiId, 80);
  if (!upiId || !upiId.includes('@')) return null;
  const payee = clampStr(settings.upiPayeeName || settings.businessName, 80) || 'SK Events Pariwar';
  const rounded = Math.max(1, Math.round(amount));
  const note = `70% Advance ${clampStr(invoiceNo, 32)}`;
  const params = new URLSearchParams({
    pa: upiId,
    pn: payee,
    am: String(rounded),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

// ---------------- Business Settings ----------------

export function subscribeBusinessSettings(
  onData: (settings: BusinessSettings) => void
): Unsubscribe {
  const ref = doc(db, 'settings', 'public');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_BUSINESS_SETTINGS);
        return;
      }
      const d = snap.data();
      onData({
        businessName: String(d.businessName || DEFAULT_BUSINESS_SETTINGS.businessName),
        whatsappNumber: sanitizeDigits(String(d.whatsappNumber || '')),
        upiId: String(d.upiId || ''),
        upiPayeeName: String(d.upiPayeeName || DEFAULT_BUSINESS_SETTINGS.upiPayeeName),
        supportEmail: String(d.supportEmail || DEFAULT_SUPPORT_EMAIL),
        hubCity: String(d.hubCity || DEFAULT_BUSINESS_SETTINGS.hubCity),
        updatedAt: timestampToIso(d.updatedAt),
      });
    },
    (err) => {
      console.warn('Settings subscription fallback:', err.message);
      onData(DEFAULT_BUSINESS_SETTINGS);
    }
  );
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  const path = 'settings/public';
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      businessName: clampStr(settings.businessName, 80) || 'SK Events Pariwar',
      whatsappNumber: sanitizeDigits(settings.whatsappNumber, 15),
      upiId: clampStr(settings.upiId, 80),
      upiPayeeName: clampStr(settings.upiPayeeName, 80) || 'SK Events Pariwar',
      supportEmail: clampStr(settings.supportEmail, 120) || DEFAULT_SUPPORT_EMAIL,
      hubCity: clampStr(settings.hubCity, 60) || 'Bikaner, Rajasthan',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------- User Profile & Wallet ----------------

export async function syncUserProfileOnLogin(
  uid: string,
  email: string,
  displayName: string,
  city: string,
  role: ServiceMode
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        name: String(d.name || displayName || 'Member'),
        email: String(d.email || email),
        phone: sanitizeDigits(String(d.phone || '')),
        city: String(d.city || city || 'Bikaner, Rajasthan'),
      };
    }
    const cleanName = clampStr(displayName || email.split('@')[0] || 'Member', 80) || 'Member';
    const cleanCity = clampStr(city || 'Bikaner, Rajasthan', 80);
    await setDoc(ref, {
      uid,
      name: cleanName,
      email: clampStr(email, 120),
      phone: '',
      city: cleanCity,
      role: role === 'give' ? 'give' : 'take',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { name: cleanName, email, phone: '', city: cleanCity };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: { name: string; phone: string; city: string; role: ServiceMode }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      name: clampStr(patch.name, 80) || 'Member',
      phone: sanitizeDigits(patch.phone, 15),
      city: clampStr(patch.city, 80),
      role: patch.role === 'give' ? 'give' : 'take',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeWallet(uid: string, onBalance: (balance: number) => void): Unsubscribe {
  const ref = doc(db, 'wallets', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onBalance(0);
        return;
      }
      const raw = Number(snap.data().balance);
      onBalance(Number.isFinite(raw) && raw >= 0 ? raw : 0);
    },
    (err) => {
      console.warn('Wallet read skipped:', err.message);
      onBalance(0);
    }
  );
}

// ---------------- Bookings ----------------

function mapBookingDoc(id: string, d: Record<string, unknown>): BookingRecord {
  const estimated = clampNum(Number(d.estimatedAmount || 0));
  const advReq = clampNum(Number(d.advanceRequired ?? Math.round(estimated * ADVANCE_RATE)));
  return {
    id,
    ownerId: String(d.ownerId || ''),
    invoiceNo: String(d.invoiceNo || ''),
    category: (String(d.category || 'Tent House') as BookingRecord['category']),
    packageName: String(d.packageName || ''),
    eventDate: String(d.eventDate || ''),
    days: Math.max(1, Math.round(Number(d.days || 1))),
    spaceText: String(d.spaceText || ''),
    guests: Math.max(1, Math.round(Number(d.guests || 100))),
    locationLabel: String(d.locationLabel || ''),
    distanceKm: clampNum(Number(d.distanceKm || 0), 0, 5000),
    originalRate: clampNum(Number(d.originalRate ?? estimated)),
    estimatedAmount: estimated,
    advanceRequired: advReq,
    advancePaid: clampNum(Number(d.advancePaid || 0)),
    rateNote: String(d.rateNote || ''),
    paymentUtr: String(d.paymentUtr || ''),
    paymentStatus: (String(d.paymentStatus || 'unpaid') as PaymentStatus),
    status: (String(d.status || 'pending') as BookingStatus),
    notes: String(d.notes || ''),
    customerName: String(d.customerName || 'Customer'),
    customerEmail: String(d.customerEmail || ''),
    customerPhone: String(d.customerPhone || ''),
    createdAt: timestampToIso(d.createdAt),
  };
}

export function subscribeBookings(
  uid: string,
  isAdminUser: boolean,
  onData: (rows: BookingRecord[]) => void
): Unsubscribe {
  const colRef = collection(db, 'bookings');
  const q = isAdminUser
    ? query(colRef, orderBy('createdAt', 'desc'), limit(100))
    : query(colRef, where('ownerId', '==', uid), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((docSnap) => mapBookingDoc(docSnap.id, docSnap.data()))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(rows);
    },
    (err) => {
      console.error('Bookings subscription error:', err.message);
    }
  );
}

export async function createBookingDoc(
  uid: string,
  email: string,
  name: string,
  payload: Omit<BookingRecord, 'id' | 'createdAt' | 'ownerId' | 'customerEmail' | 'advancePaid' | 'status'>
): Promise<string> {
  const id = buildSafeDocId('bk');
  const path = `bookings/${id}`;
  const estimated = Math.max(1, Math.round(clampNum(payload.estimatedAmount, 1)));
  const original = Math.max(1, Math.round(clampNum(payload.originalRate ?? estimated, 1)));
  const advanceRequired = Math.round(estimated * ADVANCE_RATE);
  try {
    await setDoc(doc(db, 'bookings', id), {
      ownerId: uid,
      invoiceNo: clampStr(payload.invoiceNo, 32) || `SKE-${String(Date.now()).slice(-6)}`,
      category: payload.category,
      packageName: clampStr(payload.packageName, 160) || 'Event Package',
      eventDate: clampStr(payload.eventDate, 20) || new Date().toISOString().slice(0, 10),
      days: Math.max(1, Math.min(365, Math.round(payload.days || 1))),
      spaceText: clampStr(payload.spaceText, 120),
      guests: Math.max(1, Math.min(100000, Math.round(payload.guests || 100))),
      locationLabel: clampStr(payload.locationLabel, 120) || 'Bikaner, Rajasthan',
      distanceKm: clampNum(payload.distanceKm, 0, 5000),
      originalRate: original,
      estimatedAmount: estimated,
      advanceRequired,
      advancePaid: 0,
      rateNote: clampStr(payload.rateNote, 200),
      paymentUtr: '',
      paymentStatus: 'unpaid',
      status: 'pending',
      notes: clampStr(payload.notes, 500),
      customerName: clampStr(name || payload.customerName, 80) || 'Customer',
      customerEmail: clampStr(email, 120),
      customerPhone: sanitizeDigits(payload.customerPhone, 15),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitBookingUtr(
  bookingId: string,
  utr: string,
  notes: string
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const cleanUtr = clampStr(utr, 32).replace(/[^a-zA-Z0-9_-]/g, '');
  if (cleanUtr.length < 6) {
    throw new Error('Please enter a valid UTR / Transaction ID (minimum 6 characters).');
  }
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      paymentUtr: cleanUtr,
      paymentStatus: 'submitted',
      notes: clampStr(notes, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function negotiateBookingRate(
  bookingId: string,
  newAmount: number,
  rateNote: string,
  notes: string
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const estimated = Math.max(1, Math.round(clampNum(newAmount, 1)));
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      estimatedAmount: estimated,
      advanceRequired: Math.round(estimated * ADVANCE_RATE),
      rateNote: clampStr(rateNote, 200),
      notes: clampStr(notes, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelBookingByOwner(bookingId: string, notes: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'cancelled',
      notes: clampStr(notes, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminUpdateBooking(
  bookingId: string,
  patch: {
    status?: BookingStatus;
    paymentStatus?: PaymentStatus;
    advancePaid?: number;
    notes?: string;
    rateNote?: string;
  }
): Promise<void> {
  const path = `bookings/${bookingId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.status) payload.status = patch.status;
  if (patch.paymentStatus) payload.paymentStatus = patch.paymentStatus;
  if (typeof patch.advancePaid === 'number') payload.advancePaid = Math.round(clampNum(patch.advancePaid));
  if (typeof patch.notes === 'string') payload.notes = clampStr(patch.notes, 500);
  if (typeof patch.rateNote === 'string') payload.rateNote = clampStr(patch.rateNote, 200);
  try {
    await updateDoc(doc(db, 'bookings', bookingId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteBooking(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await deleteDoc(doc(db, 'bookings', bookingId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------- Tracking Units ----------------

export function subscribeTracking(
  uid: string,
  isAdminUser: boolean,
  onData: (rows: TrackingUnit[]) => void
): Unsubscribe {
  const colRef = collection(db, 'tracking');
  const q = isAdminUser
    ? query(colRef, limit(100))
    : query(colRef, where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: TrackingUnit[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          ownerId: String(d.ownerId || ''),
          unitName: String(d.unitName || ''),
          driverName: String(d.driverName || ''),
          driverPhone: String(d.driverPhone || ''),
          vehicleNo: String(d.vehicleNo || ''),
          bookingRef: String(d.bookingRef || ''),
          locationLabel: String(d.locationLabel || ''),
          distanceKm: clampNum(Number(d.distanceKm || 0), 0, 5000),
          etaText: String(d.etaText || ''),
          stage: (String(d.stage || 'packed') as TrackingStage),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(rows);
    },
    (err) => {
      console.error('Tracking subscription error:', err.message);
    }
  );
}

export async function createTrackingDoc(
  uid: string,
  unit: Omit<TrackingUnit, 'id' | 'updatedAt' | 'ownerId'>
): Promise<string> {
  const id = buildSafeDocId('trk');
  const path = `tracking/${id}`;
  try {
    await setDoc(doc(db, 'tracking', id), {
      ownerId: uid,
      unitName: clampStr(unit.unitName, 120) || 'Dispatch Unit',
      driverName: clampStr(unit.driverName, 80) || 'Crew Lead',
      driverPhone: sanitizeDigits(unit.driverPhone, 15),
      vehicleNo: clampStr(unit.vehicleNo, 32) || 'RJ-07-XX-0000',
      bookingRef: clampStr(unit.bookingRef, 40),
      locationLabel: clampStr(unit.locationLabel, 120) || 'Bikaner, Rajasthan',
      distanceKm: clampNum(unit.distanceKm, 0, 5000),
      etaText: clampStr(unit.etaText, 40) || '~30 mins',
      stage: unit.stage,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateTrackingStageDoc(
  unitId: string,
  stage: TrackingStage,
  distanceKm: number,
  etaText: string
): Promise<void> {
  const path = `tracking/${unitId}`;
  try {
    await updateDoc(doc(db, 'tracking', unitId), {
      stage,
      distanceKm: clampNum(distanceKm, 0, 5000),
      etaText: clampStr(etaText, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteTrackingUnit(unitId: string): Promise<void> {
  const path = `tracking/${unitId}`;
  try {
    await deleteDoc(doc(db, 'tracking', unitId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------- Reviews (Public Non-PII) ----------------

export function subscribeReviews(onData: (rows: ReviewRecord[]) => void): Unsubscribe {
  const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const rows: ReviewRecord[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          id: dSnap.id,
          ownerId: String(d.ownerId || ''),
          authorName: String(d.authorName || 'Customer'),
          authorRole: d.authorRole === 'give' ? 'give' : 'take',
          targetName: String(d.targetName || 'Event Service'),
          bookingRef: String(d.bookingRef || ''),
          rating: Math.max(1, Math.min(5, Math.round(Number(d.rating || 5)))),
          comment: String(d.comment || ''),
          createdAt: timestampToIso(d.createdAt),
        };
      });
      onData(rows);
    },
    (err) => {
      console.warn('Reviews read skipped:', err.message);
    }
  );
}

export async function createReviewDoc(
  uid: string,
  review: Omit<ReviewRecord, 'id' | 'createdAt' | 'ownerId' | 'photoUrl'>
): Promise<string> {
  const id = buildSafeDocId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      ownerId: uid,
      authorName: clampStr(review.authorName, 80) || 'Customer',
      authorRole: review.authorRole === 'give' ? 'give' : 'take',
      targetName: clampStr(review.targetName, 120) || 'SK Events Service',
      bookingRef: clampStr(review.bookingRef, 40),
      rating: Math.max(1, Math.min(5, Math.round(review.rating || 5))),
      comment: clampStr(review.comment, 500) || 'Great service',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---------------- Complaints ----------------

export function subscribeComplaints(
  uid: string,
  isAdminUser: boolean,
  onData: (rows: ComplaintRecord[]) => void
): Unsubscribe {
  const colRef = collection(db, 'complaints');
  const q = isAdminUser
    ? query(colRef, orderBy('createdAt', 'desc'), limit(100))
    : query(colRef, where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows: ComplaintRecord[] = snap.docs
        .map((dSnap) => {
          const d = dSnap.data();
          return {
            id: dSnap.id,
            ownerId: String(d.ownerId || ''),
            ticketNo: String(d.ticketNo || ''),
            authorName: String(d.authorName || ''),
            authorEmail: String(d.authorEmail || ''),
            bookingRef: String(d.bookingRef || ''),
            category: (String(d.category || 'Other') as ComplaintRecord['category']),
            priority: (d.priority === 'high' ? 'high' : 'normal') as ComplaintRecord['priority'],
            description: String(d.description || ''),
            status: (String(d.status || 'open') as ComplaintStatus),
            adminReply: String(d.adminReply || ''),
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
          };
        })
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      onData(rows);
    },
    (err) => {
      console.error('Complaints subscription error:', err.message);
    }
  );
}

export async function createComplaintDoc(
  uid: string,
  email: string,
  ticket: Omit<ComplaintRecord, 'id' | 'status' | 'adminReply' | 'createdAt' | 'updatedAt' | 'ownerId' | 'authorEmail' | 'photoUrl'>
): Promise<string> {
  const id = buildSafeDocId('cmp');
  const path = `complaints/${id}`;
  try {
    await setDoc(doc(db, 'complaints', id), {
      ownerId: uid,
      ticketNo: clampStr(ticket.ticketNo, 32) || `CMP-${String(Date.now()).slice(-5)}`,
      authorName: clampStr(ticket.authorName, 80) || 'Customer',
      authorEmail: clampStr(email, 120),
      bookingRef: clampStr(ticket.bookingRef, 40),
      category: ticket.category,
      priority: ticket.priority === 'high' ? 'high' : 'normal',
      description: clampStr(ticket.description, 800),
      status: 'open',
      adminReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function adminUpdateComplaint(
  complaintId: string,
  status: ComplaintStatus,
  adminReply: string,
  priority?: ComplaintRecord['priority']
): Promise<void> {
  const path = `complaints/${complaintId}`;
  const payload: Record<string, unknown> = {
    status,
    adminReply: clampStr(adminReply, 500),
    updatedAt: serverTimestamp(),
  };
  if (priority === 'normal' || priority === 'high') {
    payload.priority = priority;
  }
  try {
    await updateDoc(doc(db, 'complaints', complaintId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function adminDeleteComplaint(complaintId: string): Promise<void> {
  const path = `complaints/${complaintId}`;
  try {
    await deleteDoc(doc(db, 'complaints', complaintId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------- Custom Packages ----------------

export function subscribeCustomPackages(onData: (rows: ServicePackage[]) => void): Unsubscribe {
  const q = query(collection(db, 'packages'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: ServicePackage[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        const priceMin = clampNum(Number(d.priceMin || 0));
        const priceMax = Math.max(priceMin, clampNum(Number(d.priceMax || priceMin)));
        return {
          id: dSnap.id,
          ownerId: String(d.ownerId || ''),
          category: (String(d.category || 'tent') as ServicePackage['category']),
          nameEn: String(d.nameEn || ''),
          nameHi: String(d.nameHi || ''),
          descEn: String(d.descEn || ''),
          descHi: String(d.descHi || ''),
          priceMin,
          priceMax,
          basePrice: clampNum(Number(d.basePrice || priceMin)),
          priceLabel: String(d.priceLabel || `₹${priceMin.toLocaleString('en-IN')}`),
          capacity: String(d.capacity || ''),
          setupTime: String(d.setupTime || ''),
          inclusions: Array.isArray(d.inclusions) ? d.inclusions.map(String).slice(0, 12) : [],
          isCustom: true,
        };
      });
      onData(rows);
    },
    (err) => {
      console.warn('Packages read skipped:', err.message);
    }
  );
}

export async function createPackageDoc(
  uid: string,
  pkg: Omit<ServicePackage, 'id' | 'isCustom' | 'ownerId' | 'imageUrl'>
): Promise<string> {
  const id = buildSafeDocId('pkg');
  const path = `packages/${id}`;
  const priceMin = Math.round(clampNum(pkg.priceMin));
  const priceMax = Math.max(priceMin, Math.round(clampNum(pkg.priceMax)));
  try {
    await setDoc(doc(db, 'packages', id), {
      ownerId: uid,
      category: pkg.category,
      nameEn: clampStr(pkg.nameEn, 120) || 'Custom Package',
      nameHi: clampStr(pkg.nameHi || pkg.nameEn, 120) || 'कस्टम पैकेज',
      descEn: clampStr(pkg.descEn, 300),
      descHi: clampStr(pkg.descHi || pkg.descEn, 300),
      priceMin,
      priceMax,
      basePrice: Math.round(clampNum(pkg.basePrice || priceMin)),
      priceLabel: clampStr(pkg.priceLabel, 60) || `₹${priceMin.toLocaleString('en-IN')} – ₹${priceMax.toLocaleString('en-IN')}`,
      capacity: clampStr(pkg.capacity, 60),
      setupTime: clampStr(pkg.setupTime, 40),
      inclusions: (pkg.inclusions || []).map((i) => clampStr(i, 80)).filter(Boolean).slice(0, 12),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deletePackageDoc(packageId: string): Promise<void> {
  const path = `packages/${packageId}`;
  try {
    await deleteDoc(doc(db, 'packages', packageId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
