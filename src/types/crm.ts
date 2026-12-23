import type { Timestamp } from 'firebase/firestore';

export type LeadSource = 'grupo' | 'instagram';
export type AttendanceStatus = 'pendente' | 'presente' | 'falta';
export type SaleStatus = 'sem_proposta' | 'negociando' | 'fechou' | 'nao_fechou';
export type PlanType = 'nenhum' | 'promo_207' | 'plano_regular' | 'outro';
export type PaymentMethod =
  | 'nao_informado'
  | 'pix'
  | 'cartao_credito'
  | 'cartao_debito'
  | 'dinheiro'
  | 'recorrente';

export type TemplateCategory =
  | 'confirmacao'
  | 'lembrete'
  | 'pos_aula'
  | 'oferta_207'
  | 'falta'
  | 'geral';

export type ActiveTab = 'reservar' | 'agenda' | 'vendas' | 'mensagens' | 'regras';

export interface StudioConfig {
  ownerId: string;
  studioName: string;
  unitName: string;
  campaignTitle: string;
  datesLabel: string;
  availableDates: string[];
  timeSlots: string[];
  maxPerSlot: number;
  totalQuota: number;
  groupQuota: number;
  instagramQuota: number;
  promoNonStudentQuota: number;
  promoNonStudentPrice: number;
  regularPlanPrice: number;
  rulesText: string;
  seededOnce: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Booking {
  id: string;
  ownerId: string;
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
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface MessageTemplate {
  id: string;
  ownerId: string;
  title: string;
  category: TemplateCategory;
  body: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudioMetrics {
  totalBooked: number;
  fromGroup: number;
  fromInstagram: number;
  presentCount: number;
  absentCount: number;
  pendingCount: number;
  closedCount: number;
  promo207Count: number;
  negotiatingCount: number;
  membersCount: number;
  nonMembersCount: number;
  revenueClosed: number;
  conversionRate: number;
}

export const SOURCE_LABELS: Record<LeadSource, string> = {
  grupo: 'Grupo',
  instagram: 'Instagram',
};

export const ATTENDANCE_LABELS: Record<AttendanceStatus, string> = {
  pendente: 'Pendente',
  presente: 'Presente',
  falta: 'Falta',
};

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  sem_proposta: 'Sem proposta',
  negociando: 'Em negociação',
  fechou: 'Fechou',
  nao_fechou: 'Não fechou',
};

export const PLAN_TYPE_LABELS: Record<PlanType, string> = {
  nenhum: 'Nenhum',
  promo_207: 'Condição especial R$ 207',
  plano_regular: 'Plano regular',
  outro: 'Outro plano',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  nao_informado: 'Não informado',
  pix: 'Pix',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  dinheiro: 'Dinheiro',
  recorrente: 'Recorrente',
};

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  confirmacao: 'Confirmação',
  lembrete: 'Lembrete',
  pos_aula: 'Pós-aula',
  oferta_207: 'Condição R$ 207',
  falta: 'Falta / Reagendamento',
  geral: 'Geral',
};

export const DEFAULT_RULES_TEXT = `1. Limite de vagas e cotas
• Total de 100 vagas para aulas experimentais: 70 destinadas ao grupo de WhatsApp e 30 para contatos do Instagram.
• Capacidade por horário: até 4 alunos por sessão para garantir acompanhamento individual nos aparelhos.

2. Condição especial (R$ 207)
• Exclusiva para quem NÃO é aluno da academia.
• Limitada às primeiras 30 vagas fechadas dentro da campanha.
• Alunos ativos da academia possuem condições diferenciadas no plano regular.

3. Presença e tolerância
• Pedimos chegada com 10 minutos de antecedência, roupa confortável e meia (de preferência antiderrapante).
• Tolerância de atraso de 10 minutos para não comprometer a dinâmica da turma.
• Em caso de imprevisto, avisar com pelo menos 2 horas de antecedência para liberar a vaga.

4. Atendimento pós-aula
• Registrar presença logo ao final de cada horário na aba "Agenda e presença".
• Enviar a mensagem pós-aula pelo WhatsApp no mesmo dia para quem compareceu e ainda está sem proposta.`;

export const DEFAULT_STUDIO_CONFIG: Omit<StudioConfig, 'ownerId' | 'createdAt' | 'updatedAt'> = {
  studioName: 'Studio Pilates',
  unitName: 'Ultra Núcleo Bandeirante',
  campaignTitle: 'Aulas experimentais de Pilates',
  datesLabel: '16, 18, 21, 23 e 28 de dezembro, das 15h às 19h50',
  availableDates: ['2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23', '2026-12-28'],
  timeSlots: ['15:00', '15:50', '16:40', '17:30', '18:20', '19:00'],
  maxPerSlot: 4,
  totalQuota: 100,
  groupQuota: 70,
  instagramQuota: 30,
  promoNonStudentQuota: 30,
  promoNonStudentPrice: 207,
  regularPlanPrice: 260,
  rulesText: DEFAULT_RULES_TEXT,
  seededOnce: false,
};
