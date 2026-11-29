// Canal del navegador para avisar entre pestañas que el contenido de la web cambió
// (el panel publica, la web pública escucha). No usa red: solo funciona en el mismo navegador.
export const LIVE_CHANNEL = 'tb-content';

export function announceContentChange() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(LIVE_CHANNEL);
  channel.postMessage({ at: Date.now() });
  channel.close();
}
