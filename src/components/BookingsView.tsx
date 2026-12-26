import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MessageCircle,
  Printer,
  Trash2,
  X,
  FileText,
  Pencil,
  Star,
  IndianRupee,
  Copy,
  CheckCircle2,
  Clock3,
  XCircle,
  ExternalLink,
  CreditCard,
  Loader2,
} from 'lucide-react';
import { ADVANCE_RATE, formatInr } from '../data/catalog';
import { TranslationStrings } from '../data/i18n';
import { BookingRecord, BookingStatus, BusinessSettings, PaymentStatus, ServiceMode } from '../types';
import { buildUpiPayUrl, buildWhatsAppUrl } from '../services/firestoreService';

interface RazorpayConfig {
  configured: boolean;
  mode: 'live' | 'test' | 'unconfigured';
  keyId: string | null;
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayWindow {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, handler: (res: { error?: { description?: string } }) => void) => void;
  };
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const win = window as unknown as RazorpayWindow;
    if (win.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(win.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(win.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface BookingsViewProps {
  t: TranslationStrings;
  role: ServiceMode;
  isAdmin: boolean;
  businessSettings: BusinessSettings;
  bookings: BookingRecord[];
  onUpdateStatus: (id: string, status: BookingStatus) => void;
  onUpdateRate: (id: string, newAmount: number, rateNote: string) => void;
  onSubmitUtr: (id: string, utr: string, notes: string) => Promise<void>;
  onDeleteBooking: (id: string) => void;
  onGoToReviews: (invoiceNo: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const STATUS_TABS: Array<{ id: BookingStatus | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'dispatched', label: 'Dispatched' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_TEXT_CLASS: Record<BookingStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  confirmed: 'text-emerald-700 dark:text-emerald-400',
  dispatched: 'text-sky-700 dark:text-sky-400',
  completed: 'text-[#725013] dark:text-[#E3C15B]',
  cancelled: 'text-red-700 dark:text-red-400',
};

const PAYMENT_LABEL: Record<PaymentStatus, { text: string; cls: string }> = {
  unpaid: { text: 'Advance Unpaid', cls: 'text-amber-700 dark:text-amber-400' },
  submitted: { text: 'UTR Submitted (Verifying)', cls: 'text-sky-700 dark:text-sky-400' },
  verified: { text: '70% Advance Verified', cls: 'text-emerald-700 dark:text-emerald-400' },
  rejected: { text: 'UTR Rejected — Retry', cls: 'text-red-700 dark:text-red-400' },
};

export function BookingsView({
  t,
  role,
  isAdmin,
  businessSettings,
  bookings,
  onUpdateStatus,
  onUpdateRate,
  onSubmitUtr,
  onDeleteBooking,
  onGoToReviews,
  onNotify,
}: BookingsViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<BookingStatus | 'all'>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<BookingRecord | null>(null);
  const [payingBooking, setPayingBooking] = useState<BookingRecord | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [utrSubmitting, setUtrSubmitting] = useState(false);
  const [rzpConfig, setRzpConfig] = useState<RazorpayConfig>({
    configured: false,
    mode: 'unconfigured',
    keyId: null,
  });
  const [rzpBusy, setRzpBusy] = useState(false);

  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [rateDraft, setRateDraft] = useState('');
  const [rateNoteDraft, setRateNoteDraft] = useState('');

  useEffect(() => {
    if (!payingBooking) return;
    let active = true;
    fetch('/api/razorpay/config')
      .then((res) => res.json())
      .then((data: RazorpayConfig) => {
        if (active && data && typeof data.configured === 'boolean') {
          setRzpConfig(data);
        }
      })
      .catch(() => {
        if (active) setRzpConfig({ configured: false, mode: 'unconfigured', keyId: null });
      });
    return () => {
      active = false;
    };
  }, [payingBooking]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter !== 'all' && b.status !== filter) return false;
      if (!q) return true;
      return (
        b.invoiceNo.toLowerCase().includes(q) ||
        b.packageName.toLowerCase().includes(q) ||
        b.locationLabel.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        (b.paymentUtr || '').toLowerCase().includes(q)
      );
    });
  }, [bookings, query, filter]);

  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.estimatedAmount, 0);

  const openRateEditor = (b: BookingRecord) => {
    setEditingRateId(b.id);
    setRateDraft(String(b.estimatedAmount));
    setRateNoteDraft(b.rateNote || '');
  };

  const saveRateEdit = (b: BookingRecord) => {
    const amt = Math.max(500, Number(rateDraft) || b.estimatedAmount);
    onUpdateRate(
      b.id,
      amt,
      rateNoteDraft.trim() || `Updated by ${role === 'take' ? 'Customer' : 'Partner'}`
    );
    setEditingRateId(null);
  };

  const handleCopyUpi = async () => {
    if (!businessSettings.upiId) return;
    try {
      await navigator.clipboard.writeText(businessSettings.upiId);
      onNotify('success', 'UPI ID copied.');
    } catch {
      onNotify('info', `UPI ID: ${businessSettings.upiId}`);
    }
  };

  const handleUtrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBooking) return;
    const clean = utrInput.trim().replace(/[^a-zA-Z0-9-]/g, '');
    if (clean.length < 6) {
      onNotify('error', 'Please enter a valid 6–32 character UPI UTR / Ref ID.');
      return;
    }
    setUtrSubmitting(true);
    try {
      await onSubmitUtr(payingBooking.id, clean, payingBooking.notes || '');
      setPayingBooking(null);
      setUtrInput('');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Could not submit UTR.');
    } finally {
      setUtrSubmitting(false);
    }
  };

  const handleRazorpayPay = async (booking: BookingRecord, advAmount: number) => {
    if (!rzpConfig.configured) {
      onNotify('error', 'Razorpay keys are not configured in Settings > Secrets yet.');
      return;
    }
    setRzpBusy(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        onNotify('error', 'Could not load Razorpay Checkout. Please check internet connection.');
        setRzpBusy(false);
        return;
      }

      const orderRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: booking.id,
          invoiceNo: booking.invoiceNo,
          amountInr: advAmount,
        }),
      });
      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId || !orderData.keyId) {
        onNotify('error', orderData.error || 'Could not start online payment.');
        setRzpBusy(false);
        return;
      }

      const win = window as unknown as RazorpayWindow;
      const RazorpayCtor = win.Razorpay;
      if (!RazorpayCtor) {
        onNotify('error', 'Razorpay Checkout unavailable.');
        setRzpBusy(false);
        return;
      }

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: businessSettings.businessName || 'SK Events Pariwar',
        description: `70% Advance · ${booking.invoiceNo}`,
        order_id: orderData.orderId,
        prefill: {
          name: booking.customerName || '',
          email: booking.customerEmail || '',
          contact: booking.customerPhone || '',
        },
        theme: { color: '#B88C1E' },
        modal: {
          ondismiss: () => setRzpBusy(false),
        },
        handler: async (resp: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch('/api/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bookingId: booking.id,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              paymentId?: string;
              orderId?: string;
              amountInr?: number;
              error?: string;
            };
            if (!verifyRes.ok || !verifyData.verified) {
              onNotify('error', verifyData.error || 'Payment verification failed. Contact support.');
              return;
            }
            const tag = `[Razorpay Verified · ${verifyData.orderId || resp.razorpay_order_id} · ₹${verifyData.amountInr || advAmount}]`;
            const mergedNote = [booking.notes || '', tag].filter(Boolean).join('\n').slice(0, 500);
            await onSubmitUtr(booking.id, verifyData.paymentId || resp.razorpay_payment_id, mergedNote);
            setPayingBooking(null);
            setUtrInput('');
            onNotify('success', 'Razorpay payment verified and attached to your booking!');
          } catch {
            onNotify('error', 'Payment received but verification failed. Please share payment ID with support.');
          } finally {
            setRzpBusy(false);
          }
        },
      });

      rzp.on('payment.failed', (evt) => {
        setRzpBusy(false);
        onNotify('error', evt?.error?.description || 'Payment failed or cancelled.');
      });
      rzp.open();
    } catch {
      setRzpBusy(false);
      onNotify('error', 'Network error while opening Razorpay Checkout.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.bookingsTitle}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1 tabular-nums">
            {bookings.length} records · Active Value: {formatInr(totalRevenue)} · 70% Verified UPI Advance
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE3] dark:bg-[#19181E] overflow-x-auto">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#2A2832] text-[#171614] dark:text-[#F4F2EC] shadow-xs'
                  : 'text-[#6E675C] dark:text-[#A39E93] hover:text-[#171614] dark:hover:text-[#F4F2EC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="relative flex-1 max-w-xs">
          <Search className="w-4 h-4 text-[#857E72] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[40px]"
          />
        </label>
      </div>

      {/* Bookings List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-10 text-center">
          <FileText className="w-8 h-8 text-[#B88C1E] mx-auto mb-2 opacity-60" />
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93]">{t.emptyBookings}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => {
            const requiredAdvance = b.advanceRequired ?? Math.round(b.estimatedAmount * ADVANCE_RATE);
            const pStatus: PaymentStatus = b.paymentStatus || (b.advancePaid > 0 ? 'verified' : 'unpaid');
            const pMeta = PAYMENT_LABEL[pStatus];
            const waHref = buildWhatsAppUrl(
              businessSettings.whatsappNumber,
              `${businessSettings.businessName} Booking ${b.invoiceNo}\nService: ${b.packageName}\nDate: ${b.eventDate} (${b.days} day)\nLocation: ${b.locationLabel}\nTotal: ${formatInr(b.estimatedAmount)} | 70% Advance: ${formatInr(requiredAdvance)} | UTR: ${b.paymentUtr || 'Pending'}\nStatus: ${b.status}`
            );
            const isEditingRate = editingRateId === b.id;
            const canEditRate =
              isAdmin || (b.status === 'pending' && (pStatus === 'unpaid' || pStatus === 'rejected'));
            const canPay =
              b.status !== 'cancelled' && b.status !== 'completed' && pStatus !== 'verified';

            return (
              <div
                key={b.id}
                className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                      <span className="font-mono font-medium text-[#171614] dark:text-[#F4F2EC]">
                        {b.invoiceNo}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{b.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold capitalize ${STATUS_TEXT_CLASS[b.status]}`}>
                        {b.status}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold inline-flex items-center gap-1 ${pMeta.cls}`}>
                        {pStatus === 'verified' && <CheckCircle2 className="w-3 h-3" />}
                        {pStatus === 'submitted' && <Clock3 className="w-3 h-3" />}
                        {pStatus === 'rejected' && <XCircle className="w-3 h-3" />}
                        {pMeta.text}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#171614] dark:text-[#F4F2EC]">
                      {b.packageName}
                    </h3>
                    <p className="text-xs text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                      {b.eventDate} ({b.days}d) · {b.spaceText} · {b.guests} guests · {b.locationLabel} (~{b.distanceKm} km)
                    </p>
                    {b.paymentUtr && (
                      <p className="text-xs font-mono text-[#57524A] dark:text-[#B3AFA5]">
                        UPI UTR: {b.paymentUtr}
                      </p>
                    )}
                    {b.rateNote && (
                      <p className="text-xs font-medium text-[#956D15] dark:text-[#E3C15B]">
                        Rate note: {b.rateNote}
                      </p>
                    )}
                    {b.notes && (
                      <p className="text-xs text-[#57524A] dark:text-[#B3AFA5] italic pt-0.5">
                        Note: {b.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#EEE8D8] dark:border-white/10">
                    <div className="sm:text-right tabular-nums mr-1">
                      <p className="font-mono text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                        {formatInr(b.estimatedAmount)}
                      </p>
                      <p className="text-[11px] text-[#6E675C] dark:text-[#A39E93]">
                        70% Adv: {formatInr(requiredAdvance)} · Paid: {formatInr(b.advancePaid)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canPay && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayingBooking(b);
                            setUtrInput(b.paymentUtr || '');
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] min-h-[38px]"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                          <span>{pStatus === 'submitted' ? 'Update UTR' : 'Pay 70% Advance'}</span>
                        </button>
                      )}

                      {isAdmin ? (
                        <select
                          aria-label={`Update status for ${b.invoiceNo}`}
                          value={b.status}
                          onChange={(e) => onUpdateStatus(b.id, e.target.value as BookingStatus)}
                          className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[38px]"
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="dispatched">Dispatched</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      ) : (
                        (b.status === 'pending' || b.status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(b.id, 'cancelled')}
                            className="px-2.5 py-2 text-xs font-medium rounded-lg border border-red-500/35 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 min-h-[38px]"
                          >
                            Cancel
                          </button>
                        )
                      )}

                      {canEditRate && (
                        <button
                          type="button"
                          onClick={() => openRateEditor(b)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992] hover:bg-[#FCF8EB] dark:hover:bg-[#221D11] min-h-[38px]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit Rate</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[38px]"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{t.viewReceipt}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onGoToReviews(b.invoiceNo)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[38px]"
                      >
                        <Star className="w-3.5 h-3.5 text-[#B88C1E] dark:text-[#E3C15B]" />
                        <span>Rate</span>
                      </button>

                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#15803d] dark:text-emerald-400 hover:border-emerald-600/50 min-h-[38px]"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{t.shareWhatsapp}</span>
                        </a>
                      )}

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => onDeleteBooking(b.id)}
                          className="p-2 rounded-lg border border-[#E5DEC9] dark:border-white/10 text-[#6E675C] hover:text-red-600 dark:hover:text-red-400 hover:border-red-500/40 min-h-[38px] min-w-[38px] flex items-center justify-center"
                          aria-label={`Delete ${b.invoiceNo}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline Rate Negotiation Editor */}
                {isEditingRate && (
                  <div className="pt-3 border-t border-[#EEE8D8] dark:border-white/10 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={rateDraft}
                      onChange={(e) => setRateDraft(e.target.value)}
                      className="sm:w-40 px-3 py-2 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] tabular-nums"
                      placeholder="New Total (₹)"
                    />
                    <input
                      type="text"
                      value={rateNoteDraft}
                      onChange={(e) => setRateNoteDraft(e.target.value)}
                      className="flex-1 px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20]"
                      placeholder="Reason for rate adjustment (discount / extra items)"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingRateId(null)}
                        className="px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => saveRateEdit(b)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C]"
                      >
                        Save Rate
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* UPI 70% Advance Payment Modal */}
      {payingBooking && (() => {
        const advAmount = payingBooking.advanceRequired ?? Math.round(payingBooking.estimatedAmount * ADVANCE_RATE);
        const upiUrl = buildUpiPayUrl(businessSettings, advAmount, payingBooking.invoiceNo);
        const waHelp = buildWhatsAppUrl(
          businessSettings.whatsappNumber,
          `Namaste ${businessSettings.businessName}, please share UPI payment details for booking ${payingBooking.invoiceNo} (70% advance: ${formatInr(advAmount)}).`
        );
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={handleUtrSubmit}
              className="w-full max-w-md rounded-xl border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
                    Pay 70% Advance (UPI)
                  </h2>
                  <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                    {payingBooking.invoiceNo} · {payingBooking.packageName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPayingBooking(null)}
                  className="p-1 text-[#6E675C] hover:text-[#171614] dark:hover:text-white"
                  aria-label="Close payment dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-lg border border-[#D5AA36]/45 bg-[#FCF8EB] dark:bg-[#1B170F] p-4 space-y-2 tabular-nums">
                <div className="flex items-center justify-between text-xs text-[#6E675C] dark:text-[#B3AFA5]">
                  <span>Total Booking Value</span>
                  <span className="font-mono">{formatInr(payingBooking.estimatedAmount)}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-semibold text-[#725013] dark:text-[#F7EDCB]">
                  <span>70% Advance Payable</span>
                  <span className="font-mono text-lg">{formatInr(advAmount)}</span>
                </div>
              </div>

              {/* Razorpay Online Payment Option */}
              {payingBooking.paymentStatus === 'submitted' ? (
                <div className="rounded-lg border border-sky-500/35 bg-sky-50 dark:bg-sky-950/25 px-3 py-2 text-[11px] text-sky-800 dark:text-sky-300">
                  Payment reference <code className="font-mono font-semibold">{payingBooking.paymentUtr}</code> is already submitted and waiting for Admin verification. Do not pay again unless Admin rejects it.
                </div>
              ) : rzpConfig.configured ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={rzpBusy || utrSubmitting}
                    onClick={() => void handleRazorpayPay(payingBooking, advAmount)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F4C81] hover:bg-[#0B3C66] text-white font-semibold text-sm px-4 py-3 min-h-[44px] disabled:opacity-60"
                  >
                    {rzpBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    <span>
                      {rzpBusy
                        ? 'Opening Razorpay...'
                        : `Pay ${formatInr(advAmount)} Online (Razorpay)`}
                    </span>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-white/20">
                      {rzpConfig.mode === 'live' ? 'Live' : 'Test'}
                    </span>
                  </button>
                  <p className="text-[11px] text-center text-[#6E675C] dark:text-[#9A958A]">
                    UPI, Cards, Netbanking &amp; Wallets · Or pay via Direct UPI below
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3 py-2 text-[11px] text-[#6E675C] dark:text-[#A39E93]">
                  Razorpay online checkout is ready — add <code className="font-mono">RAZORPAY_KEY_ID</code> &amp;{' '}
                  <code className="font-mono">RAZORPAY_KEY_SECRET</code> in Settings &gt; Secrets to enable instant online payments. Direct UPI + UTR works below.
                </div>
              )}

              {upiUrl ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="text-[#6E675C] dark:text-[#A39E93]">{businessSettings.upiPayeeName}</p>
                      <p className="font-mono font-semibold text-[#171614] dark:text-[#F4F2EC] truncate">
                        {businessSettings.upiId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D8CEB3] dark:border-white/15 font-medium shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  </div>

                  <a
                    href={upiUrl}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803d] hover:bg-[#166534] text-white font-semibold text-sm px-4 py-3 min-h-[44px]"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Open UPI App (PhonePe / GPay / Paytm)</span>
                  </a>
                </div>
              ) : (
                <div className="rounded-lg border border-amber-500/35 bg-amber-50 dark:bg-amber-950/25 p-3.5 text-xs text-amber-800 dark:text-amber-300 space-y-2">
                  <p>
                    Official UPI ID is not configured yet. Please add it in <strong>Admin → Business Settings</strong>, or contact support below to pay your 70% advance.
                  </p>
                  {waHelp && (
                    <a
                      href={waHelp}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Ask Support on WhatsApp</span>
                    </a>
                  )}
                </div>
              )}

              <div className="space-y-1.5 pt-2 border-t border-[#EEE8D8] dark:border-white/10">
                <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5]">
                  Enter UPI UTR / Transaction Reference ID
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  maxLength={32}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="e.g., 435612345678"
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
                />
                <p className="text-[11px] text-[#6E675C] dark:text-[#9A958A]">
                  After submitting, Admin will verify this UTR in the bank statement and confirm your event.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingBooking(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={utrSubmitting}
                  className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] disabled:opacity-60"
                >
                  {utrSubmitting ? 'Submitting...' : 'Submit UTR for Verification'}
                </button>
              </div>
            </form>
          </div>
        );
      })()}

      {/* Invoice Modal */}
      {selectedInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="print-area w-full max-w-lg rounded-xl border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between border-b border-[#EEE8D8] dark:border-white/10 pb-4">
              <div>
                <p className="font-display text-xl font-semibold text-[#725013] dark:text-[#EED992]">
                  {businessSettings.businessName || t.brand}
                </p>
                <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">
                  Booking Invoice · {selectedInvoice.invoiceNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="no-print p-1.5 rounded-lg text-[#6E675C] hover:text-[#171614] dark:hover:text-white"
                aria-label="Close invoice"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div>
                <p className="text-[#6E675C] dark:text-[#A39E93]">Event Date</p>
                <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
                  {selectedInvoice.eventDate} ({selectedInvoice.days} day)
                </p>
              </div>
              <div>
                <p className="text-[#6E675C] dark:text-[#A39E93]">Status</p>
                <p className={`font-semibold capitalize mt-0.5 ${STATUS_TEXT_CLASS[selectedInvoice.status]}`}>
                  {selectedInvoice.status}
                </p>
              </div>
              <div>
                <p className="text-[#6E675C] dark:text-[#A39E93]">Venue / City</p>
                <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
                  {selectedInvoice.locationLabel} (~{selectedInvoice.distanceKm} km)
                </p>
              </div>
              <div>
                <p className="text-[#6E675C] dark:text-[#A39E93]">Guests &amp; Area</p>
                <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
                  {selectedInvoice.guests} guests · {selectedInvoice.spaceText}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-[#171614] dark:text-[#F4F2EC]">
                  {selectedInvoice.packageName}
                </span>
                <span className="font-mono font-semibold text-[#171614] dark:text-[#F4F2EC]">
                  {formatInr(selectedInvoice.estimatedAmount)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6E675C] dark:text-[#A39E93]">
                <span>70% Advance Required</span>
                <span className="font-mono">
                  {formatInr(selectedInvoice.advanceRequired ?? Math.round(selectedInvoice.estimatedAmount * ADVANCE_RATE))}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6E675C] dark:text-[#A39E93]">
                <span>Advance Paid ({selectedInvoice.paymentStatus || 'unpaid'})</span>
                <span className="font-mono">-{formatInr(selectedInvoice.advancePaid)}</span>
              </div>
              {selectedInvoice.paymentUtr && (
                <div className="flex justify-between text-xs text-[#6E675C] dark:text-[#A39E93]">
                  <span>UPI UTR Reference</span>
                  <span className="font-mono">{selectedInvoice.paymentUtr}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#E5DEC9] dark:border-white/10 font-semibold text-[#171614] dark:text-[#F4F2EC]">
                <span>Balance Due</span>
                <span className="font-mono text-[#956D15] dark:text-[#E3C15B]">
                  {formatInr(Math.max(0, selectedInvoice.estimatedAmount - selectedInvoice.advancePaid))}
                </span>
              </div>
            </div>

            <div className="no-print flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#57524A] dark:text-[#B3AFA5]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
