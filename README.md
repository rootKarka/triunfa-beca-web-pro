# Web Triunfa Beca (Next.js 16)

Web pública + (más adelante) panel administrativo. El contenido sale de la API y se edita desde el panel.

## 1. Crear el proyecto (una sola vez)

En la carpeta raíz del repositorio (al lado de `api/`):

```bash
npx create-next-app@latest web --ts --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm
cd web
npm install lucide-react zod server-only
```

## 2. Copiar los archivos de esta entrega

1. **Borra** `src/app/page.tsx` (la página de ejemplo). Si no la borras, choca con `src/app/(public)/page.tsx`
   y el build falla porque las dos son la ruta `/`.
2. Copia encima todo el contenido de esta carpeta: `src/`, `next.config.ts`, `.env.example`, `README.md`.
   Reemplaza `src/app/layout.tsx` y `src/app/globals.css`.
3. Copia el logo de la academia (el de tu repo de Lovable) como `public/logo.png`, cuadrado, de 256×256 o más.

## 3. Variables de entorno

```bash
cp .env.example .env.local
```

- `API_URL`: tu API en Render, sin barra al final.
- `NEXT_PUBLIC_SITE_URL`: `http://localhost:3000` en local; la URL de Vercel en producción.
- `REVALIDATE_SECRET`: el mismo valor que pondrás en la API.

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

## Pendiente (siguiente entrega)

- Formularios de informes y de pre-matrícula (validación con Zod + Server Actions).
- Asistente IA del chat.
