import { useState } from 'react';
import { X } from 'lucide-react';
import type {
  AttendanceStatus,
  Booking,
  LeadSource,
  PaymentMethod,
  PlanType,
  SaleStatus,
  StudioConfig,
} from '../types/crm';
import {
  ATTENDANCE_LABELS,
  PAYMENT_METHOD_LABELS,
  PLAN_TYPE_LABELS,
  SALE_STATUS_LABELS,
} from '../types/crm';
import { formatDateFull, formatPhoneInput, validateBookingDraft } from '../lib/validation';

interface BookingModalProps {
  booking: Booking;
  config: StudioConfig;
  promoUsedExcludingThis: number;
  onClose: () => void;
  onSave: (
    bookingId: string,
    updates: {
      studentName: string;
      phone: string;
      isGymMember: boolean;
      source: LeadSource;
      sessionDate: string;
      sessionTime: string;
      attendance: AttendanceStatus;
      saleStatus: SaleStatus;
      planType: PlanType;
      saleValue: number;
      paymentMethod: PaymentMethod;
      notes: string;
    }
  ) => Promise<void>;
}

export function BookingModal({
  booking,
  config,
  promoUsedExcludingThis,
  onClose,
  onSave,
}: BookingModalProps) {
  const [studentName, setStudentName] = useState(booking.studentName);
  const [phone, setPhone] = useState(booking.phone);
  const [isGymMember, setIsGymMember] = useState(booking.isGymMember);
  const [source, setSource] = useState<LeadSource>(booking.source);
  const [sessionDate, setSessionDate] = useState(booking.sessionDate);
  const [sessionTime, setSessionTime] = useState(booking.sessionTime);
  const [attendance, setAttendance] = useState<AttendanceStatus>(booking.attendance);
  const [saleStatus, setSaleStatus] = useState<SaleStatus>(booking.saleStatus);
  const [planType, setPlanType] = useState<PlanType>(booking.planType);
  const [saleValue, setSaleValue] = useState<number>(booking.saleValue);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(booking.paymentMethod);
  const [notes, setNotes] = useState(booking.notes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const promoFull = promoUsedExcludingThis >= config.promoNonStudentQuota;

  function handleMemberChange(member: boolean) {
    setIsGymMember(member);
    if (member && planType === 'promo_207') {
      setPlanType('plano_regular');
      setSaleValue(config.regularPlanPrice);
    }
  }

  function handlePlanChange(nextPlan: PlanType) {
    setPlanType(nextPlan);
    if (nextPlan === 'promo_207') {
      setSaleValue(config.promoNonStudentPrice);
    } else if (nextPlan === 'plano_regular') {
      setSaleValue(config.regularPlanPrice);
    } else if (nextPlan === 'nenhum') {
      setSaleValue(0);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const validationError = validateBookingDraft({
      studentName,
      phone,
      isGymMember,
      sessionDate,
      sessionTime,
      planType,
      saleValue,
      notes,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    if (saleStatus === 'fechou' && planType === 'promo_207' && promoFull) {
      setError(
        `A cota de ${config.promoNonStudentQuota} vagas da condição especial R$ ${config.promoNonStudentPrice} já foi atingida.`
      );
      return;
    }

    setSaving(true);
    try {
      await onSave(booking.id, {
        studentName: studentName.trim(),
        phone: formatPhoneInput(phone),
        isGymMember,
        source,
        sessionDate,
        sessionTime,
        attendance,
        saleStatus,
        planType,
        saleValue: Number(saleValue) || 0,
        paymentMethod,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#082120]/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Editar reserva e venda"
    >
      <div className="bg-white rounded-2xl border border-[#dce6e5] w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dce6e5]">
          <div>
            <h2 className="text-lg font-bold text-[#082120]">Editar reserva e venda</h2>
            <p className="text-xs text-[#45605f]">{booking.studentName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#45605f] hover:text-[#082120] hover:bg-[#f4f8f8] cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">Nome</label>
              <input
                type="text"
                maxLength={100}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">WhatsApp</label>
              <input
                type="tel"
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-semibold text-[#082120] mb-1">Vínculo</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4f8f8] rounded-lg border border-[#dce6e5]">
                <button
                  type="button"
                  onClick={() => handleMemberChange(true)}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    isGymMember ? 'bg-white text-[#082120] border border-[#dce6e5]' : 'text-[#45605f]'
                  }`}
                >
                  Aluno
                </button>
                <button
                  type="button"
                  onClick={() => handleMemberChange(false)}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    !isGymMember ? 'bg-white text-[#082120] border border-[#dce6e5]' : 'text-[#45605f]'
                  }`}
                >
                  Não aluno
                </button>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#082120] mb-1">Origem</span>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#f4f8f8] rounded-lg border border-[#dce6e5]">
                <button
                  type="button"
                  onClick={() => setSource('grupo')}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    source === 'grupo'
                      ? 'bg-white text-[#082120] border border-[#dce6e5]'
                      : 'text-[#45605f]'
                  }`}
                >
                  Grupo
                </button>
                <button
                  type="button"
                  onClick={() => setSource('instagram')}
                  className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                    source === 'instagram'
                      ? 'bg-white text-[#082120] border border-[#dce6e5]'
                      : 'text-[#45605f]'
                  }`}
                >
                  Instagram
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">Data</label>
              <select
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm"
              >
                {Array.from(new Set([...config.availableDates, sessionDate]))
                  .sort()
                  .map((d) => (
                    <option key={d} value={d}>
                      {formatDateFull(d)}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">Horário</label>
              <select
                value={sessionTime}
                onChange={(e) => setSessionTime(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm tabular-nums"
              >
                {Array.from(new Set([...config.timeSlots, sessionTime]))
                  .sort()
                  .map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1">Presença</label>
              <select
                value={attendance}
                onChange={(e) => setAttendance(e.target.value as AttendanceStatus)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm"
              >
                {Object.entries(ATTENDANCE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#dce6e5] space-y-4">
            <h3 className="text-sm font-bold text-[#082120]">Venda e condição comercial</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#082120] mb-1">
                  Status da venda
                </label>
                <select
                  value={saleStatus}
                  onChange={(e) => setSaleStatus(e.target.value as SaleStatus)}
                  className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm"
                >
                  {Object.entries(SALE_STATUS_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#082120] mb-1">
                  Plano / Condição
                </label>
                <select
                  value={planType}
                  onChange={(e) => handlePlanChange(e.target.value as PlanType)}
                  className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm"
                >
                  <option value="nenhum">{PLAN_TYPE_LABELS.nenhum}</option>
                  <option value="promo_207" disabled={isGymMember}>
                    Condição especial R$ {config.promoNonStudentPrice} (não alunos)
                    {isGymMember ? ' — indisponível' : ''}
                  </option>
                  <option value="plano_regular">{PLAN_TYPE_LABELS.plano_regular}</option>
                  <option value="outro">{PLAN_TYPE_LABELS.outro}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#082120] mb-1">
                  Valor (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  max={20000}
                  step="0.01"
                  value={saleValue}
                  onChange={(e) => setSaleValue(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#082120] mb-1">
                  Forma de pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm"
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#082120] mb-1">Observações</label>
            <textarea
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#dce6e5] text-sm resize-none"
            />
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-[#45605f] hover:text-[#082120] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-[#082120] text-white text-sm font-bold hover:bg-[#113634] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
