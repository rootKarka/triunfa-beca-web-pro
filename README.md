# Web Academia Newton (Next.js 16)

Web pública (`/`) + panel administrativo (`/panel`) en un solo proyecto. El contenido sale de la API y se edita desde el panel.

## 1. Crear el proyecto (una sola vez)

En la carpeta raíz del repositorio (al lado de `api/`):

```bash
npx create-next-app@latest web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
cd web
npm install lucide-react zod server-only @tanstack/react-query
npm install -D tailwindcss @tailwindcss/postcss   # ya vienen si usaste --tailwind; no hace daño repetirlo
```

## 2. Copiar los archivos de esta entrega

1. **Borra** `src/app/page.tsx` (la página de ejemplo). Si no la borras, choca con `src/app/(public)/page.tsx`
   y el build falla porque las dos son la ruta `/`.
2. Copia encima todo el contenido de esta carpeta: `src/`, `next.config.ts`, `postcss.config.mjs`, `.env.example`, `README.md`.
   Reemplaza `src/app/layout.tsx` y `src/app/globals.css`.
3. Copia el logo de la academia (el de tu repo de Lovable) como `public/logo.png`, cuadrado, de 256×256 o más.

## 3. Variables de entorno

```bash
cp .env.example .env.local
```

- `API_URL`: tu API en Render, sin barra al final.
- `NEXT_PUBLIC_SITE_URL`: `http://localhost:3000` en local; la URL de Vercel en producción.
- `REVALIDATE_SECRET`: una contraseña que inventas tú (mínimo 16 caracteres), igual en la web y en la API. Genera una con:
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`

- `BFF_SECRET`: otra contraseña inventada (distinta a la anterior), igual en la web y en la API. Sirve para que la
  API confíe en la IP del visitante que le reenvía la web (si no, todos los envíos parecen venir de Vercel y el
  límite de 20 envíos por hora bloquearía a todos juntos).

## 4. Ejecutar

```bash
npm run dev
```

Abre http://localhost:3000. La primera carga puede tardar si la API de Render estaba dormida.

## 5. Desplegar en Vercel

1. New Project → importa el repositorio → **Root Directory: `web`**.
2. Agrega las 3 variables de entorno (con `NEXT_PUBLIC_SITE_URL` = la URL de Vercel).
3. Antes del deploy, abre `https://tu-api.onrender.com/health` para despertar la API: el build pide el contenido.
4. En **Render**, agrega a la API:
   - `WEB_REVALIDATE_URL=https://tu-web.vercel.app/api/revalidate`
   - `REVALIDATE_SECRET=` (el mismo de Vercel)
   - `CORS_ORIGINS=http://localhost:3000,https://tu-web.vercel.app`

Desde ese momento, cada cambio guardado en el CMS se ve en la web en la siguiente visita.

## Cómo está organizado

```text
src/
├── app/
│   ├── (public)/layout.tsx        ← barra superior, pie y WhatsApp
│   ├── (public)/page.tsx          ← recorre las secciones del CMS en orden
│   ├── (public)/privacidad/       ← política de datos (Ley 29733)
│   ├── api/revalidate/route.ts    ← la API avisa aquí cuando cambia el contenido
│   ├── sitemap.ts · robots.ts     ← SEO
│   ├── layout.tsx · globals.css   ← fuentes, paleta (Tailwind 4 @theme)
├── components/
│   ├── sections/                  ← un componente por sección + registry.ts (clave → componente)
│   ├── site/                      ← Header, Footer, WhatsApp, datos estructurados (JSON-LD)
│   └── ui/                        ← Section, ButtonLink, Icon, CloudImage
└── lib/                           ← tipos, carga de contenido, formatos, navegación
```

- **Agregar una sección:** se define en la API (`cms/sections/definitions.js`), se crea su componente y se registra en `registry.ts`.
- **Fondos:** blanco y celeste se alternan según la posición real de cada sección, así el diseño se mantiene aunque el admin reordene.
- **Fotos:** `CloudImage` pide a Cloudinary cada foto en el tamaño y formato justos (no usa la cuota de imágenes de Vercel).

## Formularios

- `components/forms/InfoForm.tsx` y `EnrollmentForm.tsx` (cliente) validan con `lib/schemas.ts` (las mismas reglas que la API).
- Envían a `lib/actions/forms.ts` (Server Actions): validan otra vez, llaman a la API y traducen sus errores campo por campo.
- Informes usa clave de idempotencia (un doble clic no crea dos solicitudes).
- Pre-matrícula: 3 pasos; si la API rechaza un campo de otro paso, el formulario vuelve a ese paso.

## Asistente IA (chat)

- `components/chat/ChatWidget.tsx`: burbuja + panel. Textos editables en el CMS (sección `asistente`); si el admin la oculta, no aparece.
- Habla con la API a través de `lib/actions/chat.ts` (Server Actions). La conversación se guarda en `sessionStorage`.
- Si la IA detecta interés, muestra una tarjeta: el visitante confirma nombre y celular y acepta la política → solicitud en el CRM.
- `lib/server/api.ts`: cliente HTTP del servidor compartido por formularios y chat (reenvía la IP real con `BFF_SECRET`).

## Panel administrativo (`/panel`)

**Para actualizar un proyecto que ya existe:** `npm install @tanstack/react-query` y copia encima `src/` (no hay variables nuevas:
usa `API_URL` y `BFF_SECRET`, que ya tienes).

Ingresa en `/panel/login` con los usuarios del seed (contraseña `TriunfaDemo2026!`):

| Usuario | Ve |
|---|---|
| `admin@academianewton.pe` | Todo, incluido **Contenido web** |
| `asesora@academianewton.pe` | Inicio, Solicitudes, Pre-matrículas, Alumnos, Simulacros |
| `docente@academianewton.pe` | Alumnos (marca asistencia) y Simulacros (registra notas) |

Alumnos y apoderados no entran al panel: usan la app móvil.

### Seguridad (patrón BFF)

```
Navegador ──► /panel/api/* (Next.js, mismo dominio) ──► API en Render
   cookies httpOnly          agrega el token y la IP firmada
```

- Los tokens viven en **cookies httpOnly** (`tb_at`, `tb_rt`) con `SameSite=Lax`, `Secure` en producción y ruta `/panel`:
  el JavaScript del navegador no puede leerlos y la web pública no los recibe.
- `src/app/panel/api/[...path]/route.ts` solo deja pasar rutas del panel (lista blanca) y exige la cabecera
  `X-Panel-Request` + mismo origen en todo envío (protección CSRF).
- `src/proxy.ts` (el "middleware" de Next 16) manda al login a quien no tiene sesión.
- El access token dura 15 min: cuando vence, el panel lo renueva **una sola vez** aunque haya varias pestañas
  abiertas (Web Locks). La API cierra todas las sesiones si ve un refresh token reutilizado, así que esto importa.
- El menú se arma según el rol, pero **los permisos reales los aplica la API** en cada petición.

### Organización

```
src/proxy.ts                       protege /panel
src/app/panel/login/               ingreso (Server Action)
src/app/panel/(app)/               páginas con sesión: inicio, solicitudes, pre-matriculas, alumnos, simulacros, contenido, cuenta
src/app/panel/api/                 puente hacia la API + renovación de sesión
src/lib/panel/                     sesión, cliente HTTP, tipos, etiquetas, hooks de datos (React Query)
src/components/panel/              interfaz: ui/, charts/, leads/, pre-enrollments/, students/, exams/, cms/
```

- **Datos:** TanStack Query (caché, actualización tras cada cambio, reintentos solo ante fallas del servidor).
- **Filtros en la URL:** se pueden recargar o compartir (`/panel/solicitudes?priority=ALTA&view=tablero`).
- **Gráficos:** SVG propios (sin librerías), con tooltip y tabla oculta para lectores de pantalla.
- **Editor de contenido:** el formulario de cada sección se genera con la definición que envía la API
  (`api/src/modules/cms/sections/definitions.js`); una sección nueva en la API aparece sola en el panel.
- **Fotos:** el navegador sube directo a Cloudinary con una firma de la API (la foto no pasa por Render ni Vercel).
