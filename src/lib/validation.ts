import type { Booking, StudioConfig } from '../types/crm';

// Limits & patterns verbatim synced with firebase-blueprint.json
export const LIMITS = {
  studioName: { min: 1, max: 80 },
  unitName: { min: 1, max: 100 },
  campaignTitle: { min: 1, max: 100 },
  datesLabel: { min: 1, max: 160 },
  availableDatesMax: 15,
  timeSlotsMax: 16,
  maxPerSlot: { min: 1, max: 20 },
  quotaMax: 500,
  priceMax: 10000,
  rulesTextMax: 4000,
  studentName: { min: 2, max: 100 },
  phone: { min: 8, max: 24 },
  notesMax: 500,
  saleValueMax: 20000,
  templateTitle: { min: 2, max: 100 },
  templateBody: { min: 5, max: 2000 },
} as const;

export const PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  phone: /^[0-9()+\-\s]+$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  time: /^\d{2}:\d{2}$/,
} as const;

export function formatPhoneInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function phoneDigitsOnly(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = phoneDigitsOnly(phone);
  const fullNumber = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
}

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function formatDateShort(dateStr: string): string {
  if (!PATTERNS.date.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = String(d).padStart(2, '0');
  const month = MONTHS_PT[m - 1] ?? '';
  const wd = WEEKDAYS_PT[dt.getDay()] ?? '';
  return `${day} ${month} · ${wd}`;
}

export function formatDateFull(dateStr: string): string {
  if (!PATTERNS.date.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = String(d).padStart(2, '0');
  const month = MONTHS_PT[m - 1] ?? '';
  const wd = WEEKDAYS_PT[dt.getDay()] ?? '';
  return `${day}/${String(m).padStart(2, '0')} (${wd})`;
}

export function interpolateTemplate(
  body: string,
  config: Pick<StudioConfig, 'studioName' | 'unitName' | 'promoNonStudentPrice'>,
  booking?: Pick<Booking, 'studentName' | 'sessionDate' | 'sessionTime' | 'saleValue'>
): string {
  const firstName = booking?.studentName?.trim().split(/\s+/)[0] || 'você';
  const dateText = booking?.sessionDate ? formatDateFull(booking.sessionDate) : 'a confirmar';
  const timeText = booking?.sessionTime || 'a confirmar';
  const valueNum =
    booking && booking.saleValue > 0 ? booking.saleValue : config.promoNonStudentPrice;

  return body
    .replaceAll('{nome}', firstName)
    .replaceAll('{nome_completo}', booking?.studentName || 'Aluno(a)')
    .replaceAll('{data}', dateText)
    .replaceAll('{horario}', timeText)
    .replaceAll('{unidade}', `${config.studioName} · ${config.unitName}`)
    .replaceAll('{valor}', formatCurrencyBRL(valueNum));
}

export function generateDocId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${random}`.slice(0, 64);
}

export function validateBookingDraft(input: {
  studentName: string;
  phone: string;
  isGymMember: boolean;
  sessionDate: string;
  sessionTime: string;
  planType: string;
  saleValue: number;
  notes: string;
}): string | null {
  const name = input.studentName.trim();
  if (name.length < LIMITS.studentName.min || name.length > LIMITS.studentName.max) {
    return `Informe o nome entre ${LIMITS.studentName.min} e ${LIMITS.studentName.max} caracteres.`;
  }
  const phone = input.phone.trim();
  const digits = phoneDigitsOnly(phone);
  if (
    digits.length < 10 ||
    phone.length < LIMITS.phone.min ||
    phone.length > LIMITS.phone.max ||
    !PATTERNS.phone.test(phone)
  ) {
    return 'Informe um WhatsApp válido com DDD (ex.: (61) 99999-9999).';
  }
  if (!PATTERNS.date.test(input.sessionDate)) {
    return 'Selecione uma data válida.';
  }
  if (!PATTERNS.time.test(input.sessionTime)) {
    return 'Selecione um horário válido.';
  }
  if (input.planType === 'promo_207' && input.isGymMember) {
    return 'A condição especial R$ 207 é exclusiva para não alunos da academia.';
  }
  if (
    !Number.isFinite(input.saleValue) ||
    input.saleValue < 0 ||
    input.saleValue > LIMITS.saleValueMax
  ) {
    return `O valor da venda deve estar entre R$ 0 e R$ ${LIMITS.saleValueMax}.`;
  }
  if (input.notes.length > LIMITS.notesMax) {
    return `Observações devem ter no máximo ${LIMITS.notesMax} caracteres.`;
  }
  return null;
}

export function exportBookingsToCsv(bookings: Booking[], filename = 'reservas-pilates.csv'): void {
  const headers = [
    'Nome',
    'WhatsApp',
    'Vínculo',
    'Origem',
    'Data',
    'Horário',
    'Presença',
    'Status Venda',
    'Plano',
    'Valor (R$)',
    'Pagamento',
    'Observações',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(';') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = bookings.map((b) =>
    [
      b.studentName,
      b.phone,
      b.isGymMember ? 'Aluno da academia' : 'Não aluno',
      b.source === 'grupo' ? 'Grupo' : 'Instagram',
      b.sessionDate,
      b.sessionTime,
      b.attendance,
      b.saleStatus,
      b.planType,
      b.saleValue.toFixed(2).replace('.', ','),
      b.paymentMethod,
      b.notes,
    ]
      .map(escapeCsv)
      .join(';')
  );

  const csvContent = `\uFEFF${headers.join(';')}\n${rows.join('\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
