import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { StudioConfig } from '../types/crm';
import { LIMITS, PATTERNS } from '../lib/validation';

interface RulesTabProps {
  config: StudioConfig;
  promoUsedCount: number;
  onSaveConfig: (
    next: Omit<StudioConfig, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export function RulesTab({ config, promoUsedCount, onSaveConfig }: RulesTabProps) {
  const [studioName, setStudioName] = useState(config.studioName);
  const [unitName, setUnitName] = useState(config.unitName);
  const [campaignTitle, setCampaignTitle] = useState(config.campaignTitle);
  const [datesLabel, setDatesLabel] = useState(config.datesLabel);
  const [availableDates, setAvailableDates] = useState<string[]>(config.availableDates);
  const [timeSlots, setTimeSlots] = useState<string[]>(config.timeSlots);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [maxPerSlot, setMaxPerSlot] = useState(config.maxPerSlot);
  const [totalQuota, setTotalQuota] = useState(config.totalQuota);
  const [groupQuota, setGroupQuota] = useState(config.groupQuota);
  const [instagramQuota, setInstagramQuota] = useState(config.instagramQuota);
  const [promoNonStudentQuota, setPromoNonStudentQuota] = useState(config.promoNonStudentQuota);
  const [promoNonStudentPrice, setPromoNonStudentPrice] = useState(config.promoNonStudentPrice);
  const [regularPlanPrice, setRegularPlanPrice] = useState(config.regularPlanPrice);
  const [rulesText, setRulesText] = useState(config.rulesText);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function addDate() {
    if (!PATTERNS.date.test(newDate)) {
      setError('Use uma data válida no formato AAAA-MM-DD.');
      return;
    }
    if (availableDates.includes(newDate)) {
      setNewDate('');
      return;
    }
    if (availableDates.length >= LIMITS.availableDatesMax) {
      setError(`Limite máximo de ${LIMITS.availableDatesMax} datas.`);
      return;
    }
    setAvailableDates((prev) => [...prev, newDate].sort());
    setNewDate('');
    setError(null);
  }

  function removeDate(dateStr: string) {
    if (availableDates.length <= 1) {
      setError('Mantenha pelo menos 1 data disponível.');
      return;
    }
    setAvailableDates((prev) => prev.filter((d) => d !== dateStr));
  }

  function addTime() {
    if (!PATTERNS.time.test(newTime)) {
      setError('Use um horário válido no formato HH:MM.');
      return;
    }
    if (timeSlots.includes(newTime)) {
      setNewTime('');
      return;
    }
    if (timeSlots.length >= LIMITS.timeSlotsMax) {
      setError(`Limite máximo de ${LIMITS.timeSlotsMax} horários.`);
      return;
    }
    setTimeSlots((prev) => [...prev, newTime].sort());
    setNewTime('');
    setError(null);
  }

  function removeTime(timeStr: string) {
    if (timeSlots.length <= 1) {
      setError('Mantenha pelo menos 1 horário disponível.');
      return;
    }
    setTimeSlots((prev) => prev.filter((t) => t !== timeStr));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!studioName.trim() || !unitName.trim() || !campaignTitle.trim() || !datesLabel.trim()) {
      setError('Preencha nome do estúdio, unidade, título e descrição de datas.');
      return;
    }
    if (availableDates.length === 0 || timeSlots.length === 0) {
      setError('Adicione pelo menos uma data e um horário.');
      return;
    }
    if (maxPerSlot < LIMITS.maxPerSlot.min || maxPerSlot > LIMITS.maxPerSlot.max) {
      setError(`Vagas por horário deve estar entre ${LIMITS.maxPerSlot.min} e ${LIMITS.maxPerSlot.max}.`);
      return;
    }
    if (totalQuota < 1 || totalQuota > LIMITS.quotaMax) {
      setError(`Cota total deve estar entre 1 e ${LIMITS.quotaMax}.`);
      return;
    }

    setSaving(true);
    try {
      await onSaveConfig({
        studioName: studioName.trim().slice(0, LIMITS.studioName.max),
        unitName: unitName.trim().slice(0, LIMITS.unitName.max),
        campaignTitle: campaignTitle.trim().slice(0, LIMITS.campaignTitle.max),
        datesLabel: datesLabel.trim().slice(0, LIMITS.datesLabel.max),
        availableDates,
        timeSlots,
        maxPerSlot: Number(maxPerSlot),
        totalQuota: Number(totalQuota),
        groupQuota: Number(groupQuota),
        instagramQuota: Number(instagramQuota),
        promoNonStudentQuota: Number(promoNonStudentQuota),
        promoNonStudentPrice: Number(promoNonStudentPrice),
        regularPlanPrice: Number(regularPlanPrice),
        rulesText: rulesText.slice(0, LIMITS.rulesTextMax),
        seededOnce: config.seededOnce,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left: Operational rules */}
      <section className="lg:col-span-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#082120]">
            Regras da campanha
          </h2>
          <p className="mt-1 text-sm text-[#45605f]">
            Registre as combinações da equipe para consulta rápida no balcão e no WhatsApp.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-[#f4f8f8] border border-[#dce6e5] grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-xs text-[#45605f]">Cota total</div>
            <div className="font-bold text-[#082120] tabular-nums">{totalQuota} vagas</div>
          </div>
          <div>
            <div className="text-xs text-[#45605f]">Divisão grupo / Instagram</div>
            <div className="font-bold text-[#082120] tabular-nums">
              {groupQuota} / {instagramQuota}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#45605f]">Condição especial (não alunos)</div>
            <div className="font-bold text-[#082120] tabular-nums">
              R$ {promoNonStudentPrice} · {promoUsedCount}/{promoNonStudentQuota} usadas
            </div>
          </div>
          <div>
            <div className="text-xs text-[#45605f]">Plano regular</div>
            <div className="font-bold text-[#082120] tabular-nums">
              R$ {regularPlanPrice} · {maxPerSlot} alunos/horário
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="rulesText" className="block text-sm font-semibold text-[#082120] mb-1.5">
            Texto completo das regras
          </label>
          <textarea
            id="rulesText"
            rows={14}
            maxLength={LIMITS.rulesTextMax}
            value={rulesText}
            onChange={(e) => setRulesText(e.target.value)}
            className="w-full p-4 rounded-lg border border-[#dce6e5] text-sm leading-relaxed text-[#082120] focus:border-[#2ea9a2] focus:outline-none"
          />
          <div className="mt-1 text-right text-xs text-[#45605f] tabular-nums">
            {rulesText.length}/{LIMITS.rulesTextMax}
          </div>
        </div>
      </section>

      {/* Right: Studio parameters */}
      <section className="lg:col-span-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#082120]">
            Cotas, datas e horários
          </h2>
          <p className="mt-1 text-sm text-[#45605f]">
            As alterações atualizam o cabeçalho, os limites de reserva e os indicadores de vendas.
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">
                Nome do estúdio
              </label>
              <input
                type="text"
                maxLength={LIMITS.studioName.max}
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm focus:border-[#2ea9a2] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">Unidade</label>
              <input
                type="text"
                maxLength={LIMITS.unitName.max}
                value={unitName}
                onChange={(e) => setUnitName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm focus:border-[#2ea9a2] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#082120] mb-1">
              Título no cabeçalho
            </label>
            <input
              type="text"
              maxLength={LIMITS.campaignTitle.max}
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm focus:border-[#2ea9a2] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#082120] mb-1">
              Texto de datas e faixa de horário
            </label>
            <input
              type="text"
              maxLength={LIMITS.datesLabel.max}
              value={datesLabel}
              onChange={(e) => setDatesLabel(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm focus:border-[#2ea9a2] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumberField
              label="Cota total"
              value={totalQuota}
              min={1}
              max={LIMITS.quotaMax}
              onChange={setTotalQuota}
            />
            <NumberField
              label="Cota grupo"
              value={groupQuota}
              min={0}
              max={LIMITS.quotaMax}
              onChange={setGroupQuota}
            />
            <NumberField
              label="Cota Instagram"
              value={instagramQuota}
              min={0}
              max={LIMITS.quotaMax}
              onChange={setInstagramQuota}
            />
            <NumberField
              label="Vagas / horário"
              value={maxPerSlot}
              min={LIMITS.maxPerSlot.min}
              max={LIMITS.maxPerSlot.max}
              onChange={setMaxPerSlot}
            />
            <NumberField
              label="Vagas R$ promo"
              value={promoNonStudentQuota}
              min={0}
              max={LIMITS.quotaMax}
              onChange={setPromoNonStudentQuota}
            />
            <NumberField
              label="Preço promo (R$)"
              value={promoNonStudentPrice}
              min={0}
              max={LIMITS.priceMax}
              onChange={setPromoNonStudentPrice}
            />
            <NumberField
              label="Plano regular (R$)"
              value={regularPlanPrice}
              min={0}
              max={LIMITS.priceMax}
              onChange={setRegularPlanPrice}
            />
          </div>

          {/* Available dates */}
          <div className="pt-2">
            <span className="block text-xs font-semibold text-[#082120] mb-1.5">
              Datas disponíveis ({availableDates.length}/{LIMITS.availableDatesMax})
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {availableDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => removeDate(d)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#dce6e5] bg-[#f4f8f8] text-xs font-medium text-[#082120] hover:border-red-300 tabular-nums cursor-pointer"
                  title="Remover data"
                >
                  {d}
                  <X className="w-3 h-3 text-[#45605f]" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#dce6e5] text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={addDate}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#dce6e5] text-xs font-semibold text-[#082120] hover:border-[#2ea9a2] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar data
              </button>
            </div>
          </div>

          {/* Available time slots */}
          <div className="pt-2">
            <span className="block text-xs font-semibold text-[#082120] mb-1.5">
              Horários ({timeSlots.length}/{LIMITS.timeSlotsMax})
            </span>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {timeSlots.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => removeTime(t)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#dce6e5] bg-[#f4f8f8] text-xs font-medium text-[#082120] hover:border-red-300 tabular-nums cursor-pointer"
                  title="Remover horário"
                >
                  {t}
                  <X className="w-3 h-3 text-[#45605f]" />
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#dce6e5] text-sm tabular-nums"
              />
              <button
                type="button"
                onClick={addTime}
                className="inline-flex items-center gap-1 h-9 px-3 rounded-lg border border-[#dce6e5] text-xs font-semibold text-[#082120] hover:border-[#2ea9a2] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar horário
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-lg bg-[#082120] text-white text-sm font-bold hover:bg-[#113634] transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Salvando configurações...' : 'Salvar regras e cotas'}
        </button>
      </section>
    </form>
  );
}

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[#082120] mb-1 truncate">{label}</label>
      <input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm tabular-nums focus:border-[#2ea9a2] focus:outline-none"
      />
    </div>
  );
}
