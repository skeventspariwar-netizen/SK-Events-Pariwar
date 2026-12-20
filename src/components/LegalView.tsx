import { useState } from 'react';
import { ArrowLeft, FileText, Mail, MessageCircle, ShieldCheck, Wallet } from 'lucide-react';
import { BusinessSettings } from '../types';
import { buildWhatsAppUrl } from '../services/firestoreService';

export type LegalTabId = 'privacy' | 'terms' | 'refund';

interface LegalViewProps {
  businessSettings: BusinessSettings;
  initialTab?: LegalTabId;
  onBack?: () => void;
}

export function LegalView({
  businessSettings,
  initialTab = 'privacy',
  onBack,
}: LegalViewProps) {
  const [tab, setTab] = useState<LegalTabId>(initialTab);
  const name = businessSettings.businessName || 'SK Events Pariwar';
  const email = businessSettings.supportEmail || 'skeventspariwar@gmail.com';
  const waHref = buildWhatsAppUrl(
    businessSettings.whatsappNumber,
    `Namaste ${name}, I have a question regarding policies.`
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            Legal &amp; Official Policies
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
            {name} · Last updated: December 2026
          </p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[38px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EFECE3] dark:bg-[#19181E] overflow-x-auto">
        {[
          { id: 'privacy' as LegalTabId, label: 'Privacy Policy', icon: ShieldCheck },
          { id: 'terms' as LegalTabId, label: 'Terms & Conditions', icon: FileText },
          { id: 'refund' as LegalTabId, label: '70% Advance & Refund', icon: Wallet },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md whitespace-nowrap transition-colors min-h-[38px] ${
                active
                  ? 'bg-white dark:bg-[#2A2832] text-[#725013] dark:text-[#F7EDCB] shadow-xs'
                  : 'text-[#6E675C] dark:text-[#A39E93] hover:text-[#171614] dark:hover:text-[#F4F2EC]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-[#3C3832] dark:text-[#D5D1C8]">
        {tab === 'privacy' && (
          <>
            <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
              Privacy Policy
            </h2>
            <p>
              <strong>{name}</strong> respects your privacy and protects your personal information.
              This policy explains how data is collected, used, and secured across our web and mobile app.
            </p>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">1. Information We Collect</h3>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                <li>Verified Google account name and email address (via Firebase Authentication).</li>
                <li>Optional mobile number, city/area, event booking dates, guest count, and notes.</li>
                <li>Location coordinates only when you explicitly press &ldquo;Fetch GPS&rdquo; for distance/ETA calculation.</li>
                <li>UPI Transaction Reference (UTR) numbers you submit to verify 70% advance deposits.</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">2. How We Protect Your Data</h3>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                <li>All bookings, profiles, wallets, and complaints are protected by zero-trust database rules isolated strictly to your verified account and authorized Admin.</li>
                <li>We never collect or store bank passwords, card CVV numbers, or UPI PINs inside the app.</li>
                <li>Public ratings display only your first/display name and feedback — never private phone numbers or emails.</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">3. Data Sharing &amp; Deletion</h3>
              <p className="text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                We do not sell personal data to third parties. To request export or deletion of your account and booking history, contact us using the official support channels below.
              </p>
            </div>
          </>
        )}

        {tab === 'terms' && (
          <>
            <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
              Terms &amp; Conditions
            </h2>
            <p>
              By accessing or booking event services through <strong>{name}</strong>, you agree to the following terms governing tent house setups, DJ &amp; sound rigs, band baja troupes, marriage gardens, hotels, and partner listings.
            </p>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">1. Bookings &amp; Availability</h3>
              <p className="text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                All booking dates remain tentative until the 70% advance payment is verified by Admin using your UPI UTR reference. Negotiated rates submitted by customers or partners require mutual confirmation before dispatch.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">2. Local Government Rules &amp; Noise Permits</h3>
              <p className="text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                Customers and event venues must comply with state and local police rules, sound decibel limits, DJ/band cutoff timings, and fire safety NOC requirements. Automated rule guidance shown in the app is informational; please verify exact festival permissions with local authorities.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold text-[#171614] dark:text-[#F4F2EC]">3. Account &amp; Security Conduct</h3>
              <p className="text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
                Fake UTR submissions, abusive complaints, fraudulent price manipulation, or unauthorized access attempts will result in immediate account suspension and booking cancellation.
              </p>
            </div>
          </>
        )}

        {tab === 'refund' && (
          <>
            <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
              70% Advance, Cancellation &amp; Refund Policy
            </h2>
            <div className="rounded-lg border border-[#D5AA36]/40 bg-[#FCF8EB] dark:bg-[#1B170F] p-4 text-xs sm:text-sm text-[#725013] dark:text-[#EED992]">
              <strong>Official Advance Rule:</strong> Every confirmed event requires a <strong>70% advance deposit</strong> via verified UPI payment before crew, vehicle, or venue lock-in. The remaining <strong>30% balance</strong> is payable on arrival / setup completion.
            </div>
            <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-[#57524A] dark:text-[#B3AFA5]">
              <li><strong>Cancellation 15+ days before event:</strong> Full refund of verified advance minus actual venue/permit holding fees (if any).</li>
              <li><strong>Cancellation 7–14 days before event:</strong> Up to 50% of verified advance refunded or adjustable toward a rescheduled date within 90 days.</li>
              <li><strong>Cancellation under 7 days before event:</strong> Advance covers reserved crew, fleet transport, and blocked inventory; generally non-refundable unless mutually rescheduled.</li>
              <li><strong>Refund Timeline:</strong> Approved refunds are processed back to the original UPI source within 5–7 business days.</li>
              <li><strong>Wallet Credits:</strong> Wallet balances shown in the app reflect Admin-verified deposits or refunds only and cannot be self-edited by users.</li>
            </ul>
          </>
        )}

        <div className="pt-5 border-t border-[#EEE8D8] dark:border-white/10 flex flex-wrap items-center gap-3 text-xs">
          <a
            href={`mailto:${email}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CEB3] dark:border-white/15 hover:border-[#B88C1E] text-[#171614] dark:text-[#F4F2EC] font-medium"
          >
            <Mail className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B]" />
            <span>{email}</span>
          </a>
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8CEB3] dark:border-white/15 hover:border-emerald-600/50 text-[#15803d] dark:text-emerald-400 font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Support</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
