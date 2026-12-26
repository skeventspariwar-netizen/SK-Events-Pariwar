import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Plus,
  Clock,
  Users,
  MessageCircle,
  Wallet,
  Camera,
  X,
  Minus,
  Pencil,
  Search,
  ShieldAlert,
  ArrowUpNarrowWide,
  Music,
  RotateCcw,
} from 'lucide-react';
import {
  calculateBandAdjustment,
  getBandConfig,
  getDefaultInstrumentIds,
} from '../data/bandOptions';
import { ADVANCE_RATE, formatInr } from '../data/catalog';
import { GovtRuleProfile } from '../data/govtRules';
import { TranslationStrings } from '../data/i18n';
import {
  BookingRecord,
  BusinessSettings,
  DraftBooking,
  LanguageCode,
  LocationState,
  ServiceMode,
  ServicePackage,
} from '../types';
import { buildWhatsAppUrl } from '../services/firestoreService';
import { compressImageFile } from '../utils/image';
import { MediaFrame } from './MediaFrame';

export type BookingCategorySlug = 'tent' | 'dj' | 'band' | 'venue';

const CATEGORY_LABEL_MAP: Record<BookingCategorySlug, BookingRecord['category']> = {
  tent: 'Tent House',
  dj: 'DJ & Sound',
  band: 'Band Baja',
  venue: 'Hotel & Garden',
};

function isSafeImageSrc(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('data:image/') || url.startsWith('/');
}

interface PackageBookingViewProps {
  category: BookingCategorySlug;
  t: TranslationStrings;
  language: LanguageCode;
  role: ServiceMode;
  packages: ServicePackage[];
  location: LocationState;
  govtRules: GovtRuleProfile;
  businessSettings: BusinessSettings;
  draft: DraftBooking | null;
  onClearDraft: () => void;
  onCreateBooking: (input: {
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
  }) => boolean;
  onAddCustomPackage: (pkg: Omit<ServicePackage, 'id'>) => void;
  onUpdatePackage: (id: string, updates: Partial<ServicePackage>) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PackageBookingView({
  category,
  t,
  language,
  role,
  packages,
  location,
  govtRules,
  businessSettings,
  draft,
  onClearDraft,
  onCreateBooking,
  onAddCustomPackage,
  onUpdatePackage,
  onNotify,
}: PackageBookingViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Strictly sorted ascending: lowest rate first, increasing downward
  const categoryPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages
      .filter((p) => p.category === category)
      .filter((p) => {
        if (!q) return true;
        return (
          p.nameEn.toLowerCase().includes(q) ||
          p.nameHi.toLowerCase().includes(q) ||
          p.descEn.toLowerCase().includes(q) ||
          p.descHi.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.basePrice - b.basePrice);
  }, [packages, category, searchQuery]);

  const initialFirst = useMemo(
    () => packages.filter((p) => p.category === category).sort((a, b) => a.basePrice - b.basePrice)[0],
    [packages, category]
  );

  const [selectedId, setSelectedId] = useState<string>(initialFirst?.id || '');
  const [packageName, setPackageName] = useState(
    initialFirst ? (language === 'hi' ? initialFirst.nameHi : initialFirst.nameEn) : ''
  );
  const [originalRate, setOriginalRate] = useState(initialFirst?.basePrice || 5000);
  const [estimatedAmount, setEstimatedAmount] = useState(initialFirst?.basePrice || 5000);
  const [manualRateOffset, setManualRateOffset] = useState(0);
  const initialBandConfig = useMemo(
    () => (category === 'band' && initialFirst ? getBandConfig(initialFirst.id) : null),
    [category, initialFirst]
  );
  const [bandMembers, setBandMembers] = useState<number>(initialBandConfig?.defaultMembers ?? 6);
  const [selectedInstruments, setSelectedInstruments] = useState<string[]>(
    initialBandConfig ? getDefaultInstrumentIds(initialBandConfig) : []
  );
  const [rateNote, setRateNote] = useState('');
  const [eventDate, setEventDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [days, setDays] = useState(1);
  const [spaceText, setSpaceText] = useState('1 space');
  const [guests, setGuests] = useState(150);
  const [notes, setNotes] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const bookingPhotoInputRef = useRef<HTMLInputElement>(null);

  const activeBandConfig = useMemo(
    () => (category === 'band' ? getBandConfig(selectedId) : null),
    [category, selectedId]
  );
  const bandAdjustment = useMemo(() => {
    if (!activeBandConfig) {
      return { memberDeltaAmount: 0, instrumentAddOnAmount: 0, totalAdjustment: 0 };
    }
    return calculateBandAdjustment(activeBandConfig, bandMembers, selectedInstruments);
  }, [activeBandConfig, bandMembers, selectedInstruments]);

  // Partner custom package creator / inline package editor
  const [showAddPkg, setShowAddPkg] = useState(false);
  const [newPkgName, setNewPkgName] = useState('');
  const [newPkgPrice, setNewPkgPrice] = useState('15000');
  const [newPkgCapacity, setNewPkgCapacity] = useState('100–250 guests');
  const [newPkgDesc, setNewPkgDesc] = useState('');
  const [newPkgPhoto, setNewPkgPhoto] = useState<string>('');
  const pkgPhotoInputRef = useRef<HTMLInputElement>(null);

  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editPkgPrice, setEditPkgPrice] = useState('');
  const [editPkgPhoto, setEditPkgPhoto] = useState('');
  const editPhotoInputRef = useRef<HTMLInputElement>(null);

  const categoryTitle =
    category === 'tent'
      ? t.tentTitle
      : category === 'dj'
        ? t.djTitle
        : category === 'band'
          ? t.bandTitle
          : t.venueTitle;
  const bookingCategoryLabel = CATEGORY_LABEL_MAP[category];

  useEffect(() => {
    if (draft && draft.category === category) {
      setPackageName(draft.packageName);
      setOriginalRate(draft.estimatedAmount);
      setEstimatedAmount(draft.estimatedAmount);
      if (draft.spaceText) setSpaceText(draft.spaceText);
      if (draft.days) setDays(draft.days);
      if (draft.notes) setNotes(draft.notes);
      onClearDraft();
    }
  }, [draft, category, onClearDraft]);

  const handleSelectPackage = (pkg: ServicePackage) => {
    setSelectedId(pkg.id);
    setPackageName(language === 'hi' ? pkg.nameHi : pkg.nameEn);
    setOriginalRate(pkg.basePrice);
    setManualRateOffset(0);
    if (category === 'band') {
      const cfg = getBandConfig(pkg.id);
      setBandMembers(cfg.defaultMembers);
      setSelectedInstruments(getDefaultInstrumentIds(cfg));
    }
    setEstimatedAmount(pkg.basePrice);
  };

  const applyBandPricing = (nextMembers: number, nextInstruments: string[], nextOffset = manualRateOffset) => {
    if (!activeBandConfig) return;
    const adj = calculateBandAdjustment(activeBandConfig, nextMembers, nextInstruments);
    setEstimatedAmount(Math.max(500, originalRate + adj.totalAdjustment + nextOffset));
  };

  const updateBandMembers = (nextVal: number) => {
    if (!activeBandConfig) return;
    const clamped = Math.min(activeBandConfig.maxMembers, Math.max(activeBandConfig.minMembers, Math.round(nextVal)));
    setBandMembers(clamped);
    applyBandPricing(clamped, selectedInstruments);
  };

  const toggleInstrument = (instrumentId: string) => {
    if (!activeBandConfig) return;
    const exists = selectedInstruments.includes(instrumentId);
    if (exists && selectedInstruments.length <= 1) {
      onNotify(
        'info',
        language === 'hi'
          ? 'कम से कम 1 वाद्ययंत्र चुना रहना चाहिए।'
          : 'At least 1 instrument must remain selected.'
      );
      return;
    }
    const next = exists
      ? selectedInstruments.filter((id) => id !== instrumentId)
      : [...selectedInstruments, instrumentId];
    setSelectedInstruments(next);
    applyBandPricing(bandMembers, next);
  };

  const resetBandLineup = () => {
    if (!activeBandConfig) return;
    const defaults = getDefaultInstrumentIds(activeBandConfig);
    setBandMembers(activeBandConfig.defaultMembers);
    setSelectedInstruments(defaults);
    setManualRateOffset(0);
    setEstimatedAmount(Math.max(500, originalRate));
  };

  const adjustRate = (delta: number) => {
    setEstimatedAmount((prev) => {
      const next = Math.max(500, prev + delta);
      if (category === 'band' && activeBandConfig) {
        const adj = calculateBandAdjustment(activeBandConfig, bandMembers, selectedInstruments);
        setManualRateOffset(next - (originalRate + adj.totalAdjustment));
      }
      return next;
    });
  };

  const handleBookingPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (photos.length + files.length > 3) {
      onNotify('error', language === 'hi' ? 'अधिकतम 3 फोटो लगा सकते हैं।' : 'You can attach up to 3 photos.');
      e.target.value = '';
      return;
    }
    try {
      const compressed = await Promise.all(files.map((f) => compressImageFile(f)));
      setPhotos((prev) => [...prev, ...compressed].slice(0, 3));
      onNotify('success', `${compressed.length} photo(s) attached.`);
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to attach photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleNewPkgPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file);
      setNewPkgPhoto(url);
      onNotify('success', 'Package photo attached.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleEditPkgPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFile(file);
      setEditPkgPhoto(url);
      onNotify('success', 'Updated photo ready.');
    } catch (err: unknown) {
      onNotify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const startEditPkg = (e: React.MouseEvent, pkg: ServicePackage) => {
    e.stopPropagation();
    setEditingPkgId(pkg.id);
    setEditPkgPrice(String(pkg.basePrice));
    setEditPkgPhoto(pkg.imageUrl || '');
  };

  const saveEditPkg = (pkg: ServicePackage) => {
    const base = Math.max(500, Number(editPkgPrice) || pkg.basePrice);
    const min = Math.round(base * 0.8);
    const max = Math.round(base * 1.4);
    onUpdatePackage(pkg.id, {
      basePrice: base,
      priceMin: min,
      priceMax: max,
      priceLabel: `${formatInr(min)} – ${formatInr(max)}`,
      imageUrl: editPkgPhoto || pkg.imageUrl,
    });
    if (selectedId === pkg.id) {
      setOriginalRate(base);
      setManualRateOffset(0);
      setEstimatedAmount(
        category === 'band' && activeBandConfig
          ? Math.max(500, base + bandAdjustment.totalAdjustment)
          : base
      );
    }
    setEditingPkgId(null);
  };

  const isBandCustomized = useMemo(() => {
    if (!activeBandConfig) return false;
    const defaultIds = getDefaultInstrumentIds(activeBandConfig);
    return (
      bandMembers !== activeBandConfig.defaultMembers ||
      selectedInstruments.length !== defaultIds.length ||
      defaultIds.some((id) => !selectedInstruments.includes(id))
    );
  }, [activeBandConfig, bandMembers, selectedInstruments]);

  const selectedInstrumentNames = useMemo(() => {
    if (!activeBandConfig) return [] as string[];
    return activeBandConfig.instruments
      .filter((inst) => selectedInstruments.includes(inst.id))
      .map((inst) => (language === 'hi' ? inst.nameHi : inst.nameEn));
  }, [activeBandConfig, selectedInstruments, language]);

  const bandLineupSummary = useMemo(() => {
    if (!activeBandConfig) return '';
    const instText = selectedInstrumentNames.join(', ');
    return language === 'hi'
      ? `बैंड सेटअप: ${bandMembers} सदस्य | वाद्ययंत्र: ${instText}`
      : `Band Lineup: ${bandMembers} members | Instruments: ${instText}`;
  }, [activeBandConfig, bandMembers, selectedInstrumentNames, language]);

  const spaceMultiplier = spaceText.includes('3')
    ? 1.5
    : spaceText.includes('2')
      ? 1.25
      : 1;
  const calculatedTotal = Math.round(estimatedAmount * Math.max(1, days) * spaceMultiplier);
  const advanceAmount = Math.round(calculatedTotal * ADVANCE_RATE);
  const rateDiff = estimatedAmount - originalRate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!packageName.trim() || !eventDate) {
      onNotify('error', language === 'hi' ? 'कृपया पैकेज नाम और तारीख भरें।' : 'Please enter package name and event date.');
      return;
    }
    if (role === 'take' && !spaceText.trim()) {
      onNotify('error', language === 'hi' ? 'कृपया बताएं कितनी जगह में लगाना है।' : 'Please specify how many spaces are needed.');
      return;
    }
    const combinedNotes = [bandLineupSummary, notes.trim()].filter(Boolean).join('\n');
    const ok = onCreateBooking({
      category: bookingCategoryLabel,
      packageName: packageName.trim(),
      eventDate,
      days: Math.max(1, days),
      spaceText: role === 'take' ? spaceText.trim() : 'Partner Listing / Dispatch',
      guests: Math.max(10, guests),
      originalRate: Math.round(originalRate * Math.max(1, days) * spaceMultiplier),
      estimatedAmount: calculatedTotal,
      rateNote:
        rateNote.trim() ||
        (rateDiff !== 0
          ? `${isBandCustomized ? `Band customized (${bandMembers} members) · ` : ''}${role === 'take' ? 'Customer' : 'Partner'} adjusted daily rate ${rateDiff > 0 ? '+' : ''}${formatInr(rateDiff)}`
          : ''),
      photos,
      payAdvance: false,
      notes: combinedNotes,
    });

    if (ok) {
      setNotes('');
      setRateNote('');
      setPhotos([]);
    }
  };

  const handleCreateCustomPackage = (e: React.FormEvent) => {
    e.preventDefault();
    const base = Math.max(500, Number(newPkgPrice) || 0);
    if (!newPkgName.trim()) {
      onNotify('error', 'Please enter a package title.');
      return;
    }
    onAddCustomPackage({
      category,
      nameEn: newPkgName.trim(),
      nameHi: newPkgName.trim(),
      descEn: newPkgDesc.trim() || 'Partner custom setup package.',
      descHi: newPkgDesc.trim() || 'पार्टनर कस्टम सेटअप पैकेज।',
      priceMin: base,
      priceMax: Math.round(base * 1.4),
      basePrice: base,
      priceLabel: `${formatInr(base)} – ${formatInr(Math.round(base * 1.4))}`,
      capacity: newPkgCapacity.trim() || '100+ guests',
      setupTime: '3–4 hrs',
      imageUrl: newPkgPhoto || undefined,
      inclusions: ['Custom setup & crew', 'On-site technician', 'Transport estimate included'],
      isCustom: true,
    });
    setNewPkgName('');
    setNewPkgDesc('');
    setNewPkgPhoto('');
    setShowAddPkg(false);
  };

  const waHref = buildWhatsAppUrl(
    businessSettings.whatsappNumber,
    `Hello ${businessSettings.businessName}, I am interested in ${packageName} (${bookingCategoryLabel})${bandLineupSummary ? ` — ${bandLineupSummary}` : ''} on ${eventDate} for ${days} day(s), ${spaceText}, location: ${location.label} (~${location.distanceKm} km). Rate: ${formatInr(calculatedTotal)} | 70% Advance: ${formatInr(advanceAmount)}.`
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {categoryTitle}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1">
            {location.label} · ~{location.distanceKm} km · {location.etaText} · 70% Advance Policy
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddPkg((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-4 py-2.5 transition-colors min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          <span>{role === 'give' ? 'Add Package & Photo' : 'Suggest Custom Setup'}</span>
        </button>
      </div>

      {/* Auto-Detected Location Govt Rules Strip */}
      <div className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-[#FCF8EB] dark:bg-[#19160E] px-4 py-3 text-xs text-[#3C3832] dark:text-[#D5D1C8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-[#725013] dark:text-[#EED992]">
              {govtRules.region} Local Rules · Cutoff {govtRules.djCutoffTime} · Day {govtRules.soundLimitDayDb} dB / Night {govtRules.soundLimitNightDb} dB
            </p>
            <p className="text-[#57524A] dark:text-[#B3AFA5]">
              {category === 'dj' || category === 'band'
                ? govtRules.permits.slice(0, 2).join(' · ')
                : category === 'venue'
                  ? govtRules.venueRules.slice(0, 2).join(' · ')
                  : govtRules.permits[0]}
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] text-[#725013] dark:text-[#E3C15B] whitespace-nowrap shrink-0">
          Emergency: {govtRules.emergencyNumbers.helpline}
        </span>
      </div>

      {/* Search + Ascending Price Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#857E72] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${bookingCategoryLabel.toLowerCase()} options...`}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[42px]"
          />
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#725013] dark:text-[#E3C15B]">
          <ArrowUpNarrowWide className="w-3.5 h-3.5" />
          <span>{categoryPackages.length} options · Low to High Rate</span>
        </p>
      </div>

      {/* Add Custom Package / Upload Photo Form */}
      {showAddPkg && (
        <form
          onSubmit={handleCreateCustomPackage}
          className="rounded-xl border border-[#B88C1E]/50 bg-[#FCF8EB] dark:bg-[#19160E] p-5 space-y-4"
        >
          <h2 className="font-semibold text-sm text-[#725013] dark:text-[#EED992]">
            {role === 'give' ? 'New Partner Rate Card Listing' : 'Add Custom Setup with Photo'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={newPkgName}
              onChange={(e) => setNewPkgName(e.target.value)}
              placeholder="Package title"
              className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E]"
            />
            <input
              type="number"
              required
              min={500}
              value={newPkgPrice}
              onChange={(e) => setNewPkgPrice(e.target.value)}
              placeholder="Base rate (INR)"
              className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] tabular-nums"
            />
            <input
              type="text"
              value={newPkgCapacity}
              onChange={(e) => setNewPkgCapacity(e.target.value)}
              placeholder="Capacity (e.g. 200 guests)"
              className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E]"
            />
          </div>
          <input
            type="text"
            value={newPkgDesc}
            onChange={(e) => setNewPkgDesc(e.target.value)}
            placeholder="Brief description of what is included"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E]"
          />
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={pkgPhotoInputRef}
              type="file"
              accept="image/*"
              onChange={handleNewPkgPhoto}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => pkgPhotoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 bg-white dark:bg-[#141318] text-[#725013] dark:text-[#EED992]"
            >
              <Camera className="w-4 h-4" />
              <span>{newPkgPhoto ? 'Change Photo' : 'Upload Package Photo'}</span>
            </button>
            {newPkgPhoto && (
              <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#D8CEB3]">
                <img src={newPkgPhoto} alt="Preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setNewPkgPhoto('')}
                  className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                  aria-label="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowAddPkg(false)}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#57524A] dark:text-[#B3AFA5]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C]"
            >
              {t.save}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Packages Grid */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryPackages.map((pkg) => {
            const isSelected = selectedId === pkg.id;
            const title = language === 'hi' ? pkg.nameHi : pkg.nameEn;
            const desc = language === 'hi' ? pkg.descHi : pkg.descEn;
            const isEditing = editingPkgId === pkg.id;

            return (
              <div
                key={pkg.id}
                onClick={() => !isEditing && handleSelectPackage(pkg)}
                className={`text-left rounded-xl border overflow-hidden transition-all flex flex-col bg-white dark:bg-[#141318] cursor-pointer ${
                  isSelected
                    ? 'border-[#B88C1E] dark:border-[#D5AA36] ring-1 ring-[#B88C1E]/40 dark:ring-[#D5AA36]/40'
                    : 'border-[#E5DEC9] dark:border-white/10 hover:border-[#B88C1E]/60'
                }`}
              >
                <div className="relative">
                  <MediaFrame
                    src={isSafeImageSrc(pkg.imageUrl) ? pkg.imageUrl : undefined}
                    alt={title}
                    className="aspect-[4/3] w-full"
                    fallbackLabel={title}
                  />
                  <button
                    type="button"
                    onClick={(e) => startEditPkg(e, pkg)}
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/70 hover:bg-black/85 text-white text-[11px] font-medium backdrop-blur-xs"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Rate / Photo</span>
                  </button>
                </div>

                {isEditing ? (
                  <div
                    className="p-4 space-y-3 bg-[#FCF8EB] dark:bg-[#1A1710]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="text-xs font-semibold text-[#725013] dark:text-[#EED992]">
                      Update Base Rate &amp; Photo
                    </p>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={editPkgPrice}
                      onChange={(e) => setEditPkgPrice(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] tabular-nums"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        ref={editPhotoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleEditPkgPhoto}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => editPhotoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318]"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Change Photo</span>
                      </button>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingPkgId(null)}
                        className="px-3 py-1.5 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditPkg(pkg)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#B88C1E] dark:bg-[#D5AA36] text-white dark:text-[#11100C]"
                      >
                        {t.save}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <h3 className="font-semibold text-sm text-[#171614] dark:text-[#F4F2EC]">
                          {title}
                        </h3>
                        {isSelected && <Check className="w-4 h-4 text-[#B88C1E] dark:text-[#E3C15B] shrink-0" />}
                      </div>
                      <p className="font-mono text-sm font-semibold text-[#956D15] dark:text-[#E3C15B] mb-2 tabular-nums">
                        {pkg.priceLabel}
                      </p>
                      <p className="text-xs text-[#6E675C] dark:text-[#A39E93] leading-relaxed mb-3">
                        {desc}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#57524A] dark:text-[#B3AFA5] mb-3">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" /> {pkg.capacity}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {pkg.setupTime}
                        </span>
                        {category === 'band' && (
                          <span className="inline-flex items-center gap-1 text-[#725013] dark:text-[#E3C15B] font-medium">
                            <Music className="w-3 h-3" /> {getBandConfig(pkg.id).defaultMembers} {language === 'hi' ? 'सदस्य' : 'members'} · {getBandConfig(pkg.id).instruments.length} {language === 'hi' ? 'इंस्ट्रूमेंट' : 'options'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="border-t border-[#EEE8D8] dark:border-white/10 pt-2.5 text-[11px] text-[#6E675C] dark:text-[#A39E93]">
                      {pkg.inclusions.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Booking Confirmation Panel */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 xl:sticky xl:top-20 rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
              {role === 'take' ? t.confirmBooking : 'Log Partner Order'}
            </h2>
            <p className="text-xs text-[#6E675C] dark:text-[#A39E93] mt-0.5">
              {location.label} · ~{location.distanceKm} km · {location.etaText}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
              Package Name
            </label>
            <input
              type="text"
              required
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
                {t.eventDate}
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              />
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
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] tabular-nums min-h-[44px]"
              />
            </div>
          </div>

          {/* Interactive Band Baja Member Count & Instrument Selector */}
          {category === 'band' && activeBandConfig && (
            <div className="rounded-xl border border-[#D8CEB3] dark:border-[#D5AA36]/35 bg-[#FCF8EB] dark:bg-[#19160E] p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#725013] dark:text-[#F7EDCB]">
                    <Music className="w-4 h-4 text-[#B88C1E] dark:text-[#E3C15B]" />
                    <span>{language === 'hi' ? 'बैंड सदस्य व वाद्ययंत्र चुनें' : 'Band Members & Instruments'}</span>
                  </h3>
                  <p className="text-[11px] text-[#6E675C] dark:text-[#A39E93] mt-0.5">
                    {language === 'hi'
                      ? `सदस्य सीमा: ${activeBandConfig.minMembers}–${activeBandConfig.maxMembers} · ±${formatInr(activeBandConfig.perMemberRate)}/सदस्य`
                      : `Crew range: ${activeBandConfig.minMembers}–${activeBandConfig.maxMembers} · ±${formatInr(activeBandConfig.perMemberRate)}/member`}
                  </p>
                </div>
                {(isBandCustomized || manualRateOffset !== 0) && (
                  <button
                    type="button"
                    onClick={resetBandLineup}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#725013] dark:text-[#E3C15B] hover:underline shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{language === 'hi' ? 'रीसेट' : 'Reset'}</span>
                  </button>
                )}
              </div>

              {/* Member Count Adjuster */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3C3832] dark:text-[#D5D1C8]">
                    {language === 'hi' ? 'सदस्यों की संख्या' : 'Band Member Count'}
                  </span>
                  <span className="font-mono text-[11px] text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                    {language === 'hi' ? `डिफ़ॉल्ट: ${activeBandConfig.defaultMembers}` : `Default: ${activeBandConfig.defaultMembers}`}
                    {bandAdjustment.memberDeltaAmount !== 0 && (
                      <span
                        className={`ml-2 font-semibold ${
                          bandAdjustment.memberDeltaAmount > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {bandAdjustment.memberDeltaAmount > 0 ? '+' : ''}
                        {formatInr(bandAdjustment.memberDeltaAmount)}
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateBandMembers(bandMembers - 1)}
                    disabled={bandMembers <= activeBandConfig.minMembers}
                    className="inline-flex items-center justify-center rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] px-3 min-h-[42px] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Decrease band member count"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={activeBandConfig.minMembers}
                    max={activeBandConfig.maxMembers}
                    value={bandMembers}
                    onChange={(e) => updateBandMembers(Number(e.target.value) || activeBandConfig.minMembers)}
                    aria-label="Band member count"
                    className="flex-1 px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] tabular-nums min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={() => updateBandMembers(bandMembers + 1)}
                    disabled={bandMembers >= activeBandConfig.maxMembers}
                    className="inline-flex items-center justify-center rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] px-3 min-h-[42px] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] disabled:opacity-40 disabled:cursor-not-allowed"
                    aria-label="Increase band member count"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Instrument Selector Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#3C3832] dark:text-[#D5D1C8]">
                    {language === 'hi' ? 'वाद्ययंत्र चुनें / जोड़ें' : 'Select / Add Instruments'}
                  </span>
                  <span className="font-mono text-[11px] text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                    {selectedInstruments.length}/{activeBandConfig.instruments.length} {language === 'hi' ? 'चुने गए' : 'selected'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeBandConfig.instruments.map((inst) => {
                    const checked = selectedInstruments.includes(inst.id);
                    const instName = language === 'hi' ? inst.nameHi : inst.nameEn;
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => toggleInstrument(inst.id)}
                        aria-pressed={checked}
                        className={`flex items-start justify-between gap-2 text-left rounded-lg border px-3 py-2.5 text-xs transition-colors min-h-[44px] ${
                          checked
                            ? 'border-[#B88C1E] bg-white text-[#171614] dark:border-[#D5AA36] dark:bg-[#241E11] dark:text-[#F7EDCB]'
                            : 'border-[#E5DEC9] bg-white/60 text-[#6E675C] dark:border-white/10 dark:bg-[#141318] dark:text-[#A39E93] hover:border-[#B88C1E]/50'
                        }`}
                      >
                        <span className="flex items-start gap-2 min-w-0">
                          <span
                            className={`mt-0.5 inline-flex items-center justify-center w-4 h-4 rounded border shrink-0 ${
                              checked
                                ? 'border-[#B88C1E] bg-[#B88C1E] text-white dark:border-[#D5AA36] dark:bg-[#D5AA36] dark:text-[#11100C]'
                                : 'border-[#CFC5AA] dark:border-white/25'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className="font-medium leading-snug break-words">{instName}</span>
                        </span>
                        <span className="font-mono text-[11px] whitespace-nowrap shrink-0 text-[#956D15] dark:text-[#E3C15B]">
                          {inst.included
                            ? language === 'hi'
                              ? 'शामिल'
                              : 'Incl.'
                            : `+${formatInr(inst.pricePerDay)}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 border-t border-[#E5DEC9] dark:border-white/10 flex items-center justify-between text-[11px] text-[#57524A] dark:text-[#B3AFA5] tabular-nums">
                <span>
                  {language === 'hi' ? 'कस्टम सेटअप अंतर (प्रति दिन)' : 'Lineup adjustment (per day)'}
                </span>
                <span className="font-mono font-semibold text-[#725013] dark:text-[#E3C15B]">
                  {bandAdjustment.totalAdjustment === 0
                    ? language === 'hi'
                      ? 'बेस रेट में शामिल'
                      : 'Base rate'
                    : `${bandAdjustment.totalAdjustment > 0 ? '+' : ''}${formatInr(bandAdjustment.totalAdjustment)}`}
                </span>
              </div>
            </div>
          )}

          {/* Negotiable / Adjustable Daily Rate (Both Customer & Partner) */}
          <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#19181E] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#57524A] dark:text-[#B3AFA5]">
                Daily Rate · Adjust Price (₹)
              </span>
              {rateDiff !== 0 && (
                <span className={`font-mono font-semibold tabular-nums ${rateDiff < 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                  {rateDiff > 0 ? '+' : ''}{formatInr(rateDiff)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustRate(-1000)}
                className="inline-flex items-center justify-center rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] px-3 min-h-[42px] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E]"
                aria-label="Decrease rate by 1000"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={500}
                step={500}
                value={estimatedAmount}
                onChange={(e) => {
                  const next = Math.max(500, Number(e.target.value) || 0);
                  setEstimatedAmount(next);
                  if (category === 'band' && activeBandConfig) {
                    const adj = calculateBandAdjustment(activeBandConfig, bandMembers, selectedInstruments);
                    setManualRateOffset(next - (originalRate + adj.totalAdjustment));
                  }
                }}
                className="flex-1 px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC] tabular-nums min-h-[42px]"
              />
              <button
                type="button"
                onClick={() => adjustRate(1000)}
                className="inline-flex items-center justify-center rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] px-3 min-h-[42px] text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E]"
                aria-label="Increase rate by 1000"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={rateNote}
              onChange={(e) => setRateNote(e.target.value)}
              placeholder="Rate note (e.g., discount request / extra decor included)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-white dark:bg-[#141318] text-[#171614] dark:text-[#F4F2EC]"
            />
          </div>

          {role === 'take' && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5]">
                {t.spaceQuestion}
              </label>
              <input
                type="text"
                required
                value={spaceText}
                onChange={(e) => setSpaceText(e.target.value)}
                placeholder={t.spacePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
              />
              <div className="flex flex-wrap gap-2">
                {['1 space', '2 spaces (+25%)', '3+ spaces (+50%)'].map((label) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setSpaceText(label)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      spaceText === label
                        ? 'border-[#B88C1E] bg-[#FCF8EB] text-[#725013] dark:border-[#D5AA36] dark:bg-[#241E11] dark:text-[#F7EDCB]'
                        : 'border-[#E5DEC9] dark:border-white/10 text-[#57524A] dark:text-[#B3AFA5] hover:border-[#B88C1E]/60'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
              {t.guestsCount}
            </label>
            <input
              type="number"
              min={10}
              step={10}
              value={guests}
              onChange={(e) => setGuests(Math.max(10, Number(e.target.value) || 50))}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] tabular-nums min-h-[44px]"
            />
          </div>

          {/* Photo Attachment (Venue / Reference Photos) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-[#57524A] dark:text-[#B3AFA5]">
                Attach Venue / Setup Photos (Max 3)
              </label>
              <button
                type="button"
                onClick={() => bookingPhotoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 text-[#725013] dark:text-[#EED992]"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Add Photo</span>
              </button>
              <input
                ref={bookingPhotoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleBookingPhotos}
                className="hidden"
              />
            </div>
            {photos.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {photos.map((url, idx) => (
                  <div key={idx} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#D8CEB3]">
                    <img src={url} alt={`Venue photo ${idx + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5"
                      aria-label="Remove photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#57524A] dark:text-[#B3AFA5] mb-1.5">
              {t.notesLabel}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Color theme, arrival timing, gate clearance, generator needs..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] resize-none"
            />
          </div>

          {/* Summary Box with 70% Advance */}
          <div className="rounded-lg border border-[#E5DEC9] dark:border-white/10 bg-[#FAF8F4] dark:bg-[#19181E] p-4 space-y-2 tabular-nums">
            <div className="flex items-center justify-between text-xs text-[#6E675C] dark:text-[#A39E93]">
              <span>Estimated Total ({days}d × {spaceMultiplier}x)</span>
              <span className="font-mono text-lg font-semibold text-[#171614] dark:text-[#F4F2EC]">
                {formatInr(calculatedTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#6E675C] dark:text-[#A39E93]">
              <span>70% Advance Required</span>
              <span className="font-mono font-semibold text-[#956D15] dark:text-[#E3C15B]">
                {formatInr(advanceAmount)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E5DEC9] dark:border-white/10 flex items-start gap-2 text-[11px] text-[#57524A] dark:text-[#B3AFA5]">
              <Wallet className="w-3.5 h-3.5 text-[#956D15] dark:text-[#E3C15B] shrink-0 mt-0.5" />
              <span>
                After confirming, pay the 70% advance via UPI (PhonePe / GPay / Paytm) inside <strong>Bookings</strong> and submit your UTR for verification.
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="submit"
              className="w-full rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-3 transition-colors min-h-[46px]"
            >
              {t.confirmBooking}
            </button>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-transparent hover:bg-[#FAF8F4] dark:hover:bg-white/5 text-[#171614] dark:text-[#F4F2EC] font-medium text-sm px-5 py-2.5 transition-colors min-h-[42px]"
              >
                <MessageCircle className="w-4 h-4 text-[#15803d] dark:text-emerald-400" />
                <span>{t.shareWhatsapp}</span>
              </a>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
