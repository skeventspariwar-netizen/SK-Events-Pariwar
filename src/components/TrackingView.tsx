import React, { useState } from 'react';
import { Navigation, Plus, Phone, Check, Truck } from 'lucide-react';
import { TranslationStrings } from '../data/i18n';
import { LocationState, TrackingStage, TrackingUnit } from '../types';

interface TrackingViewProps {
  t: TranslationStrings;
  location: LocationState;
  units: TrackingUnit[];
  gpsLoading: boolean;
  onDetectGps: () => void;
  onAddUnit: (unit: Omit<TrackingUnit, 'id' | 'updatedAt'>) => void;
  onUpdateStage: (id: string, stage: TrackingStage) => void;
}

const STAGES: Array<{ id: TrackingStage; label: string }> = [
  { id: 'packed', label: 'Packed' },
  { id: 'dispatched', label: 'Dispatched' },
  { id: 'en_route', label: 'On The Way' },
  { id: 'arrived', label: 'Arrived' },
  { id: 'setup_done', label: 'Setup Done' },
];

export function TrackingView({
  t,
  location,
  units,
  gpsLoading,
  onDetectGps,
  onAddUnit,
  onUpdateStage,
}: TrackingViewProps) {
  const [unitName, setUnitName] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [stage, setStage] = useState<TrackingStage>('dispatched');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    onAddUnit({
      unitName: unitName.trim(),
      driverName: driverName.trim() || 'Assigned Crew Lead',
      driverPhone: driverPhone.replace(/\D/g, '') || '9876543210',
      vehicleNo: vehicleNo.trim().toUpperCase() || 'RJ-07-XX-0000',
      bookingRef: 'MANUAL',
      locationLabel: location.label,
      distanceKm: location.distanceKm,
      etaText: location.etaText,
      stage,
    });
    setUnitName('');
    setDriverName('');
    setDriverPhone('');
    setVehicleNo('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#171614] dark:text-[#F4F2EC]">
            {t.trackingTitle}
          </h1>
          <p className="text-sm text-[#6E675C] dark:text-[#A39E93] mt-1 tabular-nums">
            Current Reference: {location.label} · ~{location.distanceKm} km · {location.etaText}
          </p>
        </div>
        <button
          type="button"
          onClick={onDetectGps}
          disabled={gpsLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-[#D8CEB3] dark:border-[#D5AA36]/40 bg-white dark:bg-[#141318] px-4 py-2.5 text-xs font-semibold text-[#725013] dark:text-[#EED992] hover:bg-[#FCF8EB] dark:hover:bg-[#221D11] min-h-[42px]"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>{gpsLoading ? 'Fetching GPS...' : t.fetchGps}</span>
        </button>
      </div>

      {/* Active Dispatched Fleet Units */}
      <div className="space-y-4">
        {units.map((u) => {
          const activeIndex = STAGES.findIndex((s) => s.id === u.stage);
          return (
            <div
              key={u.id}
              className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#FCF8EB] dark:bg-[#221D11] flex items-center justify-center text-[#956D15] dark:text-[#E3C15B] shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-[#171614] dark:text-[#F4F2EC]">
                      {u.unitName}
                    </h2>
                    <p className="text-xs text-[#6E675C] dark:text-[#A39E93] tabular-nums">
                      {u.vehicleNo} · {u.driverName} · {u.locationLabel} (~{u.distanceKm} km, {u.etaText})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${u.driverPhone}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 text-[#171614] dark:text-[#F4F2EC] hover:border-[#B88C1E] min-h-[38px]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span className="font-mono tabular-nums">{u.driverPhone}</span>
                  </a>
                  <select
                    aria-label={`Stage for ${u.unitName}`}
                    value={u.stage}
                    onChange={(e) => onUpdateStage(u.id, e.target.value as TrackingStage)}
                    className="px-2.5 py-2 text-xs font-medium rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[38px]"
                  >
                    {STAGES.map((st) => (
                      <option key={st.id} value={st.id}>{st.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 5-step Milestone Progress Bar */}
              <div className="grid grid-cols-5 gap-2">
                {STAGES.map((st, idx) => {
                  const done = idx <= activeIndex;
                  const current = idx === activeIndex;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onUpdateStage(u.id, st.id)}
                      className="text-left group focus:outline-none"
                    >
                      <div
                        className={`h-1.5 rounded-full transition-colors mb-2 ${
                          done
                            ? 'bg-[#B88C1E] dark:bg-[#D5AA36]'
                            : 'bg-[#ECE7D9] dark:bg-white/10 group-hover:bg-[#D8CEB3]'
                        }`}
                      />
                      <div className="flex items-center gap-1">
                        {done && <Check className="w-3 h-3 text-[#956D15] dark:text-[#E3C15B] shrink-0 hidden sm:inline" />}
                        <span
                          className={`text-[10px] sm:text-xs truncate ${
                            current
                              ? 'font-semibold text-[#725013] dark:text-[#F7EDCB]'
                              : done
                                ? 'font-medium text-[#57524A] dark:text-[#C5C0B5]'
                                : 'text-[#9A9385] dark:text-[#767268]'
                          }`}
                        >
                          {st.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Log New Unit Dispatch */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#E5DEC9] dark:border-white/10 bg-white dark:bg-[#141318] p-5 sm:p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-semibold text-[#171614] dark:text-[#F4F2EC] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#956D15] dark:text-[#E3C15B]" />
          <span>Dispatch New Crew / Vehicle Unit</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={unitName}
            onChange={(e) => setUnitName(e.target.value)}
            placeholder="Unit / Truck name"
            className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
          />
          <input
            type="text"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            placeholder="Driver / Crew lead"
            className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[44px]"
          />
          <input
            type="tel"
            maxLength={10}
            value={driverPhone}
            onChange={(e) => setDriverPhone(e.target.value.replace(/\D/g, ''))}
            placeholder="Driver mobile"
            className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] tabular-nums min-h-[44px]"
          />
          <input
            type="text"
            value={vehicleNo}
            onChange={(e) => setVehicleNo(e.target.value)}
            placeholder="Vehicle No (RJ-07-...)"
            className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] uppercase min-h-[44px]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as TrackingStage)}
            className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEB3] dark:border-white/15 bg-[#FAF8F4] dark:bg-[#1B1A20] text-[#171614] dark:text-[#F4F2EC] focus:outline-none focus:border-[#B88C1E] min-h-[42px]"
          >
            {STAGES.map((st) => (
              <option key={st.id} value={st.id}>{st.label}</option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-lg bg-[#B88C1E] hover:bg-[#9E7616] dark:bg-[#D5AA36] dark:hover:bg-[#E3C15B] text-white dark:text-[#11100C] font-semibold text-sm px-5 py-2.5 transition-colors min-h-[42px]"
          >
            {t.update}
          </button>
        </div>
      </form>
    </div>
  );
}
