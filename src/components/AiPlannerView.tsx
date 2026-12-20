import React, { useState } from 'react';
import { Sparkles, Check, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { formatInr } from '../data/catalog';
import { GovtRuleProfile } from '../data/govtRules';
import { TranslationStrings } from '../data/i18n';
import { AiPlanResult, DraftBooking, LanguageCode, LocationState, ServiceMode } from '../types';

interface AiPlannerViewProps {
  t: TranslationStrings;
  language: LanguageCode;
  role: ServiceMode;
  location: LocationState;
  govtRules: GovtRuleProfile;
  onApplyDraft: (draft: DraftBooking) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PRESET_PROMPTS = [
  'शादी के लिए 2 जगह शाही मंडप + 5000W DJ + शाही बैंड बाजा और 2 दिन का बजट बनाओ',
  '300 guests evening reception with marriage garden, AC dome and LED dance floor',
  'हल्दी व जन्मदिन पार्टी के लिए 1 जगह शामियाना, ढोल और छोटा साउंड सेटअप बताओ',
  'Baraat procession with Punjabi/Nashik band, mega line-array rig and generator backup',
];

export function AiPlannerView({
  t,
  language,
  role,
  location,
  govtRules,
  onApplyDraft,
  onNotify,
}: AiPlannerViewProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<AiPlanResult | null>(null);

  const runPlanner = async (inputPrompt?: string) => {
    const q = (inputPrompt ?? prompt).trim();
    if (!q) {
      setError(language === 'hi' ? 'कृपया अपने इवेंट की जानकारी लिखें।' : 'Please describe your event requirements.');
      return;
    }

    const govtRuleSummary = `Region: ${govtRules.region}; Authority: ${govtRules.authority}; DJ/Band Cutoff: ${govtRules.djCutoffTime}; Day/Night Sound Limit: ${govtRules.soundLimitDayDb}/${govtRules.soundLimitNightDb} dB; Key Permits: ${govtRules.permits.slice(0, 3).join(', ')}.`;

    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          language,
          city: location.label,
          distanceKm: location.distanceKm,
          etaText: location.etaText,
          role,
          govtRules: govtRuleSummary,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.plan) {
        throw new Error(data.error || 'Could not generate event plan.');
      }
      setPlan(data.plan);
      onNotify('success', 'AI event plan ready.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach AI planner.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runPlanner();
  };

  const handleApply = (category: 'tent' | 'dj' | 'band' | 'venue') => {
    if (!plan) return;
    onApplyDraft({
      category,
      packageName: `${plan.recommendedTent} + ${plan.recommendedDj}`,
      estimatedAmount: Math.round(plan.estimatedTotalInr / Math.max(1, plan.suggestedDays)),
      spaceText: plan.suggestedSpaces,
      days: Math.max(1, plan.suggestedDays),
      notes: `${plan.title} — ${plan.logisticsNote}`,
    });
    const labelMap = { tent: 'Tent House', dj: 'DJ & Sound', band: 'Band Baja', venue: 'Hotel & Garden' };
    onNotify('success', `AI plan applied to ${labelMap[category]} booking.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
          {t.aiTitle}
        </h1>
        <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
          Tailored to {location.label} (~{location.distanceKm} km, {location.etaText}) · Auto-applies {govtRules.region} rules ({govtRules.djCutoffTime} cutoff).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-4"
        >
          <div>
            <p className="text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-2">
              Quick Templates
            </p>
            <div className="flex flex-col gap-2">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setPrompt(preset);
                    runPlanner(preset);
                  }}
                  className="text-left text-xs px-3 py-2.5 rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#3C3832] dark:text-[#D5D1C8] hover:border-[#B88C1E] transition-colors"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
              Describe Your Event
            </label>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., 2 spaces needed for wedding sangeet and reception, 400 guests, 2 days..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] resize-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-600/35 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-800 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-3 transition-colors disabled:opacity-60 min-h-[46px]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Planning...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t.getAiPlan}</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7">
          {!plan ? (
            <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-8 sm:p-10 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-[#B88C1E] mx-auto opacity-70" />
              <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
                Custom Setup &amp; Budget Blueprint
              </h2>
              <p className="text-sm text-[#6E675C] dark:text-[#A39E93] max-w-md mx-auto">
                Enter your guest count, venue spaces, duration, and celebration style to receive a realistic SK Events Pariwar plan in your selected language.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#B88C1E]/45 bg-[#FCF8EB] dark:bg-[#17140E] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DEC9] dark:border-white/10 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#171614] dark:text-[#F7EDCB]">
                    {plan.title}
                  </h2>
                  <p className="text-sm text-[#57524A] dark:text-[#C5C0B5] mt-1 leading-relaxed">
                    {plan.summary}
                  </p>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">Estimated Total</p>
                  <p className="font-mono text-2xl font-semibold text-[#725013] dark:text-[#F7EDCB]">
                    {formatInr(plan.estimatedTotalInr)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-white/80 dark:bg-[#1E1A12] p-3.5">
                  <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">Tent Setup</p>
                  <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
                    {plan.recommendedTent}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-white/80 dark:bg-[#1E1A12] p-3.5">
                  <p className="text-xs text-[#6E675C] dark:text-[#A39E93]">DJ &amp; Sound</p>
                  <p className="font-semibold text-[#171614] dark:text-[#F4F2EC] mt-0.5">
                    {plan.recommendedDj}
                  </p>
                </div>
              </div>

              <div className="text-xs text-[#6E675C] dark:text-[#B3AFA5] tabular-nums">
                {plan.suggestedSpaces} · {plan.suggestedDays} day(s) · {plan.logisticsNote}
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#725013] dark:text-[#E3C15B] mb-2">
                  Recommended Checklist
                </h3>
                <ul className="space-y-2">
                  {plan.checklist.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-[#3C3832] dark:text-[#E3DFD6]">
                      <Check className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => handleApply('tent')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-4 py-2.5 min-h-[42px]"
                >
                  <span>{t.applyToBooking} (Tent)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleApply('dj')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#B88C1E]/50 dark:border-[#D5AA36]/40 bg-white/80 dark:bg-[#1E1A12] text-[#725013] dark:text-[#EED992] font-semibold text-sm px-4 py-2.5 min-h-[42px]"
                >
                  <span>{t.applyToBooking} (DJ)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleApply('band')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#B88C1E]/50 dark:border-[#D5AA36]/40 bg-white/80 dark:bg-[#1E1A12] text-[#725013] dark:text-[#EED992] font-semibold text-sm px-4 py-2.5 min-h-[42px]"
                >
                  <span>{t.applyToBooking} (Band)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleApply('venue')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#B88C1E]/50 dark:border-[#D5AA36]/40 bg-white/80 dark:bg-[#1E1A12] text-[#725013] dark:text-[#EED992] font-semibold text-sm px-4 py-2.5 min-h-[42px]"
                >
                  <span>{t.applyToBooking} (Venue)</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
