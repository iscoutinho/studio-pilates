import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import type {
  Booking,
  MessageTemplate,
  StudioConfig,
  TemplateCategory,
} from '../types/crm';
import { TEMPLATE_CATEGORY_LABELS } from '../types/crm';
import { buildWhatsAppUrl, interpolateTemplate, LIMITS } from '../lib/validation';

interface MessagesTabProps {
  config: StudioConfig;
  bookings: Booking[];
  templates: MessageTemplate[];
  onSaveTemplate: (draft: {
    id?: string;
    title: string;
    category: TemplateCategory;
    body: string;
  }) => Promise<void>;
  onDeleteTemplate: (id: string) => Promise<void>;
}

const VARIABLES = ['{nome}', '{data}', '{horario}', '{unidade}', '{valor}'];

export function MessagesTab({
  config,
  bookings,
  templates,
  onSaveTemplate,
  onDeleteTemplate,
}: MessagesTabProps) {
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const selectedTemplate = useMemo(
    () => (isCreatingNew ? null : templates.find((t) => t.id === selectedId) || templates[0] || null),
    [isCreatingNew, templates, selectedId]
  );

  const [title, setTitle] = useState(selectedTemplate?.title || '');
  const [category, setCategory] = useState<TemplateCategory>(
    selectedTemplate?.category || 'confirmacao'
  );
  const [body, setBody] = useState(selectedTemplate?.body || '');
  const [previewBookingId, setPreviewBookingId] = useState<string>(bookings[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (isCreatingNew) return;
    if (selectedTemplate) {
      setTitle(selectedTemplate.title);
      setCategory(selectedTemplate.category);
      setBody(selectedTemplate.body);
    } else {
      setTitle('');
      setCategory('geral');
      setBody('');
    }
  }, [isCreatingNew, selectedTemplate?.id]);

  function loadTemplate(t: MessageTemplate) {
    setIsCreatingNew(false);
    setSelectedId(t.id);
    setTitle(t.title);
    setCategory(t.category);
    setBody(t.body);
    setError(null);
    setConfirmDelete(false);
  }

  function startNew() {
    setIsCreatingNew(true);
    setSelectedId(null);
    setTitle('');
    setCategory('geral');
    setBody('Oi, {nome}! ');
    setError(null);
    setConfirmDelete(false);
  }

  const previewBooking = useMemo(
    () => bookings.find((b) => b.id === previewBookingId) || bookings[0],
    [bookings, previewBookingId]
  );

  const previewText = useMemo(
    () => interpolateTemplate(body || selectedTemplate?.body || '', config, previewBooking),
    [body, selectedTemplate, config, previewBooking]
  );

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (trimmedTitle.length < LIMITS.templateTitle.min || trimmedTitle.length > LIMITS.templateTitle.max) {
      setError(`O título deve ter entre ${LIMITS.templateTitle.min} e ${LIMITS.templateTitle.max} caracteres.`);
      return;
    }
    if (trimmedBody.length < LIMITS.templateBody.min || trimmedBody.length > LIMITS.templateBody.max) {
      setError(`O texto deve ter entre ${LIMITS.templateBody.min} e ${LIMITS.templateBody.max} caracteres.`);
      return;
    }
    setSaving(true);
    try {
      await onSaveTemplate({
        id: isCreatingNew ? undefined : selectedTemplate?.id,
        title: trimmedTitle,
        category,
        body: trimmedBody,
      });
      setIsCreatingNew(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    await navigator.clipboard.writeText(previewText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Template list */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#082120]">Modelos salvos</h2>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#082120] text-white text-xs font-bold hover:bg-[#113634] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo modelo
          </button>
        </div>

        {templates.length === 0 ? (
          <p className="text-sm text-[#45605f] py-6 border-y border-[#dce6e5]">
            Nenhum modelo cadastrado ainda. Clique em Novo modelo para criar sua primeira mensagem
            pronta.
          </p>
        ) : (
          <div className="divide-y divide-[#dce6e5] border-y border-[#dce6e5]">
            {templates.map((t) => {
              const active = !isCreatingNew && selectedTemplate?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => loadTemplate(t)}
                  className={`w-full text-left py-3.5 px-3 transition-colors cursor-pointer ${
                    active ? 'bg-[#e6f5f4]' : 'hover:bg-[#f4f8f8]'
                  }`}
                >
                  <div className="text-sm font-bold text-[#082120]">{t.title}</div>
                  <div className="text-xs text-[#45605f] mt-0.5">
                    {TEMPLATE_CATEGORY_LABELS[t.category]}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      {/* Editor + Live Preview */}
      <section className="lg:col-span-8 space-y-7">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-lg font-bold text-[#082120]">
              {isCreatingNew ? 'Criar novo modelo' : 'Editar mensagem'}
            </h3>
            {!isCreatingNew && selectedTemplate && (
              <div>
                {confirmDelete ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteTemplate(selectedTemplate.id);
                        setConfirmDelete(false);
                        setSelectedId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs font-semibold text-[#45605f] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#45605f] hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#082120] mb-1.5">
                Título do modelo
              </label>
              <input
                type="text"
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex.: Confirmação de reserva"
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] text-sm text-[#082120] focus:border-[#2ea9a2] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1.5">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120] cursor-pointer"
              >
                {Object.entries(TEMPLATE_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-[#082120]">
                Texto da mensagem
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-[#45605f]">Inserir:</span>
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBody((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${v}`)}
                    className="px-2 py-0.5 rounded bg-[#f4f8f8] border border-[#dce6e5] text-xs font-medium text-[#082120] hover:border-[#2ea9a2] cursor-pointer"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Escreva a mensagem usando {nome}, {data}, {horario}, {unidade} e {valor}..."
              className="w-full p-3.5 rounded-lg border border-[#dce6e5] text-sm leading-relaxed text-[#082120] focus:border-[#2ea9a2] focus:outline-none"
            />
          </div>

          {error && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#082120] text-white text-sm font-bold hover:bg-[#113634] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Salvando...' : isCreatingNew ? 'Criar modelo' : 'Salvar alterações'}
          </button>
        </form>

        {/* Live preview */}
        <div className="p-5 rounded-xl bg-[#f4f8f8] border border-[#dce6e5] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[#082120]">Prévia personalizada</h3>
            {bookings.length > 0 && (
              <select
                aria-label="Selecionar aluno para prévia"
                value={previewBooking?.id || ''}
                onChange={(e) => setPreviewBookingId(e.target.value)}
                className="h-9 px-3 rounded-lg border border-[#dce6e5] bg-white text-xs font-medium text-[#082120] max-w-xs cursor-pointer"
              >
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.studentName} · {b.sessionTime}
                  </option>
                ))}
              </select>
            )}
          </div>

          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#082120] bg-white border border-[#dce6e5] rounded-lg p-4">
            {previewText || 'Escreva uma mensagem acima para visualizar a prévia.'}
          </pre>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!previewText}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#dce6e5] bg-white text-xs font-bold text-[#082120] hover:border-[#2ea9a2] cursor-pointer disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  Mensagem copiada
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copiar texto
                </>
              )}
            </button>
            {previewBooking && previewText && (
              <a
                href={buildWhatsAppUrl(previewBooking.phone, previewText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2ea9a2] text-[#082120] text-xs font-bold hover:bg-[#25918b] hover:text-white transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir WhatsApp de {previewBooking.studentName.split(' ')[0]}
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
