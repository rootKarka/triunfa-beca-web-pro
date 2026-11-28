// Imagen optimizada por Cloudinary (formato y calidad automáticos, recorte inteligente).
// Genera un srcset para que cada pantalla descargue solo el tamaño que necesita.
// Así no se consume la cuota de optimización de imágenes de Vercel.
const WIDTHS = [480, 768, 1080, 1600];

function transform(url: string, width: number, ratio?: number) {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  const height = ratio ? `,h_${Math.round(width / ratio)},c_fill,g_auto` : '';
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width}${height}/`);
}

type Props = {
  src: string;
  alt: string;
  sizes: string;
  ratio?: number; // ancho / alto (ej. 4/3). Sin ratio, se respeta la proporción original.
  priority?: boolean; // true solo para la imagen principal de la portada
  className?: string;
};

export function CloudImage({ src, alt, sizes, ratio, priority = false, className }: Props) {
  const isCloudinary = src.includes('res.cloudinary.com');
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={transform(src, 1080, ratio)}
      srcSet={isCloudinary ? WIDTHS.map((w) => `${transform(src, w, ratio)} ${w}w`).join(', ') : undefined}
      sizes={isCloudinary ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      className={className}
    />
  );
}
