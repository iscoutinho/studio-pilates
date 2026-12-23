import { useMemo, useState } from 'react';
import {
  Check,
  Download,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AttendanceStatus,
  Booking,
  LeadSource,
  StudioConfig,
} from '../types/crm';
import {
  ATTENDANCE_LABELS,
  PLAN_TYPE_LABELS,
  SALE_STATUS_LABELS,
  SOURCE_LABELS,
} from '../types/crm';
import { exportBookingsToCsv, formatDateFull } from '../lib/validation';

interface ScheduleTabProps {
  config: StudioConfig;
  bookings: Booking[];
  onSetAttendance: (booking: Booking, status: AttendanceStatus) => Promise<void>;
  onEditBooking: (booking: Booking) => void;
  onQuickMessage: (booking: Booking) => void;
  onDeleteBooking: (booking: Booking) => Promise<void>;
  onBookSlot: (date: string, time: string) => void;
}

export function ScheduleTab({
  config,
  bookings,
  onSetAttendance,
  onEditBooking,
  onQuickMessage,
  onDeleteBooking,
  onBookSlot,
}: ScheduleTabProps) {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [memberFilter, setMemberFilter] = useState<'all' | 'member' | 'non_member'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | LeadSource>('all');
  const [attendanceFilter, setAttendanceFilter] = useState<'all' | AttendanceStatus>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (dateFilter !== 'all' && b.sessionDate !== dateFilter) return false;
      if (memberFilter === 'member' && !b.isGymMember) return false;
      if (memberFilter === 'non_member' && b.isGymMember) return false;
      if (sourceFilter !== 'all' && b.source !== sourceFilter) return false;
      if (attendanceFilter !== 'all' && b.attendance !== attendanceFilter) return false;
      if (q) {
        const matchName = b.studentName.toLowerCase().includes(q);
        const matchPhone = b.phone.toLowerCase().includes(q);
        const matchNotes = b.notes.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchNotes) return false;
      }
      return true;
    });
  }, [bookings, search, dateFilter, memberFilter, sourceFilter, attendanceFilter]);

  const grouped = useMemo(() => {
    const datesToShow =
      dateFilter === 'all'
        ? Array.from(new Set([...config.availableDates, ...filtered.map((b) => b.sessionDate)])).sort()
        : [dateFilter];

    return datesToShow
      .map((date) => {
        const times = Array.from(
          new Set([
            ...config.timeSlots,
            ...filtered.filter((b) => b.sessionDate === date).map((b) => b.sessionTime),
          ])
        ).sort();

        const slots = times
          .map((time) => ({
            time,
            items: filtered.filter((b) => b.sessionDate === date && b.sessionTime === time),
            totalInSlot: bookings.filter(
              (b) => b.sessionDate === date && b.sessionTime === time
            ).length,
          }))
          .filter((slot) => slot.items.length > 0 || (search === '' && memberFilter === 'all' && sourceFilter === 'all' && attendanceFilter === 'all'));

        return {
          date,
          slots,
          count: slots.reduce((acc, s) => acc + s.items.length, 0),
        };
      })
      .filter((day) => day.slots.length > 0);
  }, [config.availableDates, config.timeSlots, filtered, bookings, dateFilter, search, memberFilter, sourceFilter, attendanceFilter]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#45605f] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, telefone ou observação..."
            className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] placeholder:text-[#7c9493] focus:border-[#2ea9a2] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por data"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] font-medium cursor-pointer"
          >
            <option value="all">Todas as datas</option>
            {config.availableDates.map((d) => (
              <option key={d} value={d}>
                {formatDateFull(d)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por vínculo"
            value={memberFilter}
            onChange={(e) =>
              setMemberFilter(e.target.value as 'all' | 'member' | 'non_member')
            }
            className="h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] font-medium cursor-pointer"
          >
            <option value="all">Alunos e não alunos</option>
            <option value="member">Somente alunos</option>
            <option value="non_member">Somente não alunos</option>
          </select>

          <select
            aria-label="Filtrar por origem"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | LeadSource)}
            className="h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] font-medium cursor-pointer"
          >
            <option value="all">Todas as origens</option>
            <option value="grupo">Grupo</option>
            <option value="instagram">Instagram</option>
          </select>

          <select
            aria-label="Filtrar por presença"
            value={attendanceFilter}
            onChange={(e) =>
              setAttendanceFilter(e.target.value as 'all' | AttendanceStatus)
            }
            className="h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] font-medium cursor-pointer"
          >
            <option value="all">Qualquer presença</option>
            <option value="pendente">Pendentes</option>
            <option value="presente">Presentes</option>
            <option value="falta">Faltas</option>
          </select>

          <button
            type="button"
            onClick={() => exportBookingsToCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-[#dce6e5] bg-white text-sm font-semibold text-[#082120] hover:border-[#2ea9a2] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Results count */}
      <div className="text-xs text-[#45605f] tabular-nums">
        Mostrando {filtered.length} de {bookings.length}{' '}
        {bookings.length === 1 ? 'reserva' : 'reservas'}
      </div>

      {grouped.length === 0 ? (
        <div className="py-12 px-6 text-center border border-[#dce6e5] rounded-xl bg-[#f4f8f8]">
          <p className="text-base font-semibold text-[#082120]">
            Nenhuma reserva encontrada para os filtros selecionados.
          </p>
          <p className="text-sm text-[#45605f] mt-1">
            Limpe os filtros ou faça uma nova reserva na aba Reservar.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {grouped.map((day) => (
            <section key={day.date}>
              <div className="flex items-baseline justify-between pb-2 border-b border-[#082120]/15">
                <h2 className="text-lg font-bold text-[#082120]">
                  {formatDateFull(day.date)}
                </h2>
                <span className="text-xs font-medium text-[#45605f] tabular-nums">
                  {day.count} {day.count === 1 ? 'reserva' : 'reservas'}
                </span>
              </div>

              <div className="divide-y divide-[#dce6e5]">
                {day.slots.map((slot) => (
                  <div key={`${day.date}-${slot.time}`} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-baseline gap-3">
                        <span className="text-base font-extrabold text-[#082120] tabular-nums">
                          {slot.time}
                        </span>
                        <span className="text-xs text-[#45605f] tabular-nums">
                          {slot.totalInSlot}/{config.maxPerSlot} vagas ocupadas
                        </span>
                      </div>
                      {slot.totalInSlot < config.maxPerSlot && (
                        <button
                          type="button"
                          onClick={() => onBookSlot(day.date, slot.time)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#25918b] hover:text-[#082120] cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Reservar neste horário
                        </button>
                      )}
                    </div>

                    {slot.items.length === 0 ? (
                      <p className="text-xs text-[#7c9493] py-2">Horário livre</p>
                    ) : (
                      <div className="border border-[#dce6e5] rounded-xl overflow-hidden divide-y divide-[#dce6e5]">
                        {slot.items.map((b) => {
                          const isDeleting = confirmDeleteId === b.id;
                          return (
                            <div
                              key={b.id}
                              className="px-4 py-3 bg-white hover:bg-[#f8fbfb] flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                  <span className="text-sm font-bold text-[#082120]">
                                    {b.studentName}
                                  </span>
                                  <span className="text-xs text-[#45605f] tabular-nums">
                                    {b.phone}
                                  </span>
                                </div>
                                <div className="mt-0.5 text-xs text-[#45605f] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span className={b.isGymMember ? '' : 'text-[#25918b] font-semibold'}>
                                    {b.isGymMember ? 'Aluno' : 'Não aluno'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{SOURCE_LABELS[b.source]}</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      b.attendance === 'presente'
                                        ? 'text-emerald-700 font-semibold'
                                        : b.attendance === 'falta'
                                        ? 'text-red-700 font-semibold'
                                        : ''
                                    }
                                  >
                                    {ATTENDANCE_LABELS[b.attendance]}
                                  </span>
                                  {b.saleStatus !== 'sem_proposta' && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className={
                                          b.saleStatus === 'fechou'
                                            ? 'text-[#082120] font-semibold'
                                            : ''
                                        }
                                      >
                                        {SALE_STATUS_LABELS[b.saleStatus]}
                                        {b.planType !== 'nenhum'
                                          ? ` (${PLAN_TYPE_LABELS[b.planType]})`
                                          : ''}
                                      </span>
                                    </>
                                  )}
                                  {b.notes && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate max-w-xs">{b.notes}</span>
                                    </>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {/* Attendance segmented buttons */}
                                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#f4f8f8] border border-[#dce6e5]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSetAttendance(
                                        b,
                                        b.attendance === 'presente' ? 'pendente' : 'presente'
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                      b.attendance === 'presente'
                                        ? 'bg-emerald-700 text-white'
                                        : 'text-[#45605f] hover:text-[#082120]'
                                    }`}
                                    aria-label={`Marcar ${b.studentName} como presente`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Presente
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onSetAttendance(
                                        b,
                                        b.attendance === 'falta' ? 'pendente' : 'falta'
                                      )
                                    }
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                      b.attendance === 'falta'
                                        ? 'bg-red-700 text-white'
                                        : 'text-[#45605f] hover:text-[#082120]'
                                    }`}
                                    aria-label={`Marcar falta para ${b.studentName}`}
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    Falta
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onQuickMessage(b)}
                                  className="p-2 rounded-lg border border-[#dce6e5] text-[#082120] hover:border-[#2ea9a2] hover:bg-[#e6f5f4] transition-colors cursor-pointer"
                                  title="Enviar mensagem pronta"
                                  aria-label={`Enviar mensagem para ${b.studentName}`}
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onEditBooking(b)}
                                  className="p-2 rounded-lg border border-[#dce6e5] text-[#082120] hover:border-[#2ea9a2] hover:bg-[#e6f5f4] transition-colors cursor-pointer"
                                  title="Editar reserva e venda"
                                  aria-label={`Editar reserva de ${b.studentName}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>

                                {isDeleting ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onDeleteBooking(b);
                                        setConfirmDeleteId(null);
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1.5 rounded-lg text-xs font-semibold text-[#45605f] hover:text-[#082120] cursor-pointer whitespace-nowrap"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(b.id)}
                                    className="p-2 rounded-lg border border-[#dce6e5] text-[#45605f] hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer"
                                    title="Excluir reserva"
                                    aria-label={`Excluir reserva de ${b.studentName}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
