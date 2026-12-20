import React, { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import { ADVANCE_RATE, formatInr } from '../data/catalog';
import { TranslationStrings } from '../data/i18n';
import {
  BookingRecord,
  BookingStatus,
  BusinessSettings,
  ComplaintRecord,
  ComplaintStatus,
} from '../types';

interface AdminViewProps {
  t: TranslationStrings;
  isGoogleAdmin: boolean;
  adminEmail: string;
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  businessSettings: BusinessSettings;
  onSaveBusinessSettings: (settings: BusinessSettings) => Promise<void>;
  bookings: BookingRecord[];
  complaints: ComplaintRecord[];
  onVerifyBookingPayment: (booking: BookingRecord, approved: boolean) => Promise<void>;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => void;
  onUpdateComplaint: (id: string, status: ComplaintStatus, adminReply: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type AdminSource = 'env' | 'claimed' | 'none';

export function AdminView({
  t,
  isGoogleAdmin,
  adminEmail,
  adminToken,
  onSetAdminToken,
  businessSettings,
  onSaveBusinessSettings,
  bookings,
  complaints,
  onVerifyBookingPayment,
  onUpdateBookingStatus,
  onUpdateComplaint,
  onNotify,
}: AdminViewProps) {
  const [checkingStatus, setCheckingStatus] = useState(!isGoogleAdmin);
  const [authSource, setAuthSource] = useState<AdminSource>('none');
  const [passcodeAuthed, setPasscodeAuthed] = useState(false);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<BusinessSettings>(businessSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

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
      setPasscodeAuthed(Boolean(data.authenticated));
      if (!data.authenticated && adminToken) {
        onSetAdminToken(null);
      }
    } catch {
      setAuthError('Unable to reach server for Admin verification.');
    } finally {
      setCheckingStatus(false);
    }
  }, [adminToken, isGoogleAdmin, onSetAdminToken]);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  const authenticated = isGoogleAdmin || passcodeAuthed;

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 6) {
      setAuthError('Please create an Admin passcode of at least 6 characters.');
      return;
    }
    if (passcodeInput.trim() !== confirmPasscode.trim()) {
      setAuthError('Passcodes do not match.');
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
      setPasscodeAuthed(true);
      setPasscodeInput('');
      setConfirmPasscode('');
      onNotify('success', 'Admin passcode created and panel unlocked.');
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
      setAuthError('Please enter your Admin passcode.');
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
      setPasscodeAuthed(true);
      setPasscodeInput('');
      onNotify('success', 'Admin control panel unlocked.');
    } catch {
      setAuthError('Network error during Admin sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPasscode.trim().length < 6) {
      onNotify('error', 'New passcode must be at least 6 characters.');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { Authorization: `Bearer ${adminToken}` } : {}),
        },
        body: JSON.stringify({ newPasscode: newPasscode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) {
          setPasscodeAuthed(false);
          onSetAdminToken(null);
        }
        onNotify('error', data.error || 'Could not update Admin passcode.');
        return;
      }
      if (data.token) onSetAdminToken(data.token);
      setNewPasscode('');
      onNotify('success', 'Admin passcode updated securely.');
    } catch {
      onNotify('error', 'Network error while updating passcode.');
    }
  };

  const handleLock = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : {},
      });
    } catch {
      // ignore network issue on lock
    }
    onSetAdminToken(null);
    setPasscodeAuthed(false);
    onNotify('info', 'Server passcode session locked.');
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onSaveBusinessSettings({
        businessName: settingsDraft.businessName.trim() || 'SK Events Pariwar',
        whatsappNumber: settingsDraft.whatsappNumber.replace(/\D/g, ''),
        upiId: settingsDraft.upiId.trim(),
        upiPayeeName: settingsDraft.upiPayeeName.trim() || settingsDraft.businessName.trim() || 'SK Events Pariwar',
        supportEmail: settingsDraft.supportEmail.trim() || 'skeventspariwar@gmail.com',
        hubCity: settingsDraft.hubCity.trim() || 'Bikaner, Rajasthan',
      });
      onNotify('success', 'Business settings & UPI details saved to cloud.');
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

  const handleExportCsv = () => {
    const header = [
      'Invoice',
      'Customer',
      'Category',
      'Package',
      'Date',
      'Days',
      'City',
      'TotalINR',
      'AdvanceRequiredINR',
      'AdvancePaidINR',
      'PaymentStatus',
      'UTR',
      'Status',
    ];
    const rows = bookings.map((b) => [
      b.invoiceNo,
      `"${(b.customerName || b.customerEmail).replace(/"/g, '""')}"`,
      b.category,
      `"${b.packageName.replace(/"/g, '""')}"`,
      b.eventDate,
      b.days,
      `"${b.locationLabel.replace(/"/g, '""')}"`,
      b.estimatedAmount,
      b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE),
      b.advancePaid,
      b.paymentStatus || 'unpaid',
      b.paymentUtr || '',
      b.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sk-events-bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', 'Bookings exported as CSV.');
  };

  if (checkingStatus) {
    return (
      <div className="max-w-md mx-auto py-16 flex items-center justify-center gap-2 text-sm text-[#6E675C] dark:text-[#A39E93]">
        <Loader2 className="w-4 h-4 animate-spin text-[#B88C1E]" />
        <span>Verifying Admin security status...</span>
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
                {isSetup ? 'First-Run Admin Setup' : t.adminTitle}
              </h1>
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                Sign in with verified owner Google account or use server passcode.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3.5 py-2.5 text-xs text-[#57524A] dark:text-[#C5C0B5] space-y-1">
            <p className="font-semibold text-[#725013] dark:text-[#EED992]">Authorized Admin Access:</p>
            <p>Signed in as: <code className="font-mono">{adminEmail || 'Guest'}</code></p>
            <p>Owner Google login unlocks cloud Admin automatically.</p>
          </div>

          <div className="space-y-3">
            <input
              type="password"
              maxLength={64}
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={isSetup ? 'New Admin passcode (min 6 chars)' : 'Enter Admin passcode'}
              className="w-full px-4 py-3 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[48px]"
              autoFocus
            />
            {isSetup && (
              <input
                type="password"
                maxLength={64}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Confirm Admin passcode"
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
            <span>{isSetup ? 'Set Passcode & Unlock' : t.unlockAdmin}</span>
          </button>
        </form>
      </div>
    );
  }

  const pendingUtr = bookings.filter((b) => b.paymentStatus === 'submitted');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.adminTitle}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
            UPI &amp; WhatsApp settings, 70% advance UTR verification, booking approvals, and complaints.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[40px]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          {!isGoogleAdmin && (
            <button
              type="button"
              onClick={handleLock}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#6E675C] dark:text-[#A39E93] min-h-[40px]"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock</span>
            </button>
          )}
        </div>
      </div>

      {/* Pending 70% Advance UTR Verification Queue */}
      <div className="rounded-xl border border-[#D5AA36]/45 bg-[#FCF8EB] dark:bg-[#19160E] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#725013] dark:text-[#F7EDCB]">
            70% Advance UTR Verification ({pendingUtr.length})
          </h2>
        </div>
        {pendingUtr.length === 0 ? (
          <p className="text-xs text-[#6E675C] dark:text-[#B3AFA5]">
            No pending UTR references waiting for verification.
          </p>
        ) : (
          <div className="space-y-3">
            {pendingUtr.map((b) => {
              const adv = b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE);
              return (
                <div
                  key={b.id}
                  className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 text-xs min-w-0">
                    <p className="font-semibold text-[#171614] dark:text-[#F4F2EC]">
                      {b.invoiceNo} · {b.packageName}
                    </p>
                    <p className="text-[#6E675C] dark:text-[#A39E93]">
                      {b.customerName || b.customerEmail} · {b.eventDate}
                    </p>
                    <p className="font-mono font-semibold text-[#725013] dark:text-[#E3C15B]">
                      UTR: {b.paymentUtr} · 70% Adv: {formatInr(adv)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onVerifyBookingPayment(b, true)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white min-h-[38px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify &amp; Confirm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyBookingPayment(b, false)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg border border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[38px]"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Business Settings & Security Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSaveSettingsSubmit}
          className="lg:col-span-7 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
            <h2 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC]">
              Official Business, WhatsApp &amp; UPI Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[#6E675C] dark:text-[#A39E93]">Business Name</span>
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
              <span className="text-[#6E675C] dark:text-[#A39E93]">WhatsApp Number (with 91)</span>
              <input
                type="tel"
                maxLength={15}
                placeholder="e.g., 9198XXXXXXXX"
                value={settingsDraft.whatsappNumber}
                onChange={(e) =>
                  setSettingsDraft((p) => ({ ...p, whatsappNumber: e.target.value.replace(/\D/g, '') }))
                }
                className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#6E675C] dark:text-[#A39E93]">Official UPI ID (for 70% Advance)</span>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g., skevents@okaxis"
                value={settingsDraft.upiId}
                onChange={(e) => setSettingsDraft((p) => ({ ...p, upiId: e.target.value }))}
                className="w-full px-3 py-2.5 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#6E675C] dark:text-[#A39E93]">UPI Payee Name</span>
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
              <span className="text-[#6E675C] dark:text-[#A39E93]">Support Email</span>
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
              <span className="text-[#6E675C] dark:text-[#A39E93]">Primary Hub City</span>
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

          <button
            type="submit"
            disabled={savingSettings}
            className="w-full rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-4 py-2.5 min-h-[42px] disabled:opacity-60"
          >
            {savingSettings ? 'Saving to Cloud...' : 'Save Business & UPI Settings'}
          </button>
        </form>

        <div className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC] flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
              <span>Security Status</span>
            </h2>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] leading-relaxed">
              {isGoogleAdmin
                ? `Verified Cloud Admin: ${adminEmail}. All database writes are protected by Zero-Trust Firestore security rules.`
                : 'Unlocked via server-side scrypt passcode session.'}
            </p>
          </div>

          {authSource === 'env' ? (
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] leading-relaxed border-t border-[#EEE8D8] dark:border-white/10 pt-3">
              Backup server passcode is managed via <code className="font-mono">ADMIN_PASSCODE</code> in Settings &gt; Secrets.
            </p>
          ) : (
            !isGoogleAdmin && (
              <form onSubmit={handleChangePassword} className="space-y-2.5 border-t border-[#EEE8D8] dark:border-white/10 pt-3">
                <label className="text-xs font-medium text-[#57524A] dark:text-[#B3AFA5]">
                  Change Backup Admin Passcode
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    maxLength={64}
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="New 6+ char passcode"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992]"
                  >
                    {t.save}
                  </button>
                </div>
              </form>
            )
          )}
        </div>
      </div>

      {/* Complaint Resolution Queue */}
      <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
          Complaints Queue ({complaints.length})
        </h2>
        {complaints.length === 0 ? (
          <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">No complaints submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {complaints.map((c) => (
              <div
                key={c.id}
                className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold">
                    {c.ticketNo} · {c.category} ({c.bookingRef})
                  </span>
                  <select
                    value={c.status}
                    onChange={(e) =>
                      onUpdateComplaint(
                        c.id,
                        e.target.value as ComplaintStatus,
                        replyDrafts[c.id] ?? c.adminReply ?? ''
                      )
                    }
                    className="px-2 py-1 text-xs rounded border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318]"
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
                <p className="text-xs text-[#3C3832] dark:text-[#D5D1C8]">{c.description}</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={replyDrafts[c.id] ?? c.adminReply ?? ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                    }
                    placeholder="Write admin reply / resolution update..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateComplaint(
                        c.id,
                        c.status === 'open' ? 'in_review' : c.status,
                        (replyDrafts[c.id] ?? c.adminReply ?? '').trim()
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C]"
                  >
                    Save Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Approval Queue */}
      <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5">
        <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC] mb-4">
          Booking Approval Queue ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">No bookings created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums min-w-[640px]">
              <thead>
                <tr className="border-b border-[#EEE8D8] dark:border-white/10 text-[#6E675C] dark:text-[#A39E93]">
                  <th className="py-2.5 pr-4 font-medium">Invoice</th>
                  <th className="py-2.5 pr-4 font-medium">Package</th>
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Payment</th>
                  <th className="py-2.5 pr-4 font-medium text-right">Amount</th>
                  <th className="py-2.5 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEE8D8] dark:divide-white/10">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FAF8F4] dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono font-medium">{b.invoiceNo}</td>
                    <td className="py-3 pr-4 max-w-[200px] truncate">{b.packageName}</td>
                    <td className="py-3 pr-4">{b.eventDate}</td>
                    <td className="py-3 pr-4 capitalize">{b.paymentStatus || 'unpaid'}</td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold">{formatInr(b.estimatedAmount)}</td>
                    <td className="py-3 text-right">
                      <select
                        value={b.status}
                        onChange={(e) => onUpdateBookingStatus(b.id, e.target.value as BookingStatus)}
                        className="px-2 py-1 text-xs rounded border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="dispatched">Dispatched</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
