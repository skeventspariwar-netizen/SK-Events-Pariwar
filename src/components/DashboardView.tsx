import { useEffect, useState } from 'react';
import {
  MapPin,
  Navigation,
  ArrowRight,
  Tent,
  Music,
  Music2,
  Building2,
  Calculator,
  Sparkles,
  Receipt,
  Truck,
  MessageCircle,
  Wallet,
  Star,
  ShieldAlert,
  Share2,
} from 'lucide-react';
import { ASSETS, CITY_PRESETS, formatInr } from '../data/catalog';
import { GovtRuleProfile } from '../data/govtRules';
import { TranslationStrings } from '../data/i18n';
import { ActivityLog, BookingRecord, BusinessSettings, LocationState, PageId, ServiceMode, UserProfile } from '../types';
import { buildWhatsAppUrl } from '../services/firestoreService';
import { MediaFrame } from './MediaFrame';

interface DashboardViewProps {
  t: TranslationStrings;
  user: UserProfile;
  role: ServiceMode;
  walletBalance: number;
  location: LocationState;
  govtRules: GovtRuleProfile;
  bookings: BookingRecord[];
  trackingCount: number;
  logs: ActivityLog[];
  onNavigate: (page: PageId) => void;
  onSetManualLocation: (label: string) => void;
  onDetectGps: () => void;
  gpsLoading: boolean;
  onSwitchRole: () => void;
  onOpenShare: () => void;
  businessSettings: BusinessSettings;
}

export function DashboardView({
  t,
  user,
  role,
  walletBalance,
  location,
  govtRules,
  bookings,
  trackingCount,
  logs,
  onNavigate,
  onSetManualLocation,
  onDetectGps,
  gpsLoading,
  onSwitchRole,
  onOpenShare,
  businessSettings,
}: DashboardViewProps) {
  const [cityInput, setCityInput] = useState(location.label);

  useEffect(() => {
    setCityInput(location.label);
  }, [location.label]);

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const activeCount = bookings.filter((b) => b.status !== 'cancelled').length;

  const quickItems: Array<{
    page: PageId;
    title: string;
    meta: string;
    icon: typeof Tent;
  }> = [
    { page: 'tent', title: t.navTent, meta: 'Chairs ₹5k+ · Shamiyana ₹8k+ · Mandap ₹25k+ · Hangar ₹80k+', icon: Tent },
    { page: 'dj', title: t.navDj, meta: 'Party ₹5k+ · 5000W+ DJ ₹12k+ · Mega ₹35k+', icon: Music },
    { page: 'band', title: t.navBand, meta: 'Dhol ₹2.5k+ · Brass, Punjabi, Nashik & Royal Band', icon: Music2 },
    { page: 'venue', title: t.navVenue, meta: 'Hall ₹8k+ · Marriage Garden, Hotel & 5-Star Resort', icon: Building2 },
    { page: 'calculator', title: t.navCalc, meta: 'Regional rate multiplier & multi-space budget', icon: Calculator },
    { page: 'ai', title: t.navAi, meta: 'Smart setup plan, budget & local govt checklist', icon: Sparkles },
    { page: 'bookings', title: t.navBookings, meta: 'Invoices, rate edits, 70% advance & photos', icon: Receipt },
    { page: 'tracking', title: t.navTracking, meta: 'Fleet route milestones, GPS & ETA updates', icon: Truck },
    { page: 'reviews', title: t.navReviews, meta: 'Star ratings, feedback & complaint tickets', icon: Star },
  ];

  const handleSaveLocation = () => {
    const clean = cityInput.trim();
    if (!clean) return;
    onSetManualLocation(clean);
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 relative rounded-xl overflow-hidden border border-[#E5DEC9] dark:border-white/10 min-h-[220px] flex items-end bg-[#14110C]">
          <MediaFrame
            src={ASSETS.heroRoyalEvent}
            alt="SK Events Pariwar Grand Event Setup"
            className="absolute inset-0 w-full h-full"
            imgClassName="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090807]/92 via-[#090807]/50 to-[#090807]/20" />
          <div className="relative z-10 p-6 sm:p-7 w-full">
            <p className="text-xs font-medium text-[#E3C15B] mb-1.5">
              {role === 'take' ? t.modeCustomer : t.modeProvider} · {user.email}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-2">
              {user.name ? `${user.name} — ${t.brand}` : t.brand}
            </h1>
            <p className="text-sm text-white/80 max-w-xl mb-5">{t.tagline}</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(role === 'take' ? 'tent' : 'bookings')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#D5AA36] hover:bg-[#E3C15B] text-[#11100C] font-semibold text-sm px-4 py-2.5 transition-colors whitespace-nowrap min-h-[42px]"
              >
                <span>{role === 'take' ? t.bookNow : t.navBookings}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onSwitchRole}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-black/35 hover:bg-black/55 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap min-h-[42px]"
              >
                <span>{t.switchMode}</span>
              </button>
              <button
                type="button"
                onClick={onOpenShare}
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-black/35 hover:bg-black/55 text-white text-sm font-medium px-4 py-2.5 transition-colors whitespace-nowrap min-h-[42px]"
              >
                <Share2 className="w-4 h-4 text-[#E3C15B]" />
                <span>Share App</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Location & ETA Card */}
        <div className="lg:col-span-4 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-sm font-semibold text-[#171614] dark:text-[#F4F2EC] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
                <span>{t.locationTitle}</span>
              </h2>
            </div>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mb-3 leading-relaxed">
              {role === 'take' ? t.locationHintTake : t.locationHintGive}
            </p>

            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={cityInput}
                onChange={(e) => setCityInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveLocation()}
                placeholder="Bikaner, Jaipur, Delhi..."
                className="flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[40px]"
              />
              <button
                type="button"
                onClick={handleSaveLocation}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992] hover:bg-[#FCF8EB] dark:hover:bg-[#221D11] transition-colors whitespace-nowrap min-h-[40px]"
              >
                {t.setLocation}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {CITY_PRESETS.slice(0, 5).map((city) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => {
                    setCityInput(city.name);
                    onSetManualLocation(city.name);
                  }}
                  className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                    location.label.toLowerCase() === city.name.toLowerCase()
                      ? 'border-[#B88C1E] bg-[#FCF8EB] text-[#725013] dark:border-[#D5AA36] dark:bg-[#241E11] dark:text-[#F7EDCB] font-medium'
                      : 'border-[#E5DEC9] dark:border-white/10 text-[#57524A] dark:text-[#B3AFA5] hover:border-[#B88C1E]/60'
                  }`}
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-[#EEE8D8] dark:border-white/10">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div>
                <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">{t.distance}</p>
                <p className="font-mono text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                  ~{location.distanceKm} km
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">{t.eta}</p>
                <p className="font-mono text-lg font-semibold text-[#956D15] dark:text-[#E3C15B]">
                  {location.etaText}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDetectGps}
              disabled={gpsLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#171614] dark:bg-[#25232A] hover:bg-[#2E2C27] dark:hover:bg-[#312E37] text-white text-xs font-semibold px-3 py-2.5 transition-colors disabled:opacity-60 min-h-[40px]"
            >
              <Navigation className="w-3.5 h-3.5 text-[#E3C15B]" />
              <span>{gpsLoading ? 'Detecting GPS...' : t.fetchGps}</span>
            </button>
            <p className="text-[11px] text-[#6E675C] dark:text-[#9A958A] truncate">
              Active: {location.label}
              {location.coords ? ` (${location.coords.lat.toFixed(3)}, ${location.coords.lng.toFixed(3)})` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Full-width 4-column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('wallet')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 sm:p-5 hover:border-[#B88C1E] transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#6E675C] dark:text-[#A39E93] mb-1.5">
            <span>{t.walletBalance}</span>
            <Wallet className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
          </div>
          <p className="font-mono text-2xl font-semibold text-[#171614] dark:text-[#F4F2EC] tabular-nums">
            {formatInr(walletBalance)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookings')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 sm:p-5 hover:border-[#B88C1E] transition-colors"
        >
          <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mb-1.5">{t.totalBookings}</p>
          <p className="font-mono text-2xl font-semibold text-[#171614] dark:text-[#F4F2EC] tabular-nums">
            {activeCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('bookings')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 sm:p-5 hover:border-[#B88C1E] transition-colors"
        >
          <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mb-1.5">{t.pendingOrders}</p>
          <p className="font-mono text-2xl font-semibold text-[#956D15] dark:text-[#E3C15B] tabular-nums">
            {pendingCount}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tracking')}
          className="text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-4 sm:p-5 hover:border-[#B88C1E] transition-colors"
        >
          <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mb-1.5">{t.activeTracking}</p>
          <p className="font-mono text-2xl font-semibold text-[#171614] dark:text-[#F4F2EC] tabular-nums">
            {trackingCount}
          </p>
        </button>
      </div>

      {/* Quick Services Grid */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.quickActions}
          </h2>
          {(() => {
            const waHref = buildWhatsAppUrl(
              businessSettings.whatsappNumber,
              `Hello ${businessSettings.businessName}, I need assistance from ${location.label}.`
            );
            return waHref ? (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803d] dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{t.supportWhatsapp}</span>
              </a>
            ) : null;
          })()}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className="group text-left rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 hover:border-[#B88C1E] dark:hover:border-[#D5AA36] transition-all flex items-start gap-4"
              >
                <div className="w-10 h-10 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] flex items-center justify-center shrink-0 text-[#956D15] dark:text-[#E3C15B]">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC] truncate">
                      {item.title}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[#9A9385] group-hover:text-[#B88C1E] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mt-1 leading-relaxed">
                    {item.meta}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Auto-Detected Location Government Event Rules */}
      <section className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] flex items-center justify-center shrink-0 text-[#956D15] dark:text-[#E3C15B]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {govtRules.region} — Government Event Rules
              </h2>
              <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">{govtRules.authority}</p>
            </div>
          </div>
          <div className="text-xs font-mono text-[#725013] dark:text-[#E3C15B] tabular-nums">
            Helpline {govtRules.emergencyNumbers.helpline} · Police {govtRules.emergencyNumbers.police} · Fire {govtRules.emergencyNumbers.fire} · Ambulance {govtRules.emergencyNumbers.ambulance}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular-nums">
          <div className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-3">
            <p className="text-[#6E675C] dark:text-[#A39E93]">DJ / Band Cutoff</p>
            <p className="font-mono text-base font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
              {govtRules.djCutoffTime}
            </p>
          </div>
          <div className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-3">
            <p className="text-[#6E675C] dark:text-[#A39E93]">Day / Night Sound Limit</p>
            <p className="font-mono text-base font-semibold text-[#956D15] dark:text-[#E3C15B] mt-0.5">
              {govtRules.soundLimitDayDb} / {govtRules.soundLimitNightDb} dB
            </p>
          </div>
          <div className="rounded-lg border border-[#EEE8D8] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] p-3">
            <p className="text-[#6E675C] dark:text-[#A39E93]">Festival Extension</p>
            <p className="text-[#3C3832] dark:text-[#D5D1C8] mt-0.5 leading-snug">
              {govtRules.festivalExtension}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mb-1.5">Required Permits &amp; NOCs</p>
            <ul className="space-y-1 text-[#57524A] dark:text-[#B3AFA5] list-disc list-inside">
              {govtRules.permits.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mb-1.5">Venue &amp; Safety Guidelines</p>
            <ul className="space-y-1 text-[#57524A] dark:text-[#B3AFA5] list-disc list-inside">
              {govtRules.venueRules.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Recent Bookings & Activity Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
              {t.bookingsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-[#956D15] dark:text-[#E3C15B] hover:underline"
            >
              View all
            </button>
          </div>
          {bookings.length === 0 ? (
            <p className="text-sm text-[#6E675C] dark:text-[#A39E93] py-6">{t.emptyBookings}</p>
          ) : (
            <div className="divide-y divide-[#EEE8D8] dark:divide-white/10">
              {bookings.slice(0, 4).map((b) => (
                <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#171614] dark:text-[#F4F2EC] truncate">
                      {b.packageName}
                    </p>
                    <p className="text-xs text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                      {b.invoiceNo} · {b.eventDate} · {b.locationLabel}
                    </p>
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-mono text-sm font-semibold text-[#171614] dark:text-[#F4F2EC]">
                      {formatInr(b.estimatedAmount)}
                    </p>
                    <p className="text-xs font-medium capitalize text-[#956D15] dark:text-[#E3C15B]">
                      {b.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5">
          <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC] mb-4">
            {t.recentActivity}
          </h2>
          {logs.length === 0 ? (
            <p className="text-sm text-[#6E675C] dark:text-[#A39E93] py-6">
              Activity updates from bookings, GPS, wallet, and fleet tracking will appear here.
            </p>
          ) : (
            <div className="divide-y divide-[#EEE8D8] dark:divide-white/10">
              {logs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <span className="text-[#3C3832] dark:text-[#D5D1C8] leading-snug">{log.text}</span>
                  <span className="font-mono text-[#857E72] dark:text-[#8E8A80] shrink-0 tabular-nums">
                    {log.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
