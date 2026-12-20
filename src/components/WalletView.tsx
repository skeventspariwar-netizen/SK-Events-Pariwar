import { ShieldCheck, Wallet, MessageCircle, ArrowRight } from 'lucide-react';
import { formatInr } from '../data/catalog';
import { TranslationStrings } from '../data/i18n';
import { BookingRecord, BusinessSettings, PageId } from '../types';
import { buildWhatsAppUrl } from '../services/firestoreService';

interface WalletViewProps {
  t: TranslationStrings;
  balance: number;
  bookings: BookingRecord[];
  businessSettings: BusinessSettings;
  onNavigate: (page: PageId) => void;
}

export function WalletView({
  t,
  balance,
  bookings,
  businessSettings,
  onNavigate,
}: WalletViewProps) {
  const verifiedBookings = bookings.filter((b) => b.paymentStatus === 'verified' || b.advancePaid > 0);
  const pendingUtrBookings = bookings.filter((b) => b.paymentStatus === 'submitted');
  const waHref = buildWhatsAppUrl(
    businessSettings.whatsappNumber,
    `Namaste ${businessSettings.businessName}, I have a query about my 70% advance payment / wallet balance.`
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
          {t.walletTitle}
        </h1>
        <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
          Admin-verified event credit balance and official 70% UPI advance payment history.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl border border-[#B88C1E]/45 bg-[#FCF8EB] dark:bg-[#17140E] p-6">
            <div className="flex items-center gap-2 text-xs font-medium text-[#956D15] dark:text-[#E3C15B] mb-2">
              <Wallet className="w-4 h-4" />
              <span>{t.walletBalance}</span>
            </div>
            <p className="font-mono text-4xl font-semibold text-[#171614] dark:text-[#F7EDCB] tabular-nums">
              {formatInr(balance)}
            </p>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mt-2 leading-relaxed">
              {balance === 0
                ? 'Starts cleanly at ₹0. For security, wallet credits can only be updated by Admin after payment verification.'
                : 'Available Admin-verified credit for event adjustments and refunds.'}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-3">
            <h2 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
              <span>How 70% Advance Payment Works</span>
            </h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#57524A] dark:text-[#B3AFA5] leading-relaxed">
              <li>Select your Tent, DJ, Band Baja, or Venue package and confirm booking.</li>
              <li>Open <strong>Bookings</strong> and tap <strong>Pay 70% Advance (UPI)</strong>.</li>
              <li>Complete payment via PhonePe / GPay / Paytm and submit your 12-digit UTR number.</li>
              <li>Admin verifies the UTR against bank records and marks your booking <strong>Confirmed</strong>.</li>
            </ol>

            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('bookings')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-xs px-4 py-2.5 min-h-[40px]"
              >
                <span>Go to Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D8CEB3] dark:border-white/15 px-3.5 py-2.5 text-xs font-medium text-[#15803d] dark:text-emerald-400 min-h-[40px]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Support</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {pendingUtrBookings.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-3">
              <h2 className="font-semibold text-sm text-amber-800 dark:text-amber-300">
                UTR Under Admin Verification ({pendingUtrBookings.length})
              </h2>
              <div className="divide-y divide-amber-500/20 text-xs">
                {pendingUtrBookings.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#171614] dark:text-[#F4F2EC] truncate">
                        {b.invoiceNo} · {b.packageName}
                      </p>
                      <p className="font-mono text-[#6E675C] dark:text-[#A39E93]">
                        UTR: {b.paymentUtr || 'Pending'}
                      </p>
                    </div>
                    <span className="font-mono font-semibold text-amber-800 dark:text-amber-300 shrink-0 tabular-nums">
                      {formatInr(b.advanceRequired ?? Math.round(b.estimatedAmount * 0.7))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC] mb-4">
              Verified Advance Payments
            </h2>
            {verifiedBookings.length === 0 ? (
              <p className="text-sm text-[#6E675C] dark:text-[#A39E93] py-6">
                No verified 70% advance payments yet. Submit a booking UTR inside Bookings to get started.
              </p>
            ) : (
              <div className="divide-y divide-[#EEE8D8] dark:divide-white/10">
                {verifiedBookings.map((b) => (
                  <div key={b.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#171614] dark:text-[#F4F2EC] truncate">
                        {b.invoiceNo} · {b.packageName}
                      </p>
                      <p className="text-xs text-[#6E675C] dark:text-[#A39E93] truncate font-mono">
                        UTR: {b.paymentUtr || 'Verified by Admin'} · {b.eventDate}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                      {formatInr(b.advancePaid)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
