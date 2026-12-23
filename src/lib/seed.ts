import type { Booking, MessageTemplate, StudioConfig } from '../types/crm';

export const DEFAULT_TEMPLATES: Omit<
  MessageTemplate,
  'id' | 'ownerId' | 'createdAt' | 'updatedAt'
>[] = [
  {
    title: 'Confirmação de reserva',
    category: 'confirmacao',
    body: 'Oi, {nome}! Sua aula experimental de Pilates está confirmada na {unidade}.\n\nData: {data}\nHorário: {horario}\n\nPedimos chegar com 10 minutinhos de antecedência, roupa confortável e meia. Qualquer imprevisto é só nos avisar por aqui!',
  },
  {
    title: 'Lembrete do dia da aula',
    category: 'lembrete',
    body: 'Olá, {nome}! Passando para lembrar da sua aula experimental de Pilates hoje às {horario} na {unidade}. Estamos te esperando!',
  },
  {
    title: 'Pós-aula (acompanhamento)',
    category: 'pos_aula',
    body: 'Oi, {nome}! Obrigado por participar da aula experimental de Pilates com a gente hoje. O que achou da experiência? Se quiser conhecer os horários fixos da turma, me chama que te passo tudo certinho!',
  },
  {
    title: 'Condição especial R$ 207 (não alunos)',
    category: 'oferta_207',
    body: 'Oi, {nome}! Como você ainda não é aluno(a) da academia, você tem direito à condição especial de {valor} para garantir sua vaga no Pilates na {unidade}.\n\nEssa condição é limitada às 30 primeiras vagas da campanha. Posso separar a sua?',
  },
  {
    title: 'Resgate de falta / reagendamento',
    category: 'falta',
    body: 'Oi, {nome}! Sentimos sua falta na aula experimental de {data} às {horario}. Aconteceu algum imprevisto? Se quiser, posso verificar se ainda temos vaga em outro horário para você reagendar.',
  },
];

export function buildSampleBookings(
  ownerId: string,
  config: Pick<StudioConfig, 'availableDates' | 'timeSlots' | 'promoNonStudentPrice' | 'regularPlanPrice'>
): Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>[] {
  const d1 = config.availableDates[0] || '2026-12-16';
  const d2 = config.availableDates[1] || d1;
  const d3 = config.availableDates[2] || d1;
  const t1 = config.timeSlots[0] || '15:00';
  const t2 = config.timeSlots[1] || t1;
  const t3 = config.timeSlots[2] || t1;
  const t4 = config.timeSlots[3] || t1;

  return [
    {
      ownerId,
      studentName: 'Mariana Souza',
      phone: '(61) 99123-4401',
      isGymMember: false,
      source: 'instagram',
      sessionDate: d1,
      sessionTime: t1,
      attendance: 'presente',
      saleStatus: 'fechou',
      planType: 'promo_207',
      saleValue: config.promoNonStudentPrice,
      paymentMethod: 'pix',
      notes: 'Primeira vez no Pilates. Interessada no horário das 15h.',
    },
    {
      ownerId,
      studentName: 'Lucas Andrade',
      phone: '(61) 98410-2219',
      isGymMember: true,
      source: 'grupo',
      sessionDate: d1,
      sessionTime: t1,
      attendance: 'presente',
      saleStatus: 'negociando',
      planType: 'plano_regular',
      saleValue: config.regularPlanPrice,
      paymentMethod: 'nao_informado',
      notes: 'Já treina musculação à noite. Quer combinar com Pilates.',
    },
    {
      ownerId,
      studentName: 'Camila Ferreira',
      phone: '(61) 99877-3105',
      isGymMember: false,
      source: 'grupo',
      sessionDate: d1,
      sessionTime: t2,
      attendance: 'presente',
      saleStatus: 'sem_proposta',
      planType: 'nenhum',
      saleValue: 0,
      paymentMethod: 'nao_informado',
      notes: 'Fazer follow-up com a condição especial para não alunos.',
    },
    {
      ownerId,
      studentName: 'Rafael Costa',
      phone: '(61) 99301-8840',
      isGymMember: true,
      source: 'grupo',
      sessionDate: d2,
      sessionTime: t3,
      attendance: 'pendente',
      saleStatus: 'sem_proposta',
      planType: 'nenhum',
      saleValue: 0,
      paymentMethod: 'nao_informado',
      notes: 'Confirmado pelo grupo.',
    },
    {
      ownerId,
      studentName: 'Beatriz Oliveira',
      phone: '(61) 98215-6723',
      isGymMember: false,
      source: 'instagram',
      sessionDate: d2,
      sessionTime: t4,
      attendance: 'falta',
      saleStatus: 'sem_proposta',
      planType: 'nenhum',
      saleValue: 0,
      paymentMethod: 'nao_informado',
      notes: 'Avisou em cima da hora. Enviar mensagem de reagendamento.',
    },
    {
      ownerId,
      studentName: 'Fernanda Lima',
      phone: '(61) 99654-1190',
      isGymMember: true,
      source: 'grupo',
      sessionDate: d3,
      sessionTime: t2,
      attendance: 'presente',
      saleStatus: 'fechou',
      planType: 'plano_regular',
      saleValue: config.regularPlanPrice,
      paymentMethod: 'recorrente',
      notes: 'Fechou logo após a aula.',
    },
  ];
}
