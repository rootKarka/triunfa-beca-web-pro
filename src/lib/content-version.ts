// "Huella" del contenido publicado: cambia solo si cambia algo de la web.
// La usan la página (versión con la que se dibujó) y /api/content-version (versión actual).
import 'server-only';
import { createHash } from 'node:crypto';
import type { PublicContent } from './types';

export const contentVersion = (content: PublicContent) =>
  createHash('sha1').update(JSON.stringify(content)).digest('base64url').slice(0, 16);
