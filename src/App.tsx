import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CalendarCheck,
  CheckCircle2,
  MessageSquareText,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import { buildSampleBookings, DEFAULT_TEMPLATES } from './lib/seed';
import { generateDocId } from './lib/validation';
import {
  DEFAULT_STUDIO_CONFIG,
  type ActiveTab,
  type AttendanceStatus,
  type Booking,
  type LeadSource,
  type MessageTemplate,
  type PaymentMethod,
  type PlanType,
  type SaleStatus,
  type StudioConfig,
  type StudioMetrics,
  type TemplateCategory,
} from './types/crm';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StudioHeader } from './components/StudioHeader';
import { BookingTab } from './components/BookingTab';
import { ScheduleTab } from './components/ScheduleTab';
import { SalesTab } from './components/SalesTab';
import { MessagesTab } from './components/MessagesTab';
import { RulesTab } from './components/RulesTab';
import { BookingModal } from './components/BookingModal';
import { QuickMessageModal } from './components/QuickMessageModal';

function CrmApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('reservar');
  const [config, setConfig] = useState<StudioConfig | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [messageBooking, setMessageBooking] = useState<Booking | null>(null);
  const [preselectedSlot, setPreselectedSlot] = useState<{ date: string; time: string } | null>(
    null
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 3200);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid;

  // Load studio config & templates once per sign-in (quota efficient)
  useEffect(() => {
    if (!authReady || !uid) {
      setConfig(null);
      setBookings([]);
      setTemplates([]);
      return;
    }

    let cancelled = false;
    setLoadingData(true);

    async function bootstrap() {
      const configPath = `studios/${uid}/config/main`;
      const templatesPath = `studios/${uid}/templates`;
      try {
        const configRef = doc(db, configPath);
        const snap = await getDoc(configRef);

        if (cancelled) return;

        if (snap.exists()) {
          setConfig(snap.data() as StudioConfig);
        } else {
          const initialPayload = {
            ownerId: uid!,
            ...DEFAULT_STUDIO_CONFIG,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(configRef, initialPayload);
          if (!cancelled) {
            setConfig({
              ownerId: uid!,
              ...DEFAULT_STUDIO_CONFIG,
            });
          }
        }

        // Load templates once
        const tQuery = query(
          collection(db, templatesPath),
          where('ownerId', '==', uid!),
          limit(50)
        );
        const tSnap = await getDocs(tQuery);
        if (cancelled) return;

        if (tSnap.empty) {
          // Create the 5 starter studio message templates once for a clean first experience
          const batch = writeBatch(db);
          const localTemplates: MessageTemplate[] = [];
          DEFAULT_TEMPLATES.forEach((tpl, idx) => {
            const id = `tpl_init_${idx + 1}`;
            const ref = doc(db, templatesPath, id);
            batch.set(ref, {
              ownerId: uid!,
              title: tpl.title,
              category: tpl.category,
              body: tpl.body,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            localTemplates.push({
              id,
              ownerId: uid!,
              ...tpl,
            });
          });
          await batch.commit();
          if (!cancelled) setTemplates(localTemplates);
        } else {
          const loaded = tSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MessageTemplate, 'id'>),
          }));
          setTemplates(loaded);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, configPath);
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  // Live listener on bookings so KPI counters stay synchronized across devices
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `studios/${uid}/bookings`;
    const q = query(collection(db, path), where('ownerId', '==', uid), limit(300));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Booking, 'id'>),
        }));
        items.sort((a, b) => {
          const at = a.createdAt?.toMillis?.() ?? 0;
          const bt = b.createdAt?.toMillis?.() ?? 0;
          return bt - at;
        });
        setBookings(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [authReady, uid]);

  const metrics: StudioMetrics = useMemo(() => {
    const totalBooked = bookings.length;
    const fromGroup = bookings.filter((b) => b.source === 'grupo').length;
    const fromInstagram = bookings.filter((b) => b.source === 'instagram').length;
    const presentCount = bookings.filter((b) => b.attendance === 'presente').length;
    const absentCount = bookings.filter((b) => b.attendance === 'falta').length;
    const pendingCount = bookings.filter((b) => b.attendance === 'pendente').length;
    const closedBookings = bookings.filter((b) => b.saleStatus === 'fechou');
    const closedCount = closedBookings.length;
    const promo207Count = closedBookings.filter(
      (b) => b.planType === 'promo_207' && !b.isGymMember
    ).length;
    const negotiatingCount = bookings.filter((b) => b.saleStatus === 'negociando').length;
    const membersCount = bookings.filter((b) => b.isGymMember).length;
    const nonMembersCount = bookings.filter((b) => !b.isGymMember).length;
    const revenueClosed = closedBookings.reduce((sum, b) => sum + (b.saleValue || 0), 0);
    const conversionRate =
      presentCount > 0 ? Math.round((closedCount / presentCount) * 100) : 0;

    return {
      totalBooked,
      fromGroup,
      fromInstagram,
      presentCount,
      absentCount,
      pendingCount,
      closedCount,
      promo207Count,
      negotiatingCount,
      membersCount,
      nonMembersCount,
      revenueClosed,
      conversionRate,
    };
  }, [bookings]);

  async function handleSignIn() {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login com Google.'
      );
    }
  }

  async function handleSignOut() {
    await signOut(auth);
    setActiveTab('reservar');
  }

  async function handleCreateBooking(draft: {
    studentName: string;
    phone: string;
    isGymMember: boolean;
    source: LeadSource;
    sessionDate: string;
    sessionTime: string;
    notes: string;
  }): Promise<Booking | null> {
    if (!uid) return null;
    const id = generateDocId('res');
    const path = `studios/${uid}/bookings/${id}`;
    const payload = {
      ownerId: uid,
      studentName: draft.studentName,
      phone: draft.phone,
      isGymMember: draft.isGymMember,
      source: draft.source,
      sessionDate: draft.sessionDate,
      sessionTime: draft.sessionTime,
      attendance: 'pendente' as AttendanceStatus,
      saleStatus: 'sem_proposta' as SaleStatus,
      planType: 'nenhum' as PlanType,
      saleValue: 0,
      paymentMethod: 'nao_informado' as PaymentMethod,
      notes: draft.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, path), payload);
      showToast(`Reserva de ${draft.studentName} confirmada.`);
      return {
        id,
        ownerId: uid,
        studentName: draft.studentName,
        phone: draft.phone,
        isGymMember: draft.isGymMember,
        source: draft.source,
        sessionDate: draft.sessionDate,
        sessionTime: draft.sessionTime,
        attendance: 'pendente',
        saleStatus: 'sem_proposta',
        planType: 'nenhum',
        saleValue: 0,
        paymentMethod: 'nao_informado',
        notes: draft.notes,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleSetAttendance(booking: Booking, status: AttendanceStatus) {
    if (!uid) return;
    const path = `studios/${uid}/bookings/${booking.id}`;
    try {
      await updateDoc(doc(db, path), {
        attendance: status,
        updatedAt: serverTimestamp(),
      });
      showToast(
        status === 'presente'
          ? `${booking.studentName} marcado como presente.`
          : status === 'falta'
          ? `Falta registrada para ${booking.studentName}.`
          : `Presença de ${booking.studentName} voltou para pendente.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleSaveBookingEdits(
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
  ) {
    if (!uid) return;
    const path = `studios/${uid}/bookings/${bookingId}`;
    try {
      await updateDoc(doc(db, path), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      showToast('Reserva atualizada com sucesso.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteBooking(booking: Booking) {
    if (!uid) return;
    const path = `studios/${uid}/bookings/${booking.id}`;
    try {
      await deleteDoc(doc(db, path));
      showToast(`Reserva de ${booking.studentName} removida.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleSaveTemplate(draft: {
    id?: string;
    title: string;
    category: TemplateCategory;
    body: string;
  }) {
    if (!uid) return;
    const id = draft.id || generateDocId('tpl');
    const path = `studios/${uid}/templates/${id}`;
    try {
      if (draft.id) {
        await updateDoc(doc(db, path), {
          title: draft.title,
          category: draft.category,
          body: draft.body,
          updatedAt: serverTimestamp(),
        });
        setTemplates((prev) =>
          prev.map((t) =>
            t.id === id
              ? { ...t, title: draft.title, category: draft.category, body: draft.body }
              : t
          )
        );
        showToast('Modelo de mensagem atualizado.');
      } else {
        await setDoc(doc(db, path), {
          ownerId: uid,
          title: draft.title,
          category: draft.category,
          body: draft.body,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTemplates((prev) => [
          ...prev,
          { id, ownerId: uid, title: draft.title, category: draft.category, body: draft.body },
        ]);
        showToast('Novo modelo criado.');
      }
    } catch (err) {
      handleFirestoreError(err, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  }

  async function handleDeleteTemplate(id: string) {
    if (!uid) return;
    const path = `studios/${uid}/templates/${id}`;
    try {
      await deleteDoc(doc(db, path));
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      showToast('Modelo excluído.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleSaveConfig(
    next: Omit<StudioConfig, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) {
    if (!uid) return;
    const path = `studios/${uid}/config/main`;
    try {
      await updateDoc(doc(db, path), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      setConfig((prev) => ({
        ...(prev || { ownerId: uid }),
        ...next,
      }));
      showToast('Regras e cotas salvas.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleSeedSamples() {
    if (!uid || !config || config.seededOnce) return;
    setSeeding(true);
    const bookingsPath = `studios/${uid}/bookings`;
    const configPath = `studios/${uid}/config/main`;
    try {
      const samples = buildSampleBookings(uid, config);
      const batch = writeBatch(db);
      samples.forEach((item, idx) => {
        const ref = doc(db, bookingsPath, `sample_${idx + 1}`);
        batch.set(ref, {
          ...item,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      batch.update(doc(db, configPath), {
        seededOnce: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setConfig((prev) => (prev ? { ...prev, seededOnce: true } : prev));
      showToast('6 reservas de exemplo carregadas.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, bookingsPath);
    } finally {
      setSeeding(false);
    }
  }

  const displayConfig = config || DEFAULT_STUDIO_CONFIG;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <StudioHeader
        config={displayConfig}
        metrics={metrics}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {!authReady ? (
          <div className="py-12 space-y-4">
            <div className="h-6 w-48 bg-[#f4f8f8] rounded animate-pulse" />
            <div className="h-11 w-full max-w-xl bg-[#f4f8f8] rounded animate-pulse" />
            <div className="h-32 w-full max-w-xl bg-[#f4f8f8] rounded animate-pulse" />
          </div>
        ) : !user ? (
          <div className="max-w-3xl py-6 space-y-8">
            <div className="space-y-3">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#082120] text-balance">
                Entre para gerenciar as reservas do seu estúdio
              </h2>
              <p className="text-base text-[#45605f] leading-relaxed max-w-2xl">
                Seus dados de alunos, telefones, presenças e fechamentos ficam salvos com segurança
                na sua conta, sincronizados entre celular e computador.
              </p>
            </div>

            {authError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-[#082120] text-white text-sm font-bold hover:bg-[#113634] transition-colors cursor-pointer"
            >
              Entrar com Google
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-5 pt-6 border-t border-[#dce6e5]">
              <FeatureItem
                icon={<Users className="w-4 h-4 text-[#25918b]" />}
                title="Cotas e vínculo automático"
                desc="Separe grupo (70) e Instagram (30) e identifique quem já é aluno ou não aluno."
              />
              <FeatureItem
                icon={<CalendarCheck className="w-4 h-4 text-[#25918b]" />}
                title="Agenda e chamada rápida"
                desc="Organização por data e horário com marcação de presente e falta em um toque."
              />
              <FeatureItem
                icon={<TrendingUp className="w-4 h-4 text-[#25918b]" />}
                title="Vendas e condição especial"
                desc="Acompanhe as 30 vagas de R$ 207 exclusivas para não alunos e a receita fechada."
              />
              <FeatureItem
                icon={<MessageSquareText className="w-4 h-4 text-[#25918b]" />}
                title="Mensagens prontas para WhatsApp"
                desc="Modelos editáveis com nome, data e horário preenchidos automaticamente."
              />
            </div>
          </div>
        ) : loadingData || !config ? (
          <div className="py-10 space-y-5">
            <div className="h-7 w-52 bg-[#f4f8f8] rounded animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl">
              <div className="h-11 bg-[#f4f8f8] rounded animate-pulse" />
              <div className="h-11 bg-[#f4f8f8] rounded animate-pulse" />
            </div>
            <div className="h-44 max-w-2xl bg-[#f4f8f8] rounded animate-pulse" />
          </div>
        ) : (
          <>
            {activeTab === 'reservar' && (
              <BookingTab
                config={config}
                bookings={bookings}
                metrics={metrics}
                templates={templates}
                preselectedSlot={preselectedSlot}
                onClearPreselectedSlot={() => setPreselectedSlot(null)}
                onCreateBooking={handleCreateBooking}
                onSeedSamples={handleSeedSamples}
                seeding={seeding}
              />
            )}

            {activeTab === 'agenda' && (
              <ScheduleTab
                config={config}
                bookings={bookings}
                onSetAttendance={handleSetAttendance}
                onEditBooking={setEditingBooking}
                onQuickMessage={setMessageBooking}
                onDeleteBooking={handleDeleteBooking}
                onBookSlot={(date, time) => {
                  setPreselectedSlot({ date, time });
                  setActiveTab('reservar');
                }}
              />
            )}

            {activeTab === 'vendas' && (
              <SalesTab
                config={config}
                bookings={bookings}
                metrics={metrics}
                onEditSale={setEditingBooking}
                onQuickMessage={setMessageBooking}
              />
            )}

            {activeTab === 'mensagens' && (
              <MessagesTab
                config={config}
                bookings={bookings}
                templates={templates}
                onSaveTemplate={handleSaveTemplate}
                onDeleteTemplate={handleDeleteTemplate}
              />
            )}

            {activeTab === 'regras' && (
              <RulesTab
                config={config}
                promoUsedCount={metrics.promo207Count}
                onSaveConfig={handleSaveConfig}
              />
            )}
          </>
        )}
      </main>

      {editingBooking && config && (
        <BookingModal
          booking={editingBooking}
          config={config}
          promoUsedExcludingThis={bookings.filter(
            (b) =>
              b.id !== editingBooking.id &&
              b.saleStatus === 'fechou' &&
              b.planType === 'promo_207' &&
              !b.isGymMember
          ).length}
          onClose={() => setEditingBooking(null)}
          onSave={handleSaveBookingEdits}
        />
      )}

      {messageBooking && config && (
        <QuickMessageModal
          booking={messageBooking}
          templates={templates}
          config={config}
          onClose={() => setMessageBooking(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#082120] text-white text-sm font-semibold shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-[#2ea9a2] shrink-0" />
          {toast}
        </div>
      )}
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div>
        <div className="text-sm font-bold text-[#082120]">{title}</div>
        <p className="mt-0.5 text-sm text-[#45605f] leading-snug">{desc}</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CrmApp />
    </ErrorBoundary>
  );
}
