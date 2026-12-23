import type { User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import type { ActiveTab, StudioConfig, StudioMetrics } from '../types/crm';

interface StudioHeaderProps {
  config: Omit<StudioConfig, 'ownerId' | 'createdAt' | 'updatedAt'>;
  metrics: StudioMetrics;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

const TABS: { id: ActiveTab; label: string }[] = [
  { id: 'reservar', label: 'Reservar' },
  { id: 'agenda', label: 'Agenda e presença' },
  { id: 'vendas', label: 'Vendas' },
  { id: 'mensagens', label: 'Mensagens prontas' },
  { id: 'regras', label: 'Regras' },
];

export function StudioHeader({
  config,
  metrics,
  activeTab,
  onTabChange,
  user,
  authReady,
  onSignIn,
  onSignOut,
}: StudioHeaderProps) {
  const showValues = Boolean(user);

  return (
    <header className="bg-[#2ea9a2] text-[#082120] w-full">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-8 sm:pt-10">
        {/* Top title + quiet auth action */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[clamp(2rem,4vw,3.3rem)] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#082120] text-balance">
              {config.campaignTitle}
            </h1>
            <p className="mt-2.5 text-[15px] sm:text-[17px] font-medium text-[#082120]/90 leading-snug">
              {config.studioName} · {config.unitName} · {config.datesLabel}
            </p>
          </div>

          {authReady && (
            <div className="shrink-0 flex items-center gap-3 self-start">
              {user ? (
                <>
                  <span className="text-xs sm:text-sm font-medium text-[#082120]/85 hidden md:inline truncate max-w-[180px]">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#082120] bg-[#082120]/10 hover:bg-[#082120]/18 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Sair da conta"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sair
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-bold text-white bg-[#082120] hover:bg-[#103331] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Entrar com Google
                </button>
              )}
            </div>
          )}
        </div>

        {/* Metrics grid matching reference screenshot */}
        <div className="mt-7 sm:mt-8 grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-5">
          <div>
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.totalBooked : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90">
              de {config.totalQuota} vagas reservadas
            </div>
          </div>

          <div>
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.fromGroup : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90">
              do grupo (cota de {config.groupQuota})
            </div>
          </div>

          <div>
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.fromInstagram : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90">
              do Instagram (cota de {config.instagramQuota})
            </div>
          </div>

          <div>
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.presentCount : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90 tabular-nums">
              presentes · {showValues ? metrics.absentCount : '0'} faltas
            </div>
          </div>

          <div>
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.closedCount : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90">
              fecharam o plano
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="text-[2.15rem] sm:text-[2.55rem] font-extrabold leading-none tracking-[-0.025em] tabular-nums">
              {showValues ? metrics.promo207Count : '0'}
            </div>
            <div className="mt-1.5 text-[14px] sm:text-[15px] font-medium text-[#082120]/90">
              de {config.promoNonStudentQuota} vagas R$ {config.promoNonStudentPrice} (não alunos)
            </div>
          </div>
        </div>

        {/* Attached folder-style tabs */}
        <nav
          aria-label="Seções do CRM"
          className="mt-8 sm:mt-9 flex items-end gap-1 sm:gap-2 overflow-x-auto no-scrollbar -mb-px"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`px-4 sm:px-6 py-3 sm:py-3.5 text-[15px] sm:text-[16px] leading-none rounded-t-2xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#082120] font-bold'
                    : 'text-[#082120]/90 font-semibold hover:bg-[#082120]/10 hover:text-[#082120]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
