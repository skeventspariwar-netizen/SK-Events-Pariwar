import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import {
  LayoutDashboard,
  Tent,
  Music,
  Music2,
  Building2,
  Calculator,
  Receipt,
  Truck,
  Wallet,
  Sparkles,
  Settings,
  Sun,
  Moon,
  LogOut,
  RefreshCw,
  Menu,
  X,
  Globe,
  MessageCircle,
  Star,
  Camera,
  Share2,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import {
  ADMIN_OWNER_EMAIL,
  auth,
  db,
  testConnection,
} from './firebase';
import {
  ADVANCE_RATE,
  INITIAL_PACKAGES,
  computeDistanceForLabel,
  formatInr,
} from './data/catalog';
import { detectGovtRulesForLocation } from './data/govtRules';
import { LANGUAGE_OPTIONS, getStrings } from './data/i18n';
import {
  DEFAULT_BUSINESS_SETTINGS,
  adminDeleteBooking,
  adminDeleteComplaint,
  adminDeleteTrackingUnit,
  adminUpdateBooking,
  adminUpdateComplaint,
  buildWhatsAppUrl,
  cancelBookingByOwner,
  createBookingDoc,
  createComplaintDoc,
  createPackageDoc,
  createReviewDoc,
  createTrackingDoc,
  deletePackageDoc,
  negotiateBookingRate,
  saveBusinessSettings,
  submitBookingUtr,
  subscribeBookings,
  subscribeBusinessSettings,
  subscribeComplaints,
  subscribeCustomPackages,
  subscribeReviews,
  subscribeTracking,
  subscribeWallet,
  syncUserProfileOnLogin,
  updateTrackingStageDoc,
  updateUserProfile,
} from './services/firestoreService';
import {
  ActivityLog,
  BookingRecord,
  BookingStatus,
  BusinessSettings,
  ComplaintRecord,
  ComplaintStatus,
  DraftBooking,
  LanguageCode,
  LocationState,
  PageId,
  ReviewRecord,
  ServiceMode,
  ServicePackage,
  TrackingStage,
  TrackingUnit,
  UserProfile,
} from './types';
import { compressImageFile } from './utils/image';
import { LoginView } from './components/LoginView';
import { RoleSelector } from './components/RoleSelector';
import { DashboardView } from './components/DashboardView';
import { PackageBookingView } from './components/PackageBookingView';
import { CalculatorView } from './components/CalculatorView';
import { BookingsView } from './components/BookingsView';
import { TrackingView } from './components/TrackingView';
import { WalletView } from './components/WalletView';
import { SupportReviewsView } from './components/SupportReviewsView';
import { AiPlannerView } from './components/AiPlannerView';
import { AdminView } from './components/AdminView';
import { LegalView, type LegalTabId } from './components/LegalView';
import { ToastBanner, ToastMessage } from './components/ToastBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { ShareAppModal } from './components/ShareAppModal';

// Preferences only (never auth, wallets, or cloud bookings)
const PREFS_STORAGE_KEY = 'sk_events_ui_prefs_v1';

interface UiPrefs {
  language: LanguageCode;
  theme: 'dark' | 'light';
  role: ServiceMode;
  location: LocationState;
}

function defaultPrefs(): UiPrefs {
  const initialLoc = computeDistanceForLabel('Bikaner', null);
  return {
    language: 'hi',
    theme: 'dark',
    role: 'take',
    location: {
      label: 'Bikaner',
      coords: null,
      source: 'city',
      distanceKm: initialLoc.distanceKm,
      etaText: initialLoc.etaText,
      updatedAt: new Date().toISOString(),
    },
  };
}

function loadPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaultPrefs();
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    const base = defaultPrefs();
    return {
      language: parsed.language || base.language,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      role: parsed.role === 'give' ? 'give' : 'take',
      location: parsed.location?.label ? parsed.location : base.location,
    };
  } catch {
    return defaultPrefs();
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<UiPrefs>(loadPrefs);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    email: '',
    phone: '',
    city: 'Bikaner',
  });

  const [businessSettings, setBusinessSettings] = useState<BusinessSettings>(
    DEFAULT_BUSINESS_SETTINGS
  );
  const [walletBalance, setWalletBalance] = useState(0);
  const [customPackages, setCustomPackages] = useState<ServicePackage[]>([]);
  const [packageOverrides, setPackageOverrides] = useState<Record<string, Partial<ServicePackage>>>({});
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [trackingUnits, setTrackingUnits] = useState<TrackingUnit[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([
    {
      id: 'log-init',
      text: 'Welcome to SK Events Pariwar official cloud portal.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      category: 'system',
    },
  ]);

  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [legalTab, setLegalTab] = useState<LegalTabId>('privacy');
  const [showPublicLegal, setShowPublicLegal] = useState(false);
  const [showRoleSelector, setShowRoleSelector] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [draft, setDraft] = useState<DraftBooking | null>(null);
  const [reviewInvoiceRef, setReviewInvoiceRef] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  // Backup server passcode token kept strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const isGoogleAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser?.email?.toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase()
  );

  const t = getStrings(prefs.language);
  const govtRules = detectGovtRulesForLocation(prefs.location.label, prefs.location.coords);

  const mergedPackages = useMemo(() => {
    const base = INITIAL_PACKAGES.map((p) =>
      packageOverrides[p.id] ? { ...p, ...packageOverrides[p.id] } : p
    );
    return [...customPackages, ...base];
  }, [customPackages, packageOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota errors
    }
  }, [prefs]);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = prefs.language;
  }, [prefs.theme, prefs.language]);

  const notify = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const pushLog = useCallback((text: string, category: ActivityLog['category']) => {
    setLogs((prev) =>
      [
        {
          id: `lg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          text,
          category,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ].slice(0, 25)
    );
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Boot connection check + public real-time listeners
  useEffect(() => {
    void testConnection();
    const unsubSettings = subscribeBusinessSettings(setBusinessSettings);
    const unsubPackages = subscribeCustomPackages(setCustomPackages);
    const unsubReviews = subscribeReviews(setReviews);
    return () => {
      unsubSettings();
      unsubPackages();
      unsubReviews();
    };
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setWalletBalance(0);
        setBookings([]);
        setTrackingUnits([]);
        setComplaints([]);
        setProfile({ name: '', email: '', phone: '', city: 'Bikaner' });
        return;
      }
      setShowPublicLegal(false);
      try {
        const synced = await syncUserProfileOnLogin(
          user.uid,
          user.email || '',
          user.displayName || '',
          prefs.location.label || 'Bikaner',
          prefs.role
        );
        setProfile({
          ...synced,
          avatarUrl: user.photoURL || undefined,
        });
        pushLog(`Signed in securely as ${user.email}`, 'system');
      } catch (err) {
        console.error('Profile sync failed:', err);
        setProfile({
          name: user.displayName || (user.email || '').split('@')[0] || 'Member',
          email: user.email || '',
          phone: '',
          city: prefs.location.label || 'Bikaner',
          avatarUrl: user.photoURL || undefined,
        });
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Private cloud subscriptions scoped to verified user or Admin
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const unsubWallet = subscribeWallet(firebaseUser.uid, setWalletBalance);
    const unsubBookings = subscribeBookings(firebaseUser.uid, isGoogleAdmin, setBookings);
    const unsubTracking = subscribeTracking(firebaseUser.uid, isGoogleAdmin, setTrackingUnits);
    const unsubComplaints = subscribeComplaints(firebaseUser.uid, isGoogleAdmin, setComplaints);
    return () => {
      unsubWallet();
      unsubBookings();
      unsubTracking();
      unsubComplaints();
    };
  }, [firebaseUser, isGoogleAdmin]);

  const handleToggleTheme = () => {
    setPrefs((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const handleLanguageChange = (language: LanguageCode) => {
    setPrefs((prev) => ({ ...prev, language }));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 256, 0.78);
      setProfile((prev) => ({ ...prev, avatarUrl: dataUrl }));
      notify('success', 'Profile photo updated.');
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Failed to upload profile photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectRole = async (role: ServiceMode) => {
    setPrefs((prev) => ({ ...prev, role }));
    setShowRoleSelector(false);
    setActivePage('dashboard');
    pushLog(`Switched to ${role === 'take' ? 'Customer' : 'Partner'} mode`, 'system');
    notify('info', role === 'take' ? t.modeCustomer : t.modeProvider);
    if (firebaseUser) {
      try {
        await updateUserProfile(firebaseUser.uid, {
          name: profile.name || firebaseUser.displayName || 'Member',
          phone: profile.phone || '',
          city: prefs.location.label || 'Bikaner',
          role,
        });
      } catch {
        // non-blocking
      }
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
      setAdminToken(null);
    }
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setShowRoleSelector(false);
    setMobileMenuOpen(false);
    setActivePage('dashboard');
    notify('info', 'Signed out securely.');
  };

  const handleSetManualLocation = (label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const { distanceKm, etaText } = computeDistanceForLabel(clean, null);
    setPrefs((prev) => ({
      ...prev,
      location: {
        label: clean,
        coords: null,
        source: 'manual',
        distanceKm,
        etaText,
        updatedAt: new Date().toISOString(),
      },
    }));
    pushLog(`Location updated to ${clean} (~${distanceKm} km)`, 'location');
    notify('success', `Location set: ${clean} (~${distanceKm} km, ${etaText})`);
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      notify('error', 'GPS is not available on this device/browser.');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        };
        setPrefs((prev) => {
          const { distanceKm, etaText } = computeDistanceForLabel(prev.location.label, coords);
          return {
            ...prev,
            location: {
              label: prev.location.label || 'Live GPS',
              coords,
              source: 'gps',
              distanceKm,
              etaText,
              updatedAt: new Date().toISOString(),
            },
          };
        });
        pushLog(`GPS captured (${coords.lat}, ${coords.lng})`, 'location');
        setGpsLoading(false);
        notify('success', 'Live GPS coordinates updated.');
      },
      () => {
        setGpsLoading(false);
        notify('error', 'Location permission denied. You can pick or type a city instead.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCreateBooking = (input: {
    category: BookingRecord['category'];
    packageName: string;
    eventDate: string;
    days: number;
    spaceText: string;
    guests: number;
    originalRate: number;
    estimatedAmount: number;
    rateNote: string;
    photos: string[];
    payAdvance: boolean;
    notes: string;
  }): boolean => {
    if (!firebaseUser) {
      notify('error', 'Please sign in first.');
      return false;
    }
    const invoiceNo = `SKE-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    void createBookingDoc(
      firebaseUser.uid,
      firebaseUser.email || '',
      profile.name || firebaseUser.displayName || 'Customer',
      {
        invoiceNo,
        category: input.category,
        packageName: input.packageName,
        eventDate: input.eventDate,
        days: input.days,
        spaceText: input.spaceText,
        guests: input.guests,
        locationLabel: prefs.location.label,
        distanceKm: prefs.location.distanceKm,
        originalRate: input.originalRate,
        estimatedAmount: input.estimatedAmount,
        advanceRequired: Math.round(input.estimatedAmount * ADVANCE_RATE),
        rateNote: input.rateNote,
        paymentUtr: '',
        paymentStatus: 'unpaid',
        notes: input.notes,
        customerName: profile.name || firebaseUser.displayName || 'Customer',
        customerPhone: profile.phone || '',
      }
    )
      .then(() => {
        pushLog(`${invoiceNo}: ${input.packageName} (${formatInr(input.estimatedAmount)})`, 'booking');
        notify('success', `Booking ${invoiceNo} saved! Tap "Pay 70% Advance" to submit your UPI UTR.`);
      })
      .catch(() => {
        notify('error', 'Could not save booking to cloud. Please check connection and retry.');
      });

    setActivePage('bookings');
    return true;
  };

  const handleAddCustomPackage = (pkg: Omit<ServicePackage, 'id'>) => {
    if (!firebaseUser) return;
    void createPackageDoc(firebaseUser.uid, pkg)
      .then(() => {
        pushLog(`Package listed: ${pkg.nameEn}`, 'booking');
        notify('success', `Package "${pkg.nameEn}" published to cloud.`);
      })
      .catch(() => {
        notify('error', 'Could not publish package to cloud.');
      });
  };

  const handleUpdatePackage = (id: string, updates: Partial<ServicePackage>) => {
    setPackageOverrides((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...updates },
    }));
    notify('success', 'Rate / photo preview updated for your session.');
  };

  const handleUpdateBookingStatus = (id: string, status: BookingStatus) => {
    const target = bookings.find((b) => b.id === id);
    if (!target) return;
    if (isGoogleAdmin) {
      void adminUpdateBooking(id, { status })
        .then(() => {
          pushLog(`Booking ${target.invoiceNo} marked ${status}`, 'booking');
          notify('success', `Booking marked as ${status}.`);
        })
        .catch(() => notify('error', 'Could not update booking status.'));
    } else if (status === 'cancelled') {
      void cancelBookingByOwner(id, target.notes || '')
        .then(() => {
          pushLog(`Booking ${target.invoiceNo} cancelled`, 'booking');
          notify('info', 'Booking cancelled.');
        })
        .catch(() => notify('error', 'Unable to cancel this booking.'));
    } else {
      notify('error', 'Only Admin can change status beyond cancellation.');
    }
  };

  const handleUpdateBookingRate = (id: string, newAmount: number, rateNote: string) => {
    const target = bookings.find((b) => b.id === id);
    if (!target) return;
    void negotiateBookingRate(id, newAmount, rateNote, target.notes || '')
      .then(() => {
        pushLog(`Rate updated to ${formatInr(newAmount)}`, 'booking');
        notify('success', `Booking rate updated to ${formatInr(newAmount)}.`);
      })
      .catch(() => notify('error', 'Only pending unpaid bookings can adjust rate.'));
  };

  const handleSubmitUtr = async (id: string, utr: string, notes: string) => {
    await submitBookingUtr(id, utr, notes);
    pushLog(`UTR submitted for verification (${utr})`, 'wallet');
    notify('success', 'UTR submitted! Admin will verify and confirm your booking.');
  };

  const handleVerifyBookingPayment = async (booking: BookingRecord, approved: boolean) => {
    if (!isGoogleAdmin) {
      notify('error', 'Sign in with the Admin Google account to verify payments.');
      return;
    }
    const advAmount = booking.advanceRequired ?? Math.round(booking.estimatedAmount * ADVANCE_RATE);
    try {
      await adminUpdateBooking(booking.id, {
        paymentStatus: approved ? 'verified' : 'rejected',
        advancePaid: approved ? advAmount : 0,
        status: approved ? 'confirmed' : 'pending',
      });
      pushLog(
        approved
          ? `Verified 70% advance for ${booking.invoiceNo}`
          : `Rejected UTR for ${booking.invoiceNo}`,
        'wallet'
      );
      notify(
        approved ? 'success' : 'info',
        approved
          ? `${booking.invoiceNo} confirmed with ${formatInr(advAmount)} verified.`
          : `UTR rejected for ${booking.invoiceNo}. Customer can resubmit.`
      );
    } catch {
      notify('error', 'Failed to update payment status.');
    }
  };

  const handleDeleteBooking = (id: string) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only Admin can permanently delete booking records.');
      return;
    }
    void adminDeleteBooking(id)
      .then(() => {
        pushLog('Booking record deleted by Admin', 'booking');
        notify('info', 'Booking removed.');
      })
      .catch(() => notify('error', 'Could not delete booking.'));
  };

  const handleUpdateBookingNote = (id: string, notes: string) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only Admin can edit booking notes.');
      return;
    }
    void adminUpdateBooking(id, { notes })
      .then(() => {
        pushLog('Admin updated booking note', 'booking');
        notify('success', 'Booking note saved.');
      })
      .catch(() => notify('error', 'Could not save booking note.'));
  };

  const handleDeleteTrackingUnit = (id: string) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only Admin can remove tracking units.');
      return;
    }
    void adminDeleteTrackingUnit(id)
      .then(() => {
        pushLog('Tracking unit deleted by Admin', 'tracking');
        notify('info', 'Tracking unit removed.');
      })
      .catch(() => notify('error', 'Could not delete tracking unit.'));
  };

  const handleDeletePackage = (id: string) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only Admin can remove custom packages from Admin panel.');
      return;
    }
    void deletePackageDoc(id)
      .then(() => {
        pushLog('Custom package removed by Admin', 'booking');
        notify('info', 'Custom package removed.');
      })
      .catch(() => notify('error', 'Could not delete package.'));
  };

  const handleAddTrackingUnit = (unit: Omit<TrackingUnit, 'id' | 'updatedAt'>) => {
    if (!firebaseUser) return;
    void createTrackingDoc(firebaseUser.uid, unit)
      .then(() => {
        pushLog(`Dispatched ${unit.unitName} (${unit.vehicleNo})`, 'tracking');
        notify('success', `Tracking unit "${unit.unitName}" dispatched.`);
      })
      .catch(() => notify('error', 'Could not add tracking unit.'));
  };

  const handleUpdateTrackingStage = (id: string, stage: TrackingStage) => {
    const existing = trackingUnits.find((u) => u.id === id);
    if (!existing) return;
    void updateTrackingStageDoc(id, stage, existing.distanceKm, existing.etaText)
      .then(() => {
        pushLog(`Fleet unit moved to ${stage.replace('_', ' ')}`, 'tracking');
        notify('success', 'Fleet milestone updated.');
      })
      .catch(() => notify('error', 'Could not update tracking milestone.'));
  };

  const handleAddReview = (review: Omit<ReviewRecord, 'id' | 'createdAt'>) => {
    if (!firebaseUser) return;
    void createReviewDoc(firebaseUser.uid, {
      authorName: review.authorName,
      authorRole: review.authorRole,
      targetName: review.targetName,
      bookingRef: review.bookingRef,
      rating: review.rating,
      comment: review.comment,
    })
      .then(() => {
        pushLog(`Rated ${review.rating}/5: ${review.targetName}`, 'review');
        notify('success', 'Thank you! Your rating is live.');
      })
      .catch(() => notify('error', 'Could not post rating.'));
  };

  const handleDeleteReview = (id: string) => {
    void deleteDoc(doc(db, 'reviews', id))
      .then(() => notify('info', 'Review removed.'))
      .catch(() => notify('error', 'You can only remove your own review.'));
  };

  const handleAddComplaint = (
    complaint: Omit<ComplaintRecord, 'id' | 'ticketNo' | 'status' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!firebaseUser) return;
    const ticketNo = `CMP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`;
    void createComplaintDoc(firebaseUser.uid, firebaseUser.email || '', {
      ticketNo,
      authorName: complaint.authorName,
      bookingRef: complaint.bookingRef,
      category: complaint.category,
      priority: complaint.priority,
      description: complaint.description,
    })
      .then(() => {
        pushLog(`Complaint filed: ${ticketNo} (${complaint.category})`, 'complaint');
        notify('success', `Complaint ${ticketNo} submitted to Admin.`);
      })
      .catch(() => notify('error', 'Could not submit complaint.'));
  };

  const handleUpdateComplaint = (
    id: string,
    status: ComplaintStatus,
    adminReply: string,
    priority?: ComplaintRecord['priority']
  ) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only verified Admin can resolve complaints.');
      return;
    }
    void adminUpdateComplaint(id, status, adminReply, priority)
      .then(() => {
        pushLog(`Complaint marked ${status.replace('_', ' ')}`, 'complaint');
        notify('success', 'Complaint status & reply saved.');
      })
      .catch(() => notify('error', 'Could not update complaint.'));
  };

  const handleDeleteComplaint = (id: string) => {
    if (!isGoogleAdmin) {
      notify('error', 'Only verified Admin can delete complaints.');
      return;
    }
    void adminDeleteComplaint(id)
      .then(() => {
        pushLog('Complaint ticket removed by Admin', 'complaint');
        notify('info', 'Complaint ticket removed.');
      })
      .catch(() => notify('error', 'Could not delete complaint ticket.'));
  };

  const handleApplyDraft = (nextDraft: DraftBooking) => {
    setDraft(nextDraft);
    setActivePage(nextDraft.category);
  };

  const handleGoToReviews = (invoiceNo: string) => {
    setReviewInvoiceRef(invoiceNo);
    setActivePage('reviews');
  };

  const navItems: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'tent', label: t.navTent, icon: Tent },
    { id: 'dj', label: t.navDj, icon: Music },
    { id: 'band', label: t.navBand, icon: Music2 },
    { id: 'venue', label: t.navVenue, icon: Building2 },
    { id: 'calculator', label: t.navCalc, icon: Calculator },
    { id: 'bookings', label: t.navBookings, icon: Receipt },
    { id: 'tracking', label: t.navTracking, icon: Truck },
    { id: 'wallet', label: t.navWallet, icon: Wallet },
    { id: 'reviews', label: t.navReviews, icon: Star },
    { id: 'ai', label: t.navAi, icon: Sparkles },
    { id: 'admin', label: t.navAdmin, icon: Settings },
    { id: 'legal', label: 'Policies & Legal', icon: ShieldCheck },
  ];

  const mobileTabs: PageId[] = ['dashboard', 'tent', 'band', 'venue', 'bookings'];

  const goPage = (page: PageId) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waSupportHref = buildWhatsAppUrl(
    businessSettings.whatsappNumber,
    `Namaste ${businessSettings.businessName}`
  );

  // Clean auth boot gate to avoid login flash
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 bg-[#F8F6F1] dark:bg-[#0B0B0E] text-[#725013] dark:text-[#EED992]">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-sm font-medium">{businessSettings.businessName}</p>
      </div>
    );
  }

  if (!firebaseUser) {
    if (showPublicLegal) {
      return (
        <div className="min-h-[100dvh] bg-[#F8F6F1] dark:bg-[#0B0B0E] px-4 sm:px-6 py-8">
          <LegalView
            businessSettings={businessSettings}
            initialTab={legalTab}
            onBack={() => setShowPublicLegal(false)}
          />
          <ToastBanner toasts={toasts} onDismiss={dismissToast} />
        </div>
      );
    }

    return (
      <>
        <LoginView
          t={t}
          language={prefs.language}
          theme={prefs.theme}
          businessSettings={businessSettings}
          onLanguageChange={handleLanguageChange}
          onToggleTheme={handleToggleTheme}
          onOpenShare={() => setShareOpen(true)}
          onOpenLegal={(tab) => {
            setLegalTab(tab);
            setShowPublicLegal(true);
          }}
          onNotify={notify}
        />
        <OfflineBanner />
        <ShareAppModal open={shareOpen} onClose={() => setShareOpen(false)} onNotify={notify} />
        <ToastBanner toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  if (showRoleSelector) {
    return (
      <>
        <RoleSelector
          t={t}
          userEmail={firebaseUser.email || ''}
          currentRole={prefs.role}
          onSelect={handleSelectRole}
        />
        <ToastBanner toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-[100dvh] flex bg-[#F8F6F1] dark:bg-[#0B0B0E] text-[#171614] dark:text-[#F4F2EC]">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarUpload}
        className="hidden"
      />

      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#101014] sticky top-0 h-[100dvh]">
        <div className="h-16 px-5 flex items-center border-b border-[#E5DEC9] dark:border-white/10">
          <button
            type="button"
            onClick={() => goPage('dashboard')}
            className="font-display text-lg font-semibold text-[#725013] dark:text-[#EED992] whitespace-nowrap truncate"
          >
            {businessSettings.businessName || t.brand}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goPage(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#FCF8EB] text-[#725013] dark:bg-[#221D11] dark:text-[#F7EDCB]'
                    : 'text-[#57524A] dark:text-[#A8A398] hover:bg-[#F1ECE0] dark:hover:bg-white/5 hover:text-[#171614] dark:hover:text-[#F4F2EC]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E5DEC9] dark:border-white/10 space-y-1.5">
          <div className="px-2 py-2 flex items-center gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              title="Upload profile photo"
              className="relative w-9 h-9 rounded-full overflow-hidden border border-[#D8CEB3] dark:border-[#D5AA36]/40 bg-[#FCF8EB] dark:bg-[#221D11] flex items-center justify-center shrink-0 text-[#956D15] dark:text-[#E3C15B]"
            >
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <Camera className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] truncate">
                {profile.name || 'Member'}
              </p>
              <p className="text-[#6E675C] dark:text-[#9A958A] truncate">{firebaseUser.email}</p>
              <p className="text-[#956D15] dark:text-[#E3C15B] font-medium">
                {isGoogleAdmin ? 'Owner Admin' : prefs.role === 'take' ? t.modeCustomer : t.modeProvider}
              </p>
            </div>
          </div>

          <PWAInstallButton />
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#725013] dark:text-[#EED992] hover:bg-[#FCF8EB] dark:hover:bg-[#221D11]"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share App Link</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRoleSelector(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#57524A] dark:text-[#A8A398] hover:bg-[#F1ECE0] dark:hover:bg-white/5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.switchMode}</span>
          </button>
          {waSupportHref && (
            <a
              href={waSupportHref}
              target="_blank"
              rel="noreferrer"
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#15803d] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t.supportWhatsapp}</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 pt-safe border-b border-[#E5DEC9] dark:border-white/10 bg-[#F8F6F1]/92 dark:bg-[#0B0B0E]/92 backdrop-blur-md">
          <div className="h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-[#171614] dark:text-[#F4F2EC] min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="font-display text-base sm:text-lg font-semibold text-[#725013] dark:text-[#EED992] lg:hidden truncate whitespace-nowrap">
                {businessSettings.businessName || t.brand}
              </span>
              <span className="hidden lg:inline text-sm font-medium text-[#6E675C] dark:text-[#A39E93] whitespace-nowrap">
                {navItems.find((i) => i.id === activePage)?.label}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div className="hidden sm:block">
                <PWAInstallButton compact />
              </div>

              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#725013] dark:text-[#EED992] hover:border-[#B88C1E] min-h-[36px] whitespace-nowrap"
                aria-label="Share app link"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Share</span>
              </button>

              <label className="relative flex items-center">
                <Globe className="w-3.5 h-3.5 text-[#725013] dark:text-[#E3C15B] absolute left-2 pointer-events-none" />
                <select
                  value={prefs.language}
                  onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                  aria-label="Select Language"
                  className="pl-6 pr-1.5 sm:pl-7 sm:pr-2 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[36px] max-w-[96px] sm:max-w-none truncate"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.shortCode} · {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={handleToggleTheme}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#151419] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[36px] whitespace-nowrap"
                aria-label="Toggle theme"
              >
                {prefs.theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#E3C15B]" />
                    <span className="hidden sm:inline">{t.themeLight}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#725013]" />
                    <span className="hidden sm:inline">{t.themeDark}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-[calc(5.2rem+env(safe-area-inset-bottom,0px))] lg:pb-10">
          {activePage === 'dashboard' && (
            <DashboardView
              t={t}
              user={profile}
              role={prefs.role}
              walletBalance={walletBalance}
              location={prefs.location}
              govtRules={govtRules}
              bookings={bookings}
              trackingCount={trackingUnits.length}
              logs={logs}
              businessSettings={businessSettings}
              onNavigate={goPage}
              onSetManualLocation={handleSetManualLocation}
              onDetectGps={handleDetectGps}
              gpsLoading={gpsLoading}
              onSwitchRole={() => setShowRoleSelector(true)}
              onOpenShare={() => setShareOpen(true)}
            />
          )}

          {(activePage === 'tent' ||
            activePage === 'dj' ||
            activePage === 'band' ||
            activePage === 'venue') && (
            <PackageBookingView
              key={activePage}
              category={activePage}
              t={t}
              language={prefs.language}
              role={prefs.role}
              packages={mergedPackages}
              location={prefs.location}
              govtRules={govtRules}
              businessSettings={businessSettings}
              draft={draft}
              onClearDraft={() => setDraft(null)}
              onCreateBooking={handleCreateBooking}
              onAddCustomPackage={handleAddCustomPackage}
              onUpdatePackage={handleUpdatePackage}
              onNotify={notify}
            />
          )}

          {activePage === 'calculator' && (
            <CalculatorView
              t={t}
              location={prefs.location}
              govtRules={govtRules}
              onApplyDraft={handleApplyDraft}
              onNotify={notify}
            />
          )}

          {activePage === 'bookings' && (
            <BookingsView
              t={t}
              role={prefs.role}
              isAdmin={isGoogleAdmin}
              businessSettings={businessSettings}
              bookings={bookings}
              onUpdateStatus={handleUpdateBookingStatus}
              onUpdateRate={handleUpdateBookingRate}
              onSubmitUtr={handleSubmitUtr}
              onDeleteBooking={handleDeleteBooking}
              onGoToReviews={handleGoToReviews}
              onNotify={notify}
            />
          )}

          {activePage === 'tracking' && (
            <TrackingView
              t={t}
              location={prefs.location}
              units={trackingUnits}
              gpsLoading={gpsLoading}
              onDetectGps={handleDetectGps}
              onAddUnit={handleAddTrackingUnit}
              onUpdateStage={handleUpdateTrackingStage}
            />
          )}

          {activePage === 'wallet' && (
            <WalletView
              t={t}
              balance={walletBalance}
              bookings={bookings}
              businessSettings={businessSettings}
              onNavigate={goPage}
            />
          )}

          {activePage === 'reviews' && (
            <SupportReviewsView
              t={t}
              role={prefs.role}
              userName={profile.name}
              userEmail={firebaseUser.email || ''}
              bookings={bookings}
              reviews={reviews}
              complaints={complaints}
              defaultInvoiceRef={reviewInvoiceRef}
              onClearDefaultInvoiceRef={() => setReviewInvoiceRef('')}
              onAddReview={handleAddReview}
              onDeleteReview={handleDeleteReview}
              onAddComplaint={handleAddComplaint}
              onNotify={notify}
            />
          )}

          {activePage === 'ai' && (
            <AiPlannerView
              t={t}
              language={prefs.language}
              role={prefs.role}
              location={prefs.location}
              govtRules={govtRules}
              onApplyDraft={handleApplyDraft}
              onNotify={notify}
            />
          )}

          {activePage === 'admin' && (
            <AdminView
              t={t}
              language={prefs.language}
              isGoogleAdmin={isGoogleAdmin}
              adminEmail={firebaseUser.email || ''}
              adminToken={adminToken}
              onSetAdminToken={setAdminToken}
              businessSettings={businessSettings}
              onSaveBusinessSettings={saveBusinessSettings}
              bookings={bookings}
              complaints={complaints}
              trackingUnits={trackingUnits}
              customPackages={customPackages}
              onVerifyBookingPayment={handleVerifyBookingPayment}
              onUpdateBookingStatus={handleUpdateBookingStatus}
              onUpdateBookingNote={handleUpdateBookingNote}
              onDeleteBooking={handleDeleteBooking}
              onUpdateComplaint={handleUpdateComplaint}
              onDeleteComplaint={handleDeleteComplaint}
              onUpdateTrackingStage={handleUpdateTrackingStage}
              onDeleteTrackingUnit={handleDeleteTrackingUnit}
              onDeletePackage={handleDeletePackage}
              onNotify={notify}
            />
          )}

          {activePage === 'legal' && (
            <LegalView
              businessSettings={businessSettings}
              initialTab={legalTab}
              onBack={() => goPage('dashboard')}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-30 lg:hidden pb-safe border-t border-[#E5DEC9] dark:border-white/10 bg-[#F8F6F1]/95 dark:bg-[#0E0E12]/95 backdrop-blur-md"
      >
        <div className="h-14 grid grid-cols-5 items-center">
          {mobileTabs.map((id) => {
            const item = navItems.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goPage(id)}
                className={`flex flex-col items-center justify-center h-full gap-0.5 transition-colors ${
                  active
                    ? 'text-[#956D15] dark:text-[#E3C15B]'
                    : 'text-[#6E675C] dark:text-[#9A958A]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[10px] font-medium truncate max-w-[68px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-Over Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#FAF8F4] dark:bg-[#101014] h-full flex flex-col border-r border-[#E5DEC9] dark:border-white/10 shadow-2xl pt-safe pb-safe">
            <div className="h-14 px-4 flex items-center justify-between border-b border-[#E5DEC9] dark:border-white/10">
              <span className="font-display text-base font-semibold text-[#725013] dark:text-[#EED992] truncate">
                {businessSettings.businessName || t.brand}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-[#6E675C] dark:text-[#A39E93]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goPage(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-[#FCF8EB] text-[#725013] dark:bg-[#221D11] dark:text-[#F7EDCB]'
                        : 'text-[#57524A] dark:text-[#A8A398]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-[#E5DEC9] dark:border-white/10 space-y-1.5">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShareOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#725013] dark:text-[#EED992]"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share App Link</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowRoleSelector(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#57524A] dark:text-[#A8A398]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.switchMode}</span>
              </button>
              {waSupportHref && (
                <a
                  href={waSupportHref}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#15803d] dark:text-emerald-400"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t.supportWhatsapp}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <OfflineBanner />
      <ShareAppModal open={shareOpen} onClose={() => setShareOpen(false)} onNotify={notify} />
      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
