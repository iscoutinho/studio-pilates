import { useMemo, useState } from 'react';
import { MessageSquare, Pencil, Search } from 'lucide-react';
import type { Booking, StudioConfig, StudioMetrics } from '../types/crm';
import {
  ATTENDANCE_LABELS,
  PAYMENT_METHOD_LABELS,
  PLAN_TYPE_LABELS,
  SALE_STATUS_LABELS,
  SOURCE_LABELS,
} from '../types/crm';
import { formatCurrencyBRL, formatDateFull } from '../lib/validation';

type SalesFilter =
  | 'all'
  | 'follow_up'
  | 'fechou'
  | 'promo_207'
  | 'negociando'
  | 'nao_fechou';

interface SalesTabProps {
  config: StudioConfig;
  bookings: Booking[];
  metrics: StudioMetrics;
  onEditSale: (booking: Booking) => void;
  onQuickMessage: (booking: Booking) => void;
}

export function SalesTab({
  config,
  bookings,
  metrics,
  onEditSale,
  onQuickMessage,
}: SalesTabProps) {
  const [filter, setFilter] = useState<SalesFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (filter === 'follow_up' && !(b.attendance === 'presente' && b.saleStatus === 'sem_proposta')) {
        return false;
      }
      if (filter === 'fechou' && b.saleStatus !== 'fechou') return false;
      if (filter === 'promo_207' && !(b.planType === 'promo_207' && b.saleStatus === 'fechou')) {
        return false;
      }
      if (filter === 'negociando' && b.saleStatus !== 'negociando') return false;
      if (filter === 'nao_fechou' && b.saleStatus !== 'nao_fechou') return false;
      if (q) {
        if (
          !b.studentName.toLowerCase().includes(q) &&
          !b.phone.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [bookings, filter, search]);

  const breakdown = useMemo(() => {
    const groupClosed = bookings.filter((b) => b.source === 'grupo' && b.saleStatus === 'fechou').length;
    const instaClosed = bookings.filter((b) => b.source === 'instagram' && b.saleStatus === 'fechou').length;
    const memberClosed = bookings.filter((b) => b.isGymMember && b.saleStatus === 'fechou').length;
    const nonMemberClosed = bookings.filter((b) => !b.isGymMember && b.saleStatus === 'fechou').length;
    const followUpCount = bookings.filter(
      (b) => b.attendance === 'presente' && b.saleStatus === 'sem_proposta'
    ).length;
    return { groupClosed, instaClosed, memberClosed, nonMemberClosed, followUpCount };
  }, [bookings]);

  const promoRemaining = Math.max(0, config.promoNonStudentQuota - metrics.promo207Count);

  return (
    <div className="space-y-8">
      {/* KPI summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-7 border-b border-[#dce6e5]">
        <div>
          <div className="text-xs font-semibold text-[#45605f]">Receita fechada</div>
          <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#082120] tabular-nums">
            {formatCurrencyBRL(metrics.revenueClosed)}
          </div>
          <div className="mt-0.5 text-xs text-[#45605f] tabular-nums">
            {metrics.closedCount} {metrics.closedCount === 1 ? 'plano fechado' : 'planos fechados'}
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#45605f]">Conversão sobre presentes</div>
          <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#082120] tabular-nums">
            {metrics.conversionRate}%
          </div>
          <div className="mt-0.5 text-xs text-[#45605f] tabular-nums">
            {metrics.closedCount} de {metrics.presentCount} presentes
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#45605f]">
            Condição R$ {config.promoNonStudentPrice} (não alunos)
          </div>
          <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#082120] tabular-nums">
            {metrics.promo207Count}/{config.promoNonStudentQuota}
          </div>
          <div className="mt-0.5 text-xs text-[#45605f] tabular-nums">
            {promoRemaining} vagas restantes
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-[#45605f]">Em negociação</div>
          <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#082120] tabular-nums">
            {metrics.negotiatingCount}
          </div>
          <div className="mt-0.5 text-xs text-[#45605f] tabular-nums">
            {breakdown.followUpCount} presentes sem proposta
          </div>
        </div>
      </div>

      {/* Breakdown bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pb-7 border-b border-[#dce6e5]">
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#082120]">Fechamentos por origem</h3>
          <SimpleBar
            label="Grupo (WhatsApp)"
            value={breakdown.groupClosed}
            total={metrics.fromGroup}
          />
          <SimpleBar
            label="Instagram"
            value={breakdown.instaClosed}
            total={metrics.fromInstagram}
          />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#082120]">Fechamentos por vínculo</h3>
          <SimpleBar
            label="Alunos da academia"
            value={breakdown.memberClosed}
            total={metrics.membersCount}
          />
          <SimpleBar
            label="Não alunos"
            value={breakdown.nonMemberClosed}
            total={metrics.nonMembersCount}
          />
        </div>
      </div>

      {/* Filter & search controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f4f8f8] border border-[#dce6e5] rounded-lg">
          {(
            [
              { id: 'all', label: 'Todos' },
              { id: 'follow_up', label: `Presentes sem proposta (${breakdown.followUpCount})` },
              { id: 'fechou', label: 'Fechados' },
              { id: 'promo_207', label: `R$ ${config.promoNonStudentPrice} (não alunos)` },
              { id: 'negociando', label: 'Em negociação' },
              { id: 'nao_fechou', label: 'Não fecharam' },
            ] as { id: SalesFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === item.id
                  ? 'bg-white text-[#082120] border border-[#dce6e5]'
                  : 'text-[#45605f] hover:text-[#082120]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#45605f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar aluno..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] placeholder:text-[#7c9493] focus:border-[#2ea9a2] focus:outline-none"
          />
        </div>
      </div>

      {/* Dense table */}
      {filtered.length === 0 ? (
        <div className="py-10 px-6 text-center rounded-xl border border-[#dce6e5] bg-[#f4f8f8]">
          <p className="text-sm font-semibold text-[#082120]">
            Nenhum registro encontrado neste filtro.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#dce6e5] rounded-xl">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[#f4f8f8] border-b border-[#dce6e5] text-xs font-semibold text-[#45605f]">
                <th className="py-3 px-4">Participante</th>
                <th className="py-3 px-3">Vínculo · Origem</th>
                <th className="py-3 px-3">Aula</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Plano / Condição</th>
                <th className="py-3 px-3 text-right">Valor</th>
                <th className="py-3 px-3">Pagamento</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dce6e5] text-sm">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-[#f8fbfb] transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#082120]">{b.studentName}</div>
                    <div className="text-xs text-[#45605f] tabular-nums">{b.phone}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#45605f]">
                    <span className={!b.isGymMember ? 'text-[#25918b] font-semibold' : ''}>
                      {b.isGymMember ? 'Aluno' : 'Não aluno'}
                    </span>{' '}
                    · {SOURCE_LABELS[b.source]}
                  </td>
                  <td className="py-3 px-3 text-xs text-[#45605f] tabular-nums whitespace-nowrap">
                    <div>{formatDateFull(b.sessionDate)}</div>
                    <div>
                      {b.sessionTime} · {ATTENDANCE_LABELS[b.attendance]}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        b.saleStatus === 'fechou'
                          ? 'text-emerald-700'
                          : b.saleStatus === 'negociando'
                          ? 'text-amber-700'
                          : b.saleStatus === 'nao_fechou'
                          ? 'text-red-700'
                          : 'text-[#45605f]'
                      }
                    >
                      {SALE_STATUS_LABELS[b.saleStatus]}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-[#082120]">
                    {b.planType === 'nenhum' ? '—' : PLAN_TYPE_LABELS[b.planType]}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                    {b.saleValue > 0 ? formatCurrencyBRL(b.saleValue) : '—'}
                  </td>
                  <td className="py-3 px-3 text-xs text-[#45605f] whitespace-nowrap">
                    {b.paymentMethod === 'nao_informado'
                      ? '—'
                      : PAYMENT_METHOD_LABELS[b.paymentMethod]}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onQuickMessage(b)}
                        className="p-1.5 rounded-lg border border-[#dce6e5] text-[#082120] hover:border-[#2ea9a2] cursor-pointer"
                        title="Mensagem pronta"
                        aria-label={`Mensagem para ${b.studentName}`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditSale(b)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dce6e5] text-xs font-semibold text-[#082120] hover:border-[#2ea9a2] hover:bg-[#e6f5f4] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Atualizar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SimpleBar({ label, value, total }: { label: string; value: number; total: number }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-[#082120]">{label}</span>
        <span className="tabular-nums text-[#45605f]">
          <strong className="text-[#082120]">{value}</strong> fechados de {total} ({pct}%)
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-[#e8f0f0] overflow-hidden">
        <div
          className="h-full bg-[#2ea9a2] transition-all"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
