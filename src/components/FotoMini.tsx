"use client";
import { useState } from "react";
import { urlMiniatura } from "@/lib/fotos";

// Muestra la miniatura liviana de una foto (≈un tercio del peso,
// ideal para grillas y tarjetas). Si la miniatura no existe (fotos
// subidas antes de la 11.4), cae sola a la foto completa.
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
  const [completa, setCompleta] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={completa ? src : urlMiniatura(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      className={className}
      onClick={onClick}
      title={title}
      onError={() => {
        if (!completa) setCompleta(true);
      }}
    />
  );
}
