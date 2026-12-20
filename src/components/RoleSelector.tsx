import { CalendarCheck, Truck, ArrowRight, Check } from 'lucide-react';
import { TranslationStrings } from '../data/i18n';
import { ServiceMode } from '../types';

interface RoleSelectorProps {
  t: TranslationStrings;
  userEmail: string;
  currentRole: ServiceMode;
  onSelect: (mode: ServiceMode) => void;
}

export function RoleSelector({ t, userEmail, currentRole, onSelect }: RoleSelectorProps) {
  return (
    <div className="min-h-[100dvh] pt-safe pb-safe flex items-center justify-center p-6 bg-[#F8F6F1] dark:bg-[#0B0B0E]">
      <div className="w-full max-w-3xl">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#956D15] dark:text-[#E3C15B] mb-2">
            {t.brand} · {userEmail}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F4F2EC] mb-2">
            {t.roleTitle}
          </h1>
          <p className="text-sm text-[#57524A] dark:text-[#B3AFA5] max-w-xl">
            {t.roleSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          <button
            type="button"
            onClick={() => onSelect('take')}
            className={`group text-left rounded-xl border p-6 transition-all flex flex-col justify-between bg-white dark:bg-[#141318] hover:border-[#B88C1E] dark:hover:border-[#D5AA36] ${
              currentRole === 'take'
                ? 'border-[#B88C1E] dark:border-[#D5AA36]'
                : 'border-[#E5DEC9] dark:border-white/12'
            }`}
          >
            <div>
              <div className="w-11 h-11 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] border border-[#E5DEC9] dark:border-[#D5AA36]/30 flex items-center justify-center mb-5 text-[#956D15] dark:text-[#E3C15B]">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC] mb-2">
                {t.takeTitle}
              </h2>
              <p className="text-sm text-[#57524A] dark:text-[#B3AFA5] leading-relaxed mb-5">
                {t.takeDesc}
              </p>
              <ul className="space-y-2 text-xs text-[#57524A] dark:text-[#B3AFA5] mb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>Tent House, Mandap &amp; 5000W+ DJ Booking</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>Regional Cost Calculator &amp; AI Planner</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>70% Advance Wallet Payment &amp; Invoices</span>
                </li>
              </ul>
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#956D15] dark:text-[#E3C15B] pt-4 border-t border-[#EEE8D8] dark:border-white/10">
              <span>{t.modeCustomer}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelect('give')}
            className={`group text-left rounded-xl border p-6 transition-all flex flex-col justify-between bg-white dark:bg-[#141318] hover:border-[#B88C1E] dark:hover:border-[#D5AA36] ${
              currentRole === 'give'
                ? 'border-[#B88C1E] dark:border-[#D5AA36]'
                : 'border-[#E5DEC9] dark:border-white/12'
            }`}
          >
            <div>
              <div className="w-11 h-11 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] border border-[#E5DEC9] dark:border-[#D5AA36]/30 flex items-center justify-center mb-5 text-[#956D15] dark:text-[#E3C15B]">
                <Truck className="w-5 h-5" />
              </div>
              <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC] mb-2">
                {t.giveTitle}
              </h2>
              <p className="text-sm text-[#57524A] dark:text-[#B3AFA5] leading-relaxed mb-5">
                {t.giveDesc}
              </p>
              <ul className="space-y-2 text-xs text-[#57524A] dark:text-[#B3AFA5] mb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>Add Custom Service Packages &amp; Rates</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>Confirm, Dispatch &amp; Complete Orders</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0" />
                  <span>Share Live Fleet GPS &amp; Crew ETA</span>
                </li>
              </ul>
            </div>
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#956D15] dark:text-[#E3C15B] pt-4 border-t border-[#EEE8D8] dark:border-white/10">
              <span>{t.modeProvider}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
