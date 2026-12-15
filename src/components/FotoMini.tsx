"use client";
import { useState } from "react";
import { urlMiniatura } from "@/lib/fotos";

// Muestra la miniatura liviana de una foto en una tarjeta. La foto
// se ve ENTERA (nunca se corta la moto) y el espacio que sobra se
// rellena con la misma foto difuminada de fondo, estilo Instagram.
// Si la miniatura no existe (fotos viejas), cae a la foto completa.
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
  const url = completa ? src : urlMiniatura(src);
  return (
    <div
      className={`relative overflow-hidden bg-asfalto ${className || ""}`}
      onClick={onClick}
      title={title}
    >
      {/* Fondo: la misma foto, agrandada y difuminada */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover"
        style={{ filter: "blur(22px)", transform: "scale(1.3)", opacity: 0.85 }}
      />
      {/* La foto, entera y centrada */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="relative w-full h-full object-contain"
        onError={() => {
          if (!completa) setCompleta(true);
        }}
      />
    </div>
  );
}
