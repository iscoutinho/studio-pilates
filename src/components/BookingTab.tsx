import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Plus, RotateCcw } from 'lucide-react';
import type {
  Booking,
  LeadSource,
  MessageTemplate,
  StudioConfig,
  StudioMetrics,
} from '../types/crm';
import {
  buildWhatsAppUrl,
  formatDateFull,
  formatDateShort,
  formatPhoneInput,
  interpolateTemplate,
  phoneDigitsOnly,
  validateBookingDraft,
} from '../lib/validation';

interface BookingTabProps {
  config: StudioConfig;
  bookings: Booking[];
  metrics: StudioMetrics;
  templates: MessageTemplate[];
  preselectedSlot: { date: string; time: string } | null;
  onClearPreselectedSlot: () => void;
  onCreateBooking: (draft: {
    studentName: string;
    phone: string;
    isGymMember: boolean;
    source: LeadSource;
    sessionDate: string;
    sessionTime: string;
    notes: string;
  }) => Promise<Booking | null>;
  onSeedSamples: () => Promise<void>;
  seeding: boolean;
}

export function BookingTab({
  config,
  bookings,
  metrics,
  templates,
  preselectedSlot,
  onClearPreselectedSlot,
  onCreateBooking,
  onSeedSamples,
  seeding,
}: BookingTabProps) {
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [isGymMember, setIsGymMember] = useState<boolean>(true);
  const [source, setSource] = useState<LeadSource>('grupo');
  const [sessionDate, setSessionDate] = useState(config.availableDates[0] || '');
  const [sessionTime, setSessionTime] = useState(config.timeSlots[0] || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<Booking | null>(null);
  const [copiedLast, setCopiedLast] = useState(false);

  useEffect(() => {
    if (preselectedSlot) {
      setSessionDate(preselectedSlot.date);
      setSessionTime(preselectedSlot.time);
      onClearPreselectedSlot();
    }
  }, [preselectedSlot, onClearPreselectedSlot]);

  useEffect(() => {
    if (config.availableDates.length > 0 && !config.availableDates.includes(sessionDate)) {
      setSessionDate(config.availableDates[0]);
    }
    if (config.timeSlots.length > 0 && !config.timeSlots.includes(sessionTime)) {
      setSessionTime(config.timeSlots[0]);
    }
  }, [config.availableDates, config.timeSlots, sessionDate, sessionTime]);

  const slotCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      const key = `${b.sessionDate}|${b.sessionTime}`;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  const duplicateBooking = useMemo(() => {
    const digits = phoneDigitsOnly(phone);
    if (digits.length < 10) return null;
    return bookings.find((b) => phoneDigitsOnly(b.phone) === digits) || null;
  }, [bookings, phone]);

  const groupRemaining = Math.max(0, config.groupQuota - metrics.fromGroup);
  const instagramRemaining = Math.max(0, config.instagramQuota - metrics.fromInstagram);
  const totalRemaining = Math.max(0, config.totalQuota - metrics.totalBooked);
  const promoRemaining = Math.max(0, config.promoNonStudentQuota - metrics.promo207Count);

  const selectedSlotCount = slotCounts.get(`${sessionDate}|${sessionTime}`) ?? 0;
  const selectedSlotFull = selectedSlotCount >= config.maxPerSlot;

  const confirmTemplate =
    templates.find((t) => t.category === 'confirmacao') || templates[0] || null;

  const lastConfirmMessage = useMemo(() => {
    if (!lastCreated) return '';
    const fallbackBody =
      'Oi, {nome}! Sua aula experimental de Pilates está confirmada na {unidade} no dia {data} às {horario}. Pedimos chegar 10 minutos antes com roupa confortável e meia.';
    return interpolateTemplate(confirmTemplate?.body || fallbackBody, config, lastCreated);
  }, [lastCreated, confirmTemplate, config]);

  const recentBookings = useMemo(() => bookings.slice(0, 6), [bookings]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validationError = validateBookingDraft({
      studentName,
      phone,
      isGymMember,
      sessionDate,
      sessionTime,
      planType: 'nenhum',
      saleValue: 0,
      notes,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    if (selectedSlotFull) {
      setError('Este horário já atingiu o limite máximo de vagas. Escolha outro horário.');
      return;
    }

    if (metrics.totalBooked >= config.totalQuota) {
      setError('A cota total de vagas da campanha foi atingida.');
      return;
    }

    if (source === 'grupo' && metrics.fromGroup >= config.groupQuota) {
      setError('A cota do grupo foi atingida. Altere a origem ou ajuste a cota na aba Regras.');
      return;
    }

    if (source === 'instagram' && metrics.fromInstagram >= config.instagramQuota) {
      setError(
        'A cota do Instagram foi atingida. Altere a origem ou ajuste a cota na aba Regras.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await onCreateBooking({
        studentName: studentName.trim(),
        phone: formatPhoneInput(phone),
        isGymMember,
        source,
        sessionDate,
        sessionTime,
        notes: notes.trim(),
      });
      if (created) {
        setLastCreated(created);
        setCopiedLast(false);
        setStudentName('');
        setPhone('');
        setNotes('');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyConfirm() {
    if (!lastConfirmMessage) return;
    await navigator.clipboard.writeText(lastConfirmMessage);
    setCopiedLast(true);
    window.setTimeout(() => setCopiedLast(false), 2500);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
      {/* Left column: Reservation Form */}
      <section className="lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[#082120]">
              Nova reserva
            </h2>
            <p className="mt-1 text-sm text-[#45605f]">
              Cadastre a aula experimental e controle automaticamente as cotas e vagas por horário.
            </p>
          </div>
          {bookings.length === 0 && !config.seededOnce && (
            <button
              type="button"
              onClick={onSeedSamples}
              disabled={seeding}
              className="text-xs font-semibold text-[#25918b] hover:text-[#082120] underline underline-offset-4 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {seeding ? 'Carregando...' : 'Carregar 6 reservas de exemplo'}
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="studentName"
                className="block text-sm font-semibold text-[#082120] mb-1.5"
              >
                Nome completo
              </label>
              <input
                id="studentName"
                type="text"
                required
                maxLength={100}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Ex.: Mariana Souza"
                className="w-full h-11 px-3.5 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] placeholder:text-[#7c9493] focus:border-[#2ea9a2] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="block text-sm font-semibold text-[#082120] mb-1.5"
              >
                WhatsApp
              </label>
              <input
                id="phone"
                type="tel"
                required
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                placeholder="(61) 99999-9999"
                className="w-full h-11 px-3.5 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] placeholder:text-[#7c9493] tabular-nums focus:border-[#2ea9a2] focus:outline-none"
              />
            </div>
          </div>

          {duplicateBooking && (
            <div className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
              Atenção: este telefone já possui reserva para{' '}
              <strong className="font-semibold">{duplicateBooking.studentName}</strong> em{' '}
              {formatDateFull(duplicateBooking.sessionDate)} às {duplicateBooking.sessionTime}.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <span className="block text-sm font-semibold text-[#082120] mb-1.5">
                Vínculo com a academia
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4f8f8] rounded-lg border border-[#dce6e5]">
                <button
                  type="button"
                  onClick={() => setIsGymMember(true)}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isGymMember
                      ? 'bg-white text-[#082120] shadow-xs border border-[#dce6e5]'
                      : 'text-[#45605f] hover:text-[#082120]'
                  }`}
                >
                  Aluno
                </button>
                <button
                  type="button"
                  onClick={() => setIsGymMember(false)}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    !isGymMember
                      ? 'bg-white text-[#082120] shadow-xs border border-[#dce6e5]'
                      : 'text-[#45605f] hover:text-[#082120]'
                  }`}
                >
                  Não aluno
                </button>
              </div>
              {!isGymMember && (
                <p className="mt-1.5 text-xs text-[#25918b] font-medium">
                  Elegível à condição especial de R$ {config.promoNonStudentPrice} ({promoRemaining}{' '}
                  vagas restantes).
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#082120] mb-1.5">
                Origem (cota)
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4f8f8] rounded-lg border border-[#dce6e5]">
                <button
                  type="button"
                  onClick={() => setSource('grupo')}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    source === 'grupo'
                      ? 'bg-white text-[#082120] shadow-xs border border-[#dce6e5]'
                      : 'text-[#45605f] hover:text-[#082120]'
                  }`}
                >
                  Grupo ({groupRemaining})
                </button>
                <button
                  type="button"
                  onClick={() => setSource('instagram')}
                  className={`py-2.5 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    source === 'instagram'
                      ? 'bg-white text-[#082120] shadow-xs border border-[#dce6e5]'
                      : 'text-[#45605f] hover:text-[#082120]'
                  }`}
                >
                  Instagram ({instagramRemaining})
                </button>
              </div>
            </div>
          </div>

          {/* Date selector */}
          <div>
            <span className="block text-sm font-semibold text-[#082120] mb-2">
              Data da aula
            </span>
            <div className="flex flex-wrap gap-2">
              {config.availableDates.map((dateStr) => {
                const active = sessionDate === dateStr;
                const dayCount = config.timeSlots.reduce(
                  (acc, t) => acc + (slotCounts.get(`${dateStr}|${t}`) ?? 0),
                  0
                );
                const dayCap = config.timeSlots.length * config.maxPerSlot;
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSessionDate(dateStr)}
                    className={`px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer min-w-[116px] ${
                      active
                        ? 'bg-[#082120] text-white border-[#082120]'
                        : 'bg-white text-[#082120] border-[#dce6e5] hover:border-[#2ea9a2]'
                    }`}
                  >
                    <div className="text-sm font-semibold whitespace-nowrap">
                      {formatDateShort(dateStr)}
                    </div>
                    <div
                      className={`text-xs mt-0.5 tabular-nums ${
                        active ? 'text-white/75' : 'text-[#45605f]'
                      }`}
                    >
                      {dayCount}/{dayCap} vagas
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time slot selector */}
          <div>
            <span className="block text-sm font-semibold text-[#082120] mb-2">
              Horário ({formatDateFull(sessionDate)})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {config.timeSlots.map((timeStr) => {
                const used = slotCounts.get(`${sessionDate}|${timeStr}`) ?? 0;
                const full = used >= config.maxPerSlot;
                const active = sessionTime === timeStr;
                return (
                  <button
                    key={timeStr}
                    type="button"
                    onClick={() => setSessionTime(timeStr)}
                    className={`px-3.5 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#e6f5f4] border-[#2ea9a2] text-[#082120]'
                        : full
                        ? 'bg-[#f4f8f8] border-[#dce6e5] text-[#7c9493]'
                        : 'bg-white border-[#dce6e5] text-[#082120] hover:border-[#2ea9a2]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold tabular-nums">{timeStr}</span>
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          full ? 'text-red-700' : active ? 'text-[#25918b]' : 'text-[#45605f]'
                        }`}
                      >
                        {full ? 'Lotado' : `${used}/${config.maxPerSlot}`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full bg-[#dce6e5]/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          full ? 'bg-red-600' : 'bg-[#2ea9a2]'
                        }`}
                        style={{
                          width: `${Math.min(100, (used / Math.max(1, config.maxPerSlot)) * 100)}%`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="bookingNotes"
              className="block text-sm font-semibold text-[#082120] mb-1.5"
            >
              Observações (opcional)
            </label>
            <textarea
              id="bookingNotes"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: dor lombar, primeira vez no Pilates, preferência de horário..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] placeholder:text-[#7c9493] focus:border-[#2ea9a2] focus:outline-none resize-none"
            />
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#082120] text-white text-sm font-bold hover:bg-[#113634] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              {submitting ? 'Salvando reserva...' : 'Confirmar reserva'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentName('');
                setPhone('');
                setNotes('');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg text-sm font-semibold text-[#45605f] hover:text-[#082120] hover:bg-[#f4f8f8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Limpar
            </button>
          </div>
        </form>

        {/* Post-creation quick WhatsApp confirmation */}
        {lastCreated && (
          <div className="mt-8 p-5 rounded-xl bg-[#f4f8f8] border border-[#dce6e5]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#082120]">
                  Reserva salva: {lastCreated.studentName}
                </h3>
                <p className="text-xs text-[#45605f] mt-0.5 tabular-nums">
                  {formatDateFull(lastCreated.sessionDate)} às {lastCreated.sessionTime} ·{' '}
                  {lastCreated.isGymMember ? 'Aluno' : 'Não aluno'} ·{' '}
                  {lastCreated.source === 'grupo' ? 'Grupo' : 'Instagram'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyConfirm}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#dce6e5] bg-white text-xs font-semibold text-[#082120] hover:border-[#2ea9a2] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLast ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar mensagem
                    </>
                  )}
                </button>
                <a
                  href={buildWhatsAppUrl(lastCreated.phone, lastConfirmMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2ea9a2] text-[#082120] text-xs font-bold hover:bg-[#25918b] hover:text-white transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir WhatsApp
                </a>
              </div>
            </div>
            <pre className="mt-3 text-xs leading-relaxed text-[#2d4645] whitespace-pre-wrap font-sans bg-white border border-[#dce6e5] rounded-lg p-3.5">
              {lastConfirmMessage}
            </pre>
          </div>
        )}
      </section>

      {/* Right column: Quotas & Recent Reservations */}
      <aside className="lg:col-span-5 space-y-8">
        <div>
          <h3 className="text-base font-bold text-[#082120] mb-4">Cotas da campanha</h3>
          <div className="space-y-4">
            <QuotaBar
              label="Total de vagas"
              used={metrics.totalBooked}
              total={config.totalQuota}
              hint={`${totalRemaining} disponíveis`}
            />
            <QuotaBar
              label="Cota do grupo (WhatsApp)"
              used={metrics.fromGroup}
              total={config.groupQuota}
              hint={`${groupRemaining} restantes`}
            />
            <QuotaBar
              label="Cota do Instagram"
              used={metrics.fromInstagram}
              total={config.instagramQuota}
              hint={`${instagramRemaining} restantes`}
            />
            <QuotaBar
              label={`Condição especial R$ ${config.promoNonStudentPrice} (não alunos)`}
              used={metrics.promo207Count}
              total={config.promoNonStudentQuota}
              hint={`${promoRemaining} restantes`}
            />
          </div>
        </div>

        <div className="border-t border-[#dce6e5] pt-7">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-base font-bold text-[#082120]">Últimas reservas</h3>
            <span className="text-xs text-[#45605f] tabular-nums">
              {bookings.length} {bookings.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {recentBookings.length === 0 ? (
            <p className="text-sm text-[#45605f] py-6 border-y border-[#dce6e5]">
              Nenhuma reserva cadastrada ainda. Use o formulário ao lado para adicionar o primeiro
              participante.
            </p>
          ) : (
            <div className="divide-y divide-[#dce6e5] border-y border-[#dce6e5]">
              {recentBookings.map((b) => (
                <div key={b.id} className="py-3 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#082120] truncate">
                      {b.studentName}
                    </div>
                    <div className="text-xs text-[#45605f] mt-0.5 truncate">
                      {b.isGymMember ? 'Aluno' : 'Não aluno'} ·{' '}
                      {b.source === 'grupo' ? 'Grupo' : 'Instagram'} · {b.phone}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-bold text-[#082120]">
                      {formatDateShort(b.sessionDate)}
                    </div>
                    <div className="text-xs text-[#45605f]">{b.sessionTime}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function QuotaBar({
  label,
  used,
  total,
  hint,
}: {
  label: string;
  used: number;
  total: number;
  hint: string;
}) {
  const safeTotal = Math.max(1, total);
  const pct = Math.min(100, Math.round((used / safeTotal) * 100));
  const full = used >= total && total > 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-[#082120]">{label}</span>
        <span className="tabular-nums text-xs text-[#45605f]">
          <strong className="text-[#082120] font-bold">{used}</strong>/{total} · {hint}
        </span>
      </div>
      <div className="mt-1.5 h-2 rounded-full bg-[#e8f0f0] overflow-hidden">
        <div
          className={`h-full transition-all ${full ? 'bg-red-600' : 'bg-[#2ea9a2]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
