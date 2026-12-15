"use client";
import { urlMiniatura } from "@/lib/fotos";

// Muestra la miniatura liviana de una foto (≈10 veces más chica,
// ideal para grillas y tarjetas). Si la miniatura no existe —fotos
// subidas antes de la 11.4—, cae sola a la foto completa.
export function FotoMini({
  src,
  alt = "",
  className,
  onClick,
  title,
}: {
  src: string;
  alt?: string;
  className?: string;
  onClick?: () => void;
  title?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={urlMiniatura(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onClick={onClick}
      title={title}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.completa) {
          img.dataset.completa = "1";
          img.src = src;
        }
      }}
      onLoad={(e) => {
        // Foto vertical en tarjeta horizontal: recortarla siempre
        // corta la moto (arriba o abajo, según la foto). Mejor
        // mostrarla entera, centrada, estilo Mercado Libre.
        const img = e.currentTarget;
        if (img.naturalHeight > img.naturalWidth * 1.1) {
          img.style.objectFit = "contain";
        }
      }}
    />
  );
}
