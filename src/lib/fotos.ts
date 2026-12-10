// Utilidades de fotos. Cada foto subida tiene (desde la 11.4) una
// miniatura liviana al lado, con el mismo nombre y sufijo _th.
// Las fotos viejas pueden no tenerla: quien muestre la miniatura
// debe caer a la foto completa si no existe (ver FotoMini).

export function urlMiniatura(url: string): string {
  return url.replace(/\.jpg(\?.*)?$/i, "_th.jpg$1");
}

// Convierte una URL pública del bucket de fotos en su ruta interna
export function rutaDeFoto(url: string): string | null {
  const parte = url.split("/object/public/fotos/")[1];
  return parte ? decodeURIComponent(parte.split("?")[0]) : null;
}
