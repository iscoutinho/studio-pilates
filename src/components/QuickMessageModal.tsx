import { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { Booking, MessageTemplate, StudioConfig } from '../types/crm';
import { TEMPLATE_CATEGORY_LABELS } from '../types/crm';
import { buildWhatsAppUrl, interpolateTemplate } from '../lib/validation';

interface QuickMessageModalProps {
  booking: Booking;
  templates: MessageTemplate[];
  config: StudioConfig;
  onClose: () => void;
}

export function QuickMessageModal({
  booking,
  templates,
  config,
  onClose,
}: QuickMessageModalProps) {
  const defaultTemplateId =
    templates.find((t) =>
      booking.attendance === 'falta'
        ? t.category === 'falta'
        : booking.attendance === 'presente' && !booking.isGymMember
        ? t.category === 'oferta_207'
        : booking.attendance === 'presente'
        ? t.category === 'pos_aula'
        : t.category === 'confirmacao'
    )?.id ||
    templates[0]?.id ||
    '';

  const [selectedId, setSelectedId] = useState(defaultTemplateId);
  const [copied, setCopied] = useState(false);

  const selected = templates.find((t) => t.id === selectedId) || templates[0];
  const message = useMemo(() => {
    const body =
      selected?.body ||
      'Oi, {nome}! Tudo bem? Passando para confirmar sua aula experimental de Pilates em {data} às {horario} na {unidade}.';
    return interpolateTemplate(body, config, booking);
  }, [selected, config, booking]);

  async function handleCopy() {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#082120]/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Enviar mensagem pronta"
    >
      <div className="bg-white rounded-2xl border border-[#dce6e5] w-full max-w-lg">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#dce6e5]">
          <div>
            <h2 className="text-lg font-bold text-[#082120]">Mensagem pronta</h2>
            <p className="text-xs text-[#45605f] tabular-nums">
              {booking.studentName} · {booking.phone}
            </p>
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

        <div className="p-6 space-y-4">
          {templates.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[#082120] mb-1.5">
                Escolha o modelo
              </label>
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setCopied(false);
                }}
                className="w-full h-10 px-3 rounded-lg border border-[#dce6e5] bg-white text-sm text-[#082120]"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({TEMPLATE_CATEGORY_LABELS[t.category]})
                  </option>
                ))}
              </select>
            </div>
          )}

          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[#082120] bg-[#f4f8f8] border border-[#dce6e5] rounded-lg p-4 max-h-60 overflow-y-auto">
            {message}
          </pre>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#dce6e5] text-sm font-semibold text-[#082120] hover:border-[#2ea9a2] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar mensagem
                </>
              )}
            </button>
            <a
              href={buildWhatsAppUrl(booking.phone, message)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#2ea9a2] text-[#082120] text-sm font-bold hover:bg-[#25918b] hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
