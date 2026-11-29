'use client';

// Asistente IA de la web: burbuja flotante + panel de conversación.
// - Las respuestas vienen de la API (Gemini) a través de una Server Action.
// - Si la IA detecta interés, muestra una tarjeta para que el visitante CONFIRME sus datos y acepte
//   el tratamiento; recién entonces se crea la solicitud en el CRM.
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import { CircleCheck, Loader2, MessageCircle, SendHorizontal, Sparkles, X } from 'lucide-react';
import type { AssistantContent } from '@/lib/types';
import { sendChatMessage, submitChatLead, type SuggestedLead } from '@/lib/actions/chat';

type Message = { id: string; role: 'user' | 'assistant' | 'error'; text: string };
type Stored = { sessionId: string | null; messages: Message[]; leadSent: boolean };

const STORAGE_KEY = 'triunfa-chat';
const uid = () => Math.random().toString(36).slice(2);

// sessionStorage puede no estar disponible (modo privado, iframes): nunca debe romper el chat.
function load(): Stored | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Stored) : null;
  } catch {
    return null;
  }
}
function save(state: Stored) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento: la conversación solo vive mientras la página esté abierta */
  }
}

export function ChatWidget({ assistant, whatsappHref }: { assistant: NonNullable<AssistantContent>; whatsappHref: string | null }) {
  const [open, setOpen] = useState(false);
  const [teaser, setTeaser] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [quickReplies, setQuickReplies] = useState<string[]>(assistant.quickReplies.map((q) => q.text));
  const [lead, setLead] = useState<SuggestedLead | null>(null);
  const [leadSent, setLeadSent] = useState(false);
  const [input, setInput] = useState('');
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Recupera la conversación si el visitante recarga la página.
  useEffect(() => {
    const stored = load();
    if (stored) {
      setSessionId(stored.sessionId);
      setMessages(stored.messages);
      setLeadSent(stored.leadSent);
    }
    // Invitación discreta a los 6 segundos, una sola vez por visita.
    const timer = setTimeout(() => setTeaser(!stored?.messages.length), 6000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => save({ sessionId, messages, leadSent }), [sessionId, messages, leadSent]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, pending, lead]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setInput('');
    setQuickReplies([]);
    setMessages((m) => [...m, { id: uid(), role: 'user', text: message }]);

    startTransition(async () => {
      const result = await sendChatMessage(sessionId, message);
      if (!result.ok) {
        setMessages((m) => [...m, { id: uid(), role: 'error', text: result.message }]);
        return;
      }
      setSessionId(result.sessionId);
      setMessages((m) => [...m, { id: uid(), role: 'assistant', text: result.reply }]);
      setQuickReplies(result.quickReplies);
      if (result.suggestedLead && !leadSent) setLead(result.suggestedLead);
    });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(input);
  }

  return (
    <>
      {/* Burbuja flotante */}
      {!open && teaser && (
        <div className="fixed bottom-5 right-24 z-40 hidden max-w-60 rounded-2xl bg-white p-4 pr-9 text-sm text-noche shadow-xl shadow-noche/15 sm:block">
          <button type="button" onClick={() => setTeaser(false)} aria-label="Cerrar invitación" className="absolute right-2 top-2 text-acero-oscuro">
            <X className="size-4" />
          </button>
          <p className="font-bold">¿Tienes dudas?</p>
          <p className="mt-0.5 text-acero-oscuro">Pregúntale a nuestro asistente: responde al instante.</p>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setTeaser(false);
        }}
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? 'Cerrar asistente' : 'Abrir asistente virtual'}
        className="fixed bottom-5 right-5 z-50 grid size-14 place-items-center rounded-full bg-marino text-white shadow-lg shadow-noche/30 transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
        {!open && (
          <span className="absolute -right-1 -top-1 rounded-full bg-dorado px-1.5 py-0.5 text-[10px] font-extrabold text-noche">IA</span>
        )}
      </button>

      {/* Panel de conversación */}
      {open && (
        <section
          id="chat-panel"
          role="dialog"
          aria-label={assistant.title}
          className="fixed inset-0 z-50 flex flex-col bg-white sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[min(620px,calc(100vh-8rem))] sm:w-[390px] sm:overflow-hidden sm:rounded-3xl sm:shadow-2xl sm:shadow-noche/25"
        >
          <header className="flex items-center gap-3 bg-marino px-5 py-4 text-white">
            <span className="grid size-10 place-items-center rounded-full bg-dorado text-noche">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="font-display font-bold leading-tight">{assistant.title}</p>
              <p className="text-xs text-celeste">Responde al instante · con IA</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar asistente" className="grid size-9 place-items-center rounded-full hover:bg-white/10">
              <X className="size-5" />
            </button>
          </header>

          <div ref={listRef} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-fondo px-4 py-5">
            <Bubble role="assistant" text={assistant.welcome} />
            {messages.map((m) => (
              <Bubble key={m.id} role={m.role} text={m.text} whatsappHref={whatsappHref} />
            ))}
            {pending && <Typing />}

            {lead && !leadSent && !pending && sessionId && (
              <LeadCard
                sessionId={sessionId}
                suggestion={lead}
                onDone={(message) => {
                  setLeadSent(true);
                  setLead(null);
                  setMessages((m) => [...m, { id: uid(), role: 'assistant', text: message }]);
                }}
                onDismiss={() => setLead(null)}
              />
            )}

            {!pending && quickReplies.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {quickReplies.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => send(q)}
                    className="rounded-full border border-marino/20 bg-white px-3 py-1.5 text-sm font-semibold text-marino hover:bg-celeste/50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-marino/10 bg-white p-3">
            <div className="flex items-center gap-2">
              <label htmlFor="chat-input" className="sr-only">Tu mensaje</label>
              <input
                ref={inputRef}
                id="chat-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                autoComplete="off"
                placeholder={assistant.placeholder}
                className="flex-1 rounded-full border border-marino/15 bg-fondo px-4 py-2.5 text-[15px] text-noche placeholder:text-noche/40 focus:border-marino focus:outline-none focus:ring-4 focus:ring-celeste"
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                aria-label="Enviar mensaje"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-dorado text-noche transition-opacity disabled:opacity-40"
              >
                {pending ? <Loader2 className="size-5 animate-spin" /> : <SendHorizontal className="size-5" />}
              </button>
            </div>
            <p className="mt-2 px-1 text-center text-[11px] leading-snug text-acero-oscuro">
              Asistente con IA: puede equivocarse. No compartas datos sensibles.{' '}
              <a href="/privacidad" target="_blank" className="underline">Privacidad</a>
            </p>
          </form>
        </section>
      )}
    </>
  );
}

function Bubble({ role, text, whatsappHref }: { role: Message['role']; text: string; whatsappHref?: string | null }) {
  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-marino px-4 py-2.5 text-[15px] leading-relaxed text-white">{text}</p>
      </div>
    );
  }
  if (role === 'error') {
    return (
      <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-rojo/20 bg-white px-4 py-2.5 text-[15px] leading-relaxed text-noche">
        <p>{text}</p>
        {whatsappHref && (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-bold text-marino underline">
            Escribir por WhatsApp
          </a>
        )}
      </div>
    );
  }
  return (
    <p className="max-w-[90%] whitespace-pre-line rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[15px] leading-relaxed text-noche shadow-[0_4px_14px_-10px_rgba(5,38,89,0.5)]">
      {text}
    </p>
  );
}

function Typing() {
  return (
    <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white py-3.5" aria-label="El asistente está escribiendo">
      {[0, 150, 300].map((delay) => (
        <span key={delay} className="size-2 animate-bounce rounded-full bg-acero" style={{ animationDelay: `${delay}ms` }} />
      ))}
    </div>
  );
}

function LeadCard({ sessionId, suggestion, onDone, onDismiss }: {
  sessionId: string;
  suggestion: SuggestedLead;
  onDone: (message: string) => void;
  onDismiss: () => void;
}) {
  const [fullName, setFullName] = useState(suggestion.fullName);
  const [phone, setPhone] = useState(suggestion.phone);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    startTransition(async () => {
      const result = await submitChatLead({
        sessionId, fullName, phone, consent: consent || undefined,
        levelId: suggestion.levelId, serviceId: suggestion.serviceId,
      });
      if (result.ok) return onDone(result.message);
      setErrors(result.fieldErrors ?? {});
      setMessage(result.message);
    });
  }

  const inputClass = (field: string) =>
    `w-full rounded-xl border bg-white px-3 py-2 text-[15px] text-noche focus:outline-none focus:ring-4 focus:ring-celeste ${errors[field] ? 'border-rojo' : 'border-marino/20'}`;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 rounded-2xl border-2 border-dorado bg-white p-4" aria-label="Datos para que una asesora te contacte">
      <p className="flex items-center gap-2 text-sm font-bold text-noche">
        <CircleCheck className="size-4 text-marino" aria-hidden="true" /> Confirma tus datos y una asesora te escribe
      </p>
      <div>
        <label htmlFor="chat-lead-name" className="mb-1 block text-xs font-bold text-noche">Nombre</label>
        <input id="chat-lead-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" className={inputClass('fullName')} />
        {errors.fullName && <p className="mt-1 text-xs font-semibold text-rojo">{errors.fullName}</p>}
      </div>
      <div>
        <label htmlFor="chat-lead-phone" className="mb-1 block text-xs font-bold text-noche">Celular (WhatsApp)</label>
        <input id="chat-lead-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={11} placeholder="9XX XXX XXX" className={inputClass('phone')} />
        {errors.phone && <p className="mt-1 text-xs font-semibold text-rojo">{errors.phone}</p>}
      </div>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-noche/80">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-marino" />
        <span>
          Acepto la <a href="/privacidad" target="_blank" className="font-semibold text-marino underline">política de privacidad</a> y que me contacten.
        </span>
      </label>
      {errors.consent && <p className="text-xs font-semibold text-rojo">{errors.consent}</p>}
      {message && !Object.keys(errors).length && <p role="alert" className="text-xs font-semibold text-rojo">{message}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-dorado py-2.5 text-sm font-bold text-noche disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Que me escriban
        </button>
        <button type="button" onClick={onDismiss} className="rounded-full px-4 py-2.5 text-sm font-semibold text-acero-oscuro hover:bg-fondo">
          Ahora no
        </button>
      </div>
    </form>
  );
}
