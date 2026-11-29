// Botón flotante de WhatsApp (abajo a la derecha). El chat con IA irá encima de este botón.
import { WhatsAppIcon } from './WhatsAppIcon';

// raised: sube el botón cuando abajo está la burbuja del asistente.
export function WhatsAppButton({ href, raised = false }: { href: string | null; raised?: boolean }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className={`fixed right-5 z-40 grid size-14 ${raised ? 'bottom-24' : 'bottom-5'} place-items-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition-transform hover:scale-105`}
    >
      <WhatsAppIcon className="size-8" />
    </a>
  );
}
