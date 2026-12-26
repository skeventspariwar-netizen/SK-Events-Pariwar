import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Lock,
  Unlock,
  Download,
  Shield,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Settings2,
  Search,
  Trash2,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Phone,
  Truck,
  Package,
  AlertTriangle,
  LayoutDashboard,
  Receipt,
  MessageSquareWarning,
  X,
} from 'lucide-react';
import { ADMIN_OWNER_EMAIL } from '../firebase';
import { ADVANCE_RATE, formatInr } from '../data/catalog';
import { TranslationStrings } from '../data/i18n';
import { buildUpiPayUrl, buildWhatsAppUrl } from '../services/firestoreService';
import {
  BookingRecord,
  BookingStatus,
  BusinessSettings,
  ComplaintRecord,
  ComplaintStatus,
  LanguageCode,
  PaymentStatus,
  ServicePackage,
  TrackingStage,
  TrackingUnit,
} from '../types';

interface AdminViewProps {
  t: TranslationStrings;
  language: LanguageCode;
  isGoogleAdmin: boolean;
  adminEmail: string;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  businessSettings: BusinessSettings;
  onSaveBusinessSettings: (settings: BusinessSettings) => Promise<void>;
  bookings: BookingRecord[];
  complaints: ComplaintRecord[];
  trackingUnits: TrackingUnit[];
  customPackages: ServicePackage[];
  onVerifyBookingPayment: (booking: BookingRecord, approved: boolean) => Promise<void>;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
  onUpdateBookingNote: (id: string, notes: string) => void;
  onDeleteBooking: (id: string) => void;
  onUpdateComplaint: (
    id: string,
    status: ComplaintStatus,
    adminReply: string,
    priority?: ComplaintRecord['priority']
  ) => void;
  onDeleteComplaint: (id: string) => void;
  onUpdateTrackingStage: (id: string, stage: TrackingStage) => void;
  onDeleteTrackingUnit: (id: string) => void;
  onDeletePackage: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type AdminSource = 'env' | 'claimed' | 'none';
type AdminTab = 'overview' | 'bookings' | 'complaints' | 'operations' | 'settings';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

const STAGE_OPTIONS: Array<{ value: TrackingStage; en: string; hi: string }> = [
  { value: 'packed', en: 'Packed', hi: 'पैक किया गया' },
  { value: 'dispatched', en: 'Dispatched', hi: 'रवाना' },
  { value: 'en_route', en: 'En Route', hi: 'रास्ते में' },
  { value: 'arrived', en: 'Arrived', hi: 'पहुँच गया' },
  { value: 'setup_done', en: 'Setup Done', hi: 'सेटअप पूरा' },
];

function csvCell(raw: unknown): string {
  let str = String(raw ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, rows: Array<Array<unknown>>) {
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function sanitizePhoneDigits(raw: string): string {
  return (raw || '').replace(/\D/g, '').slice(0, 15);
}

export function AdminView({
  t,
  language,
  isGoogleAdmin,
  adminEmail,
  adminToken,
  onSetAdminToken,
  businessSettings,
  onSaveBusinessSettings,
  bookings,
  complaints,
  trackingUnits,
  customPackages,
  onVerifyBookingPayment,
  onUpdateBookingStatus,
  onUpdateBookingNote,
  onDeleteBooking,
  onUpdateComplaint,
  onDeleteComplaint,
  onUpdateTrackingStage,
  onDeleteTrackingUnit,
  onDeletePackage,
  onNotify,
}: AdminViewProps) {
  const isHi = language === 'hi';
  const [checkingStatus, setCheckingStatus] = useState(!isGoogleAdmin);
  const [authSource, setAuthSource] = useState<AdminSource>('none');
  const [isPersistentPasscode, setIsPersistentPasscode] = useState(false);
  const [passcodeAuthed, setPasscodeAuthed] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [razorpayMode, setRazorpayMode] = useState<'live' | 'test' | 'unconfigured'>('unconfigured');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<BusinessSettings>(businessSettings);
  const [settingsError, setSettingsError] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // Change passcode state
  const [currentPassInput, setCurrentPassInput] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmNewPasscode, setConfirmNewPasscode] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  // Filters & expandable rows
  const [bookingQuery, setBookingQuery] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | BookingStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const [complaintQuery, setComplaintQuery] = useState('');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Inline confirmation modal (no window.confirm)
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    setSettingsDraft(businessSettings);
  }, [businessSettings]);

  const checkStatus = useCallback(async () => {
    if (isGoogleAdmin) {
      setCheckingStatus(false);
      return;
    }
    setCheckingStatus(true);
    try {
      const headers: Record<string, string> = {};
      if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
      const res = await fetch('/api/admin/status', { headers });
      const data = await res.json();
      setAuthSource(data.source || 'none');
      setIsPersistentPasscode(Boolean(data.persistent));
      setPasscodeAuthed(Boolean(data.authenticated));
      if (!data.authenticated && adminToken) {
        onSetAdminToken(null);
      }
    } catch {
      setAuthError(
        isHi
          ? 'Admin सत्यापन के लिए सर्वर से संपर्क नहीं हो पाया।'
          : 'Unable to reach server for Admin verification.'
      );
    } finally {
      setCheckingStatus(false);
    }
  }, [adminToken, isGoogleAdmin, isHi, onSetAdminToken]);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  useEffect(() => {
    fetch('/api/razorpay/config')
      .then((r) => r.json())
      .then((d: { mode?: 'live' | 'test' | 'unconfigured' }) => {
        if (d.mode) setRazorpayMode(d.mode);
      })
      .catch(() => {});
  }, []);

  const authenticated = isGoogleAdmin || passcodeAuthed;
  const canWriteCloud = isGoogleAdmin;

  const requireCloudAdmin = () => {
    if (!canWriteCloud) {
      onNotify(
        'error',
        isHi
          ? `क्लाउड बदलाव के लिए मुख्य Admin Google खाते (${ADMIN_OWNER_EMAIL}) से साइन इन करें।`
          : `Sign in with the verified owner Google account (${ADMIN_OWNER_EMAIL}) to modify cloud data.`
      );
      return false;
    }
    return true;
  };

  // --- Computed KPI Metrics ---
  const stats = useMemo(() => {
    const pendingUtr = bookings.filter((b) => b.paymentStatus === 'submitted');
    const verifiedBookings = bookings.filter(
      (b) => b.paymentStatus === 'verified' && b.status !== 'cancelled'
    );
    const activeUnpaid = bookings.filter(
      (b) => (b.paymentStatus === 'unpaid' || b.paymentStatus === 'rejected') && b.status !== 'cancelled'
    );
    const verifiedAdvanceTotal = verifiedBookings.reduce((sum, b) => sum + (b.advancePaid || 0), 0);
    const confirmedBalanceTotal = verifiedBookings.reduce(
      (sum, b) => sum + Math.max(0, b.estimatedAmount - (b.advancePaid || 0)),
      0
    );
    const unpaidPipelineTotal = activeUnpaid.reduce((sum, b) => sum + b.estimatedAmount, 0);
    const openComplaints = complaints.filter((c) => c.status !== 'resolved');
    const highPriorityComplaints = openComplaints.filter((c) => c.priority === 'high');
    const activeDispatches = trackingUnits.filter((u) => u.stage !== 'setup_done');
    const completedBookings = bookings.filter((b) => b.status === 'completed');

    return {
      totalBookings: bookings.length,
      pendingUtr,
      verifiedAdvanceTotal,
      confirmedBalanceTotal,
      unpaidPipelineTotal,
      openComplaintsCount: openComplaints.length,
      highPriorityCount: highPriorityComplaints.length,
      activeDispatchesCount: activeDispatches.length,
      completedCount: completedBookings.length,
    };
  }, [bookings, complaints, trackingUnits]);

  const filteredBookings = useMemo(() => {
    const q = bookingQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (paymentFilter !== 'all' && (b.paymentStatus || 'unpaid') !== paymentFilter) return false;
      if (!q) return true;
      return [
        b.invoiceNo,
        b.customerName,
        b.customerEmail,
        b.customerPhone,
        b.packageName,
        b.category,
        b.locationLabel,
        b.paymentUtr,
        b.notes,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [bookings, bookingQuery, bookingStatusFilter, paymentFilter]);

  const filteredComplaints = useMemo(() => {
    const q = complaintQuery.trim().toLowerCase();
    return complaints.filter((c) => {
      if (complaintStatusFilter !== 'all' && c.status !== complaintStatusFilter) return false;
      if (!q) return true;
      return [c.ticketNo, c.authorName, c.authorEmail, c.bookingRef, c.category, c.description]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [complaints, complaintQuery, complaintStatusFilter]);

  // --- Auth Handlers ---
  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 6) {
      setAuthError(
        isHi
          ? 'कम से कम 6 अक्षरों का Admin पासकोड बनाएँ।'
          : 'Please create an Admin passcode of at least 6 characters.'
      );
      return;
    }
    if (passcodeInput.trim() !== confirmPasscode.trim()) {
      setAuthError(isHi ? 'दोनों पासकोड मेल नहीं खा रहे हैं।' : 'Passcodes do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Could not complete Admin setup.');
        return;
      }
      onSetAdminToken(data.token);
      setAuthSource('claimed');
      setIsPersistentPasscode(Boolean(data.persistent));
      setPasscodeAuthed(true);
      setPasscodeInput('');
      setConfirmPasscode('');
      onNotify(
        'success',
        isHi ? 'Admin पासकोड सेट हो गया और पैनल अनलॉक हो गया।' : 'Admin passcode created and panel unlocked.'
      );
    } catch {
      setAuthError('Network error while setting up Admin passcode.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!passcodeInput.trim()) {
      setAuthError(isHi ? 'कृपया Admin पासकोड दर्ज करें।' : 'Please enter your Admin passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect Admin passcode.');
        return;
      }
      onSetAdminToken(data.token);
      setAuthSource(data.source || authSource);
      setIsPersistentPasscode((data.source || authSource) === 'env');
      setPasscodeAuthed(true);
      setPasscodeInput('');
      onNotify('success', isHi ? 'Admin पैनल अनलॉक हो गया।' : 'Admin control panel unlocked.');
    } catch {
      setAuthError('Network error during Admin sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassInput.trim()) {
      onNotify('error', isHi ? 'वर्तमान पासकोड दर्ज करें।' : 'Enter your current Admin passcode.');
      return;
    }
    if (newPasscode.trim().length < 6) {
      onNotify(
        'error',
        isHi ? 'नया पासकोड कम से कम 6 अक्षर का हो।' : 'New passcode must be at least 6 characters.'
      );
      return;
    }
    if (newPasscode.trim() !== confirmNewPasscode.trim()) {
      onNotify('error', isHi ? 'नए दोनों पासकोड समान होने चाहिए।' : 'New passcodes do not match.');
      return;
    }
    setChangingPass(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({
          currentPasscode: currentPassInput.trim(),
          newPasscode: newPasscode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401 && /session expired/i.test(data.error || '')) {
          setPasscodeAuthed(false);
          onSetAdminToken(null);
        }
        onNotify('error', data.error || 'Could not update Admin passcode.');
        return;
      }
      if (data.token) onSetAdminToken(data.token);
      setCurrentPassInput('');
      setNewPasscode('');
      setConfirmNewPasscode('');
      onNotify('success', isHi ? 'Admin पासकोड सुरक्षित रूप से बदल गया।' : 'Admin passcode updated securely.');
    } catch {
      onNotify('error', 'Network error while updating passcode.');
    } finally {
      setChangingPass(false);
    }
  };

  const handleLock = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
      });
    } catch {
      // ignore network error on lock
    }
    onSetAdminToken(null);
    setPasscodeAuthed(false);
    onNotify('info', isHi ? 'बैकअप पासकोड सत्र लॉक हो गया।' : 'Server passcode session locked.');
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError('');
    if (!requireCloudAdmin()) return;

    const cleanWa = sanitizePhoneDigits(settingsDraft.whatsappNumber);
    const cleanUpi = settingsDraft.upiId.trim();
    const cleanEmail = settingsDraft.supportEmail.trim();

    if (cleanWa && (cleanWa.length < 10 || cleanWa.length > 15)) {
      setSettingsError(
        isHi
          ? 'WhatsApp नंबर 10 से 15 अंकों का होना चाहिए (उदा. 91 के साथ 12 अंक)।'
          : 'WhatsApp number must be 10 to 15 digits (e.g., include country code 91).'
      );
      return;
    }
    if (cleanUpi && (!cleanUpi.includes('@') || cleanUpi.length < 5 || /\s/.test(cleanUpi))) {
      setSettingsError(
        isHi
          ? 'सही UPI ID दर्ज करें (जैसे name@okaxis — बिना स्पेस के)।'
          : 'Enter a valid UPI ID (e.g., name@okaxis with no spaces).'
      );
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSettingsError(isHi ? 'सही सपोर्ट ईमेल दर्ज करें।' : 'Enter a valid support email address.');
      return;
    }

    setSavingSettings(true);
    try {
      await onSaveBusinessSettings({
        businessName: settingsDraft.businessName.trim() || 'SK Events Pariwar',
        whatsappNumber: cleanWa,
        upiId: cleanUpi,
        upiPayeeName:
          settingsDraft.upiPayeeName.trim() || settingsDraft.businessName.trim() || 'SK Events Pariwar',
        supportEmail: cleanEmail,
        hubCity: settingsDraft.hubCity.trim() || 'Bikaner, Rajasthan',
      });
      onNotify(
        'success',
        isHi
          ? 'व्यापार व UPI सेटिंग्स क्लाउड में सेव हो गईं।'
          : 'Business settings & UPI details saved to cloud.'
      );
    } catch (err: unknown) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Only the verified Admin Google account can save cloud settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExportBookingsCsv = () => {
    const header = [
      'Invoice',
      'CustomerName',
      'CustomerEmail',
      'CustomerPhone',
      'Category',
      'Package',
      'EventDate',
      'Days',
      'Guests',
      'City',
      'TotalINR',
      'AdvanceRequiredINR',
      'AdvancePaidINR',
      'PaymentStatus',
      'UTR',
      'Status',
      'RateNote',
      'Notes',
    ];
    const rows = bookings.map((b) => [
      b.invoiceNo,
      b.customerName || '',
      b.customerEmail || '',
      b.customerPhone || '',
      b.category,
      b.packageName,
      b.eventDate,
      b.days,
      b.guests,
      b.locationLabel,
      b.estimatedAmount,
      b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE),
      b.advancePaid,
      b.paymentStatus || 'unpaid',
      b.paymentUtr || '',
      b.status,
      b.rateNote || '',
      b.notes || '',
    ]);
    downloadCsv(`sk-events-bookings-${new Date().toISOString().split('T')[0]}.csv`, [header, ...rows]);
    onNotify('success', isHi ? 'बुकिंग CSV डाउनलोड हो गई।' : 'Bookings exported as CSV.');
  };

  const handleExportComplaintsCsv = () => {
    const header = [
      'TicketNo',
      'AuthorName',
      'AuthorEmail',
      'BookingRef',
      'Category',
      'Priority',
      'Status',
      'Description',
      'AdminReply',
    ];
    const rows = complaints.map((c) => [
      c.ticketNo,
      c.authorName,
      c.authorEmail,
      c.bookingRef,
      c.category,
      c.priority,
      c.status,
      c.description,
      c.adminReply || '',
    ]);
    downloadCsv(`sk-events-complaints-${new Date().toISOString().split('T')[0]}.csv`, [header, ...rows]);
    onNotify('success', isHi ? 'शिकायत CSV डाउनलोड हो गई।' : 'Complaints exported as CSV.');
  };

  const executeConfirm = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  const previewUpiUrl = buildUpiPayUrl(settingsDraft, 1000, 'PREVIEW');
  const previewWaUrl = buildWhatsAppUrl(
    settingsDraft.whatsappNumber,
    `Namaste ${settingsDraft.businessName || 'SK Events Pariwar'}`
  );

  if (checkingStatus) {
    return (
      <div className="max-w-md mx-auto py-16 flex items-center justify-center gap-2 text-sm text-[#6E675C] dark:text-[#A39E93]">
        <Loader2 className="w-4 h-4 animate-spin text-[#B88C1E]" />
        <span>{isHi ? 'Admin सुरक्षा जाँची जा रही है...' : 'Verifying Admin security status...'}</span>
      </div>
    );
  }

  if (!authenticated) {
    const isSetup = authSource === 'none';

    return (
      <div className="max-w-md mx-auto py-8">
        <form
          onSubmit={isSetup ? handleSetup : handleLogin}
          className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-6 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] flex items-center justify-center text-[#956D15] dark:text-[#E3C15B]">
              {isSetup ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <h1 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {isSetup ? (isHi ? 'पहली बार Admin सेटअप' : 'First-Run Admin Setup') : t.adminTitle}
              </h1>
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                {isHi
                  ? 'मुख्य Admin Google खाते या सर्वर पासकोड से अनलॉक करें।'
                  : 'Sign in with verified owner Google account or use server passcode.'}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3.5 py-2.5 text-xs text-[#57524A] dark:text-[#C5C0B5] space-y-1">
            <p className="font-semibold text-[#725013] dark:text-[#EED992]">
              {isHi ? 'अधिकृत Admin एक्सेस:' : 'Authorized Admin Access:'}
            </p>
            <p>
              {isHi ? 'वर्तमान खाता: ' : 'Signed in as: '}
              <code className="font-mono break-all">{adminEmail || 'Guest'}</code>
            </p>
            <p>
              {isHi
                ? `पूर्ण क्लाउड अधिकार के लिए ${ADMIN_OWNER_EMAIL} से Google लॉगिन करें।`
                : `Use ${ADMIN_OWNER_EMAIL} Google sign-in for full cloud write access.`}
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="password"
              maxLength={64}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={
                isSetup
                  ? isHi
                    ? 'नया Admin पासकोड (कम से कम 6 अक्षर)'
                    : 'New Admin passcode (min 6 chars)'
                  : isHi
                    ? 'Admin पासकोड दर्ज करें'
                    : 'Enter Admin passcode'
              }
              className="w-full px-4 py-3 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[48px]"
              autoFocus
            />
            {isSetup && (
              <input
                type="password"
                maxLength={64}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder={isHi ? 'Admin पासकोड दोबारा लिखें' : 'Confirm Admin passcode'}
                className="w-full px-4 py-3 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[48px]"
              />
            )}
          </div>

          {authError && (
            <p className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-500/30 rounded-lg px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-3 min-h-[46px] disabled:opacity-60"
          >
            {authSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Unlock className="w-4 h-4" />
            )}
            <span>{isSetup ? (isHi ? 'पासकोड सेट करें व अनलॉक करें' : 'Set Passcode & Unlock') : t.unlockAdmin}</span>
          </button>
        </form>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    {
      id: 'overview',
      label: isHi ? 'सारांश व UTR' : 'Overview & UTR',
      icon: LayoutDashboard,
      count: stats.pendingUtr.length || undefined,
    },
    {
      id: 'bookings',
      label: isHi ? 'बुकिंग' : 'Bookings',
      icon: Receipt,
      count: stats.totalBookings || undefined,
    },
    {
      id: 'complaints',
      label: isHi ? 'शिकायतें' : 'Complaints',
      icon: MessageSquareWarning,
      count: stats.openComplaintsCount || undefined,
    },
    {
      id: 'operations',
      label: isHi ? 'ट्रैकिंग व पैकेज' : 'Fleet & Packages',
      icon: Truck,
      count: stats.activeDispatchesCount + customPackages.length || undefined,
    },
    {
      id: 'settings',
      label: isHi ? 'सेटिंग्स व सुरक्षा' : 'Settings & Security',
      icon: Settings2,
    },
  ];

  const totalFinancialBase = Math.max(
    1,
    stats.verifiedAdvanceTotal + stats.confirmedBalanceTotal + stats.unpaidPipelineTotal
  );
  const advPct = Math.round((stats.verifiedAdvanceTotal / totalFinancialBase) * 100);
  const balPct = Math.round((stats.confirmedBalanceTotal / totalFinancialBase) * 100);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.adminTitle}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
            {isHi
              ? '70% एडवांस UTR सत्यापन, बुकिंग प्रबंधन, शिकायत समाधान, डिस्पैच ट्रैकिंग व UPI सेटिंग्स।'
              : '70% advance UTR verification, booking operations, complaints, dispatch fleet, and UPI settings.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportBookingsCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isHi ? 'बुकिंग CSV' : 'Bookings CSV'}</span>
          </button>
          {!isGoogleAdmin && (
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#6E675C] dark:text-[#A39E93] hover:border-red-500/40 hover:text-red-700 dark:hover:text-red-400 min-h-[40px]"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isHi ? 'लॉक करें' : 'Lock'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Honest banner when unlocked via backup passcode without owner Google login */}
      {!canWriteCloud && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/25 px-4 py-3 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
          <div className="space-y-0.5 leading-relaxed">
            <p className="font-semibold">
              {isHi
                ? 'सीमित व्यू मोड (पासकोड सत्र)'
                : 'Read-Only Cloud Mode (Passcode Session)'}
            </p>
            <p>
              {isHi
                ? `क्लाउड डेटाबेस सुरक्षा नियमों के अनुसार UTR सत्यापन, UPI सेटिंग्स सेव करना, बुकिंग/शिकायत बदलना या डिलीट करना केवल मुख्य Admin Google खाते (${ADMIN_OWNER_EMAIL}) से लॉगिन करने पर होता है।`
                : `Cloud security rules allow writes (UTR verification, UPI settings, booking/complaint edits, deletes) only when signed in with the verified owner Google account (${ADMIN_OWNER_EMAIL}).`}
            </p>
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-3.5">
          <p className="text-[11px] font-medium text-[#6E675C] dark:text-[#A39E93]">
            {isHi ? 'कुल बुकिंग' : 'Total Bookings'}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {stats.totalBookings}
          </p>
          <p className="text-[10px] text-[#8E8779] dark:text-[#8E897E] mt-0.5">
            {stats.completedCount} {isHi ? 'पूर्ण' : 'completed'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`text-left rounded-xl border p-3.5 transition-colors ${
            stats.pendingUtr.length > 0
              ? 'border-[#D5AA36]/60 bg-[#FCF8EB] dark:bg-[#1E1A0F]'
              : 'border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318]'
          }`}
        >
          <p className="text-[11px] font-medium text-[#725013] dark:text-[#EED992]">
            {isHi ? 'लंबित UTR' : 'Pending UTR'}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#725013] dark:text-[#F7EDCB]">
            {stats.pendingUtr.length}
          </p>
          <p className="text-[10px] text-[#8E7640] dark:text-[#C5B076] mt-0.5">
            {isHi ? 'सत्यापन बाकी' : 'needs review'}
          </p>
        </button>

        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-3.5">
          <p className="text-[11px] font-medium text-[#6E675C] dark:text-[#A39E93]">
            {isHi ? 'सत्यापित 70% प्राप्त' : '70% Verified'}
          </p>
          <p className="mt-1 text-lg sm:text-xl font-semibold font-mono text-emerald-700 dark:text-emerald-400 truncate">
            {formatInr(stats.verifiedAdvanceTotal)}
          </p>
          <p className="text-[10px] text-[#8E8779] dark:text-[#8E897E] mt-0.5">
            {isHi ? 'एडवांस जमा' : 'advance collected'}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-3.5">
          <p className="text-[11px] font-medium text-[#6E675C] dark:text-[#A39E93]">
            {isHi ? 'बाकी 30% बैलेंस' : '30% Balance Due'}
          </p>
          <p className="mt-1 text-lg sm:text-xl font-semibold font-mono text-[#956D15] dark:text-[#E3C15B] truncate">
            {formatInr(stats.confirmedBalanceTotal)}
          </p>
          <p className="text-[10px] text-[#8E8779] dark:text-[#8E897E] mt-0.5">
            {isHi ? 'कन्फर्म बुकिंग पर' : 'on confirmed jobs'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('complaints')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-3.5 hover:border-[#B88C1E] transition-colors"
        >
          <p className="text-[11px] font-medium text-[#6E675C] dark:text-[#A39E93]">
            {isHi ? 'खुली शिकायतें' : 'Open Complaints'}
          </p>
          <p
            className={`mt-1 text-xl font-semibold ${
              stats.highPriorityCount > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-[#171614] dark:text-[#F4F2EC]'
            }`}
          >
            {stats.openComplaintsCount}
          </p>
          <p className="text-[10px] text-[#8E8779] dark:text-[#8E897E] mt-0.5">
            {stats.highPriorityCount} {isHi ? 'उच्च प्राथमिकता' : 'high priority'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('operations')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-3.5 hover:border-[#B88C1E] transition-colors"
        >
          <p className="text-[11px] font-medium text-[#6E675C] dark:text-[#A39E93]">
            {isHi ? 'सक्रिय डिस्पैच' : 'Active Fleet'}
          </p>
          <p className="mt-1 text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {stats.activeDispatchesCount}
          </p>
          <p className="text-[10px] text-[#8E8779] dark:text-[#8E897E] mt-0.5">
            {customPackages.length} {isHi ? 'कस्टम पैकेज' : 'custom pkgs'}
          </p>
        </button>
      </div>

      {/* Underline Tab Navigation */}
      <div className="border-b border-[#E5DEC9] dark:border-white/10 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap min-h-[42px] ${
                  active
                    ? 'border-[#B88C1E] dark:border-[#D5AA36] text-[#725013] dark:text-[#F7EDCB]'
                    : 'border-transparent text-[#6E675C] dark:text-[#A39E93] hover:text-[#171614] dark:hover:text-[#F4F2EC]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#F1ECE0] dark:bg-white/10 text-[#725013] dark:text-[#EED992]">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: Overview & UTR Queue */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* Revenue Breakdown Bar */}
          <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {isHi ? 'राजस्व व एडवांस स्थिति' : 'Revenue & Advance Overview'}
              </h2>
              <span className="text-xs font-mono text-[#6E675C] dark:text-[#A39E93]">
                {isHi ? 'अपेक्षित अनपेड: ' : 'Unpaid Pipeline: '}
                {formatInr(stats.unpaidPipelineTotal)}
              </span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden bg-[#EEE8D8] dark:bg-white/10 flex">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                style={{ width: `${advPct}%` }}
                title={`Verified Advance: ${formatInr(stats.verifiedAdvanceTotal)}`}
              />
              <div
                className="h-full bg-[#D5AA36] transition-all"
                style={{ width: `${balPct}%` }}
                title={`Confirmed Remaining Balance: ${formatInr(stats.confirmedBalanceTotal)}`}
              />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#57524A] dark:text-[#B3AFA5]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
                {isHi ? 'जमा एडवांस:' : 'Advance Paid:'}{' '}
                <strong className="font-mono">{formatInr(stats.verifiedAdvanceTotal)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D5AA36]" />
                {isHi ? 'बाकी 30%:' : '30% Balance:'}{' '}
                <strong className="font-mono">{formatInr(stats.confirmedBalanceTotal)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D8CEB3] dark:bg-white/20" />
                {isHi ? 'असत्यापित / अनपेड:' : 'Unpaid:'}{' '}
                <strong className="font-mono">{formatInr(stats.unpaidPipelineTotal)}</strong>
              </span>
            </div>
          </div>

          {/* Pending 70% Advance UTR Verification Queue */}
          <div className="rounded-xl border border-[#D5AA36]/45 bg-[#FCF8EB] dark:bg-[#19160E] p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#725013] dark:text-[#F7EDCB]">
              {isHi
                ? `70% एडवांस UTR सत्यापन कतार (${stats.pendingUtr.length})`
                : `70% Advance UTR Verification Queue (${stats.pendingUtr.length})`}
            </h2>

            {stats.pendingUtr.length === 0 ? (
              <p className="text-xs text-[#6E675C] dark:text-[#B3AFA5]">
                {isHi
                  ? 'अभी कोई भी UTR सत्यापन के लिए लंबित नहीं है।'
                  : 'No pending UTR references waiting for verification.'}
              </p>
            ) : (
              <div className="space-y-3">
                {stats.pendingUtr.map((b) => {
                  const adv = b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE);
                  const custWa = buildWhatsAppUrl(
                    b.customerPhone,
                    `Namaste ${b.customerName || 'Ji'}, regarding booking ${b.invoiceNo} (${b.packageName}) — 70% advance ${formatInr(adv)}.`
                  );
                  return (
                    <div
                      key={b.id}
                      className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 text-xs min-w-0">
                          <p className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC]">
                            <span className="font-mono text-[#725013] dark:text-[#E3C15B]">
                              {b.invoiceNo}
                            </span>{' '}
                            · {b.packageName}
                          </p>
                          <p className="text-[#57524A] dark:text-[#B3AFA5]">
                            {b.customerName || 'Customer'} ({b.customerEmail})
                            {b.customerPhone ? ` · ${b.customerPhone}` : ''}
                          </p>
                          <p className="text-[#6E675C] dark:text-[#A39E93]">
                            {b.eventDate} · {b.days}d · {b.guests} {isHi ? 'मेहमान' : 'guests'} · {b.locationLabel}
                          </p>
                          <p className="font-mono font-semibold text-[#725013] dark:text-[#E3C15B]">
                            UTR: {b.paymentUtr} · 70% Adv: {formatInr(adv)} / {formatInr(b.estimatedAmount)}
                          </p>
                          {b.notes && (
                            <p className="text-[11px] text-[#57524A] dark:text-[#C5C0B5] bg-[#FAF8F4] dark:bg-[#1B1A20] border border-[#EEE8D8] dark:border-white/10 rounded px-2.5 py-1.5 whitespace-pre-wrap">
                              {b.notes}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {custWa && (
                            <a
                              href={custWa}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-emerald-600/35 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 min-h-[38px]"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={!canWriteCloud}
                            onClick={() => {
                              if (!requireCloudAdmin()) return;
                              void onVerifyBookingPayment(b, true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white min-h-[38px] disabled:opacity-45"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{isHi ? 'सत्यापित व कन्फर्म' : 'Verify & Confirm'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={!canWriteCloud}
                            onClick={() => {
                              if (!requireCloudAdmin()) return;
                              setConfirmState({
                                title: isHi ? 'UTR अस्वीकार करें?' : 'Reject UTR Payment?',
                                message: isHi
                                  ? `${b.invoiceNo} का UTR (${b.paymentUtr}) अस्वीकार कर दें? ग्राहक नया UTR फिर से जमा कर सकेगा।`
                                  : `Reject UTR (${b.paymentUtr}) for ${b.invoiceNo}? The customer will be able to resubmit.`,
                                confirmLabel: isHi ? 'हाँ, अस्वीकार करें' : 'Reject UTR',
                                danger: true,
                                onConfirm: () => onVerifyBookingPayment(b, false),
                              });
                            }}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[38px] disabled:opacity-45"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{isHi ? 'अस्वीकार' : 'Reject'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Priority Complaints Snapshot */}
          {stats.openComplaintsCount > 0 && (
            <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#171614] dark:text-[#F4F2EC]">
                  {isHi ? 'तुरंत ध्यान देने योग्य शिकायतें' : 'Active Complaints Snapshot'}
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('complaints')}
                  className="text-xs font-semibold text-[#956D15] dark:text-[#E3C15B] hover:underline"
                >
                  {isHi ? 'सभी देखें →' : 'View all →'}
                </button>
              </div>
              <div className="space-y-2">
                {complaints
                  .filter((c) => c.status !== 'resolved')
                  .slice(0, 3)
                  .map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#171614] dark:text-[#F4F2EC] truncate">
                          <span className="font-mono font-semibold">{c.ticketNo}</span> · {c.category}
                          {c.priority === 'high' && (
                            <span className="ml-2 text-[10px] font-bold uppercase text-red-700 dark:text-red-400">
                              HIGH
                            </span>
                          )}
                        </p>
                        <p className="text-[#6E675C] dark:text-[#A39E93] truncate">{c.description}</p>
                      </div>
                      <span className="uppercase text-[10px] font-semibold text-[#725013] dark:text-[#EED992] shrink-0">
                        {c.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Bookings Management */}
      {activeTab === 'bookings' && (
        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E8779] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                placeholder={
                  isHi
                    ? 'इनवॉइस, नाम, फ़ोन, शहर, पैकेज या UTR खोजें...'
                    : 'Search invoice, customer, phone, city, package, or UTR...'
                }
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[40px]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value as 'all' | BookingStatus)}
                aria-label="Filter by booking status"
                className="px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[40px]"
              >
                <option value="all">{isHi ? 'सभी स्टेटस' : 'All Statuses'}</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="dispatched">Dispatched</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)}
                aria-label="Filter by payment status"
                className="px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[40px]"
              >
                <option value="all">{isHi ? 'सभी पेमेंट' : 'All Payments'}</option>
                <option value="unpaid">Unpaid</option>
                <option value="submitted">UTR Submitted</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
            {isHi
              ? `दिख रही हैं: ${filteredBookings.length} / ${bookings.length} बुकिंग`
              : `Showing ${filteredBookings.length} of ${bookings.length} bookings`}
          </p>

          {filteredBookings.length === 0 ? (
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] py-6 text-center">
              {isHi ? 'कोई मेल खाने वाली बुकिंग नहीं मिली।' : 'No matching bookings found.'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((b) => {
                const expanded = expandedBookingId === b.id;
                const advReq = b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE);
                const phoneDigits = sanitizePhoneDigits(b.customerPhone);
                const waUrl = buildWhatsAppUrl(
                  phoneDigits,
                  `Namaste ${b.customerName || 'Ji'}, ${businessSettings.businessName} booking ${b.invoiceNo} (${b.packageName}) on ${b.eventDate}.`
                );
                const noteValue = noteDrafts[b.id] ?? b.notes ?? '';
                return (
                  <div
                    key={b.id}
                    className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] overflow-hidden"
                  >
                    <div className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-0.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#725013] dark:text-[#E3C15B]">
                            {b.invoiceNo}
                          </span>
                          <span className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                            {b.packageName}
                          </span>
                          <span className="uppercase text-[10px] font-semibold text-[#6E675C] dark:text-[#A39E93]">
                            {b.category}
                          </span>
                        </div>
                        <p className="text-[#57524A] dark:text-[#B3AFA5]">
                          {b.customerName || b.customerEmail} · {b.eventDate} ({b.days}d) · {b.locationLabel}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono">
                          <span className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                            {formatInr(b.estimatedAmount)}
                          </span>
                          <span className="text-[#6E675C] dark:text-[#A39E93]">
                            70%: {formatInr(advReq)} | Paid: {formatInr(b.advancePaid)}
                          </span>
                          <span
                            className={`capitalize font-semibold ${
                              b.paymentStatus === 'verified'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : b.paymentStatus === 'submitted'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : b.paymentStatus === 'rejected'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-[#6E675C] dark:text-[#A39E93]'
                            }`}
                          >
                            {b.paymentStatus || 'unpaid'}
                          </span>
                          {b.paymentUtr && (
                            <span className="text-[#725013] dark:text-[#E3C15B]">UTR: {b.paymentUtr}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={b.status}
                          disabled={!canWriteCloud}
                          onChange={(e) => {
                            if (!requireCloudAdmin()) return;
                            onUpdateBookingStatus(b.id, e.target.value as BookingStatus);
                          }}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] min-h-[36px] disabled:opacity-50"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => setExpandedBookingId(expanded ? null : b.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] min-h-[36px]"
                        >
                          <span>{isHi ? 'विवरण' : 'Details'}</span>
                          {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={!canWriteCloud}
                          onClick={() => {
                            if (!requireCloudAdmin()) return;
                            setConfirmState({
                              title: isHi ? 'बुकिंग हटाएँ?' : 'Delete Booking?',
                              message: isHi
                                ? `क्या आप ${b.invoiceNo} (${b.packageName}) को स्थायी रूप से हटाना चाहते हैं?`
                                : `Permanently delete booking ${b.invoiceNo} (${b.packageName})? This cannot be undone.`,
                              confirmLabel: isHi ? 'स्थायी हटाएँ' : 'Delete',
                              danger: true,
                              onConfirm: () => onDeleteBooking(b.id),
                            });
                          }}
                          aria-label={`Delete ${b.invoiceNo}`}
                          className="p-2 rounded-lg border border-red-500/35 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[36px] min-w-[36px] flex items-center justify-center disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="border-t border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          <div>
                            <p className="text-[#8E8779] dark:text-[#8E897E]">
                              {isHi ? 'ग्राहक संपर्क' : 'Customer Contact'}
                            </p>
                            <p className="font-medium text-[#171614] dark:text-[#F4F2EC]">
                              {b.customerName || '—'}
                            </p>
                            <p className="text-[#6E675C] dark:text-[#A39E93] break-all">
                              {b.customerEmail || '—'}
                            </p>
                            {phoneDigits && (
                              <div className="mt-1.5 flex flex-wrap gap-2">
                                <a
                                  href={`tel:${phoneDigits}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D8CEB3] dark:border-white/15 font-mono text-[11px]"
                                >
                                  <Phone className="w-3 h-3" />
                                  {phoneDigits}
                                </a>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-600/35 text-emerald-700 dark:text-emerald-400 text-[11px]"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                    WhatsApp
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="text-[#8E8779] dark:text-[#8E897E]">
                              {isHi ? 'इवेंट विवरण' : 'Event Details'}
                            </p>
                            <p>
                              {b.guests} {isHi ? 'मेहमान' : 'guests'} · {b.spaceText || '1 space'}
                            </p>
                            <p className="text-[#6E675C] dark:text-[#A39E93]">
                              {b.locationLabel} (~{b.distanceKm} km)
                            </p>
                            {b.rateNote && (
                              <p className="text-[#956D15] dark:text-[#E3C15B] mt-0.5">{b.rateNote}</p>
                            )}
                          </div>
                          <div>
                            <p className="text-[#8E8779] dark:text-[#8E897E]">
                              {isHi ? 'भुगतान नियंत्रण' : 'Payment Control'}
                            </p>
                            <p className="font-mono">
                              Orig: {formatInr(b.originalRate ?? b.estimatedAmount)} · Final: {formatInr(b.estimatedAmount)}
                            </p>
                            {b.paymentStatus === 'submitted' && (
                              <div className="mt-1.5 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  disabled={!canWriteCloud}
                                  onClick={() => void onVerifyBookingPayment(b, true)}
                                  className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold disabled:opacity-45"
                                >
                                  {isHi ? 'UTR सत्यापित करें' : 'Verify UTR'}
                                </button>
                                <button
                                  type="button"
                                  disabled={!canWriteCloud}
                                  onClick={() => void onVerifyBookingPayment(b, false)}
                                  className="px-2.5 py-1 rounded border border-red-500/40 text-red-700 dark:text-red-400 text-[11px] font-semibold disabled:opacity-45"
                                >
                                  {isHi ? 'अस्वीकार' : 'Reject'}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-[#EEE8D8] dark:border-white/10">
                          <label className="block font-medium text-[#57524A] dark:text-[#B3AFA5]">
                            {isHi
                              ? 'बुकिंग नोट्स / बैंड बाजा लाइनअप / Admin टिप्पणी'
                              : 'Booking Notes / Band Baja Lineup / Admin Note'}
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <textarea
                              rows={2}
                              maxLength={500}
                              value={noteValue}
                              onChange={(e) =>
                                setNoteDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))
                              }
                              className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                            />
                            <button
                              type="button"
                              disabled={!canWriteCloud}
                              onClick={() => {
                                if (!requireCloudAdmin()) return;
                                onUpdateBookingNote(b.id, noteValue.trim());
                              }}
                              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C] self-start sm:self-end min-h-[38px] disabled:opacity-45"
                            >
                              {isHi ? 'नोट सेव करें' : 'Save Note'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Complaints Queue */}
      {activeTab === 'complaints' && (
        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
              {isHi
                ? `शिकायत समाधान कतार (${filteredComplaints.length})`
                : `Complaints Queue (${filteredComplaints.length})`}
            </h2>
            <button
              type="button"
              onClick={handleExportComplaintsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 hover:border-[#B88C1E] min-h-[36px]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isHi ? 'शिकायत CSV' : 'Export CSV'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8E8779] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={complaintQuery}
                onChange={(e) => setComplaintQuery(e.target.value)}
                placeholder={isHi ? 'टिकट, नाम, बुकिंग रेफ़ या विवरण खोजें...' : 'Search ticket, author, booking ref, or text...'}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[40px]"
              />
            </div>
            <select
              value={complaintStatusFilter}
              onChange={(e) => setComplaintStatusFilter(e.target.value as 'all' | ComplaintStatus)}
              className="px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] min-h-[40px]"
            >
              <option value="all">{isHi ? 'सभी स्टेटस' : 'All Statuses'}</option>
              <option value="open">Open</option>
              <option value="in_review">In Review</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {filteredComplaints.length === 0 ? (
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] py-6 text-center">
              {isHi ? 'कोई शिकायत नहीं मिली।' : 'No matching complaints found.'}
            </p>
          ) : (
            <div className="space-y-3">
              {filteredComplaints.map((c) => {
                const draftText = replyDrafts[c.id] ?? c.adminReply ?? '';
                return (
                  <div
                    key={c.id}
                    className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-mono font-semibold text-[#171614] dark:text-[#F4F2EC]">
                          {c.ticketNo} · {c.category}
                          {c.bookingRef ? ` (${c.bookingRef})` : ''}
                        </p>
                        <p className="text-[#6E675C] dark:text-[#A39E93]">
                          {c.authorName || 'Customer'} ({c.authorEmail})
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={c.priority}
                          disabled={!canWriteCloud}
                          onChange={(e) => {
                            if (!requireCloudAdmin()) return;
                            onUpdateComplaint(
                              c.id,
                              c.status,
                              draftText.trim(),
                              e.target.value as ComplaintRecord['priority']
                            );
                          }}
                          className={`px-2 py-1 text-xs rounded border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] font-medium ${
                            c.priority === 'high' ? 'text-red-700 dark:text-red-400' : ''
                          }`}
                        >
                          <option value="normal">{isHi ? 'सामान्य' : 'Normal'}</option>
                          <option value="high">{isHi ? 'उच्च (High)' : 'High Priority'}</option>
                        </select>
                        <select
                          value={c.status}
                          disabled={!canWriteCloud}
                          onChange={(e) => {
                            if (!requireCloudAdmin()) return;
                            onUpdateComplaint(
                              c.id,
                              e.target.value as ComplaintStatus,
                              draftText.trim(),
                              c.priority
                            );
                          }}
                          className="px-2 py-1 text-xs rounded border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318]"
                        >
                          <option value="open">Open</option>
                          <option value="in_review">In Review</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        <button
                          type="button"
                          disabled={!canWriteCloud}
                          onClick={() => {
                            if (!requireCloudAdmin()) return;
                            setConfirmState({
                              title: isHi ? 'शिकायत टिकट हटाएँ?' : 'Delete Complaint Ticket?',
                              message: isHi
                                ? `क्या आप टिकट ${c.ticketNo} को हटाना चाहते हैं?`
                                : `Permanently delete complaint ${c.ticketNo}?`,
                              confirmLabel: isHi ? 'हटाएँ' : 'Delete',
                              danger: true,
                              onConfirm: () => onDeleteComplaint(c.id),
                            });
                          }}
                          aria-label={`Delete ${c.ticketNo}`}
                          className="p-1.5 rounded border border-red-500/35 text-red-700 dark:text-red-400 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#3C3832] dark:text-[#D5D1C8] leading-relaxed">
                      {c.description}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={500}
                        value={draftText}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder={
                          isHi ? 'Admin का जवाब / समाधान लिखें...' : 'Write admin reply / resolution update...'
                        }
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318]"
                      />
                      <button
                        type="button"
                        disabled={!canWriteCloud}
                        onClick={() => {
                          if (!requireCloudAdmin()) return;
                          onUpdateComplaint(
                            c.id,
                            c.status === 'open' ? 'in_review' : c.status,
                            draftText.trim(),
                            c.priority
                          );
                        }}
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992] min-h-[36px] disabled:opacity-45"
                      >
                        {isHi ? 'जवाब सेव करें' : 'Save Reply'}
                      </button>
                      {c.status !== 'resolved' && (
                        <button
                          type="button"
                          disabled={!canWriteCloud}
                          onClick={() => {
                            if (!requireCloudAdmin()) return;
                            onUpdateComplaint(c.id, 'resolved', draftText.trim(), c.priority);
                          }}
                          className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white min-h-[36px] disabled:opacity-45"
                        >
                          {isHi ? 'हल चिह्नित करें' : 'Mark Resolved'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Fleet Tracking & Custom Packages */}
      {activeTab === 'operations' && (
        <div className="space-y-5">
          {/* Dispatch Tracking Units */}
          <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
              <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {isHi
                  ? `डिस्पैच व ट्रैकिंग यूनिट (${trackingUnits.length})`
                  : `Dispatch Tracking Units (${trackingUnits.length})`}
              </h2>
            </div>

            {trackingUnits.length === 0 ? (
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                {isHi
                  ? 'अभी कोई ट्रैकिंग यूनिट नहीं जोड़ी गई है।'
                  : 'No dispatch tracking units recorded yet.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {trackingUnits.map((u) => {
                  const driverDigits = sanitizePhoneDigits(u.driverPhone);
                  const driverWa = buildWhatsAppUrl(
                    driverDigits,
                    `SK Events dispatch update needed for ${u.unitName} (${u.vehicleNo}).`
                  );
                  return (
                    <div
                      key={u.id}
                      className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                          {u.unitName}{' '}
                          <span className="font-mono font-normal text-[#6E675C] dark:text-[#A39E93]">
                            ({u.vehicleNo})
                          </span>
                        </p>
                        <p className="text-[#57524A] dark:text-[#B3AFA5]">
                          {u.driverName} · {u.locationLabel} · {u.distanceKm} km ({u.etaText})
                          {u.bookingRef ? ` · Ref: ${u.bookingRef}` : ''}
                        </p>
                        {driverDigits && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <a
                              href={`tel:${driverDigits}`}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#D8CEB3] dark:border-white/15 font-mono text-[11px]"
                            >
                              <Phone className="w-3 h-3" />
                              {driverDigits}
                            </a>
                            {driverWa && (
                              <a
                                href={driverWa}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-600/35 text-emerald-700 dark:text-emerald-400 text-[11px]"
                              >
                                <MessageCircle className="w-3 h-3" />
                                WhatsApp
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={u.stage}
                          disabled={!canWriteCloud}
                          onChange={(e) => {
                            if (!requireCloudAdmin()) return;
                            onUpdateTrackingStage(u.id, e.target.value as TrackingStage);
                          }}
                          className="px-2.5 py-1.5 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] min-h-[36px]"
                        >
                          {STAGE_OPTIONS.map((st) => (
                            <option key={st.value} value={st.value}>
                              {isHi ? st.hi : st.en}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!canWriteCloud}
                          onClick={() => {
                            if (!requireCloudAdmin()) return;
                            setConfirmState({
                              title: isHi ? 'ट्रैकिंग यूनिट हटाएँ?' : 'Delete Tracking Unit?',
                              message: isHi
                                ? `क्या आप ${u.unitName} (${u.vehicleNo}) को हटाना चाहते हैं?`
                                : `Remove tracking unit ${u.unitName} (${u.vehicleNo})?`,
                              confirmLabel: isHi ? 'हटाएँ' : 'Delete',
                              danger: true,
                              onConfirm: () => onDeleteTrackingUnit(u.id),
                            });
                          }}
                          className="p-2 rounded-lg border border-red-500/35 text-red-700 dark:text-red-400 disabled:opacity-40"
                          aria-label={`Delete ${u.unitName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Custom Packages Moderation */}
          <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
              <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {isHi
                  ? `पार्टनर कस्टम पैकेज (${customPackages.length})`
                  : `Custom Published Packages (${customPackages.length})`}
              </h2>
            </div>

            {customPackages.length === 0 ? (
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                {isHi
                  ? 'अभी कोई कस्टम पैकेज प्रकाशित नहीं हुआ है।'
                  : 'No custom packages have been published yet.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {customPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                        {isHi ? pkg.nameHi || pkg.nameEn : pkg.nameEn}{' '}
                        <span className="uppercase text-[10px] font-semibold text-[#956D15] dark:text-[#E3C15B] ml-1">
                          {pkg.category}
                        </span>
                      </p>
                      <p className="font-mono text-[#57524A] dark:text-[#B3AFA5]">
                        {pkg.priceLabel || `${formatInr(pkg.priceMin)} – ${formatInr(pkg.priceMax)}`}
                        {pkg.capacity ? ` · ${pkg.capacity}` : ''}
                      </p>
                      {pkg.inclusions.length > 0 && (
                        <p className="text-[11px] text-[#6E675C] dark:text-[#A39E93] truncate">
                          {pkg.inclusions.join(' · ')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={!canWriteCloud}
                      onClick={() => {
                        if (!requireCloudAdmin()) return;
                        setConfirmState({
                          title: isHi ? 'कस्टम पैकेज हटाएँ?' : 'Delete Custom Package?',
                          message: isHi
                            ? `क्या आप "${pkg.nameEn}" पैकेज को सूची से हटाना चाहते हैं?`
                            : `Remove "${pkg.nameEn}" from the public package catalog?`,
                          confirmLabel: isHi ? 'हटाएँ' : 'Delete',
                          danger: true,
                          onConfirm: () => onDeletePackage(pkg.id),
                        });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-500/35 text-red-700 dark:text-red-400 text-xs font-semibold shrink-0 disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isHi ? 'हटाएँ' : 'Delete'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Business Settings & Security */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="lg:col-span-7 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
              <h2 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC]">
                {isHi
                  ? 'आधिकारिक व्यापार, WhatsApp व UPI सेटिंग्स'
                  : 'Official Business, WhatsApp & UPI Settings'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'व्यापार का नाम' : 'Business Name'}
                </span>
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={settingsDraft.businessName}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, businessName: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'WhatsApp नंबर (91 सहित)' : 'WhatsApp Number (with 91)'}
                </span>
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="9198XXXXXXXX"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, whatsappNumber: sanitizePhoneDigits(e.target.value) }))
                  }
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'आधिकारिक UPI ID (70% एडवांस हेतु)' : 'Official UPI ID (for 70% Advance)'}
                </span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="name@okaxis"
                  value={settingsDraft.upiId}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, upiId: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'UPI प्राप्तकर्ता नाम' : 'UPI Payee Name'}
                </span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="SK Events Pariwar"
                  value={settingsDraft.upiPayeeName}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, upiPayeeName: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'सपोर्ट ईमेल' : 'Support Email'}
                </span>
                <input
                  type="email"
                  maxLength={120}
                  required
                  value={settingsDraft.supportEmail}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#6E675C] dark:text-[#A39E93]">
                  {isHi ? 'मुख्य शहर / हब' : 'Primary Hub City'}
                </span>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={settingsDraft.hubCity}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, hubCity: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                />
              </label>
            </div>

            {settingsError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-500/30 rounded-lg px-3 py-2">
                {settingsError}
              </p>
            )}

            {/* Live Verification Preview */}
            <div className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3.5 py-2.5 text-xs space-y-1">
              <p className="font-semibold text-[#725013] dark:text-[#EED992]">
                {isHi ? 'लाइव लिंक प्रीव्यू' : 'Live Integration Check'}
              </p>
              <p className="text-[#57524A] dark:text-[#B3AFA5]">
                WhatsApp:{' '}
                {previewWaUrl ? (
                  <a href={previewWaUrl} target="_blank" rel="noreferrer" className="text-emerald-700 dark:text-emerald-400 underline">
                    {isHi ? 'सही नंबर (टेस्ट खोलें)' : 'Valid link (test)'}
                  </a>
                ) : (
                  <span className="text-[#8E8779]">{isHi ? 'अभी सेट नहीं' : 'Not configured'}</span>
                )}
              </p>
              <p className="text-[#57524A] dark:text-[#B3AFA5]">
                UPI:{' '}
                {previewUpiUrl ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-mono">
                    {settingsDraft.upiId.trim()} ✓
                  </span>
                ) : (
                  <span className="text-[#8E8779]">{isHi ? 'अभी सेट नहीं' : 'Not configured'}</span>
                )}
              </p>
            </div>

            <button
              type="submit"
              disabled={savingSettings || !canWriteCloud}
              className="w-full rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-4 py-2.5 min-h-[42px] disabled:opacity-50"
            >
              {savingSettings
                ? isHi
                  ? 'क्लाउड में सेव हो रहा है...'
                  : 'Saving to Cloud...'
                : isHi
                  ? 'व्यापार व UPI सेटिंग्स सेव करें'
                  : 'Save Business & UPI Settings'}
            </button>
          </form>

          <div className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
            <div className="space-y-1.5">
              <h2 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC] flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
                <span>{isHi ? 'सुरक्षा स्थिति' : 'Security Status'}</span>
              </h2>
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93] leading-relaxed">
                {isGoogleAdmin
                  ? isHi
                    ? `सत्यापित Cloud Admin: ${adminEmail}। सभी डेटाबेस बदलाव Firestore सुरक्षा नियमों से सुरक्षित हैं।`
                    : `Verified Cloud Admin: ${adminEmail}. All database writes are protected by Firestore security rules.`
                  : isHi
                    ? 'बैकअप पासकोड सत्र सक्रिय है (सर्वर-साइड scrypt सत्यापन)।'
                    : 'Unlocked via server-side scrypt passcode session.'}
              </p>
              {!isGoogleAdmin && !isPersistentPasscode && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/25 border border-amber-500/30 rounded-lg px-2.5 py-2">
                  {isHi
                    ? 'ध्यान दें: सर्वर रीस्टार्ट होने पर इन-मेमोरी पासकोड रीसेट हो सकता है। स्थायी पासकोड के लिए Settings → Secrets में ADMIN_PASSCODE जोड़ें।'
                    : 'Note: In-memory passcode resets on server restart. Set ADMIN_PASSCODE in Settings → Secrets for persistence.'}
                </p>
              )}
            </div>

            {/* Razorpay Gateway Status */}
            <div className="border-t border-[#EEE8D8] dark:border-white/10 pt-3 space-y-1 text-xs">
              <p className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {isHi ? 'Razorpay ऑनलाइन पेमेंट स्थिति' : 'Razorpay Payment Gateway'}
              </p>
              <p className="text-[#6E675C] dark:text-[#A39E93] leading-relaxed">
                {razorpayMode === 'live' ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    {isHi ? 'Live Mode सक्रिय है (असली भुगतान चालू)।' : 'Live Mode active (real payments enabled).'}
                  </span>
                ) : razorpayMode === 'test' ? (
                  <span className="text-sky-700 dark:text-sky-400 font-semibold">
                    {isHi ? 'Test Mode सक्रिय है (सिर्फ़ टेस्टिंग के लिए)।' : 'Test Mode active (sandbox testing).'}
                  </span>
                ) : (
                  <>
                    {isHi
                      ? 'अभी Razorpay Secrets नहीं जुड़े हैं — Direct UPI + UTR चालू है। '
                      : 'Secrets not added yet — Direct UPI + UTR is active. '}
                    <code className="font-mono">RAZORPAY_KEY_ID</code> /{' '}
                    <code className="font-mono">RAZORPAY_KEY_SECRET</code>{' '}
                    {isHi ? 'Settings → Secrets में जोड़ें।' : 'go in Settings → Secrets.'}
                  </>
                )}
              </p>
            </div>

            {authSource === 'env' ? (
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93] leading-relaxed border-t border-[#EEE8D8] dark:border-white/10 pt-3">
                {isHi
                  ? 'बैकअप सर्वर पासकोड Settings → Secrets में ADMIN_PASSCODE से नियंत्रित है।'
                  : 'Backup server passcode is managed via ADMIN_PASSCODE in Settings → Secrets.'}
              </p>
            ) : (
              !isGoogleAdmin && (
                <form
                  onSubmit={handleChangePassword}
                  className="space-y-2.5 border-t border-[#EEE8D8] dark:border-white/10 pt-3"
                >
                  <p className="text-xs font-semibold text-[#57524A] dark:text-[#B3AFA5]">
                    {isHi ? 'बैकअप Admin पासकोड बदलें' : 'Change Backup Admin Passcode'}
                  </p>
                  <input
                    type="password"
                    maxLength={64}
                    value={currentPassInput}
                    onChange={(e) => setCurrentPassInput(e.target.value)}
                    placeholder={isHi ? 'वर्तमान पासकोड' : 'Current passcode'}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                  />
                  <input
                    type="password"
                    maxLength={64}
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder={isHi ? 'नया पासकोड (6+ अक्षर)' : 'New 6+ char passcode'}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                  />
                  <input
                    type="password"
                    maxLength={64}
                    value={confirmNewPasscode}
                    onChange={(e) => setConfirmNewPasscode(e.target.value)}
                    placeholder={isHi ? 'नया पासकोड दोबारा लिखें' : 'Confirm new passcode'}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                  />
                  <button
                    type="submit"
                    disabled={changingPass}
                    className="w-full px-4 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992] hover:bg-[#FCF8EB] dark:hover:bg-[#221D11] min-h-[40px] disabled:opacity-50"
                  >
                    {changingPass
                      ? isHi
                        ? 'अपडेट हो रहा है...'
                        : 'Updating...'
                      : isHi
                        ? 'पासकोड अपडेट करें'
                        : 'Update Passcode'}
                  </button>
                </form>
              )
            )}
          </div>
        </div>
      )}

      {/* Inline Confirm Modal (iFrame-safe, zero window.confirm) */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => !confirmBusy && setConfirmState(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-[#E5DEC9] dark:border-white/15 bg-white dark:bg-[#141318] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {confirmState.title}
              </h3>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="p-1 text-[#6E675C] dark:text-[#A39E93]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#57524A] dark:text-[#C5C0B5] leading-relaxed">
              {confirmState.message}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 min-h-[38px]"
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => void executeConfirm()}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg min-h-[38px] text-white disabled:opacity-50 ${
                  confirmState.danger
                    ? 'bg-red-700 hover:bg-red-800'
                    : 'bg-[#B88C1E] hover:bg-[#9E7616]'
                }`}
              >
                {confirmBusy ? '...' : confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
