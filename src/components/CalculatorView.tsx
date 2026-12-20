import { useMemo, useState } from 'react';
import { ArrowRight, Calculator, ShieldAlert } from 'lucide-react';
import { ADVANCE_RATE, CITY_PRESETS, formatInr } from '../data/catalog';
import { GovtRuleProfile } from '../data/govtRules';
import { TranslationStrings } from '../data/i18n';
import { DraftBooking, LocationState } from '../types';

interface CalculatorViewProps {
  t: TranslationStrings;
  location: LocationState;
  govtRules: GovtRuleProfile;
  onApplyDraft: (draft: DraftBooking) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const TENT_OPTIONS = [
  { label: 'No Tent Setup', value: 0 },
  { label: 'Chairs, Tables & Lighting (~₹10,000)', value: 10000 },
  { label: 'Shamiyana & Cooler (~₹12,000)', value: 12000 },
  { label: 'Royal Mandap & Stage (~₹40,000)', value: 40000 },
  { label: 'German Hangar AC Dome (~₹1,20,000)', value: 120000 },
];

const DJ_OPTIONS = [
  { label: 'No DJ / Sound / Band', value: 0 },
  { label: 'Dhol / Basic Band (~₹5,000)', value: 5000 },
  { label: 'Party Sound 2000W–3000W (~₹7,500)', value: 7500 },
  { label: '5000W+ DJ System (~₹18,000)', value: 18000 },
  { label: 'Brass/Punjabi Band + LED (~₹30,000)', value: 30000 },
  { label: 'Mega Concert / Baraat (~₹45,000)', value: 45000 },
];

export function CalculatorView({ t, location, govtRules, onApplyDraft, onNotify }: CalculatorViewProps) {
  const [cityName, setCityName] = useState(location.label);
  const [areaMult, setAreaMult] = useState(1.0);
  const [spaceMult, setSpaceMult] = useState(1.0);
  const [days, setDays] = useState(1);
  const [tentPrice, setTentPrice] = useState(40000);
  const [djPrice, setDjPrice] = useState(18000);
  const [includeGenerator, setIncludeGenerator] = useState(false);

  const calc = useMemo(() => {
    const baseEquipment = tentPrice + djPrice;
    const adjusted = baseEquipment * areaMult * spaceMult * days;
    const transport = baseEquipment > 0 ? Math.round(Math.max(1200, location.distanceKm * 180)) : 0;
    const dgCost = includeGenerator ? 6500 * days : 0;
    const total = Math.round(adjusted + transport + dgCost);
    const advance = Math.round(total * ADVANCE_RATE);
    return { baseEquipment, adjusted: Math.round(adjusted), transport, dgCost, total, advance };
  }, [tentPrice, djPrice, areaMult, spaceMult, days, location.distanceKm, includeGenerator]);

  const selectedSpaceLabel =
    spaceMult === 1.5 ? '3+ spaces (+50%)' : spaceMult === 1.25 ? '2 spaces (+25%)' : '1 space';

  const handleCitySelect = (val: string) => {
    setCityName(val);
    const matched = CITY_PRESETS.find((c) => c.name.toLowerCase() === val.trim().toLowerCase());
    if (matched) setAreaMult(matched.multiplier);
  };

  const applyTo = (target: 'tent' | 'dj' | 'band' | 'venue') => {
    const tentLabel = TENT_OPTIONS.find((o) => o.value === tentPrice)?.label.split(' (')[0] || '';
    const djLabel = DJ_OPTIONS.find((o) => o.value === djPrice)?.label.split(' (')[0] || '';
    const summaryParts = [
      tentPrice > 0 ? tentLabel : null,
      djPrice > 0 ? djLabel : null,
    ].filter(Boolean);
    const packageName =
      summaryParts.length > 0
        ? `${summaryParts.join(' + ')} (${cityName || location.label})`
        : `Custom Estimate (${cityName || location.label})`;

    onApplyDraft({
      category: target,
      packageName,
      estimatedAmount: Math.round(calc.total / Math.max(1, days)),
      spaceText: selectedSpaceLabel,
      days,
      notes: `Estimated from Calculator: ${cityName || location.label}, Area ${areaMult}x, Transport ~${formatInr(calc.transport)}${includeGenerator ? ', DG Included' : ''}.`,
    });
    const labelMap = { tent: 'Tent House', dj: 'DJ & Sound', band: 'Band Baja', venue: 'Hotel & Garden' };
    onNotify('success', `Estimate (${formatInr(calc.total)}) applied to ${labelMap[target]} booking.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
          {t.calcTitle}
        </h1>
        <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
          Calculate multi-day, multi-space budgets adjusted for city tier and crew transport (~{location.distanceKm} km).
        </p>
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FCF8EB] dark:bg-[#19160E] px-3 py-2 text-xs text-[#57524A] dark:text-[#D5D1C8]">
          <ShieldAlert className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
          <span>
            <strong>{govtRules.region}:</strong> Cutoff {govtRules.djCutoffTime} · Day {govtRules.soundLimitDayDb} dB / Night {govtRules.soundLimitNightDb} dB
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Region / City Tier
              </label>
              <select
                value={areaMult}
                onChange={(e) => setAreaMult(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              >
                <option value={0.9}>Rural / Town (0.9x)</option>
                <option value={1.0}>Mid-Size City / District (1.0x)</option>
                <option value={1.35}>Metro / Major City (1.35x)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                City / Venue Name
              </label>
              <input
                type="text"
                value={cityName}
                onChange={(e) => handleCitySelect(e.target.value)}
                list="sk-cities"
                placeholder="Bikaner, Jaipur, Mumbai..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              />
              <datalist id="sk-cities">
                {CITY_PRESETS.map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Number of Spaces
              </label>
              <select
                value={spaceMult}
                onChange={(e) => setSpaceMult(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              >
                <option value={1.0}>1 space (Standard)</option>
                <option value={1.25}>2 spaces (+25%)</option>
                <option value={1.5}>3+ spaces (+50%)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                {t.eventDays}
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={days}
                onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] tabular-nums min-h-[44px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                Tent House Setup
              </label>
              <select
                value={tentPrice}
                onChange={(e) => setTentPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              >
                {TENT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                DJ &amp; Sound Rig
              </label>
              <select
                value={djPrice}
                onChange={(e) => setDjPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              >
                {DJ_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#19181E] px-4 py-3 cursor-pointer">
            <span className="flex items-center gap-2.5 text-sm font-medium text-[#171614] dark:text-[#F4F2EC]">
              <input
                type="checkbox"
                checked={includeGenerator}
                onChange={(e) => setIncludeGenerator(e.target.checked)}
                className="w-4 h-4 accent-[#B88C1E]"
              />
              <span>Include Silent DG Power Generator Backup</span>
            </span>
            <span className="font-mono text-xs font-semibold text-[#956D15] dark:text-[#E3C15B] tabular-nums">
              +₹6,500 / day
            </span>
          </label>
        </div>

        {/* Result Breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-[#B88C1E]/45 bg-[#FCF8EB] dark:bg-[#17140E] p-6 space-y-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#956D15] dark:text-[#E3C15B]">
            <Calculator className="w-4 h-4" />
            <span>Live Estimate Summary</span>
          </div>

          <div>
            <p className="text-xs text-[#6E675C] dark:text-[#B3AFA5]">Estimated Total Cost</p>
            <p className="font-mono text-4xl font-semibold text-[#171614] dark:text-[#F7EDCB] tabular-nums mt-1">
              {formatInr(calc.total)}
            </p>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mt-1 tabular-nums">
              Required 70% advance: <strong className="font-mono text-[#725013] dark:text-[#E3C15B]">{formatInr(calc.advance)}</strong>
            </p>
          </div>

          <div className="border-t border-[#E5DEC9] dark:border-white/10 pt-4 space-y-2.5 text-xs tabular-nums">
            <div className="flex justify-between text-[#57524A] dark:text-[#C5C0B5]">
              <span>Equipment ({days}d × {areaMult}x city × {spaceMult}x space)</span>
              <span className="font-mono font-medium">{formatInr(calc.adjusted)}</span>
            </div>
            <div className="flex justify-between text-[#57524A] dark:text-[#C5C0B5]">
              <span>Crew Transport (~{location.distanceKm} km)</span>
              <span className="font-mono font-medium">{formatInr(calc.transport)}</span>
            </div>
            {includeGenerator && (
              <div className="flex justify-between text-[#57524A] dark:text-[#C5C0B5]">
                <span>Silent DG Generator ({days}d)</span>
                <span className="font-mono font-medium">{formatInr(calc.dgCost)}</span>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => applyTo('tent')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-4 py-3 transition-colors min-h-[44px]"
            >
              <span>Apply to Tent Booking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => applyTo('dj')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#B88C1E]/50 dark:border-[#D5AA36]/40 bg-white/80 dark:bg-[#1E1A12] hover:bg-white dark:hover:bg-[#272217] text-[#725013] dark:text-[#EED992] font-semibold text-sm px-4 py-2.5 transition-colors min-h-[42px]"
            >
              <span>Apply to DJ Booking</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
